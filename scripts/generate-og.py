#!/usr/bin/env python3
"""为 blog/ 下每篇文章生成 1200x630 社交分享图（OG image）。

用法：
    python scripts/generate-og.py                 # 重新生成全部文章的分享图
    python scripts/generate-og.py --only a-nav    # 只生成指定 slug（可重复传多个）
    python scripts/generate-og.py --list          # 只列出将生成的文章，不写文件

依赖：仅 Pillow（不引入 YAML 等依赖，front matter 用简单的行解析）与系统自带中文字体
（Windows 微软雅黑 / macOS 苹方 / Linux Noto CJK，或通过环境变量 FBLOG_OG_FONT_BOLD /
FBLOG_OG_FONT_REGULAR 指定字体文件）。

生成结果写入 static/img/og/<slug>.jpg 并提交到仓库，构建与部署（GitHub Actions）不需要
Python；新文章只需重跑本脚本并在 front matter 写 `image: /img/og/<slug>.jpg`。
"""

from __future__ import annotations

import argparse
import random
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
BLOG_DIR = ROOT / 'blog'
OUT_DIR = ROOT / 'static' / 'img' / 'og'

WIDTH, HEIGHT = 1200, 630
SCALE = 2  # 2x 超采样后缩小，让文字与细线更平滑
SITE_NAME = "GuyZeus's Blog"
SITE_DOMAIN = 'blog.guyzeus.top'

# 与现有 static/img/og-image.jpg 同源的背景色（四角双线性渐变：深蓝 -> 蓝紫）
CORNER_TL = (5, 31, 68)
CORNER_TR = (144, 82, 167)
CORNER_BL = (7, 44, 86)
CORNER_BR = (187, 100, 171)

# 品牌色（与 src/css/custom.css 的 --gz-accent-gradient 一致）
BRAND_BLUE = (66, 99, 235)   # #4263eb
BRAND_PURPLE = (121, 80, 242)  # #7950f2

# 字体候选：(路径, ttc 索引)。优先中文字体，保证标题不含豆腐块。
BOLD_FONT_CANDIDATES = [
    'C:/Windows/Fonts/msyhbd.ttc',
    '/System/Library/Fonts/PingFang.ttc',
    '/System/Library/Fonts/STHeiti Medium.ttc',
    '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',
    '/usr/share/fonts/noto-cjk/NotoSansCJK-Bold.ttc',
    '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',
]
REGULAR_FONT_CANDIDATES = [
    'C:/Windows/Fonts/msyh.ttc',
    '/System/Library/Fonts/PingFang.ttc',
    '/System/Library/Fonts/STHeiti Light.ttc',
    '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
    '/usr/share/fonts/noto-cjk/NotoSansCJK-Regular.ttc',
    '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',
]

OPENING_PUNCT = '（(【[《<「『“‘'
CLOSING_PUNCT = '）)】]》>」』”’，,。.、；;：:！!？?'
ASCII_WORD_CHARS = set("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_./+&'’")


def load_font(candidates: list[str], env_var: str, size: int) -> ImageFont.FreeTypeFont:
    """按候选列表加载第一个存在的字体；环境变量可强制指定。"""
    import os

    override = os.environ.get(env_var)
    paths = ([override] if override else []) + candidates
    for path in paths:
        if path and Path(path).exists():
            try:
                return ImageFont.truetype(path, size=size, index=0)
            except OSError:
                continue
    raise SystemExit(
        f'未找到可用的中文字体（{env_var} 或候选路径：{candidates}）。'
        '请通过环境变量 FBLOG_OG_FONT_BOLD / FBLOG_OG_FONT_REGULAR 指定字体文件。'
    )


# ---------------------------------------------------------------------------
# front matter 解析（只需 title / slug / date / tags，避免引入 PyYAML 依赖）
# ---------------------------------------------------------------------------


def strip_quotes(value: str) -> str:
    value = value.strip()
    if len(value) >= 2 and value[0] == value[-1] and value[0] in '"\'':
        return value[1:-1]
    return value


def parse_front_matter(md_path: Path) -> dict:
    lines = md_path.read_text(encoding='utf-8').splitlines()
    if not lines or lines[0].strip() != '---':
        raise SystemExit(f'{md_path}: 缺少 front matter 起始分隔线')
    data: dict = {}
    for line in lines[1:]:
        if line.strip() == '---':
            break
        stripped = line.strip()
        if not stripped or stripped.startswith('#'):
            continue
        match = re.match(r'^([A-Za-z0-9_-]+):\s*(.*)$', line)
        if not match:
            continue
        key, raw = match.group(1), match.group(2).strip()
        if raw.startswith('[') and raw.endswith(']'):
            items = [strip_quotes(part) for part in raw[1:-1].split(',')]
            data[key] = [item for item in items if item]
        else:
            data[key] = strip_quotes(raw)
    return data


def slug_of(md_path: Path, front_matter: dict) -> str:
    slug = (front_matter.get('slug') or '').strip().strip('/')
    if slug:
        return slug
    # 与 Docusaurus 默认行为一致：去掉文件名前缀 YYYY-MM-DD-
    name = re.sub(r'^\d{4}-\d{2}-\d{2}-', '', md_path.stem)
    return name.strip('/')


def format_date(raw: str) -> str:
    """把 front matter 的日期转成站内卡片风格：2026年7月31日。"""
    match = re.match(r'^(\d{4})-(\d{1,2})-(\d{1,2})', raw or '')
    if not match:
        return raw or ''
    year, month, day = (int(part) for part in match.groups())
    return f'{year}年{month}月{day}日'


def collect_posts() -> list[dict]:
    posts = []
    for md_path in sorted(BLOG_DIR.glob('*.md')):
        fm = parse_front_matter(md_path)
        if not fm.get('title'):
            raise SystemExit(f'{md_path}: front matter 缺少 title')
        if fm.get('draft') == 'true':
            continue
        posts.append(
            {
                'source': md_path.name,
                'slug': slug_of(md_path, fm),
                'title': fm['title'],
                'date': format_date(fm.get('date', '')),
                'tags': fm.get('tags', []) if isinstance(fm.get('tags'), list) else [],
            }
        )
    if not posts:
        raise SystemExit(f'{BLOG_DIR} 下没有找到可生成分享图的文章')
    return posts


# ---------------------------------------------------------------------------
# 绘制工具
# ---------------------------------------------------------------------------


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def bilinear_gradient(size: tuple[int, int]) -> Image.Image:
    """四角双线性插值渐变：先在 64x36 小图上算，再放大到目标尺寸。"""
    w, h = size
    small_w, small_h = 64, 36
    small = Image.new('RGB', (small_w, small_h))
    pixels = small.load()
    for y in range(small_h):
        ty = y / (small_h - 1)
        for x in range(small_w):
            tx = x / (small_w - 1)
            top = [lerp(CORNER_TL[c], CORNER_TR[c], tx) for c in range(3)]
            bottom = [lerp(CORNER_BL[c], CORNER_BR[c], tx) for c in range(3)]
            pixels[x, y] = tuple(int(round(lerp(top[c], bottom[c], ty))) for c in range(3))
    return small.resize((w, h), Image.Resampling.BICUBIC).convert('RGBA')


def add_radial_glow(img: Image.Image, center: tuple[int, int], radius: int, color: tuple[int, int, int], alpha: int) -> None:
    """在 RGBA 图上叠加一团柔和的径向光晕。"""
    diameter = radius * 2
    mask = Image.radial_gradient('L').resize((diameter, diameter), Image.Resampling.BICUBIC)
    # radial_gradient：中心 0 -> 边缘 255；取反得到中心最亮
    mask = mask.point(lambda v: int((255 - v) * alpha / 255))
    glow = Image.new('RGBA', (diameter, diameter), color + (0,))
    glow.putalpha(mask)
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    layer.paste(glow, (center[0] - radius, center[1] - radius))
    img.alpha_composite(layer)


def draw_constellation(img: Image.Image, seed: str) -> None:
    """低多边形星座网络：细线 + 节点，呼应现有站点默认分享图的背景图形。"""
    w, h = img.size
    rng = random.Random(seed)
    node_count = 58
    nodes = []
    # 边缘与角落节点更密，中央文字区更疏
    for _ in range(node_count):
        x = rng.uniform(0, w)
        y = rng.uniform(0, h)
        nx, ny = x / w, y / h
        in_center = 0.16 < nx < 0.84 and 0.22 < ny < 0.78
        if in_center and rng.random() < 0.72:
            # 中央区域保留少量节点，避免干扰文字
            continue
        nodes.append((x, y))

    layer = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    edges = set()
    for i, (x1, y1) in enumerate(nodes):
        nearest = sorted(
            (( (x1 - x2) ** 2 + (y1 - y2) ** 2, j) for j, (x2, y2) in enumerate(nodes) if j != i),
        )[:3]
        for _, j in nearest:
            edge = (min(i, j), max(i, j))
            if edge in edges:
                continue
            x2, y2 = nodes[j]
            if ((x1 - x2) ** 2 + (y1 - y2) ** 2) ** 0.5 > w * 0.34:
                continue
            edges.add(edge)
            line_alpha = rng.randint(34, 86)
            draw.line([(x1, y1), (x2, y2)], fill=(165, 200, 255, line_alpha), width=rng.choice([2, 2, 3]))
    for x, y in nodes:
        r = rng.choice([3, 3, 4, 5, 6])
        dot_alpha = rng.randint(110, 205)
        draw.ellipse([x - r, y - r, x + r, y + r], fill=(206, 226, 255, dot_alpha))
    img.alpha_composite(layer)


def rounded_rect_mask(size: tuple[int, int], radius: int) -> Image.Image:
    mask = Image.new('L', size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size[0] - 1, size[1] - 1], radius=radius, fill=255)
    return mask


def gradient_bar(size: tuple[int, int], top: tuple[int, int, int], bottom: tuple[int, int, int]) -> Image.Image:
    """竖直方向的品牌色渐变圆角条。"""
    w, h = size
    bar = Image.new('RGBA', (w, h))
    pixels = bar.load()
    for y in range(h):
        t = y / max(h - 1, 1)
        color = tuple(int(round(lerp(top[c], bottom[c], t))) for c in range(3))
        for x in range(w):
            pixels[x, y] = color + (255,)
    radius = w // 2
    bar.putalpha(rounded_rect_mask((w, h), radius))
    return bar


# ---------------------------------------------------------------------------
# 文本排版
# ---------------------------------------------------------------------------


def is_ascii_word(token: str) -> bool:
    return bool(token) and all(ch in ASCII_WORD_CHARS for ch in token)


def is_ascii_group(token: str) -> bool:
    """ASCII 单词或已用不换行空格粘连的短语（如 GitHub\u00a0Pages + Docusaurus）。"""
    return bool(token) and all(ch in ASCII_WORD_CHARS or ch == '\u00a0' for ch in token)


def tokenize(text: str) -> list[str]:
    """把标题切成可断行的 token：ASCII 单词整体、CJK 逐字；标点粘到相邻 token。"""
    raw: list[str] = []
    i = 0
    while i < len(text):
        ch = text[i]
        if ch.isspace():
            raw.append(' ')
            i += 1
        elif ch in ASCII_WORD_CHARS:
            j = i
            while j < len(text) and text[j] in ASCII_WORD_CHARS:
                j += 1
            raw.append(text[i:j])
            i = j
        else:
            raw.append(ch)
            i += 1

    # 把空格两侧都是 ASCII 词的片段粘成一个不可拆的短语（如 GitHub Pages + Docusaurus）
    merged: list[str] = []
    i = 0
    while i < len(raw):
        token = raw[i]
        if (
            token == ' '
            and merged
            and is_ascii_group(merged[-1])
            and i + 1 < len(raw)
            and is_ascii_word(raw[i + 1])
        ):
            merged[-1] = merged[-1] + '\u00a0' + raw[i + 1]
            i += 2
            continue
        merged.append(token)
        i += 1

    # 行首禁则：开括号/开引号粘到后一个 token；行尾禁则：闭括号/句读粘到前一个 token
    result: list[str] = []
    pending_prefix = ''
    for token in merged:
        if token == ' ':
            if pending_prefix:
                result.append(pending_prefix)
                pending_prefix = ''
            result.append(' ')
            continue
        if all(ch in OPENING_PUNCT for ch in token):
            pending_prefix += token
            continue
        token = pending_prefix + token
        pending_prefix = ''
        tail = result[-1].lstrip(OPENING_PUNCT) if result else ''
        if tail and is_ascii_group(tail) and token and all(ch in CLOSING_PUNCT for ch in token):
            result[-1] += token
        else:
            result.append(token)
    if pending_prefix:
        result.append(pending_prefix)
    return result


def hard_split(token: str, font: ImageFont.FreeTypeFont, max_width: int) -> list[str]:
    """单个 token 超过整行宽度时按字符硬拆。"""
    pieces: list[str] = []
    current = ''
    for ch in token:
        if current and font.getlength(current + ch) > max_width:
            pieces.append(current)
            current = ch
        else:
            current += ch
    if current:
        pieces.append(current)
    return pieces


def wrap_title(text: str, font: ImageFont.FreeTypeFont, max_width: int, allow_break_inside: bool = False) -> list[str] | None:
    """按宽度换行：不丢字，行首不出现空格与闭标点，行尾不留开标点。

    allow_break_inside=False 时，粘连短语（如「（GitHub Pages + Docusaurus）」）不拆开；
    任一 token 超宽则返回 None，交由 fit_title 缩小字号重试。
    """
    tokens = tokenize(text)
    if allow_break_inside:
        expanded: list[str] = []
        for token in tokens:
            if '\u00a0' in token and font.getlength(token.replace('\u00a0', ' ')) > max_width:
                parts = token.replace('\u00a0', ' ').split(' ')
                for index, part in enumerate(parts):
                    if index:
                        expanded.append(' ')
                    expanded.append(part)
            else:
                expanded.append(token)
        tokens = expanded
    elif any(font.getlength(token.replace('\u00a0', ' ')) > max_width for token in tokens):
        return None

    lines: list[list[str]] = [[]]
    for token in tokens:
        display = token.replace('\u00a0', ' ')
        line = lines[-1]
        if token == ' ':
            if line:  # 行首空格丢弃
                line.append(' ')
            continue
        if not line:
            line.append(display)
            continue
        candidate = ''.join(line) + display
        if font.getlength(candidate) <= max_width:
            line.append(display)
        else:
            while line and line[-1] == ' ':
                line.pop()
            if font.getlength(display) > max_width:
                pieces = hard_split(display, font, max_width)
                line.append(pieces[0])
                for piece in pieces[1:]:
                    lines.append([piece])
            else:
                lines.append([display])
    return [''.join(line).rstrip() for line in lines if ''.join(line).strip()]


def fit_title(text: str, sizes: list[int], max_width: int, max_lines: int) -> tuple[ImageFont.FreeTypeFont, list[str], int]:
    """从大到小试字号，返回能放进 max_lines 行的最大字号及换行结果。"""
    fallback = None
    for size in sizes:
        font = load_font(BOLD_FONT_CANDIDATES, 'FBLOG_OG_FONT_BOLD', size * SCALE)
        lines = wrap_title(text, font, max_width)
        if lines is not None and len(lines) <= max_lines:
            return font, lines, size
        if fallback is None:
            fallback = (font, size)
    # 极端长标题：最小字号允许拆开粘连短语，必要时截断到 max_lines 行
    font = load_font(BOLD_FONT_CANDIDATES, 'FBLOG_OG_FONT_BOLD', sizes[-1] * SCALE)
    lines = wrap_title(text, font, max_width, allow_break_inside=True) or [text]
    return font, lines[:max_lines], sizes[-1]


# ---------------------------------------------------------------------------
# 单张生成
# ---------------------------------------------------------------------------


def render_post(post: dict, out_path: Path) -> dict:
    S = SCALE
    w, h = WIDTH * S, HEIGHT * S

    img = bilinear_gradient((w, h))
    add_radial_glow(img, (int(w * 0.86), int(h * 0.12)), int(w * 0.42), BRAND_PURPLE, 68)
    add_radial_glow(img, (int(w * 0.08), int(h * 0.95)), int(w * 0.40), BRAND_BLUE, 58)
    draw_constellation(img, post['slug'])
    # 浅色压暗层：压低线条对比，保证白色文字可读
    img.alpha_composite(Image.new('RGBA', (w, h), (6, 16, 46, 58)))

    left = 92 * S
    right = 92 * S
    content_w = w - left - right

    # ---- 顶部：品牌条 + 站名 ----
    header_top = 74 * S
    bar_w, bar_h = 9 * S, 56 * S
    bar = gradient_bar((bar_w, bar_h), BRAND_PURPLE, BRAND_BLUE)
    img.alpha_composite(bar, (left, header_top))
    site_font = load_font(BOLD_FONT_CANDIDATES, 'FBLOG_OG_FONT_BOLD', 42 * S)
    draw = ImageDraw.Draw(img)
    site_x = left + bar_w + 22 * S
    site_y = header_top + (bar_h - site_font.size) // 2 - 4 * S
    draw.text((site_x, site_y), SITE_NAME, font=site_font, fill=(246, 249, 255, 255))
    # 站名右侧细分隔线 + 小字标签
    site_w = site_font.getlength(SITE_NAME)
    label_font = load_font(REGULAR_FONT_CANDIDATES, 'FBLOG_OG_FONT_REGULAR', 24 * S)
    label_text = '技术博客'
    label_x = site_x + site_w + 24 * S
    draw.line([(label_x, header_top + 16 * S), (label_x, header_top + bar_h - 16 * S)], fill=(255, 255, 255, 90), width=2 * S)
    label_y = header_top + (bar_h - label_font.size) // 2 - 2 * S
    draw.text((label_x + 22 * S, label_y), label_text, font=label_font, fill=(214, 226, 255, 225))

    # ---- 标题：自动字号 + 换行（最多 3 行）----
    title_font, title_lines, title_size = fit_title(post['title'], [78, 74, 70, 66, 62, 58, 54], content_w, 3)
    title_line_h = int(title_size * 1.28) * S
    title_h = title_line_h * len(title_lines)

    # ---- 元信息：日期 + 标签 ----
    meta_font = load_font(REGULAR_FONT_CANDIDATES, 'FBLOG_OG_FONT_REGULAR', 27 * S)
    tag_font = load_font(REGULAR_FONT_CANDIDATES, 'FBLOG_OG_FONT_REGULAR', 24 * S)
    pill_pad_x, pill_pad_y, pill_gap = 17 * S, 9 * S, 12 * S
    pill_h = tag_font.size + pill_pad_y * 2
    date_text = post['date']
    date_w = int(round(meta_font.getlength(date_text))) if date_text else 0
    dot_r = 5 * S
    date_block_w = (dot_r * 2 + 14 * S + date_w) if date_text else 0

    # 标签行内排布（超宽则换行）
    tag_rows: list[list[tuple[str, int]]] = [[]]
    row_w = 0
    start_x = date_block_w + (30 * S if date_block_w else 0)
    for tag in post['tags']:
        pill_w = int(tag_font.getlength(tag)) + pill_pad_x * 2
        extra = pill_w if not tag_rows[-1] else pill_w + pill_gap
        if tag_rows[-1] and start_x + row_w + extra > content_w:
            tag_rows.append([])
            row_w = 0
            extra = pill_w
        tag_rows[-1].append((tag, pill_w))
        row_w += extra
    tag_row_gap = 12 * S
    meta_h = max(pill_h, meta_font.size) + (len(tag_rows) - 1) * (pill_h + tag_row_gap)

    # ---- 垂直布局：标题+元信息在页眉与页脚之间居中偏上 ----
    region_top = 156 * S
    region_bottom = 520 * S
    block_gap = 34 * S
    block_h = title_h + block_gap + meta_h
    block_top = region_top + max(0, (region_bottom - region_top - block_h) // 3)

    # 标题逐行绘制（带轻微投影提升对比）
    shadow = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    shadow_draw = ImageDraw.Draw(shadow)
    y = block_top
    title_boxes = []
    for line in title_lines:
        shadow_draw.text((left + 2 * S, y + 3 * S), line, font=title_font, fill=(4, 12, 40, 130))
        title_boxes.append((left, y, line))
        y += title_line_h
    shadow = shadow.filter(ImageFilter.GaussianBlur(radius=6 * S))
    img.alpha_composite(shadow)
    draw = ImageDraw.Draw(img)
    for x, line_y, line in title_boxes:
        draw.text((x, line_y), line, font=title_font, fill=(255, 255, 255, 255))

    # 元信息行
    meta_top = block_top + title_h + block_gap
    meta_center_y = meta_top + meta_h // 2
    cursor_x = left
    if date_text:
        # 渐变圆点作日期前缀
        cy = meta_center_y
        draw.ellipse([cursor_x, cy - dot_r, cursor_x + dot_r * 2, cy + dot_r], fill=(150, 178, 255, 255))
        date_x = cursor_x + dot_r * 2 + 14 * S
        date_y = cy - meta_font.size // 2 - 3 * S
        draw.text((date_x, date_y), date_text, font=meta_font, fill=(210, 222, 255, 240))
        cursor_x += date_block_w + (30 * S if post['tags'] else 0)

    row_y = meta_top
    for row in tag_rows:
        is_last_row = row is tag_rows[-1]
        # 单行标签时与日期垂直居中对齐
        draw_y = (meta_center_y - pill_h // 2) if len(tag_rows) == 1 else row_y
        x = (cursor_x if is_last_row and len(tag_rows) == 1 else left)
        for tag, pill_w in row:
            pill = Image.new('RGBA', (pill_w, pill_h), (0, 0, 0, 0))
            pill_draw = ImageDraw.Draw(pill)
            pill_draw.rounded_rectangle(
                [0, 0, pill_w - 1, pill_h - 1],
                radius=pill_h // 2,
                fill=(255, 255, 255, 30),
                outline=(198, 214, 255, 140),
                width=S,
            )
            text_w = tag_font.getlength(tag)
            pill_draw.text(((pill_w - text_w) / 2, (pill_h - tag_font.size) // 2 - 3 * S), tag, font=tag_font, fill=(238, 244, 255, 245))
            img.alpha_composite(pill, (x, draw_y))
            x += pill_w + pill_gap
        row_y += pill_h + tag_row_gap

    # ---- 页脚：左下域名 ----
    draw = ImageDraw.Draw(img)
    footer_font = load_font(REGULAR_FONT_CANDIDATES, 'FBLOG_OG_FONT_REGULAR', 27 * S)
    footer_y = 566 * S
    draw.text((left, footer_y), SITE_DOMAIN, font=footer_font, fill=(224, 231, 255, 220))
    # 页脚右下：浅色小字「文章分享」
    foot_note = 'GuyZeus · 技术分享'
    foot_w = label_font.getlength(foot_note)
    draw.text((w - right - foot_w, footer_y + 2 * S), foot_note, font=label_font, fill=(214, 223, 255, 170))

    # ---- 缩小并保存为 JPEG ----
    final = img.convert('RGB').resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    for quality in (85, 82, 80):
        final.save(out_path, 'JPEG', quality=quality, optimize=True, progressive=True)
        size_bytes = out_path.stat().st_size
        if size_bytes <= 200 * 1024 or quality == 80:
            break
    return {
        'slug': post['slug'],
        'title': post['title'],
        'title_size': title_size,
        'title_lines': title_lines,
        'out': out_path,
        'bytes': size_bytes,
        'quality': quality,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description='生成博客文章 1200x630 社交分享图')
    parser.add_argument('--only', action='append', metavar='SLUG', help='只生成指定 slug 的文章（可多次传入）')
    parser.add_argument('--list', action='store_true', help='只列出将生成的文章，不写文件')
    args = parser.parse_args()

    posts = collect_posts()
    if args.only:
        wanted = set(args.only)
        posts = [post for post in posts if post['slug'] in wanted]
        missing = wanted - {post['slug'] for post in posts}
        if missing:
            raise SystemExit(f'未找到指定 slug 的文章：{", ".join(sorted(missing))}')

    if args.list:
        for post in posts:
            print(f"{post['slug']}\t{post['title']}\t{','.join(post['tags'])}\t{post['date']}")
        return 0

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for post in posts:
        out_path = OUT_DIR / f"{post['slug']}.jpg"
        info = render_post(post, out_path)
        rel = out_path.relative_to(ROOT).as_posix()
        print(
            f"[ok] {post['slug']} -> {rel} | {WIDTH}x{HEIGHT} | {info['bytes'] / 1024:.1f} KB | "
            f"quality={info['quality']} | title {info['title_size']}px x {len(info['title_lines'])} 行"
        )
        for line in info['title_lines']:
            print(f'     | {line}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
