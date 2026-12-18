"""生成面向官网首屏优化的「DouTrace Round」Web 字体子集（遵循 SIL OFL 1.1）。

用法（需要 uv）：
    uv run --with fonttools --with brotli python scripts/subset-fonts.py --regular-src <DouTraceRound-Regular.woff2> --bold-src <DouTraceRound-Bold-subset.woff2>
"""

from __future__ import annotations

import argparse
from pathlib import Path
from fontTools import subset

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / 'public' / 'fonts'

EXTRA_CHARS = (
    '京津沪渝冀豫云辽黑湘皖鲁新苏浙赣鄂桂甘晋蒙陕吉闽贵粤青藏川宁琼港澳台'
    'ICP备公网安号版权所有聊天记录归档离线搜索分析导出媒体语音图片视频'
    '周末咖啡火锅落日胶片晚安开心朋友电影音乐旅行相册原图备份迁移电脑安装'
    '，。！？、；：""''（）【】《》「」『』—…·～″→↓×©0123456789'
)


def collect_codepoints() -> set[int]:
    chars = set(range(0x20, 0x7F))
    chars |= {ord(c) for c in EXTRA_CHARS}
    scan_files = [ROOT / 'index.html', *(ROOT / 'src').rglob('*')]
    for path in scan_files:
        if path.is_file() and path.suffix in {'.html', '.ts', '.tsx', '.css', '.json'}:
            text = path.read_text(encoding='utf-8', errors='ignore')
            chars |= {ord(ch) for ch in text}
    return chars


def build_subset(src: Path, dst: Path, codepoints: set[int]) -> None:
    options = subset.Options()
    options.flavor = 'woff2'
    options.layout_features = ['*']
    options.name_IDs = ['*']
    options.name_legacy = True
    options.name_languages = ['*']
    options.notdef_outline = True
    font = subset.load_font(str(src), options)
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=codepoints)
    subsetter.subset(font)
    subset.save_font(font, str(dst), options)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--regular-src', required=True, type=Path)
    parser.add_argument('--bold-src', required=True, type=Path)
    args = parser.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    codepoints = collect_codepoints()
    reg_out = OUT_DIR / 'DouTraceRound-Regular-subset.woff2'
    bold_out = OUT_DIR / 'DouTraceRound-Bold-subset.woff2'

    build_subset(args.regular_src, reg_out, codepoints)
    build_subset(args.bold_src, bold_out, codepoints)

    print(f'Subset codepoints: {len(codepoints)}')
    print(f'Regular subset: {reg_out.stat().st_size:,} bytes')
    print(f'Bold subset:    {bold_out.stat().st_size:,} bytes')


if __name__ == '__main__':
    main()
