#!/usr/bin/env python3
"""Security and rollback tests for deploy/doutrace-deploy.py.

Run from the repository root:

    python -m unittest discover -s tests -v

The receiver itself runs only on the Ubuntu server as a forced command, so
these tests drive it directly from the development host: the tar intake and
release validation run against real temporary directories, while the two
symlink bookkeeping calls ("current"/"previous") are swapped for an in-memory
stand-in so the deploy -> rollback state machine is testable on any platform.
A separate test exercises the real symlink implementation when the host
allows it (skipped on Windows without developer mode).
"""

from __future__ import annotations

import importlib.util
import io
import json
import os
import shutil
import stat
import subprocess
import sys
import tarfile
import tempfile
import unittest
from unittest import mock

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RECEIVER = os.path.join(REPO_ROOT, "deploy", "doutrace-deploy.py")
WORKFLOW = os.path.join(REPO_ROOT, ".github", "workflows", "deploy-tencent.yml")


def load_receiver():
    spec = importlib.util.spec_from_file_location("doutrace_deploy", RECEIVER)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


dd = load_receiver()

SHA_A = "a" * 40
SHA_B = "b" * 40
SHA_C = "c" * 40


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def build_tar_gz(entries: list[dict]) -> bytes:
    """Build a gzip tar archive from explicit entries (no filesystem access)."""
    buffer = io.BytesIO()
    with tarfile.open(fileobj=buffer, mode="w:gz") as archive:
        for entry in entries:
            info = tarfile.TarInfo(entry["name"])
            kind = entry.get("kind", "file")
            data = entry.get("data", b"")
            if kind == "file":
                info.type = tarfile.REGTYPE
                info.size = len(data)
                info.mode = 0o644
                archive.addfile(info, io.BytesIO(data))
            elif kind == "dir":
                info.type = tarfile.DIRTYPE
                info.mode = 0o755
                archive.addfile(info)
            elif kind == "sym":
                info.type = tarfile.SYMTYPE
                info.linkname = entry["linkname"]
                archive.addfile(info)
            elif kind == "lnk":
                info.type = tarfile.LNKTYPE
                info.linkname = entry["linkname"]
                archive.addfile(info)
            elif kind == "chr":
                info.type = tarfile.CHRTYPE
                archive.addfile(info)
            elif kind == "fifo":
                info.type = tarfile.FIFOTYPE
                archive.addfile(info)
            else:  # pragma: no cover - test helper guard
                raise AssertionError(f"unknown entry kind {kind!r}")
    return buffer.getvalue()


def release_entries(sha: str, *, prefix: str = "./", extra: list[dict] | None = None) -> list[dict]:
    """A minimal archive shaped like `tar -C dist -czf release.tar.gz .`."""
    entries = [
        {"name": f"{prefix}index.html", "data": b"<!doctype html><title>DouTrace</title>"},
        {
            "name": f"{prefix}release.json",
            "data": json.dumps({"sha": sha, "ref": "refs/heads/main"}).encode(),
        },
        {"name": f"{prefix}assets", "kind": "dir"},
        {"name": f"{prefix}assets/app.js", "data": b"console.log('douttrace')"},
        {"name": f"{prefix}fonts", "kind": "dir"},
        {"name": f"{prefix}fonts/round.woff2", "data": b"wOF2"},
        {"name": f"{prefix}icons/burger.svg", "data": b"<svg/>"},
        {"name": f"{prefix}OFL-Sketchpop.txt", "data": b"SIL OFL 1.1"},
        {"name": f"{prefix}_headers", "data": b"/*\n  X-Frame-Options: SAMEORIGIN\n"},
    ]
    if prefix:
        entries.insert(0, {"name": prefix, "kind": "dir"})
    return entries + (extra or [])


def release_archive(sha: str, **kwargs) -> bytes:
    return build_tar_gz(release_entries(sha, **kwargs))


class FakeLinks:
    """In-memory stand-in for the current/previous symlink pair."""

    def __init__(self) -> None:
        self.links: dict[str, str] = {}
        self.switch_calls: list[tuple[str, str]] = []

    def read(self, name: str) -> str | None:
        return self.links.get(name)

    def switch(self, name: str, sha: str) -> None:
        self.switch_calls.append((name, sha))
        self.links[name] = sha

    def drop(self, name: str) -> None:
        self.links.pop(name, None)


def write_archive(directory: str, payload: bytes, name: str = "release.tar.gz") -> str:
    path = os.path.join(directory, name)
    with open(path, "wb") as handle:
        handle.write(payload)
    return path


def can_create_symlinks() -> bool:
    probe_dir = tempfile.mkdtemp(prefix="ddlink-")
    try:
        os.symlink("target", os.path.join(probe_dir, "link"))
        return True
    except (OSError, NotImplementedError, AttributeError):
        return False
    finally:
        shutil.rmtree(probe_dir, ignore_errors=True)


# ---------------------------------------------------------------------------
# Archive intake
# ---------------------------------------------------------------------------


class ArchiveSafetyTests(unittest.TestCase):
    def setUp(self) -> None:
        self.workdir = tempfile.mkdtemp(prefix="ddtest-")
        self.addCleanup(shutil.rmtree, self.workdir, True)

    def extract(self, payload: bytes, sha: str = SHA_A) -> str:
        staging = os.path.join(self.workdir, "staging")
        if os.path.exists(staging):
            shutil.rmtree(staging)
        os.mkdir(staging)
        archive = write_archive(self.workdir, payload)
        dd.extract_archive(archive, staging, sha)
        return staging

    def assertRejected(self, payload: bytes, message: str, sha: str = SHA_A) -> None:
        with self.assertRaises(dd.DeployError) as ctx:
            self.extract(payload, sha)
        self.assertIn(message, str(ctx.exception))

    def test_valid_archive_is_unpacked_with_fixed_modes(self) -> None:
        staging = self.extract(release_archive(SHA_A))
        index = os.path.join(staging, "index.html")
        self.assertTrue(os.path.isfile(index))
        with open(os.path.join(staging, "release.json"), "rb") as handle:
            self.assertEqual(json.loads(handle.read())["sha"], SHA_A)
        self.assertTrue(os.path.isfile(os.path.join(staging, "assets", "app.js")))
        self.assertTrue(os.path.isfile(os.path.join(staging, "fonts", "round.woff2")))
        self.assertFalse(os.path.exists(os.path.join(staging, ".archive.tar.gz")))
        if os.name == "posix":
            self.assertEqual(stat.S_IMODE(os.stat(index).st_mode), 0o644)
            self.assertEqual(stat.S_IMODE(os.stat(os.path.join(staging, "assets")).st_mode), 0o755)

    def test_archive_without_dot_prefix_is_accepted(self) -> None:
        staging = self.extract(release_archive(SHA_A, prefix=""))
        self.assertTrue(os.path.isfile(os.path.join(staging, "index.html")))

    def test_parent_traversal_is_rejected(self) -> None:
        for name in ("../evil.txt", "assets/../../evil.txt", "./../evil.txt", "a/./../../evil"):
            with self.subTest(name=name):
                payload = build_tar_gz([{"name": name, "data": b"pwned"}])
                self.assertRejected(payload, "escapes the release root")
                self.assertFalse(os.path.exists(os.path.join(self.workdir, "evil.txt")))

    def test_absolute_path_is_not_extracted_outside_staging(self) -> None:
        payload = build_tar_gz([{"name": "/tmp/evil.txt", "data": b"pwned"}])
        staging = self.extract(payload)
        self.assertFalse(os.path.exists("/tmp/evil.txt"))
        self.assertTrue(os.path.isfile(os.path.join(staging, "tmp", "evil.txt")))

    def test_symlink_member_is_rejected(self) -> None:
        payload = build_tar_gz(
            [
                {"name": "./index.html", "data": b"<html/>"},
                {"name": "./passwd", "kind": "sym", "linkname": "/etc/passwd"},
            ]
        )
        self.assertRejected(payload, "links are not allowed")

    def test_hardlink_member_is_rejected(self) -> None:
        payload = build_tar_gz(
            [
                {"name": "./index.html", "data": b"<html/>"},
                {"name": "./hard", "kind": "lnk", "linkname": "./index.html"},
            ]
        )
        self.assertRejected(payload, "links are not allowed")

    def test_device_and_fifo_members_are_rejected(self) -> None:
        for kind in ("chr", "fifo"):
            with self.subTest(kind=kind):
                payload = build_tar_gz([{"name": "./weird", "kind": kind}])
                self.assertRejected(payload, "unsupported member type")

    def test_hidden_files_and_directories_are_rejected(self) -> None:
        for name in (".env", "./.env", ".git/config", "./assets/.hidden.js", ".npmrc"):
            with self.subTest(name=name):
                payload = release_archive(SHA_A, extra=[{"name": name, "data": b"secret"}])
                self.assertRejected(payload, "hidden files are not published")

    def test_secrets_and_installers_are_rejected(self) -> None:
        blocked = [
            "server.pem",
            "private.key",
            "config.env",
            "app.js.map",
            "setup.exe",
            "installer.msi",
            "DouTrace.dmg",
            "app.apk",
            "app.ipa",
            "site.zip",
            "site.7z",
            "site.tar.gz",
            "id_rsa",
            "authorized_keys",
            "bundle.jar",
            "build.ps1",
        ]
        for name in blocked:
            with self.subTest(name=name):
                payload = release_archive(SHA_A, extra=[{"name": f"./{name}", "data": b"x"}])
                self.assertRaises(dd.DeployError, self.extract, payload)

    def test_fonts_and_images_stay_allowed(self) -> None:
        staging = self.extract(
            release_archive(
                SHA_A,
                extra=[
                    {"name": "./fonts/DouTraceRound-Regular-subset.woff2", "data": b"wOF2"},
                    {"name": "./img/hero.webp", "data": b"RIFF"},
                    {"name": "./img/logo.png", "data": b"\x89PNG"},
                    {"name": "./favicon.svg", "data": b"<svg/>"},
                ],
            )
        )
        self.assertTrue(os.path.isfile(os.path.join(staging, "img", "hero.webp")))

    def test_duplicate_entries_are_rejected(self) -> None:
        payload = build_tar_gz(
            [
                {"name": "./index.html", "data": b"one"},
                {"name": "index.html", "data": b"two"},
            ]
        )
        self.assertRejected(payload, "duplicate entry")

    def test_file_and_directory_collision_is_rejected(self) -> None:
        payload = build_tar_gz(
            [
                {"name": "./assets", "data": b"i am a file"},
                {"name": "./assets/app.js", "data": b"nested"},
            ]
        )
        self.assertRejected(payload, "mixes a file and a directory")

    def test_member_count_limit_is_enforced(self) -> None:
        entries = [{"name": f"./f{i}.txt", "data": b"x"} for i in range(6)]
        with mock.patch.object(dd, "MAX_MEMBERS", 3):
            self.assertRejected(build_tar_gz(entries), "more than 3 members")

    def test_extracted_size_limit_is_enforced(self) -> None:
        payload = build_tar_gz([{"name": "./big.bin", "data": b"0" * 4096}])
        with mock.patch.object(dd, "MAX_EXTRACTED_BYTES", 2048):
            self.assertRejected(payload, "extracted limit")

    def test_cumulative_extracted_size_limit_is_enforced(self) -> None:
        payload = build_tar_gz(
            [
                {"name": "./a.bin", "data": b"0" * 1500},
                {"name": "./b.bin", "data": b"0" * 1500},
            ]
        )
        with mock.patch.object(dd, "MAX_EXTRACTED_BYTES", 2048):
            self.assertRejected(payload, "extracted limit")

    def test_member_with_backslash_or_control_char_is_rejected(self) -> None:
        for name in ("./assets\\app.js", "./bad\x07name.js"):
            with self.subTest(name=name):
                payload = build_tar_gz([{"name": name, "data": b"x"}])
                self.assertRaises(dd.DeployError, self.extract, payload)

    def test_non_gzip_payload_is_rejected(self) -> None:
        self.assertRejected(b"this is not a tar.gz archive", "not a readable gzip tar")

    def test_truncated_gzip_payload_is_rejected(self) -> None:
        payload = release_archive(SHA_A)
        self.assertRejected(payload[: len(payload) // 2], "archive")


class CompressedIntakeTests(unittest.TestCase):
    def setUp(self) -> None:
        self.workdir = tempfile.mkdtemp(prefix="ddintake-")
        self.addCleanup(shutil.rmtree, self.workdir, True)

    def test_spool_copies_stdin_to_disk(self) -> None:
        destination = os.path.join(self.workdir, "in.tar.gz")
        payload = b"x" * 1000
        total = dd.spool_archive(io.BytesIO(payload), destination)
        self.assertEqual(total, len(payload))
        with open(destination, "rb") as handle:
            self.assertEqual(handle.read(), payload)

    def test_spool_rejects_oversized_stream(self) -> None:
        destination = os.path.join(self.workdir, "in.tar.gz")
        with mock.patch.object(dd, "MAX_COMPRESSED_BYTES", 256):
            with self.assertRaises(dd.DeployError) as ctx:
                dd.spool_archive(io.BytesIO(b"y" * 512), destination)
        self.assertIn("compressed limit", str(ctx.exception))

    def test_spool_rejects_empty_stream(self) -> None:
        destination = os.path.join(self.workdir, "in.tar.gz")
        with self.assertRaises(dd.DeployError):
            dd.spool_archive(io.BytesIO(b""), destination)


# ---------------------------------------------------------------------------
# Release validation
# ---------------------------------------------------------------------------


class ReleaseValidationTests(unittest.TestCase):
    def setUp(self) -> None:
        self.workdir = tempfile.mkdtemp(prefix="ddvalid-")
        self.addCleanup(shutil.rmtree, self.workdir, True)
        self.staging = os.path.join(self.workdir, "staging")
        os.mkdir(self.staging)
        dd.extract_archive(write_archive(self.workdir, release_archive(SHA_A)), self.staging, SHA_A)

    def test_complete_release_validates(self) -> None:
        dd.verify_release_dir(self.staging, SHA_A)

    def test_sha_mismatch_is_rejected(self) -> None:
        with self.assertRaises(dd.DeployError) as ctx:
            dd.verify_release_dir(self.staging, SHA_B)
        self.assertIn("does not match the requested release", str(ctx.exception))

    def test_missing_index_is_rejected(self) -> None:
        os.unlink(os.path.join(self.staging, "index.html"))
        with self.assertRaises(dd.DeployError) as ctx:
            dd.verify_release_dir(self.staging, SHA_A)
        self.assertIn("missing index.html", str(ctx.exception))

    def test_empty_index_is_rejected(self) -> None:
        with open(os.path.join(self.staging, "index.html"), "wb"):
            pass
        with self.assertRaises(dd.DeployError) as ctx:
            dd.verify_release_dir(self.staging, SHA_A)
        self.assertIn("invalid size", str(ctx.exception))

    def test_missing_release_json_is_rejected(self) -> None:
        os.unlink(os.path.join(self.staging, "release.json"))
        with self.assertRaises(dd.DeployError) as ctx:
            dd.verify_release_dir(self.staging, SHA_A)
        self.assertIn("no release.json", str(ctx.exception))

    def test_invalid_release_json_shapes_are_rejected(self) -> None:
        cases = {
            "not json": b"{oops",
            "not an object": b'["sha"]',
            "missing sha": b'{"ref": "refs/heads/main"}',
            "short sha": b'{"sha": "abc"}',
            "uppercase sha": json.dumps({"sha": SHA_A.upper()}).encode(),
        }
        for label, payload in cases.items():
            with self.subTest(case=label):
                with open(os.path.join(self.staging, "release.json"), "wb") as handle:
                    handle.write(payload)
                self.assertRaises(dd.DeployError, dd.verify_release_dir, self.staging, SHA_A)

    def test_blocked_file_left_in_tree_is_rejected(self) -> None:
        with open(os.path.join(self.staging, "leak.pem"), "wb") as handle:
            handle.write(b"-----BEGIN PRIVATE KEY-----")
        with self.assertRaises(dd.DeployError) as ctx:
            dd.verify_release_dir(self.staging, SHA_A)
        self.assertIn("refusing to publish", str(ctx.exception))

    def test_symlink_left_in_tree_is_rejected(self) -> None:
        if not can_create_symlinks():
            self.skipTest("host cannot create symlinks")
        os.symlink("/etc/passwd", os.path.join(self.staging, "leak.txt"))
        with self.assertRaises(dd.DeployError) as ctx:
            dd.verify_release_dir(self.staging, SHA_A)
        self.assertIn("symlink", str(ctx.exception))

    def test_oversized_index_is_rejected(self) -> None:
        with mock.patch.object(dd, "MAX_INDEX_BYTES", 8):
            with self.assertRaises(dd.DeployError) as ctx:
                dd.verify_release_dir(self.staging, SHA_A)
        self.assertIn("index.html", str(ctx.exception))


# ---------------------------------------------------------------------------
# Forced-command protocol
# ---------------------------------------------------------------------------


class ProtocolTests(unittest.TestCase):
    def test_accepts_deploy_and_rollback(self) -> None:
        self.assertEqual(dd.parse_command(f"deploy {SHA_A}"), ("deploy", SHA_A))
        self.assertEqual(dd.parse_command(f"rollback {SHA_A}"), ("rollback", SHA_A))
        self.assertEqual(dd.parse_command(f"  deploy\t{SHA_A}  "), ("deploy", SHA_A))

    def test_rejects_anything_else(self) -> None:
        rejected = [
            None,
            "",
            "   ",
            "deploy",
            f"deploy {SHA_A} extra",
            f"deploy {SHA_A} && rm -rf /",
            f"echo deploy {SHA_A}",
            f"deploy {SHA_A[:-1]}",
            f"deploy {SHA_A}0",
            f"deploy {SHA_A.upper()}",
            "deploy " + "g" * 40,
            f"DELETE {SHA_A}",
            f"rollback {SHA_A}/../{SHA_B}",
            f"deploy {SHA_A}/../../etc",
            "bash",
            "ls -la",
        ]
        for command in rejected:
            with self.subTest(command=command):
                with self.assertRaises(dd.DeployError):
                    dd.parse_command(command)

    def test_main_exits_nonzero_on_rejected_command(self) -> None:
        with mock.patch.dict(os.environ, {"SSH_ORIGINAL_COMMAND": "rm -rf /"}, clear=False):
            self.assertEqual(dd.main([]), 1)

    def test_main_exits_nonzero_without_command(self) -> None:
        with mock.patch.dict(os.environ, {}, clear=True):
            self.assertEqual(dd.main([]), 1)

    def test_receiver_never_uses_a_shell_or_privilege_escalation(self) -> None:
        with open(RECEIVER, "r", encoding="utf-8") as handle:
            source = handle.read()
        for forbidden in ("shell=True", "sudo", "ssh-keyscan", "--insecure", "os.system", "os.popen"):
            with self.subTest(forbidden=forbidden):
                self.assertNotIn(forbidden, source)


# ---------------------------------------------------------------------------
# Live health check
# ---------------------------------------------------------------------------


class HealthcheckTests(unittest.TestCase):
    def test_curl_command_is_hardened(self) -> None:
        command = dd.healthcheck_command()
        self.assertEqual(command[0], "curl")
        self.assertIn("--noproxy", command)
        self.assertEqual(command[command.index("--noproxy") + 1], "*")
        self.assertEqual(command[command.index("--resolve") + 1], "doutrace.top:443:127.0.0.1")
        self.assertEqual(command[command.index("--proto") + 1], "=https")
        self.assertEqual(command[command.index("--max-redirs") + 1], "0")
        self.assertIn("--fail", command)
        self.assertEqual(command[-1], "https://doutrace.top/release.json")
        for forbidden in ("-k", "--insecure", "--tlsv1.0", "--ciphers", "http://"):
            self.assertNotIn(forbidden, command)

    def test_matching_live_sha_passes(self) -> None:
        with mock.patch.object(dd, "run_healthcheck", return_value=json.dumps({"sha": SHA_A})):
            dd.verify_live_release(SHA_A)

    def test_mismatched_live_sha_fails(self) -> None:
        with mock.patch.object(dd, "run_healthcheck", return_value=json.dumps({"sha": SHA_B})):
            with self.assertRaises(dd.DeployError) as ctx:
                dd.verify_live_release(SHA_A)
        self.assertIn("live site serves sha", str(ctx.exception))

    def test_unreachable_site_fails(self) -> None:
        with mock.patch.object(dd, "run_healthcheck", return_value=None):
            with self.assertRaises(dd.DeployError) as ctx:
                dd.verify_live_release(SHA_A)
        self.assertIn("health check failed", str(ctx.exception))

    def test_unparsable_live_body_fails(self) -> None:
        with mock.patch.object(dd, "run_healthcheck", return_value="<html>502</html>"):
            self.assertRaises(dd.DeployError, dd.verify_live_release, SHA_A)


# ---------------------------------------------------------------------------
# Deploy / rollback state machine
# ---------------------------------------------------------------------------


class DeployFlowTests(unittest.TestCase):
    def setUp(self) -> None:
        self.root = tempfile.mkdtemp(prefix="ddflow-")
        self.addCleanup(shutil.rmtree, self.root, True)
        self.links = FakeLinks()
        self.health_calls: list[str] = []
        self.health_failure: str | None = None

        def fake_health(sha: str) -> None:
            self.health_calls.append(sha)
            if self.health_failure:
                raise dd.DeployError(self.health_failure)

        patches = [
            mock.patch.object(dd, "ROOT", self.root),
            mock.patch.object(dd, "read_link", self.links.read),
            mock.patch.object(dd, "switch_link", self.links.switch),
            mock.patch.object(dd, "drop_link", self.links.drop),
            mock.patch.object(dd, "verify_live_release", fake_health),
            mock.patch.object(
                dd.os, "geteuid", create=True, new=lambda: os.stat(self.root).st_uid
            ),
        ]
        for patcher in patches:
            patcher.start()
            self.addCleanup(patcher.stop)

    # helpers ---------------------------------------------------------------

    def deploy(self, sha: str) -> None:
        dd.deploy_release(sha, io.BytesIO(release_archive(sha)))

    def releases(self) -> list[str]:
        return sorted(os.listdir(os.path.join(self.root, "releases")))

    def staging_leftovers(self) -> list[str]:
        return [name for name in os.listdir(self.root) if name.startswith("staging-")]

    # tests -----------------------------------------------------------------

    def test_first_deploy_publishes_and_sets_current(self) -> None:
        self.deploy(SHA_A)
        self.assertEqual(self.links.links["current"], SHA_A)
        self.assertNotIn("previous", self.links.links)
        self.assertEqual(self.releases(), [SHA_A])
        self.assertTrue(os.path.isfile(os.path.join(self.root, "releases", SHA_A, "index.html")))
        self.assertEqual(self.health_calls, [SHA_A])
        self.assertEqual(self.staging_leftovers(), [])

    def test_second_deploy_records_previous_and_rollback_flips_back(self) -> None:
        self.deploy(SHA_A)
        self.deploy(SHA_B)
        self.assertEqual(self.links.links["current"], SHA_B)
        self.assertEqual(self.links.links["previous"], SHA_A)

        dd.rollback_release(SHA_B)
        self.assertEqual(self.links.links["current"], SHA_A)
        self.assertEqual(self.links.links["previous"], SHA_B)
        self.assertEqual(self.health_calls, [SHA_A, SHA_B, SHA_A])
        # releases are never pruned automatically
        self.assertEqual(self.releases(), [SHA_A, SHA_B])

    def test_failed_health_check_restores_previous_current(self) -> None:
        self.deploy(SHA_A)
        self.health_failure = "live release.json unreachable"
        with self.assertRaises(dd.DeployError):
            self.deploy(SHA_B)
        self.assertEqual(self.links.links["current"], SHA_A)
        self.assertNotIn("previous", self.links.links)
        # the failed release stays on disk for inspection, never auto-deleted
        self.assertEqual(self.releases(), [SHA_A, SHA_B])
        self.assertEqual(self.staging_leftovers(), [])

    def test_failed_first_deploy_leaves_no_current(self) -> None:
        self.health_failure = "live release.json unreachable"
        with self.assertRaises(dd.DeployError):
            self.deploy(SHA_A)
        self.assertNotIn("current", self.links.links)
        self.assertEqual(self.staging_leftovers(), [])

    def test_failed_rollback_keeps_current(self) -> None:
        self.deploy(SHA_A)
        self.deploy(SHA_B)
        self.health_failure = "nginx serves stale release"
        with self.assertRaises(dd.DeployError):
            dd.rollback_release(SHA_B)
        self.assertEqual(self.links.links["current"], SHA_B)
        self.assertEqual(self.links.links["previous"], SHA_A)

    def test_rollback_requires_the_sha_to_be_current(self) -> None:
        self.deploy(SHA_A)
        self.deploy(SHA_B)
        with self.assertRaises(dd.DeployError) as ctx:
            dd.rollback_release(SHA_A)
        self.assertIn("refusing rollback", str(ctx.exception))
        self.assertEqual(self.links.links["current"], SHA_B)

    def test_rollback_without_previous_is_refused(self) -> None:
        self.deploy(SHA_A)
        with self.assertRaises(dd.DeployError) as ctx:
            dd.rollback_release(SHA_A)
        self.assertIn("no previous release", str(ctx.exception))
        self.assertEqual(self.links.links["current"], SHA_A)

    def test_rollback_rejects_unknown_release(self) -> None:
        self.links.links["current"] = SHA_A
        self.links.links["previous"] = SHA_B  # never published
        with self.assertRaises(dd.DeployError):
            dd.rollback_release(SHA_A)

    def test_redeploying_the_same_sha_is_idempotent(self) -> None:
        self.deploy(SHA_A)
        self.deploy(SHA_A)
        self.assertEqual(self.links.links["current"], SHA_A)
        self.assertNotIn("previous", self.links.links)
        self.assertEqual(self.releases(), [SHA_A])
        self.assertEqual(self.health_calls, [SHA_A, SHA_A])

    def test_redeploy_after_rollback_reuses_valid_release_dir(self) -> None:
        self.deploy(SHA_A)
        self.deploy(SHA_B)
        dd.rollback_release(SHA_B)
        self.deploy(SHA_B)
        self.assertEqual(self.links.links["current"], SHA_B)
        self.assertEqual(self.links.links["previous"], SHA_A)
        self.assertEqual(self.releases(), [SHA_A, SHA_B])

    def test_manifest_sha_must_match_requested_sha(self) -> None:
        with self.assertRaises(dd.DeployError) as ctx:
            dd.deploy_release(SHA_B, io.BytesIO(release_archive(SHA_A)))
        self.assertIn("does not match the requested release", str(ctx.exception))
        self.assertNotIn("current", self.links.links)
        self.assertEqual(self.releases(), [])
        self.assertEqual(self.staging_leftovers(), [])

    def test_bad_archive_never_touches_current(self) -> None:
        self.deploy(SHA_A)
        payload = release_archive(SHA_B, extra=[{"name": "./evil.exe", "data": b"MZ"}])
        with self.assertRaises(dd.DeployError):
            dd.deploy_release(SHA_B, io.BytesIO(payload))
        self.assertEqual(self.links.links["current"], SHA_A)
        self.assertEqual(self.releases(), [SHA_A])
        self.assertEqual(self.staging_leftovers(), [])

    def test_oversized_upload_is_rejected_before_extraction(self) -> None:
        payload = release_archive(SHA_A)
        with mock.patch.object(dd, "MAX_COMPRESSED_BYTES", 128):
            with self.assertRaises(dd.DeployError) as ctx:
                dd.deploy_release(SHA_A, io.BytesIO(payload))
        self.assertIn("compressed limit", str(ctx.exception))
        self.assertEqual(self.releases(), [])
        self.assertEqual(self.staging_leftovers(), [])

    def test_corrupted_existing_release_dir_is_not_overwritten(self) -> None:
        self.deploy(SHA_A)
        os.unlink(os.path.join(self.root, "releases", SHA_A, "release.json"))
        with self.assertRaises(dd.DeployError):
            self.deploy(SHA_A)
        self.assertEqual(self.links.links["current"], SHA_A)
        self.assertEqual(self.releases(), [SHA_A])


class RealLinkTests(unittest.TestCase):
    """Exercise the real symlink implementation on hosts that support it."""

    def setUp(self) -> None:
        if not can_create_symlinks():
            self.skipTest("host cannot create symlinks (Windows without developer mode)")
        self.root = tempfile.mkdtemp(prefix="ddreal-")
        self.addCleanup(shutil.rmtree, self.root, True)
        self.patches = [
            mock.patch.object(dd, "ROOT", self.root),
            mock.patch.object(dd, "verify_live_release", lambda sha: None),
            mock.patch.object(
                dd.os, "geteuid", create=True, new=lambda: os.stat(self.root).st_uid
            ),
        ]
        for patcher in self.patches:
            patcher.start()
            self.addCleanup(patcher.stop)

    def test_symlinks_are_relative_and_atomic(self) -> None:
        dd.deploy_release(SHA_A, io.BytesIO(release_archive(SHA_A)))
        current = os.path.join(self.root, "current")
        self.assertTrue(os.path.islink(current))
        self.assertEqual(os.readlink(current), f"releases/{SHA_A}")
        self.assertEqual(
            os.path.realpath(current), os.path.join(os.path.realpath(self.root), "releases", SHA_A)
        )

        dd.deploy_release(SHA_B, io.BytesIO(release_archive(SHA_B)))
        self.assertEqual(os.readlink(current), f"releases/{SHA_B}")
        self.assertEqual(os.readlink(os.path.join(self.root, "previous")), f"releases/{SHA_A}")

        dd.rollback_release(SHA_B)
        self.assertEqual(os.readlink(current), f"releases/{SHA_A}")
        self.assertEqual(os.readlink(os.path.join(self.root, "previous")), f"releases/{SHA_B}")
        leftovers = [n for n in os.listdir(self.root) if n.startswith(".")]
        self.assertEqual(leftovers, [])

    def test_malformed_current_link_is_refused(self) -> None:
        os.symlink("/etc", os.path.join(self.root, "current"))
        with self.assertRaises(dd.DeployError) as ctx:
            dd.read_link("current")
        self.assertIn("outside releases/", str(ctx.exception))

    def test_non_symlink_current_is_refused(self) -> None:
        os.mkdir(os.path.join(self.root, "current"))
        with self.assertRaises(dd.DeployError) as ctx:
            dd.read_link("current")
        self.assertIn("not a symlink", str(ctx.exception))


# ---------------------------------------------------------------------------
# Workflow contract (static checks on the deployment pipeline)
# ---------------------------------------------------------------------------


class WorkflowContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        with open(WORKFLOW, "r", encoding="utf-8") as handle:
            cls.workflow = handle.read()

    def test_triggers_on_main_push_and_manual_only(self) -> None:
        self.assertIn("push:", self.workflow)
        self.assertIn("- main", self.workflow)
        self.assertIn("workflow_dispatch:", self.workflow)

    def test_manual_runs_off_main_fail(self) -> None:
        self.assertIn("refs/heads/main", self.workflow)
        self.assertIn("GITHUB_REF", self.workflow)

    def test_least_privilege_and_serial_execution(self) -> None:
        self.assertIn("contents: read", self.workflow)
        self.assertIn("concurrency:", self.workflow)
        self.assertIn("cancel-in-progress: false", self.workflow)

    def test_build_runs_typecheck_and_missing_secrets_fail(self) -> None:
        self.assertIn("npm ci", self.workflow)
        self.assertIn("npm run check", self.workflow)
        self.assertIn("npm run build", self.workflow)
        self.assertIn("unittest discover", self.workflow)
        self.assertNotIn("continue-on-error", self.workflow)
        self.assertNotIn("ready=false", self.workflow)

    def test_host_key_verification_is_pinned(self) -> None:
        self.assertIn("TENCENT_KNOWN_HOSTS", self.workflow)
        self.assertIn("StrictHostKeyChecking=yes", self.workflow)
        self.assertNotIn("ssh-keyscan", self.workflow)
        self.assertNotIn("StrictHostKeyChecking=no", self.workflow)
        self.assertNotIn("StrictHostKeyChecking=accept-new", self.workflow)

    def test_uses_forced_command_protocol_without_remote_dirs(self) -> None:
        self.assertIn("deploy ${{ github.sha }}", self.workflow)
        self.assertIn("rollback ${{ github.sha }}", self.workflow)
        self.assertNotIn("rsync", self.workflow)
        self.assertNotIn("TENCENT_REMOTE_DIR", self.workflow)

    def test_private_key_is_cleaned_up_and_not_leaked(self) -> None:
        self.assertIn("trap", self.workflow)
        self.assertIn("rm -f", self.workflow)
        self.assertIn("set -euo pipefail", self.workflow)


if __name__ == "__main__":
    unittest.main(verbosity=2)
