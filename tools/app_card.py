#!/usr/bin/env python3
"""
Writes the app card into the guides: a small Dailies card that sits right
after the part of a guide that answers its question (for the notification
guides, after the comparison table), long before the "Dailies" section and
the badges at the end of the page, which most readers never reach.

The card is one real capture from the app (a notification or a widget, in the
page's language), one line, and both stores' badges, the same badges every
other spot on the site uses (play_pages.badge: the page language's artwork,
its storefront, a phone sees only its own store's). It is on only for the
languages in PAGES below; the Japanese guides are the first.

The comparison pages about quote apps carry a card too, in every language,
right after "The short answer" (COMPARE below): a quote from the app on one
of its photographs, the same line and the same badges. tools/roundup_pages.py writes
its pages without one, so run this script after it.

Run it from the root of the repo after changing a line, a picture or the list
of pages:

    python3 tools/app_card.py           # write the card into every page in PAGES
    python3 tools/app_card.py --check   # say which pages are out of step, change nothing
    python3 tools/app_card.py --images  # remake the Android pictures and the cards' photographs

The card sits between the comments <!-- app-card --> and <!-- /app-card -->,
right after the </section> of the section named in PAGES. Running the script
again replaces it, so it is safe to move a card or change its line. Taking a
page out of PAGES does not remove its card: delete the marked block by hand.

Measuring it
------------
App Store Connect: the card's badges carry their own campaign token,
`web-guidecard-<lang>` (`web-guidecard-ja`), so its downloads read apart from
the `web-guides-<lang>` badges at the bottom of the same guides. Google Play
gets the same token as utm_campaign in the install referrer. Every token is
listed in the ct table in docs/website-playbook.md (dailies repo).

On the comparison pages the token is `web-comparecard-<lang>`.

PostHog (website project): the badges say data-download="guide_card", so a
tap is `download_clicked` with `location: guide_card` (`compare_card` on the
comparison pages) (analytics.js), and the page's URL is on the event as always.

Pictures
--------
Every picture on a guide is a capture of the real app, never a drawing of one. The iOS
ones are the guides' own zoomed captures (img/guides/<lang>/zoom-*.jpg). The
Android ones are cut from the Play Store raw captures in the app repo
(playstore/screenshots/raw-captures/phone-<locale>/), which --images reads
from the dailies repo next to this one (or $DAILIES_REPO).
"""

import os
import re
import sys

from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import languages as L  # noqa: E402  (the table of pages)
import play_pages as P  # noqa: E402  (badge(): the site's one way to write the badges)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def app_repo():
    """The dailies repo: $DAILIES_REPO, else a `dailies` folder next to this
    repo or next to any folder above it (a worktree sits deeper)."""
    if os.environ.get("DAILIES_REPO"):
        return os.environ["DAILIES_REPO"]
    d = ROOT
    while os.path.dirname(d) != d:
        d = os.path.dirname(d)
        if os.path.exists(os.path.join(d, "dailies", "pubspec.yaml")):
            return os.path.join(d, "dailies")
    raise SystemExit("no dailies repo found; set DAILIES_REPO")

CT = "web-guidecard"      # + "-<lang>", by play_pages.badge
LOCATION = "guide_card"   # data-download, PostHog's `location`

START, END = "<!-- app-card -->", "<!-- /app-card -->"

# The pictures and lines, by language and kind. Each kind: the picture, its
# size, its alt text, and the card's one line in the page's language, in the
# polite register the app's own Japanese uses. A | marks where the line may
# break: Japanese has no spaces, and a browser would otherwise break it
# anywhere, mid-word on a phone.
VARIANTS = {
    "ja": {
        "notification": (
            "/img/guides/ja/zoom-lock-notification.jpg", 1100, 400,
            "ロック画面に届いた Dailies の通知。ウィリアム・ジェームズの「どんな人間であるかは、何をするかに表れる。」",
            "こんな言葉が、|毎日ちがうタイミングで届きます。"),
        "widget": (
            "/img/guides/ja/zoom-home-widget.jpg", 1100, 600,
            "iPhone のホーム画面の上部にある Dailies のウィジェット。サミュエル・ジョンソンの「自分でできることは、自分でやるしかない。」",
            "こんな言葉が、|毎日ホーム画面に表示されます。"),
        "lock": (
            "/img/guides/ja/zoom-lock-widget.jpg", 1100, 567,
            "時計の下に、ヴィクトル・ユーゴーの「美を愛することは、光を見ることだ。」が表示された iPhone のロック画面",
            "こんな言葉が、|毎日ロック画面に表示されます。"),
        "android-notification": (
            "/img/guides/ja/zoom-android-notification.jpg", 1080, 300,
            "Android のロック画面に届いた Dailies の通知。「あなたの最高の仕事は、まだこれからだ。」",
            "こんな言葉が、|毎日ちがうタイミングで届きます。"),
        "android-widget": (
            "/img/guides/ja/zoom-android-widget.jpg", 1080, 648,
            "Android のホーム画面にある Dailies のウィジェット。「雨のあとには晴れが来る。永遠に続く嵐はない。」",
            "こんな言葉が、|毎日ホーム画面に表示されます。"),
    },
}

# The Android pictures: (picture, capture in the app repo, crop box).
ANDROID_SHOTS = [
    ("/img/guides/ja/zoom-android-notification.jpg",
     "playstore/screenshots/raw-captures/phone-ja/lockscreen_raw.png", (0, 505, 1080, 805)),
    ("/img/guides/ja/zoom-android-widget.jpg",
     "playstore/screenshots/raw-captures/phone-ja/widget.png", (0, 395, 1080, 1043)),
]

# Where the card goes, by language: (page, the section it follows, kind).
# The section is the one that answers the question the guide's title asks.
# Pages the most search visitors land on first.
PAGES = {
    "ja": [
        ("ja/guides/iphone-notification-center", "difference", "notification"),
        ("ja/guides/iphone-notification-banner-style", "steps", "notification"),
        ("ja/guides/turn-on-notifications-iphone", "steps", "notification"),
        ("ja/guides/iphone-notifications-not-working", "fixes", "notification"),
        ("ja/guides/iphone-notification-summary", "on", "notification"),
        ("ja/guides/hide-notification-previews-iphone", "all", "notification"),
        ("ja/guides/iphone-focus-notifications", "apps", "notification"),
        ("ja/guides/iphone-standby", "on", "lock"),
        ("ja/guides/motivational-quotes-at-random-times", "why", "notification"),
        ("ja/guides/new-iphone-setup", "steps", "lock"),
        ("ja/guides/quotes-on-your-iphone-lock-screen", "ways", "lock"),
        ("ja/guides/affirmations-on-iphone-lock-screen", "ways", "lock"),
        ("ja/guides/bible-verse-on-iphone-lock-screen", "ways", "lock"),
        ("ja/guides/quote-wallpaper-iphone", "first", "lock"),
        ("ja/guides/iphone-lock-screen-ideas", "setups", "lock"),
        ("ja/guides/christmas-lock-screen-ideas", "setups", "lock"),
        ("ja/guides/customize-iphone-lock-screen", "steps", "lock"),
        ("ja/guides/change-or-delete-lock-screen-iphone", "steps", "lock"),
        ("ja/guides/focus-lock-screen-iphone", "settings", "lock"),
        ("ja/guides/add-a-widget-to-your-home-screen", "steps", "widget"),
        ("ja/guides/add-widgets-on-ipad", "steps", "widget"),
        ("ja/guides/aesthetic-quote-widget-iphone", "steps", "widget"),
        ("ja/guides/clear-widgets-iphone", "widgets", "widget"),
        ("ja/guides/iphone-widget-not-updating", "fixes", "widget"),
        ("ja/guides/android-notifications-delayed", "fixes", "android-notification"),
        ("ja/guides/add-a-widget-on-android", "steps", "android-widget"),
        ("ja/guides/quotes-on-your-android-home-screen", "ways", "android-widget"),
    ],
}

INDENT = "      "


def phrases(line):
    parts = line.split("|")
    if len(parts) == 1:
        return P.esc(line)
    return "".join('<span>%s</span>' % P.esc(p) for p in parts)


def card(lang, variant):
    src, w, h, alt, line = variant
    return (
        f'{START}\n'
        f'{INDENT}<aside class="app-card">\n'
        f'{INDENT}  <figure class="app-card-shot"><img src="{src}" width="{w}" height="{h}" loading="lazy" alt="{P.esc(alt)}"></figure>\n'
        f'{INDENT}  <div class="app-card-body">\n'
        f'{INDENT}    <p class="app-card-line">{phrases(line)}</p>\n'
        f'{INDENT}    {P.badge(lang, CT, LOCATION)}\n'
        f'{INDENT}  </div>\n'
        f'{INDENT}</aside>\n'
        f'{INDENT}{END}'
    )


# The comparison pages: a quote from the app on one of its photographs, as
# text, so it is sharp and readable at every size. WORDS: the card's line for
# a quote and for a verse (only where the Bible page exists).
COMPARE_CT = "web-comparecard"
COMPARE_LOCATION = "compare_card"
COMPARE = {  # English address: kind of card
    "/compare/best-motivational-quote-apps/": "quote",
    "/compare/best-daily-motivational-quote-apps/": "quote",
    "/compare/best-motivational-apps/": "quote",
    "/compare/best-affirmation-apps/": "quote",
    "/compare/motivation-app-alternatives/": "quote",
    "/compare/dailies-vs-motivation/": "quote",
    "/compare/top-10-quote-widget-apps/": "quote",
    "/compare/best-quote-widget-apps-android/": "android",
    "/compare/best-bible-verse-widget-apps/": "bible",
}

WORDS = {
    "en": {"quote": "Quotes like this, on your Home Screen every day.",
           "android": "Quotes like this, on your Home screen every day.",
           "bible": "Verses like this, on your Home Screen every day."},
    "es": {"quote": "Frases como esta, cada día en tu pantalla de inicio.",
           "bible": "Versículos como este, cada día en tu pantalla de inicio."},
    "es-es": {"quote": "Frases como esta, cada día en tu pantalla de inicio.",
              "bible": "Versículos como este, cada día en tu pantalla de inicio."},
    "pt": {"quote": "Frases como esta, todos os dias na sua Tela de Início.",
           "android": "Frases como esta, todos os dias na sua tela inicial.",
           "bible": "Versículos como este, todos os dias na sua Tela de Início."},
    "fr": {"quote": "Des citations comme celle-ci, chaque jour sur ton écran d’accueil."},
    "de": {"quote": "Zitate wie dieses, jeden Tag auf deinem Home-Bildschirm.",
           "android": "Zitate wie dieses, jeden Tag auf deinem Startbildschirm.",
           "bible": "Bibelverse wie dieser, jeden Tag auf deinem Home-Bildschirm."},
    "ja": {"quote": "こんな言葉が、|毎日ホーム画面に表示されます。"},
    "it": {"quote": "Frasi come questa, ogni giorno sulla schermata Home.",
           "bible": "Versetti come questo, ogni giorno sulla schermata Home."},
    "ko": {"quote": "이런 글귀가 매일 홈 화면에 나와요."},
    "zh-hant": {"quote": "這樣的句子，|每天出現在你的主畫面上。"},
    "nl": {"quote": "Quotes zoals deze, elke dag op je beginscherm.",
           "android": "Quotes zoals deze, elke dag op je startscherm."},
    "sv": {"quote": "Citat som det här, varje dag på hemskärmen.",
           "android": "Citat som det här, varje dag på startskärmen."},
    "ar": {"quote": "اقتباسات كهذه، كل يوم على الشاشة الرئيسية."},
    "no": {"quote": "Sitater som dette, hver dag på Hjem-skjermen.",
           "android": "Sitater som dette, hver dag på startskjermen."},
    "pl": {"quote": "Takie cytaty, codziennie na ekranie głównym."},
}

# The quote and the verse, as the app has them. A | is a line break point.
# The app has no German or Portuguese for this quote; those two are written here.
QUOTES = {
    "en": "Each morning, you get to decide who shows up.",
    "es": "Cada mañana puedes decidir qué versión de ti se presenta.",
    "es-es": "Cada mañana puedes decidir qué versión de ti se presenta.",
    "pt": "Toda manhã, você decide quem vai ser naquele dia.",
    "fr": "Chaque matin, c’est toi qui décides qui se présente.",
    "de": "Jeden Morgen entscheidest du, wer du heute sein willst.",
    "ja": "毎朝、どんな自分で|一日を始めるかは、|自分で決められる。",
    "it": "Ogni mattina decidi tu quale versione di te si presenta.",
    "ko": "아침마다 어떤 모습으로 하루를 맞을지 스스로 정할 수 있다.",
    "zh-hant": "每天早上，|出場的是哪個你，|由你決定。",
    "nl": "Elke ochtend mag je zelf beslissen wie er opstaat.",
    "sv": "Varje morgon får du bestämma vem du ska vara.",
    "ar": "كل صباح، القرار لك: أي نسخة منك ستحضر.",
    "no": "Hver morgen får du bestemme hvem som møter opp.",
    "pl": "Każdego ranka to ty decydujesz, kim dziś będziesz.",
}
VERSES = {
    "en": ("The LORD is my shepherd; I shall lack nothing.", "Psalm 23:1"),
    "es": ("Jehová es mi pastor; nada me faltará.", "Salmos 23:1"),
    "es-es": ("Jehová es mi pastor; nada me faltará.", "Salmos 23:1"),
    "pt": ("O Senhor é o meu pastor, nada me faltará.", "Salmos 23:1"),
    "de": ("Der HERR ist mein Hirte; mir wird nichts mangeln.", "Psalm 23,1"),
    "it": ("L’Eterno è il mio pastore, nulla mi mancherà.", "Salmi 23:1"),
}

# The photographs: (picture, the app background it is cut from, crop box).
PHOTOS = {
    "quote": ("/img/cards/blue-ridges.jpg", "mtn-blue-ridges", (0, 560, 1080, 1180)),
    "verse": ("/img/cards/first-light.jpg", "field-first-light", (0, 470, 1080, 1090)),
}


def quote_card(lang, kind):
    verse = kind == "bible"
    text, ref = VERSES[lang] if verse else (QUOTES[lang], "")
    src, _, (x0, y0, x1, y1) = PHOTOS["verse" if verse else "quote"]
    words = WORDS[lang]
    line = words.get(kind, words["quote"])
    cite = "<cite>%s</cite>" % P.esc(ref) if ref else ""
    return (
        f'{START}\n'
        f'{INDENT}<aside class="app-card">\n'
        f'{INDENT}  <div class="app-card-quote"><img src="{src}" width="{x1 - x0}" height="{y1 - y0}" loading="lazy" alt=""><p>{phrases(text)}{cite}</p></div>\n'
        f'{INDENT}  <div class="app-card-body">\n'
        f'{INDENT}    <p class="app-card-line">{phrases(line)}</p>\n'
        f'{INDENT}    {P.badge(lang, COMPARE_CT, COMPARE_LOCATION)}\n'
        f'{INDENT}  </div>\n'
        f'{INDENT}</aside>\n'
        f'{INDENT}{END}'
    )


def placements():
    """Every card on the site: (page, section it follows, the card)."""
    for lang, pages in PAGES.items():
        for rel, after, kind in pages:
            yield rel, after, card(lang, VARIANTS[lang][kind])
    for row in L.PAGES:
        kind = COMPARE.get(row[0])
        if not kind:
            continue
        for (lang, *_), path in zip(L.LANGS, row):
            if path:
                yield path.strip("/"), "short", quote_card(lang, kind)


OLD = re.compile(r"\n\n[ \t]*" + re.escape(START) + r".*?" + re.escape(END), re.S)


def place(page, after, html):
    """The page with its card (if any) taken out and `html` put back right
    after the section `after`."""
    page = OLD.sub("", page)
    m = re.search(r'<section id="%s"[^>]*>' % re.escape(after), page)
    if not m:
        raise SystemExit("no <section id=\"%s\">" % after)
    end = page.index("</section>", m.end()) + len("</section>")
    return page[:end] + "\n\n" + INDENT + html + page[end:]


def make_images():
    for out, src, box in ANDROID_SHOTS:
        path = os.path.join(app_repo(), src)
        if not os.path.exists(path):
            raise SystemExit("missing %s" % path)
        Image.open(path).convert("RGB").crop(box).save(ROOT + out, "JPEG", quality=84, optimize=True)
        print("wrote", out)
    os.makedirs(ROOT + "/img/cards", exist_ok=True)
    for out, bg, box in PHOTOS.values():
        Image.open("%s/img/wallpapers/bg/%s.jpg" % (ROOT, bg)).convert("RGB").crop(box).save(
            ROOT + out, "JPEG", quality=82, optimize=True)
        print("wrote", out)


def main():
    if "--images" in sys.argv:
        make_images()
        return
    check = "--check" in sys.argv
    stale = []
    for rel, after, html in placements():
        path = os.path.join(ROOT, rel, "index.html")
        src = open(path, encoding="utf-8").read()
        out = place(src, after, html)
        if out != src:
            stale.append(rel)
            if not check:
                open(path, "w", encoding="utf-8").write(out)
    verb = "out of step" if check else "rewrote"
    print("%s %d page(s)" % (verb, len(stale)) + "".join("\n  /%s/" % s for s in stale))
    if check and stale:
        sys.exit(1)


if __name__ == "__main__":
    main()
