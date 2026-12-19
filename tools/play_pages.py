#!/usr/bin/env python3
"""
Builds the wallpaper pages and the words-of-encouragement pages, in all fifteen
languages, and everything they need:

    /motivational-wallpapers/        and its translations (see play_copy.WALL)
    /words-of-encouragement/         and its translations (play_copy.ENC)
    /play-lines.js                   the lines, by id, for the browser
    /img/wallpapers/<lang>/*.jpg     the ready-made wallpapers in each gallery
    /img/wallpapers/og-*.jpg         the share images

Run it from the root of the repo after changing a line, a word of copy or the
layout, then run tools/languages.py (it writes each page's hreflang block and
language menu) and tools/sitemap.py:

    DYLD_FALLBACK_LIBRARY_PATH=/opt/homebrew/lib python3 tools/play_pages.py
    python3 tools/languages.py
    python3 tools/sitemap.py

(The fallback path lets Pillow's libraqm find Homebrew's fribidi, which
shapes the Arabic; the script stops for Arabic without it. Not
DYLD_LIBRARY_PATH: that also swaps in Homebrew's FreeType for Pillow's own,
which redraws every other language's pictures a few pixels differently.)

The pages are ordinary static HTML once written: everything a search engine
reads (the headings, every line as text, the steps, the questions) is in the
file, and the maker and the envelope composer are scripts on top of it.

Inputs, all in this repo:
    tools/play/lines.json        the lines, word for word from the app's
                                 assets/quotes.db, with their quote ids
    tools/play/backgrounds.json  the app's backgrounds used here, their names in
                                 each language (the app's own), and credits
    tools/play_copy.py           every other word

The wallpaper is drawn here (Pillow) and in wallpaper.js (a canvas) to one
layout, LAYOUT below; keep the two in step.
"""

import html
import json
import os
import re
import sys
import unicodedata

from PIL import Image, ImageDraw, ImageFilter, ImageFont, features

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import languages  # noqa: E402
import play_copy as C  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://mydailies.app"
LINES = json.load(open(os.path.join(ROOT, "tools/play/lines.json")))
BGS = json.load(open(os.path.join(ROOT, "tools/play/backgrounds.json")))
STORE = "https://apps.apple.com/{sf}/app/dailies-motivational-quotes/id6804210416?pt=129347926&amp;ct={ct}&amp;mt=8"
# The App Store storefront each language's badge opens, where it is not the
# US one every other language uses: Spain's pages open Spain's store and the
# Japanese pages Japan's, whose listing has the Japanese name, text and
# screenshots (a computer shows the storefront in the link; a phone opens its
# own country's store either way).
# Norway's and Poland's pages open their own country's store too.
STOREFRONT = {"es-es": "es", "ja": "jp", "no": "no", "pl": "pl"}
BADGE = {
    "en": ("/img/app-store-badge.svg", 156, "Download on the App Store"),
    "es": ("/img/app-store-badge-es.svg", 156, "Descárgalo en el App Store"),
    "pt": ("/img/app-store-badge-pt.svg", 156, "Baixar na App Store"),
    "fr": ("/img/app-store-badge-fr.svg", 164, "Télécharger dans l’App Store"),
    "de": ("/img/app-store-badge-de.svg", 156, "Laden im App Store"),
    "ja": ("/img/app-store-badge-ja.svg", 142, "App Store からダウンロード"),
    "it": ("/img/app-store-badge-it.svg", 156, "Scarica su App Store"),
    "ko": ("/img/app-store-badge-ko.svg", 169, "App Store에서 다운로드하기"),
    "zh-hant": ("/img/app-store-badge-zh-hant.svg", 142, "在 App Store 下載"),
    "nl": ("/img/app-store-badge-nl.svg", 156, "Download in de App Store"),
    "sv": ("/img/app-store-badge-sv.svg", 156, "Hämta i App Store"),
    "ar": ("/img/app-store-badge-ar.svg", 156, "تنزيل من App Store"),
    "es-es": ("/img/app-store-badge-es-es.svg", 156, "Consíguelo en el App Store"),
    "no": ("/img/app-store-badge-no.svg", 156, "Last ned fra App Store"),
    "pl": ("/img/app-store-badge-pl.svg", 156, "Pobierz w App Store"),
}
# Google's badge, in each language (img/google-play-badge*.png, Google's own
# artwork with its clear space trimmed so it stands as tall as Apple's). The
# width is read off the file.
PLAY = "https://play.google.com/store/apps/details?id=com.ashabtay.dailies{hl}&amp;referrer=utm_source%3Dmydailies.app%26utm_medium%3Dweb%26utm_campaign%3D{ct}"
# hl= asks Google Play's web page for the listing in the page's language
# instead of whatever the browser or Google account says. The Play app on a
# phone uses the phone's language either way. Latin American Spanish is
# es-419, Spain's plain es; Traditional Chinese is Taiwan's zh-TW.
PLAY_HL = {"en": "en", "es": "es-419", "es-es": "es", "pt": "pt-BR", "fr": "fr", "de": "de", "ja": "ja",
           "it": "it", "ko": "ko", "zh-hant": "zh-TW", "nl": "nl", "sv": "sv", "ar": "ar", "no": "no",
           "pl": "pl"}
PLAY_ALT = {
    "en": "Get it on Google Play",
    "es": "Disponible en Google Play",
    "pt": "Disponível no Google Play",
    "fr": "Disponible sur Google Play",
    "de": "Jetzt bei Google Play",
    "ja": "Google Play で手に入れよう",
    "it": "Disponibile su Google Play",
    "ko": "Google Play에서 다운로드",
    "zh-hant": "Google Play 立即下載",
    "nl": "Ontdek het op Google Play",
    "sv": "Ladda ned på Google Play",
    "ar": "احصل عليه من Google Play",
    "es-es": "Disponible en Google Play",
    "no": "Last ned på Google Play",
    "pl": "Pobierz z Google Play",
}
# Languages with no Google Play badge file of their own yet: they show the English one.
PLAY_BADGE_EN = set()


def play_badge_file(lang):
    lang = base(lang)
    return "/img/google-play-badge%s.png" % ("" if lang == "en" or lang in PLAY_BADGE_EN else "-" + lang)


def play_badge_width(lang):
    path = ROOT + play_badge_file(lang)
    if not os.path.exists(path):
        return 175  # every trimmed badge so far is 175 x 52
    w, h = Image.open(path).size
    return round(52 * w / h)


# A phone sees only its own store's badge (doc.css hides the other one), and
# anything else sees both. It runs in <head> so the badge is right on first paint.
DEVICE_SCRIPT = ("<script>/* Store badges: a phone sees its own store's, anything else sees both. */"
                 "(function(u,e){if(/Android/i.test(u))e.className+=' is-android';"
                 "else if(/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1))"
                 "e.className+=' is-ios'})(navigator.userAgent,document.documentElement)</script>")
HTML_LANG = {"en": "en", "es": "es-MX", "pt": "pt-BR", "fr": "fr-FR", "de": "de-DE", "ja": "ja",
             "it": "it", "ko": "ko", "zh-hant": "zh-Hant-TW", "nl": "nl", "sv": "sv", "ar": "ar",
             "es-es": "es-ES", "no": "nb", "pl": "pl"}
# Written right to left. languages.py gives <html> the same dir="rtl", so a
# page this script writes is already what languages.py would leave.
RTL = {"ar"}
# Spain Spanish is the Mexican page in Spain's words (play_copy.py): its
# lines, their authors, the background names and every picture are the
# Spanish ones (quotes.db's Es columns), so it has no pictures of its own.
SAME_AS = {"es-es": "es"}


def base(lang):
    """The language whose lines and pictures a page in `lang` shows."""
    return SAME_AS.get(lang, lang)


HUB = {"en": "guides", "es": "es/guias", "pt": "pt/guias", "fr": "fr/guides", "de": "de/anleitungen", "ja": "ja/guides",
       "it": "it/guide", "ko": "ko/guides", "zh-hant": "zh-hant/guides",
       "nl": "nl/handleidingen", "sv": "sv/guider", "ar": "ar/guides", "es-es": "es-es/guias",
       "no": "no/guider", "pl": "pl/poradniki"}

FONT_LATIN = os.path.join(ROOT, "tools/play/Lora-Regular.ttf")
FONT_JA = "/System/Library/Fonts/ヒラギノ明朝 ProN.ttc"
FONT_KO = "/System/Library/Fonts/Supplemental/AppleMyungjo.ttf"
FONT_HANT = ("/System/Library/Fonts/Supplemental/Songti.ttc", 7)  # Songti TC Regular
# Lora has no Arabic: the Arabic line and its author are drawn whole in the
# Mac's Geeza Pro (wallpaper.js names the same face first), shaped and laid
# out right to left by libraqm. Pillow's libraqm works only when it can load
# fribidi, hence DYLD_FALLBACK_LIBRARY_PATH=/opt/homebrew/lib (see above).
# Every other language keeps Pillow's basic layout, which is what its
# pictures were always drawn with.
FONT_AR = ("/System/Library/Fonts/GeezaPro.ttc", 0)  # Geeza Pro Regular

# Japanese and Chinese break between characters; Korean breaks at spaces but
# its glyphs are as wide as kanji, so it takes the CJK sizes. wallpaper.js
# makes the same two choices.
CJK = {"ja", "ko", "zh-hant"}
BY_CHAR = {"ja", "zh-hant"}
# Gallery file names come from the English line where the language's own
# letters would not make a readable slug.
EN_SLUG = CJK | RTL

# ------------------------------------------------------------------ layout
# The one layout both renderers follow. A 1080 x 2340 picture (the 9:19.5 of
# a current phone; the app's 1080 x 1920 backgrounds are scaled to cover it).
# The words are centered on 58% of the height and never start above 40%, so
# they stay under the clock and the row where Lock Screen widgets sit.

W, H = 1080, 2340
LAYOUT = {
    "center": 0.58, "top_min": 0.40, "max_w": 864, "line_h": 1.32,
    "author_scale": 0.52, "author_gap": 0.62, "mark_y": 0.885, "mark_size": 30,
}


def text_size(text, ja):
    n = len(text)
    if ja:
        return 84 if n <= 14 else 74 if n <= 24 else 66 if n <= 34 else 58
    return 96 if n <= 28 else 84 if n <= 44 else 74 if n <= 62 else 64


NO_START = set("、。，．・：；？！」』）】〉》ー…")
NO_END = set("「『（【〈《")


def wrap(text, font, max_w, ja, rtl=False):
    measure = lambda s: font.getlength(s, direction="rtl" if rtl else None)
    lines = []
    if ja:
        # Japanese has no spaces: pack whole phrases (split after 、 and 。)
        # and only break inside one that is wider than a line by itself.
        phrases = re.findall(r"[^、。，；]+[、。，；]?", text)
        cur = ""
        for ph in phrases:
            if not cur or measure(cur + ph) <= max_w:
                cur += ph
                continue
            lines.append(cur)
            cur = ph
        if cur:
            lines.append(cur)
        out = []
        for ln in lines:
            cur = ""
            for ch in ln:
                if cur and measure(cur + ch) > max_w and ch not in NO_START and cur[-1] not in NO_END:
                    out.append(cur)
                    cur = ch
                else:
                    cur += ch
            if cur:
                out.append(cur)
        return out
    cur = ""
    for word in text.split(" "):
        test = (cur + " " + word).strip()
        if cur and measure(test) > max_w:
            lines.append(cur)
            cur = word
        else:
            cur = test
    if cur:
        lines.append(cur)
    return lines


BASIC = ImageFont.Layout.BASIC


def font_for(lang, size):
    if lang in RTL:
        if not features.check("raqm"):
            sys.exit("Arabic needs libraqm: run with DYLD_FALLBACK_LIBRARY_PATH=/opt/homebrew/lib")
        return ImageFont.truetype(FONT_AR[0], size, index=FONT_AR[1], layout_engine=ImageFont.Layout.RAQM)
    if lang == "ko":
        return ImageFont.truetype(FONT_KO, size, layout_engine=BASIC)
    if lang == "zh-hant":
        return ImageFont.truetype(FONT_HANT[0], size, index=FONT_HANT[1], layout_engine=BASIC)
    return ImageFont.truetype(FONT_JA if lang == "ja" else FONT_LATIN, size, layout_engine=BASIC)


def render(text, author, bg_file, lang):
    bg = Image.open(os.path.join(ROOT, "img/wallpapers/bg", bg_file)).convert("RGB")
    s = H / bg.height
    bw = round(bg.width * s)
    bg = bg.resize((bw, H), Image.LANCZOS).crop(((bw - W) // 2, 0, (bw - W) // 2 + W, H))

    # The scrim: a light veil over everything, deeper behind the words.
    shade = Image.new("L", (1, H))
    stops = [(0, .16), (.30, .10), (.50, .34), (.80, .34), (1, .20)]
    for y in range(H):
        t = y / H
        for (a, va), (b, vb) in zip(stops, stops[1:]):
            if a <= t <= b:
                v = va + (vb - va) * (t - a) / (b - a)
                break
        shade.putpixel((0, y), int(v * 255))
    shade = shade.resize((W, H))
    bg = Image.composite(Image.new("RGB", (W, H), (0, 0, 0)), bg, shade)

    size = text_size(text, lang in CJK)
    font = font_for(lang, size)
    rtl = lang in RTL
    lines = wrap(text, font, LAYOUT["max_w"], lang in BY_CHAR, rtl)
    lh = size * LAYOUT["line_h"]
    asize = round(size * LAYOUT["author_scale"])
    afont = font_for(lang, asize)
    block = len(lines) * lh + ((size * LAYOUT["author_gap"] + asize * 1.3) if author else 0)
    top = max(H * LAYOUT["top_min"], H * LAYOUT["center"] - block / 2)

    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ink = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ds, di = ImageDraw.Draw(shadow), ImageDraw.Draw(ink)

    def put(y, s, f, fill, rtl=False):
        # Arabic runs right to left, centred on the same x; no letter-spacing
        # anywhere. The mark is always left to right.
        d = "rtl" if rtl else None
        x = (W - f.getlength(s, direction=d)) / 2
        ds.text((x, y + 3), s, font=f, fill=(0, 0, 0, 110), direction=d)
        di.text((x, y), s, font=f, fill=fill, direction=d)

    y = top
    for ln in lines:
        put(y + (lh - size) / 2, ln, font, (255, 255, 255, 255), rtl)
        y += lh
    if author:
        y += size * LAYOUT["author_gap"]
        put(y, author, afont, (255, 255, 255, 214), rtl)
    mfont = ImageFont.truetype(FONT_LATIN, LAYOUT["mark_size"], layout_engine=BASIC)
    put(H * LAYOUT["mark_y"], "mydailies.app", mfont, (255, 255, 255, 150))

    shadow = shadow.filter(ImageFilter.GaussianBlur(9))
    out = bg.convert("RGBA")
    out.alpha_composite(shadow)
    out.alpha_composite(ink)
    return out.convert("RGB")


# ------------------------------------------------------------------- data

def short(qid):
    return qid.split("-")[0]


def slugify(s):
    # Norwegian æ and ø have no accent to strip, so they are spelled out first
    # (the way the Norwegian page slugs are), or "være" would name a file "vre".
    # Polish ł is the same: "miłość" would be "mio", so it is spelled l.
    s = s.translate(str.maketrans({"æ": "ae", "Æ": "Ae", "ø": "o", "Ø": "O", "ł": "l", "Ł": "L"}))
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    words = re.findall(r"[a-z0-9]+", s.lower())
    return "-".join(words[:8])


def esc(s):
    return html.escape(s, quote=True)


# Where each page's lines start in the background list, and how far apart
# neighbors sit. The first two are the original pages' and must not change:
# an envelope link names its background by position.
_BG_START = {"wallpapers": (3, 7), "encouragement": (1, 5), "inspirational": (9, 7), "positive": (12, 5),
             "friend": (6, 7), "love": (4, 3), "morning": (10, 5)}


def items(page):
    """A page's lines in page order, each with its group, its place in the
    group and its background."""
    start, step = _BG_START[page["key"]]
    out, i = [], 0
    for g in page["groups"]:
        for gi, it in enumerate(LINES[page["key"]][g]):
            out.append(dict(it, mood=g, occ=g, gi=gi, k=(i * step + start) % len(BGS)))
            i += 1
    return out


def items_in(page, lang):
    """The page's lines that exist in `lang`. A few lines have no
    translation in some language (the app withdrew a doubtful one); that
    language's page leaves them out, and /e/ falls back to the English."""
    return [it for it in items(page) if base(lang) in it["text"]]


def page_by_key(key):
    return next(p for p in C.PAGES if p["key"] == key)


def author_of(it, lang):
    return (it["author"] or {}).get(base(lang)) or ""


def write_lines_js():
    """play-lines.js: every line by its short id, for the maker, the composer
    and /e/, which looks a sealed line up by id rather than carrying its text
    in the link (so a link can only ever open to one of these lines). `sets`
    holds each page's groups, its address in each language, and what its
    "more" link is called on an opened envelope."""
    lines, sets = {}, {}
    for page in C.PAGES:
        groups = {g: [] for g in page["groups"]}
        for it in items(page):
            sid = short(it["id"])
            groups[it["mood"]].append([sid, it["k"]])
            entry = {"t": it["text"], "a": it["author"]}
            if it["mood"] == "named":
                entry["n"] = 1
            assert sid not in lines or lines[sid]["t"] == entry["t"], sid
            lines[sid] = entry
        sets[page["key"]] = {"kind": page["kind"], "groups": groups, "url": page["url"],
                             "more": {l: page["copy"][l].get("more", "") for l in C.LANGS}}
    data = {
        "bg": [b["file"] for b in BGS],
        "bgName": {l: [b["name"][base(l)] for b in BGS] for l in C.LANGS},
        "lines": lines, "sets": sets,
        "wall": sets["wallpapers"]["groups"], "enc": sets["encouragement"]["groups"],
        "wallUrl": C.WALL, "encUrl": C.ENC,
    }
    body = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(ROOT, "play-lines.js"), "w") as f:
        f.write("/* Written by tools/play_pages.py from tools/play/lines.json; do not edit by hand.\n"
                "   Every line here is word for word from the app's assets/quotes.db (see the README). */\n")
        f.write("window.DailiesLines=" + body + ";\n")


# ----------------------------------------------------------------- images

def gallery_file(it, lang):
    lang = base(lang)
    name = slugify(it["text"]["en"] if lang in EN_SLUG else it["text"][lang])
    return "/img/wallpapers/%s/%s.jpg" % (lang, name)


def write_images():
    for lang in C.LANGS:
        if lang in SAME_AS:
            # Its pictures are the other language's, share images included,
            # so their titles must be the same words.
            for page in C.PAGES:
                assert page["copy"][lang]["og_title"] == page["copy"][base(lang)]["og_title"], (page["key"], lang)
            continue
        os.makedirs(os.path.join(ROOT, "img/wallpapers", lang), exist_ok=True)
        for page in C.PAGES:
            if page["kind"] == "wall":
                for it in items_in(page, lang):
                    if not gallery_pick(it, page):
                        continue
                    im = render(it["text"][lang], author_of(it, lang), BGS[it["k"]]["file"], lang)
                    im.resize((540, 1170), Image.LANCZOS).save(
                        ROOT + gallery_file(it, lang), "JPEG", quality=78, optimize=True, progressive=True)
                og_wall(page, lang)
            else:
                og_enc(page, lang)


def gallery_pick(it, page):
    """The first few lines of each group get a picture in the gallery."""
    return it["gi"] < page.get("gallery", 3)


def og_file(page, lang):
    name = {"wallpapers": "og-wallpapers", "encouragement": "og-encouragement"}.get(page["key"], "og-" + page["key"])
    return "/img/wallpapers/%s-%s.jpg" % (name, base(lang))


def rounded(im, r):
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, im.width - 1, im.height - 1), r, fill=255)
    out = Image.new("RGBA", im.size)
    out.paste(im, (0, 0), mask)
    return out


def og_wall(page, lang):
    ground = Image.new("RGB", (1200, 630), (25, 28, 29))
    its = items(page)
    n = len(LINES[page["key"]][page["groups"][0]])
    picks = [next(x for x in its[i:] if lang in x["text"]) for i in (0, 2 * n, n)]
    ph, pw = 560, round(560 * W / H)
    gap = 44
    x0 = (1200 - 3 * pw - 2 * gap) // 2
    for i, it in enumerate(picks):
        im = render(it["text"][lang], author_of(it, lang), BGS[it["k"]]["file"], lang).resize((pw, ph), Image.LANCZOS)
        ground.paste(rounded(im, 26), (x0 + i * (pw + gap), 35), rounded(im, 26))
    ground.save(ROOT + og_file(page, lang), "JPEG", quality=84, optimize=True)


def og_enc(page, lang):
    cjk = lang in CJK
    bg = Image.open(os.path.join(ROOT, "img/wallpapers/bg/sky-cloud-line.jpg")).convert("RGB")
    bg = bg.resize((1200, round(1200 * bg.height / bg.width))).crop((0, 520, 1200, 1150))
    bg = bg.filter(ImageFilter.GaussianBlur(6))
    bg = Image.blend(bg, Image.new("RGB", bg.size, (12, 14, 16)), 0.45)
    d = ImageDraw.Draw(bg)
    # The envelope, the same one /e/ draws.
    ex, ey, ew, eh = 90, 175, 420, 280
    d.rounded_rectangle((ex, ey, ex + ew, ey + eh), 18, fill=(243, 236, 220))
    d.polygon([(ex, ey + 8), (ex + ew // 2, ey + eh * 0.58), (ex + ew, ey + 8)], fill=(230, 220, 199))
    d.line([(ex + 4, ey + eh - 6), (ex + ew // 2, ey + eh * 0.5), (ex + ew - 4, ey + eh - 6)], fill=(214, 202, 178), width=3)
    cx, cy = ex + ew // 2, int(ey + eh * 0.56)
    d.ellipse((cx - 38, cy - 38, cx + 38, cy + 38), fill=(196, 92, 62))
    sf = ImageFont.truetype(FONT_LATIN, 44, layout_engine=BASIC)
    d.text((cx - sf.getlength("D") / 2, cy - 30), "D", font=sf, fill=(250, 238, 222))
    title = page["copy"][lang]["og_title"]
    size = 58 if not cjk else 54
    f = font_for(lang, size)
    rtl = lang in RTL
    lines = wrap(title, f, 560, lang in BY_CHAR, rtl)
    y = 315 - len(lines) * size * 1.25 / 2
    # The title column runs from x 580 to 1140; Arabic sets it flush right.
    for ln in lines:
        if rtl:
            d.text((1140 - f.getlength(ln, direction="rtl"), y), ln, font=f, fill=(255, 255, 255), direction="rtl")
        else:
            d.text((580, y), ln, font=f, fill=(255, 255, 255))
        y += size * 1.25
    mf = ImageFont.truetype(FONT_LATIN, 26, layout_engine=BASIC)
    d.text((1140 - mf.getlength("mydailies.app") if rtl else 580, y + 24), "mydailies.app", font=mf, fill=(220, 214, 200))
    bg.save(ROOT + og_file(page, lang), "JPEG", quality=84, optimize=True)


# ------------------------------------------------------------------ pages

def chrome(lang):
    """The nav and footer of this language's guides hub, so the new pages
    carry exactly what every other page does. languages.py rewrites the
    language menu afterwards."""
    src = open(os.path.join(ROOT, HUB[lang], "index.html")).read()
    nav = re.search(r'<nav class="nav">.*?\n</nav>', src, re.S).group(0)
    foot = re.search(r'<div class="wrap"><footer>.*?</footer></div>', src, re.S).group(0)
    return nav, foot


def badge(lang, ct, where):
    src, w, alt = BADGE[lang]
    token = ct if lang == "en" else ct + "-" + lang
    sf = STOREFRONT.get(lang, "us")
    return ('<span class="store-badges">'
            '<a class="store-badge apple-badge" href="%s" data-download="%s"><img src="%s" width="%d" height="52" alt="%s"></a>'
            '<a class="store-badge play-badge" href="%s" data-download="%s"><img src="%s" width="%d" height="52" alt="%s"></a>'
            '</span>'
            % (STORE.format(sf=sf, ct=token), where, src, w, esc(alt),
               PLAY.format(hl="&amp;hl=" + PLAY_HL[lang], ct=token), where, play_badge_file(lang), play_badge_width(lang), esc(PLAY_ALT[lang])))


def head(lang, title, desc, url, og_title, og_desc, og_img, og_alt, extra_fonts="", extra_css=""):
    return f"""<!DOCTYPE html>
<html lang="{languages.PAGE_LANG.get(lang, HTML_LANG[lang])}"{' dir="rtl"' if lang in RTL else ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="apple-itunes-app" content="app-id=6804210416">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{BASE}{url}">
<meta property="og:type" content="website">
<meta property="og:title" content="{esc(og_title)}">
<meta property="og:description" content="{esc(og_desc)}">
<meta property="og:url" content="{BASE}{url}">
<meta property="og:image" content="{BASE}{og_img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{esc(og_alt)}">
<meta property="og:site_name" content="Dailies">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#191c1d" media="(prefers-color-scheme: dark)">
<meta name="theme-color" content="#f3ecdc" media="(prefers-color-scheme: light)">
<link rel="icon" href="/icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;1,9..144,400&family=Figtree:wght@300;400;500;600;700&family=Courier+Prime:wght@400{extra_fonts}&display=swap">
<link rel="stylesheet" href="/doc.css">
{extra_css}{DEVICE_SCRIPT}
</head>
"""


def faq_html(items, links):
    out = []
    for q, a in items:
        out.append("          <details><summary>%s</summary>\n            <div class=\"details-body\"><p>%s</p></div></details>"
                   % (esc(q), fill_links(esc(a), links)))
    return "\n".join(out)


def faq_ld(items, links=None):
    def plain(a):
        for k, (_, text) in (links or {}).items():
            a = a.replace("{%s}" % k, text)
        return a
    return json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": plain(a)}}
        for q, a in items]}, ensure_ascii=False)


def fill_links(s, links):
    for k, (href, text) in links.items():
        s = s.replace("{%s}" % k, '<a href="%s">%s</a>' % (href, esc(text)))
    return s


def quote_html(text, author, lang, name_ph=None):
    t = esc(text)
    if name_ph is not None:
        t = t.replace("{name}", '<span class="en-name">%s</span>' % esc(name_ph))
    cite = '<cite>%s</cite>' % esc(author) if author else ""
    return '<blockquote><p>%s</p>%s</blockquote>' % (t, cite)


def strings_json(d):
    return '<script type="application/json" id="play-strings">%s</script>' % json.dumps(d, ensure_ascii=False).replace("</", "<\\/")


def open_when(page, lang):
    """A sentence linking the Open When posts that fit this page, in the
    languages that have them."""
    posts = C.OPEN_WHEN_POSTS.get(page["url"]["en"], {}).get(lang)
    if not posts:
        return ""
    links = C.OPEN_WHEN_AND[lang].join('<a href="%s">%s</a>' % (u, esc(t)) for u, t in posts)
    cjk = lang in ("ja", "zh-hant")
    return '    <p class="wp-cross">%s%s%s%s</p>\n' % (esc(C.OPEN_WHEN_LEAD[lang]), "" if cjk else " ", links, "。" if cjk else ".")


def related(page, lang):
    """Links to every other page in this language: how a visitor (and a
    crawler) finds the rest."""
    lis = "\n".join('        <li><a href="%s">%s</a></li>' % (p["url"][lang], esc(p["copy"][lang]["h1"]))
                    for p in C.PAGES if p is not page)
    return """    <nav class="wp-related" aria-label="%s">
      <h2>%s</h2>
      <ul>
%s
      </ul>
    </nav>""" % (esc(C.RELATED[lang]), esc(C.RELATED[lang]), lis)


def page_wall(page, lang):
    c = page["copy"][lang]
    url = page["url"][lang]
    nav, foot = chrome(lang)
    its = items_in(page, lang)
    first = its[0]
    links = {"guide": (C.GUIDE[lang], c["guide_text"]), "other": (C.ENC[lang], c["other_text"])}
    h = head(lang, c["title"], c["desc"], url, c["og_title"], c["og_desc"],
             og_file(page, lang), c["og_alt"], "&family=Lora:wght@400")

    chips = "\n".join('            <button type="button" class="pl-chip" data-mood="%s" aria-pressed="%s">%s</button>'
                      % (m, "true" if i == 0 else "false", esc(c["moods"][m])) for i, m in enumerate(page["groups"]))
    chips += '\n            <button type="button" class="pl-chip pl-chip-own" data-mood="own" aria-pressed="false">%s</button>' % esc(c["own"])
    swatches = "\n".join('            <button type="button" class="wp-sw" data-k="%d" aria-pressed="%s" aria-label="%s"><img src="/img/wallpapers/bg/thumb/%s" width="48" height="85" alt="" loading="lazy"></button>'
                         % (i, "true" if i == first["k"] else "false", esc(b["name"][base(lang)]), b["file"]) for i, b in enumerate(BGS))
    still_alt = c["alt"].format(mood=c["moods"][first["mood"]], text=first["text"][base(lang)])

    gallery = []
    for mood in page["groups"]:
        mi = [it for it in its if it["mood"] == mood]
        figs, more = [], []
        for it in mi:
            sid = short(it["id"])
            a = author_of(it, lang)
            if gallery_pick(it, page):
                alt = c["alt"].format(mood=c["moods"][mood], text=it["text"][base(lang)]) + ((" (%s)" % a) if a else "")
                figs.append(
                    '          <li><a class="wp-pick" href="#maker" data-q="%s" data-k="%d"><img src="%s" width="540" height="1170" alt="%s" loading="lazy"></a>\n'
                    '            %s</li>' % (sid, it["k"], gallery_file(it, lang), esc(alt), quote_html(it["text"][base(lang)], a, lang)))
            else:
                more.append(
                    '          <li>%s<a class="wp-use" href="#maker" data-q="%s" data-k="%d">%s</a></li>'
                    % (quote_html(it["text"][base(lang)], a, lang), sid, it["k"], esc(c["use"])))
        gallery.append(f"""      <section class="wp-mood" id="{mood}">
        <h3>{esc(c["mood_h3"][mood])}</h3>
        <ul class="wp-grid">
{chr(10).join(figs)}
        </ul>
        <ul class="wp-more">
{chr(10).join(more)}
        </ul>
      </section>""")

    iphone = "\n".join("          <li>%s</li>" % s for s in c["iphone"])
    android = "\n".join("          <li>%s</li>" % s for s in c["android"])
    images_ld = {"@context": "https://schema.org", "@type": "CollectionPage", "name": c["h1"], "url": BASE + url,
                 "inLanguage": HTML_LANG[lang], "description": c["desc"],
                 "isPartOf": {"@type": "WebSite", "name": "Dailies", "url": BASE + "/"},
                 "mainEntity": {"@type": "ItemList", "itemListElement": [
                     {"@type": "ListItem", "position": i + 1, "item": {
                         "@type": "ImageObject", "contentUrl": BASE + gallery_file(it, lang),
                         "caption": it["text"][base(lang)], "width": 540, "height": 1170,
                         "creditText": "Dailies", "creator": {"@type": "Organization", "name": "Dailies"},
                         # Google's image metadata fields. The Terms (English only) say these
                         # pictures may be shared for personal, non-commercial use; this page
                         # is where anyone gets them, free.
                         "license": BASE + "/terms/#sharing", "acquireLicensePage": BASE + url,
                         "copyrightNotice": "© 2026 Dailies"}}
                     for i, it in enumerate([it for it in its if gallery_pick(it, page)])]}}

    body = f"""<body>

{nav}

<main>
  <section class="wp-hero">
    <div class="wrap">
      <header class="wp-head">
        <div class="eyebrow">{esc(c["eyebrow"])}</div>
        <h1>{esc(c["h1"])}</h1>
        <p class="lede">{esc(c["lede"])}</p>
      </header>
      <div class="wp-maker" id="maker" data-page="{page["key"]}" data-lang="{lang}" data-q="{short(first["id"])}" data-k="{first["k"]}">
        <div class="wp-phone">
          <img class="wp-still" src="{gallery_file(first, lang)}" width="540" height="1170" alt="{esc(still_alt)}" fetchpriority="high">
          <div class="wp-clock" aria-hidden="true"><span class="wp-date"></span><span class="wp-time">9:41</span></div>
        </div>
        <div class="wp-controls">
          <div class="pl-chips" role="group" aria-label="{esc(c["mood_label"])}">
{chips}
          </div>
          <textarea class="pl-own" rows="3" maxlength="140" aria-label="{esc(c["own_label"])}" placeholder="{esc(c["own_ph"])}" dir="auto" hidden></textarea>
          <div class="pl-linenav">
            <button type="button" class="pl-btn pl-step" data-step="-1" aria-label="{esc(c["prev"])}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg><span>{esc(c["prev_t"])}</span></button>
            <button type="button" class="pl-btn pl-step" data-step="1" aria-label="{esc(c["next"])}"><span>{esc(c["next_t"])}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg></button>
          </div>
          <div class="wp-bglabel">{esc(c["bg_label"])}</div>
          <div class="wp-swatches" role="group" aria-label="{esc(c["bg_label"])}">
{swatches}
          </div>
          <button type="button" class="pl-primary wp-save">{esc(c["save"])}</button>
          <p class="wp-note">{esc(c["note"])}</p>
        </div>
      </div>
    </div>
  </section>

  <div class="wrap wp-body">
    <section class="wp-gallery" id="gallery">
      <h2>{esc(c["gallery_h2"])}</h2>
      <p class="wp-intro">{esc(c["gallery_p"])}</p>
{chr(10).join(gallery)}
    </section>

    <section class="wp-how" id="how">
      <h2>{esc(c["how_h2"])}</h2>
      <div class="wp-steps">
        <div class="wp-step" id="steps-iphone">
          <h3>{esc(c["iphone_h3"])}</h3>
          <ol>
{iphone}
          </ol>
        </div>
        <div class="wp-step" id="steps-android">
          <h3>{esc(c["android_h3"])}</h3>
          <ol>
{android}
          </ol>
        </div>
      </div>
      <p>{fill_links(esc(c["how_more"]), links)}</p>
    </section>

    <section class="wp-faq" id="faq">
      <h2>{esc(c["faq_h2"])}</h2>
      <div class="faq">
{faq_html(c["faq"], links)}
      </div>
    </section>

    <p class="wp-cross">{fill_links(esc(c["cross"]), {"other": (C.ENC[lang], c["cross_text"])})}</p>

{related(page, lang)}
  </div>

  <section class="strip">
    <div class="wrap strip-in">
      <h2>{esc(c["strip_h2"])}</h2>
      <p class="lede">{esc(c["strip_p"])}</p>
      {badge(lang, "web-wallpaper", "page")}
    </div>
  </section>

  {foot}
</main>

{strings_json(dict(c["js"], badge=badge(lang, "web-wallpaper", "wallpaper-saved")))}
<script type="application/ld+json">
{json.dumps(images_ld, ensure_ascii=False)}
</script>
<script type="application/ld+json">
{faq_ld(c["faq"], links)}
</script>

<script src="/play-lines.js" defer></script>
<script src="/play.js" defer></script>
<script src="/wallpaper.js" defer></script>
<script src="/analytics.js"></script>
<script src="/consent.js"></script>
</body>
</html>
"""
    write_page(url, h + body)


def page_enc(page, lang):
    c = page["copy"][lang]
    url = page["url"][lang]
    nav, foot = chrome(lang)
    its = items_in(page, lang)
    first = its[0]
    # The composer's envelope: the app's own (envelope-art.css/.js), with
    # the name written on it in Caveat, as on /sealed/.
    h = head(lang, c["title"], c["desc"], url, c["og_title"], c["og_desc"],
             og_file(page, lang), c["og_alt"], extra_fonts="&family=Caveat:wght@400&family=Yeseva+One",
             extra_css='<link rel="stylesheet" href="/envelope-art.css">\n')

    chips = "\n".join('            <button type="button" class="pl-chip" data-occ="%s" aria-pressed="%s">%s</button>'
                      % (o, "true" if i == 0 else "false", esc(c["occ"][o])) for i, o in enumerate(page["groups"]))
    chips += '\n            <button type="button" class="pl-chip pl-chip-own" data-occ="own" aria-pressed="false">%s</button>' % esc(c["own"])
    steps = "\n".join('          <li><span>%d</span>%s</li>' % (i + 1, esc(st)) for i, st in enumerate(c["steps"]))
    groups = []
    for occ in page["groups"]:
        lis = []
        for it in [x for x in its if x["occ"] == occ]:
            lis.append('          <li>%s<button type="button" class="en-send" data-q="%s" data-k="%d" hidden>%s</button></li>'
                       % (quote_html(it["text"][base(lang)], author_of(it, lang), lang, c["name_ph"] if occ == "named" else None),
                          short(it["id"]), it["k"], esc(c["send"])))
        groups.append(f"""    <section class="en-group" id="{occ}">
      <h2>{esc(c["h2"][occ])}</h2>
      <p class="wp-intro">{esc(c["intro"][occ])}</p>
      <ul class="en-list">
{chr(10).join(lis)}
      </ul>
    </section>""")
    a0 = author_of(first, lang)
    page_ld = {"@context": "https://schema.org", "@type": "WebPage", "name": c["h1"], "url": BASE + url,
               "inLanguage": HTML_LANG[lang], "description": c["desc"],
               "isPartOf": {"@type": "WebSite", "name": "Dailies", "url": BASE + "/"}}

    body = f"""<body>

{nav}

<main>
  <section class="wp-hero en-hero">
    <div class="wrap">
      <header class="wp-head">
        <div class="eyebrow">{esc(c["eyebrow"])}</div>
        <h1>{esc(c["h1"])}</h1>
        <ol class="en-steps">
{steps}
        </ol>
      </header>
      <form class="en-composer ph-no-capture" id="composer" data-page="{page["key"]}" data-lang="{lang}" data-q="{short(first["id"])}" data-k="{first["k"]}" autocomplete="off">
        <div class="pl-chips" role="group" aria-label="{esc(c["occ_label"])}">
{chips}
        </div>
        <div class="en-stage">
          <figure class="pl-card en-card"><img src="/img/wallpapers/bg/{BGS[first["k"]]["file"]}" width="1080" height="1920" alt="" fetchpriority="high"><blockquote class="pl-card-q"><p dir="auto">{esc(first["text"][base(lang)])}</p>{('<cite>%s</cite>' % esc(a0)) if a0 else ''}</blockquote></figure>
        </div>
        <div class="en-under">
          <div class="pl-linenav">
            <button type="button" class="pl-btn pl-step" data-step="-1" aria-label="{esc(c["prev"])}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg><span>{esc(c["prev_t"])}</span></button>
            <button type="button" class="pl-btn pl-step" data-step="1" aria-label="{esc(c["next"])}"><span>{esc(c["next_t"])}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg></button>
          </div>
          <p class="pl-hint" aria-live="polite"></p>
        </div>
        <textarea class="pl-own" rows="3" maxlength="200" aria-label="{esc(c["own_label"])}" placeholder="{esc(c["own_ph"])}" dir="auto" hidden></textarea>
        <div class="en-fields">
          <label class="pl-field"><span>{esc(c["their"])}</span><input type="text" name="to" maxlength="40" autocapitalize="words" spellcheck="false" dir="auto"></label>
          <label class="pl-field"><span>{esc(c["yours"])}</span><input type="text" name="from" maxlength="40" autocapitalize="words" spellcheck="false" dir="auto"></label>
        </div>
      </form>
    </div>
  </section>

  <div class="wrap wp-body">
{chr(10).join(groups)}

    <section class="wp-faq" id="faq">
      <h2>{esc(c["faq_h2"])}</h2>
      <div class="faq">
{faq_html(c["faq"], {})}
      </div>
    </section>

{open_when(page, lang)}    <p class="wp-cross">{fill_links(esc(c["cross"]), {"other": (C.WALL[lang], c["cross_text"])})}</p>

{related(page, lang)}
  </div>

  <section class="strip">
    <div class="wrap strip-in">
      <h2>{esc(c["strip_h2"])}</h2>
      <p class="lede">{esc(c["strip_p"])}</p>
      {badge(lang, "web-envelope", "page")}
    </div>
  </section>

  {foot}
</main>

{strings_json({"need": c["need"], "nameph": c["name_ph"], "ownEmpty": c["own_ph"]})}
<script type="application/ld+json">
{json.dumps(page_ld, ensure_ascii=False)}
</script>
<script type="application/ld+json">
{faq_ld(c["faq"])}
</script>

<script src="/play-lines.js" defer></script>
<script src="/play.js" defer></script>
<script src="/envelope-art.js" defer></script>
<script src="/envelope-seal.js" defer></script>
<script src="/encourage.js" defer></script>
<script src="/analytics.js"></script>
<script src="/consent.js"></script>
</body>
</html>
"""
    write_page(url, h + body)


def write_page(url, text):
    path = os.path.join(ROOT, url.strip("/"), "index.html")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    # Keep what languages.py wrote last time (the hreflang block and the
    # language menu), so running this script alone leaves the page in step.
    if os.path.exists(path):
        old = open(path).read()
        m = re.search(r'(<link rel="canonical"[^>]*>\n)((?:<link rel="alternate"[^>]*>\n|<script>/\* Written by tools/languages\.py.*?</script>\n)+)', old, re.S)
        if m:
            text = text.replace(m.group(1), m.group(1) + m.group(2), 1)
    with open(path, "w") as f:
        f.write(text)


def thumbs():
    os.makedirs(os.path.join(ROOT, "img/wallpapers/bg/thumb"), exist_ok=True)
    for b in BGS:
        im = Image.open(os.path.join(ROOT, "img/wallpapers/bg", b["file"])).convert("RGB")
        im.resize((96, 170), Image.LANCZOS).save(os.path.join(ROOT, "img/wallpapers/bg/thumb", b["file"]),
                                                 "JPEG", quality=72, optimize=True)


def main():
    write_lines_js()
    if "--pages-only" not in sys.argv:
        thumbs()
        write_images()
    for page in C.PAGES:
        for lang in C.LANGS:
            (page_wall if page["kind"] == "wall" else page_enc)(page, lang)
    print("wrote", ", ".join(p["url"]["en"] for p in C.PAGES), "and their translations")


if __name__ == "__main__":
    main()
