#!/usr/bin/env python3
"""DouTrace production release receiver.

This file is installed as /usr/local/libexec/doutrace-deploy.py (owned by root,
mode 0755) and is executed only as an OpenSSH forced command for the dedicated
"doutrace-deploy" account:

    # ~doutrace-deploy/.ssh/authorized_keys
    command="/usr/local/libexec/doutrace-deploy.py",no-port-forwarding,no-pty,\
no-agent-forwarding,no-user-rc,no-X11-forwarding ssh-ed25519 AAAA... deploy

Protocol (the only accepted values of $SSH_ORIGINAL_COMMAND):

    deploy <40-hex-lowercase-sha>
        Reads a gzip-compressed tar archive of the built site ("dist" contents)
        from stdin, validates it, unpacks it into a staging directory and only
        then renames it to /var/www/doutrace/releases/<sha>. Switches the
        "current" symlink atomically and verifies the live HTTPS endpoint.

    rollback <40-hex-lowercase-sha>
        Succeeds only when <sha> is the release currently served. Switches
        "current" back to the recorded "previous" release and verifies it.

Everything else is rejected. The process never escalates privileges, never
shells out to a remote-supplied string, and never deletes an existing release
directory.
"""

from __future__ import annotations

import json
import os
import re
import shutil
import stat
import subprocess
import sys
import tarfile
import tempfile
import time

try:  # POSIX only; importing the module on Windows is still supported for tests.
    import fcntl
except ImportError:  # pragma: no cover - exercised only on non-POSIX hosts
    fcntl = None

# ---------------------------------------------------------------------------
# Layout and hard limits
# ---------------------------------------------------------------------------

ROOT = "/var/www/doutrace"  # owned by the deploy user, served by nginx
CURRENT_LINK = "current"  # -> releases/<sha>
PREVIOUS_LINK = "previous"  # -> releases/<sha>
RELEASES_DIR = "releases"  # one directory per deployed sha, never auto-pruned
LOCK_FILE = "deploy.lock"  # flock target, serialises concurrent sessions

MAX_COMPRESSED_BYTES = 50 * 1024 * 1024  # archive received on stdin
MAX_EXTRACTED_BYTES = 100 * 1024 * 1024  # total payload written to disk
MAX_MEMBERS = 10000  # files + directories in the archive
MAX_PATH_LENGTH = 512  # bytes of a single member path
MAX_PATH_COMPONENTS = 32  # path segments in a single member path
MAX_NAME_BYTES = 255  # a single path segment
MAX_INDEX_BYTES = 8 * 1024 * 1024  # dist/index.html is a few KB today
MAX_RELEASE_JSON_BYTES = 64 * 1024  # dist/release.json is well under 1 KB

LOCK_TIMEOUT_SECONDS = 600  # wait for a concurrent deploy/rollback to finish

HEALTHCHECK_URL = "https://doutrace.top/release.json"
HEALTHCHECK_HOST = "doutrace.top"
HEALTHCHECK_CURL_TIMEOUT = "15"  # seconds, per request
HEALTHCHECK_PROCESS_TIMEOUT = 30  # seconds, hard kill for the curl process

SHA_RE = re.compile(r"^[0-9a-f]{40}$")

# Suffixes that must never reach the web root: secrets, key material, installers,
# archives, source maps and executable payloads. Mirrors (and extends) the nginx
# deny list so a bad build is stopped at deploy time instead of at serve time.
DENY_SUFFIXES = frozenset(
    {
        # secrets / keys / certificates
        "env",
        "key",
        "pem",
        "crt",
        "cer",
        "der",
        "p12",
        "pfx",
        "jks",
        "ppk",
        "gpg",
        "asc",
        "kdbx",
        # installers and containers
        "exe",
        "msi",
        "msp",
        "dmg",
        "pkg",
        "apk",
        "ipa",
        "deb",
        "rpm",
        "appimage",
        "jar",
        "zip",
        "7z",
        "rar",
        "tar",
        "gz",
        "tgz",
        "bz2",
        "xz",
        "zst",
        # other binaries / scripts / data
        "map",
        "dll",
        "so",
        "dylib",
        "bat",
        "cmd",
        "ps1",
        "sh",
        "pyc",
        "db",
        "sqlite",
        "sqlite3",
    }
)

DENY_BASENAMES = frozenset(
    {
        "id_rsa",
        "id_dsa",
        "id_ecdsa",
        "id_ed25519",
        "id_rsa.pub",
        "id_ed25519.pub",
        "authorized_keys",
        "known_hosts",
        "credentials",
        "credentials.json",
        "secrets.json",
        "npmrc",
        "netrc",
    }
)

ALLOWED_COMMANDS = ("deploy", "rollback")


class DeployError(RuntimeError):
    """Any condition that must abort the deploy with a non-zero exit code."""


# ---------------------------------------------------------------------------
# Small helpers
# ---------------------------------------------------------------------------


def log(message: str) -> None:
    print(f"doutrace-deploy: {message}", flush=True)


def fail(message: str) -> None:
    print(f"doutrace-deploy: ERROR: {message}", file=sys.stderr, flush=True)


def root_path(*parts: str) -> str:
    return os.path.join(ROOT, *parts)


def fsync_directory(path: str) -> None:
    """Best-effort directory fsync so a rename survives a power loss."""
    try:
        fd = os.open(path, os.O_RDONLY | getattr(os, "O_DIRECTORY", 0))
    except OSError:
        return
    try:
        os.fsync(fd)
    except OSError:
        pass
    finally:
        os.close(fd)


def parse_command(original_command: str | None) -> tuple[str, str]:
    """Strictly parse $SSH_ORIGINAL_COMMAND -> (command, sha)."""
    if not original_command or not original_command.strip():
        raise DeployError(
            "SSH_ORIGINAL_COMMAND is empty; this account only serves the "
            "forced-command protocol 'deploy <sha>' / 'rollback <sha>'"
        )
    tokens = original_command.split()
    if len(tokens) != 2:
        raise DeployError(
            f"refusing command with {len(tokens)} argument(s); expected "
            "exactly one of: deploy <sha> | rollback <sha>"
        )
    command, sha = tokens
    if command not in ALLOWED_COMMANDS:
        raise DeployError(
            f"refusing command {command!r}; only 'deploy' and 'rollback' are allowed"
        )
    if not SHA_RE.match(sha):
        raise DeployError("release id must be 40 lowercase hex characters")
    return command, sha


# ---------------------------------------------------------------------------
# Filesystem preconditions
# ---------------------------------------------------------------------------


def assert_not_root() -> None:
    if os.geteuid() == 0:  # pragma: no cover - guarded by the deployment docs
        raise DeployError("refusing to run as root; use the unprivileged deploy user")


def ensure_releases_dir() -> str:
    """Create <ROOT>/releases when missing and require it to be a real dir."""
    releases = root_path(RELEASES_DIR)
    if os.path.lexists(releases):
        if os.path.islink(releases) or not os.path.isdir(releases):
            raise DeployError(f"{releases} must be a real directory")
    else:
        try:
            os.mkdir(releases, 0o755)
        except FileExistsError:  # tolerated: re-verify the existing path below
            if os.path.islink(releases) or not os.path.isdir(releases):
                raise DeployError(f"{releases} must be a real directory") from None
        fsync_directory(ROOT)
    return releases


def preflight(check_writable: bool = True) -> None:
    """Verify the on-disk layout before touching anything."""
    if not os.path.isdir(ROOT) or os.path.islink(ROOT):
        raise DeployError(f"{ROOT} must be a real directory")
    uid = os.geteuid()
    if os.stat(ROOT).st_uid != uid:
        raise DeployError(
            f"{ROOT} must be owned by uid {uid} (deploy user); "
            f"it is owned by uid {os.stat(ROOT).st_uid}"
        )
    if check_writable and not os.access(ROOT, os.W_OK | os.X_OK):
        raise DeployError(f"{ROOT} is not writable by uid {uid}")

    releases = ensure_releases_dir()
    if os.stat(releases).st_uid != uid:
        raise DeployError(f"{releases} must be owned by uid {uid}")


def read_link(name: str) -> str | None:
    """Return the sha a release symlink points at, or None when absent."""
    path = root_path(name)
    if not os.path.lexists(path):
        return None
    if not os.path.islink(path):
        raise DeployError(f"{path} exists but is not a symlink")
    target = os.readlink(path)
    prefix = RELEASES_DIR + "/"
    if not target.startswith(prefix):
        raise DeployError(f"{path} points outside {RELEASES_DIR}/ ({target!r})")
    sha = target[len(prefix) :]
    if not SHA_RE.match(sha):
        raise DeployError(f"{path} target is not a release id ({target!r})")
    return sha


def switch_link(name: str, sha: str) -> None:
    """Atomically point <ROOT>/<name> at releases/<sha>."""
    tmp_link = root_path(f".{name}.{os.getpid()}.tmp")
    if os.path.lexists(tmp_link):
        os.unlink(tmp_link)
    os.symlink(f"{RELEASES_DIR}/{sha}", tmp_link)
    os.replace(tmp_link, root_path(name))
    fsync_directory(ROOT)


def drop_link(name: str) -> None:
    """Remove a release symlink (used to undo a first deploy)."""
    path = root_path(name)
    if os.path.islink(path):
        os.unlink(path)
        fsync_directory(ROOT)


def restore_link(name: str, sha: str | None) -> None:
    """Undo switch_link(): put <name> back to `sha`, or remove it when None."""
    try:
        if sha is None:
            drop_link(name)
        else:
            switch_link(name, sha)
        log(f"restored {name} -> {sha or '(absent)'}")
    except Exception as exc:  # pragma: no cover - last-resort diagnostics only
        print(
            f"doutrace-deploy: ERROR: could not restore {name} to "
            f"{sha or '(absent)'}: {exc}",
            file=sys.stderr,
            flush=True,
        )


# ---------------------------------------------------------------------------
# Serialisation
# ---------------------------------------------------------------------------


def acquire_lock(timeout: int = LOCK_TIMEOUT_SECONDS) -> int | None:
    """Take an exclusive flock so two sessions never interleave."""
    if fcntl is None:  # pragma: no cover - non-POSIX developer machine
        log("flock unavailable on this platform; continuing without a lock")
        return None
    path = root_path(LOCK_FILE)
    try:
        fd = os.open(path, os.O_RDWR | os.O_CREAT | getattr(os, "O_CLOEXEC", 0), 0o600)
    except OSError as exc:
        raise DeployError(f"cannot open lock file {path}: {exc}") from exc
    deadline = time.monotonic() + timeout
    while True:
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            return fd
        except OSError:
            if time.monotonic() >= deadline:
                os.close(fd)
                raise DeployError(
                    f"another deploy/rollback held {path} for more than {timeout}s"
                ) from None
            time.sleep(1.0)


def release_lock(fd: int | None) -> None:
    if fd is None:
        return
    try:
        if fcntl is not None:
            fcntl.flock(fd, fcntl.LOCK_UN)
    finally:
        os.close(fd)


# ---------------------------------------------------------------------------
# Archive intake
# ---------------------------------------------------------------------------


def spool_archive(stream, destination: str) -> int:
    """Copy stdin to a bounded temp file. Returns the number of bytes read."""
    total = 0
    with open(destination, "wb") as out:
        while True:
            chunk = stream.read(64 * 1024)
            if not chunk:
                break
            total += len(chunk)
            if total > MAX_COMPRESSED_BYTES:
                raise DeployError(
                    f"archive exceeds the {MAX_COMPRESSED_BYTES} byte compressed limit"
                )
            out.write(chunk)
    if total == 0:
        raise DeployError("no archive received on stdin")
    return total


def normalize_member_path(raw_name: str) -> tuple[str, ...] | None:
    """Validate a tar member name and return it as path components.

    Returns None for the archive root entry itself ("./"). Raises DeployError
    for anything that could escape the staging directory or that we refuse to
    publish (hidden files, control characters, over-long segments).
    """
    if not isinstance(raw_name, str) or raw_name == "":
        raise DeployError("archive contains a member with an empty name")
    if "\x00" in raw_name:
        raise DeployError("archive contains a member name with a NUL byte")
    if "\\" in raw_name:
        raise DeployError(f"archive member name contains a backslash: {raw_name!r}")
    if len(raw_name) > MAX_PATH_LENGTH:
        raise DeployError(f"archive member path is too long: {raw_name[:64]!r}...")

    components: list[str] = []
    for component in raw_name.split("/"):
        if component in ("", "."):
            continue
        if component == "..":
            raise DeployError(f"archive member escapes the release root: {raw_name!r}")
        if len(component.encode("utf-8")) > MAX_NAME_BYTES:
            raise DeployError(f"archive member name segment is too long: {component[:64]!r}")
        if any(ord(ch) < 0x20 or ord(ch) == 0x7F for ch in component):
            raise DeployError(f"archive member name has control characters: {raw_name!r}")
        if component.startswith("."):
            raise DeployError(f"hidden files are not published: {raw_name!r}")
        components.append(component)

    if not components:
        return None
    if len(components) > MAX_PATH_COMPONENTS:
        raise DeployError(f"archive member path is too deep: {raw_name!r}")
    return tuple(components)


def check_publishable(relative_path: str) -> None:
    """Reject secrets, installers and other files that must not be published."""
    basename = relative_path.rsplit("/", 1)[-1]
    lowered = basename.lower()
    if lowered in DENY_BASENAMES or lowered.split(".")[-1] in DENY_BASENAMES:
        raise DeployError(f"refusing to publish sensitive file: {relative_path}")
    if "." in lowered:
        suffix = lowered.rsplit(".", 1)[1]
        if suffix in DENY_SUFFIXES:
            raise DeployError(
                f"refusing to publish {relative_path} (blocked suffix '.{suffix}')"
            )


def extract_archive(archive_path: str, staging: str, expected_sha: str) -> None:
    """Unpack the archive member by member with strict validation."""
    seen: set[str] = set()
    member_count = 0
    extracted_bytes = 0

    try:
        tar = tarfile.open(archive_path, mode="r:gz")
    except (tarfile.TarError, OSError) as exc:
        raise DeployError(f"archive is not a readable gzip tar: {exc}") from exc

    with tar:
        try:
            members = iter(tar)
            while True:
                try:
                    member = next(members)
                except StopIteration:
                    break
                except (tarfile.TarError, OSError, EOFError) as exc:
                    raise DeployError(f"corrupt or truncated archive: {exc}") from exc

                member_count += 1
                if member_count > MAX_MEMBERS:
                    raise DeployError(
                        f"archive contains more than {MAX_MEMBERS} members"
                    )

                components = normalize_member_path(member.name)
                if components is None:
                    # The archive root ("./" or ".") - nothing to create.
                    continue
                relative = "/".join(components)
                if relative in seen:
                    raise DeployError(f"archive contains duplicate entry: {relative}")
                seen.add(relative)

                if member.isdir():
                    check_publishable(relative)
                    if member.linkname:
                        raise DeployError(f"directory entry has a link target: {relative}")
                    _make_directory(staging, components)
                    continue

                if member.issym() or member.islnk():
                    raise DeployError(
                        f"links are not allowed in a release: {relative} -> "
                        f"{member.linkname!r}"
                    )
                if not member.isreg():
                    raise DeployError(
                        f"unsupported member type {member.type!r} for {relative}; "
                        "only regular files and directories are accepted"
                    )
                if member.linkname:
                    raise DeployError(f"file entry has a link target: {relative}")
                if member.size < 0:
                    raise DeployError(f"negative size for {relative}")

                check_publishable(relative)
                extracted_bytes = _write_regular_file(
                    tar, member, staging, components, extracted_bytes, relative
                )

            if member_count == 0:
                raise DeployError("archive contains no members")
        except DeployError:
            raise

    log(
        f"unpacked {member_count} member(s), "
        f"{extracted_bytes} byte(s) into staging for {expected_sha}"
    )


def _make_directory(staging: str, components: tuple[str, ...]) -> str:
    """Create `components` below `staging` (0755) without ever following links."""
    parent = staging
    for component in components:
        parent = os.path.join(parent, component)
        if os.path.lexists(parent):
            if os.path.islink(parent) or not os.path.isdir(parent):
                raise DeployError(
                    f"archive mixes a file and a directory at {parent[len(staging) + 1:]}"
                )
            continue
        os.mkdir(parent, 0o755)
        os.chmod(parent, 0o755)
    return parent


def _write_regular_file(
    tar: tarfile.TarFile,
    member: tarfile.TarInfo,
    staging: str,
    components: tuple[str, ...],
    extracted_bytes: int,
    relative: str,
) -> int:
    if member.size > MAX_EXTRACTED_BYTES:
        raise DeployError(
            f"{relative} exceeds the {MAX_EXTRACTED_BYTES} byte extracted limit"
        )
    if extracted_bytes + member.size > MAX_EXTRACTED_BYTES:
        raise DeployError(
            f"archive expands beyond the {MAX_EXTRACTED_BYTES} byte extracted limit"
        )
    if member.size > MAX_INDEX_BYTES and relative == "index.html":
        raise DeployError(f"index.html is implausibly large ({member.size} bytes)")

    destination = _make_directory(staging, components[:-1]) if len(components) > 1 else staging
    destination = os.path.join(destination, components[-1])

    source = tar.extractfile(member)
    if source is None:
        raise DeployError(f"cannot read archive data for {relative}")

    flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, "O_NOFOLLOW", 0)
    fd = os.open(destination, flags, 0o644)
    written = 0
    try:
        if hasattr(os, "fchmod"):  # POSIX: pin the mode on the open descriptor
            os.fchmod(fd, 0o644)
        else:  # pragma: no cover - non-POSIX development hosts
            os.chmod(destination, 0o644)
        with os.fdopen(fd, "wb", closefd=False) as handle:
            while True:
                chunk = source.read(64 * 1024)
                if not chunk:
                    break
                written += len(chunk)
                if extracted_bytes + written > MAX_EXTRACTED_BYTES:
                    raise DeployError(
                        f"archive expands beyond the {MAX_EXTRACTED_BYTES} byte "
                        "extracted limit"
                    )
                handle.write(chunk)
            handle.flush()
    finally:
        os.close(fd)

    if written != member.size:
        raise DeployError(
            f"{relative} is truncated ({written} of {member.size} bytes)"
        )
    return extracted_bytes + written


# ---------------------------------------------------------------------------
# Release validation
# ---------------------------------------------------------------------------


def _walk_release(base: str) -> int:
    """Re-scan a release tree with lstat; returns the total size in bytes."""
    total = 0
    entries = 0
    for current_dir, dirnames, filenames in os.walk(base, followlinks=False):
        entries += len(dirnames) + len(filenames)
        if entries > MAX_MEMBERS:
            raise DeployError(f"release tree has more than {MAX_MEMBERS} entries")
        for name in dirnames + filenames:
            path = os.path.join(current_dir, name)
            info = os.lstat(path)
            relative = os.path.relpath(path, base).replace(os.sep, "/")
            if stat.S_ISLNK(info.st_mode):
                raise DeployError(f"release tree contains a symlink: {relative}")
            if stat.S_ISDIR(info.st_mode):
                pass
            elif stat.S_ISREG(info.st_mode):
                total += info.st_size
                if total > MAX_EXTRACTED_BYTES:
                    raise DeployError(f"release tree exceeds {MAX_EXTRACTED_BYTES} bytes")
            else:
                raise DeployError(f"release tree contains a special file: {relative}")
            if normalize_member_path(relative) is None:  # pragma: no cover - defensive
                raise DeployError(f"invalid path in release tree: {relative}")
            check_publishable(relative)
    return total


def read_release_sha(release_dir: str) -> str:
    """Read and validate <release>/release.json, returning its sha."""
    manifest = os.path.join(release_dir, "release.json")
    if os.path.islink(manifest) or not os.path.isfile(manifest):
        raise DeployError("release has no release.json")
    size = os.path.getsize(manifest)
    if size == 0 or size > MAX_RELEASE_JSON_BYTES:
        raise DeployError(f"release.json has an invalid size ({size} bytes)")
    with open(manifest, "rb") as handle:
        raw = handle.read(MAX_RELEASE_JSON_BYTES + 1)
    try:
        payload = json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise DeployError(f"release.json is not valid UTF-8 JSON: {exc}") from exc
    if not isinstance(payload, dict):
        raise DeployError("release.json must contain a JSON object")
    sha = payload.get("sha")
    if not isinstance(sha, str) or not SHA_RE.match(sha):
        raise DeployError("release.json is missing a valid 40-hex 'sha' field")
    return sha


def verify_release_dir(release_dir: str, expected_sha: str) -> None:
    """Confirm a directory is a complete, publishable release for expected_sha."""
    if os.path.islink(release_dir) or not os.path.isdir(release_dir):
        raise DeployError(f"{release_dir} is not a real release directory")

    index = os.path.join(release_dir, "index.html")
    if os.path.islink(index) or not os.path.isfile(index):
        raise DeployError("release is missing index.html")
    index_size = os.path.getsize(index)
    if index_size == 0 or index_size > MAX_INDEX_BYTES:
        raise DeployError(f"index.html has an invalid size ({index_size} bytes)")

    sha = read_release_sha(release_dir)
    if sha != expected_sha:
        raise DeployError(
            f"release.json sha {sha} does not match the requested release {expected_sha}"
        )
    _walk_release(release_dir)


# ---------------------------------------------------------------------------
# Live health check (local nginx over TLS, certificate verified)
# ---------------------------------------------------------------------------


def run_healthcheck(curl_command: list[str]) -> str | None:
    """Fetch the live release.json. Returns the body, or None on failure."""
    try:
        completed = subprocess.run(
            curl_command,
            capture_output=True,
            timeout=HEALTHCHECK_PROCESS_TIMEOUT,
            check=False,
        )
    except (OSError, subprocess.SubprocessError) as exc:
        fail(f"health check could not run curl: {exc}")
        return None
    if completed.returncode != 0:
        stderr = completed.stderr.decode("utf-8", "replace").strip()
        fail(f"health check curl exited {completed.returncode}: {stderr}")
        return None
    return completed.stdout.decode("utf-8", "replace")


def healthcheck_command() -> list[str]:
    """curl against the local nginx with full TLS verification.

    --resolve pins the name to the loopback interface, --proto =https and
    --max-redirs 0 forbid any downgrade or redirect, and the certificate is
    validated against the system trust store (certificate checks are never
    disabled).
    """
    return [
        "curl",
        "--noproxy",
        "*",
        "--resolve",
        f"{HEALTHCHECK_HOST}:443:127.0.0.1",
        "--proto",
        "=https",
        "--tlsv1.2",
        "--max-redirs",
        "0",
        "--silent",
        "--show-error",
        "--fail",
        "--max-time",
        HEALTHCHECK_CURL_TIMEOUT,
        HEALTHCHECK_URL,
    ]


def verify_live_release(expected_sha: str) -> None:
    """Require the served release.json to match expected_sha."""
    body = run_healthcheck(healthcheck_command())
    if body is None:
        raise DeployError("live health check failed; release.json is unreachable")
    try:
        payload = json.loads(body)
    except json.JSONDecodeError as exc:
        raise DeployError(f"live release.json is not valid JSON: {exc}") from exc
    if not isinstance(payload, dict):
        raise DeployError("live release.json is not a JSON object")
    live_sha = payload.get("sha")
    if live_sha != expected_sha:
        raise DeployError(
            f"live site serves sha {live_sha!r}, expected {expected_sha!r}"
        )
    log(f"health check ok: https://{HEALTHCHECK_HOST}/release.json -> {live_sha}")


# ---------------------------------------------------------------------------
# Commands
# ---------------------------------------------------------------------------


def remove_tree(path: str) -> None:
    """Delete a directory we created ourselves (never follows symlinks)."""
    if os.path.islink(path) or not os.path.isdir(path):
        if os.path.lexists(path):
            os.unlink(path)
        return
    shutil.rmtree(path)


def deploy_release(sha: str, stream) -> None:
    """deploy <sha>: unpack, validate, publish, switch, verify."""
    ensure_releases_dir()
    if read_link(CURRENT_LINK) == sha:
        log(f"release {sha} is already current; re-verifying and refreshing it")

    staging = tempfile.mkdtemp(prefix="staging-", dir=ROOT)
    os.chmod(staging, 0o755)
    archive_path = os.path.join(staging, ".archive.tar.gz")
    handover_done = False
    try:
        compressed = spool_archive(stream, archive_path)
        log(f"received {compressed} compressed byte(s) for {sha}")
        extract_archive(archive_path, staging, sha)
        os.unlink(archive_path)
        verify_release_dir(staging, sha)

        target = root_path(RELEASES_DIR, sha)
        if os.path.lexists(target):
            # A previous attempt already produced this release. Re-use it only
            # after re-validating it; never overwrite or delete it.
            verify_release_dir(target, sha)
            log(f"release directory {target} already exists and is valid; reusing it")
        else:
            os.rename(staging, target)
            handover_done = True
            fsync_directory(root_path(RELEASES_DIR))
            log(f"published release tree {target}")

        previous_sha = read_link(PREVIOUS_LINK)
        current_sha = read_link(CURRENT_LINK)

        switch_link(CURRENT_LINK, sha)
        try:
            verify_live_release(sha)
        except Exception:
            restore_link(CURRENT_LINK, current_sha)
            raise

        if current_sha and current_sha != sha:
            try:
                switch_link(PREVIOUS_LINK, current_sha)
            except Exception:
                restore_link(PREVIOUS_LINK, previous_sha)
                restore_link(CURRENT_LINK, current_sha)
                raise
            log(f"previous -> {current_sha}")

        log(f"deployed {sha}")
    finally:
        if not handover_done and os.path.isdir(staging):
            remove_tree(staging)


def rollback_release(sha: str) -> None:
    """rollback <sha>: only when <sha> is current; switch back to previous."""
    ensure_releases_dir()
    current_sha = read_link(CURRENT_LINK)
    if current_sha is None:
        raise DeployError("no current release is recorded; nothing to roll back")
    if current_sha != sha:
        raise DeployError(
            f"refusing rollback: current release is {current_sha}, not {sha}"
        )
    previous_sha = read_link(PREVIOUS_LINK)
    if previous_sha is None:
        raise DeployError("no previous release is recorded; nothing to roll back")

    target = root_path(RELEASES_DIR, previous_sha)
    verify_release_dir(target, previous_sha)

    switch_link(CURRENT_LINK, previous_sha)
    try:
        verify_live_release(previous_sha)
    except Exception:
        restore_link(CURRENT_LINK, current_sha)
        raise

    # Keep the rollback reversible: the release we just left becomes previous.
    try:
        switch_link(PREVIOUS_LINK, current_sha)
    except Exception:
        restore_link(PREVIOUS_LINK, previous_sha)
        restore_link(CURRENT_LINK, current_sha)
        raise

    log(f"rolled back {current_sha} -> {previous_sha}")


def main(argv: list[str] | None = None) -> int:
    os.umask(0o022)
    lock_fd: int | None = None
    try:
        command, sha = parse_command(os.environ.get("SSH_ORIGINAL_COMMAND"))
        assert_not_root()
        if not os.path.isdir(ROOT) or os.path.islink(ROOT):
            raise DeployError(
                f"{ROOT} must be a real directory owned by the deploy user "
                "(run the server setup steps from README first)"
            )
        lock_fd = acquire_lock()
        preflight()
        if command == "deploy":
            deploy_release(sha, sys.stdin.buffer)
        else:
            rollback_release(sha)
        log(f"{command} {sha} completed")
        return 0
    except DeployError as exc:
        fail(str(exc))
        return 1
    except Exception as exc:  # pragma: no cover - defensive catch-all
        fail(f"unexpected failure: {type(exc).__name__}: {exc}")
        return 1
    finally:
        release_lock(lock_fd)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
