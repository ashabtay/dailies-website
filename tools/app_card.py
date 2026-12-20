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

The comparison pages about quote apps carry the same card in every language,
right after "The short answer" (COMPARE below). tools/roundup_pages.py writes
its pages without one, so run this script after it.

Run it from the root of the repo after changing a line, a picture or the list
of pages:

    python3 tools/app_card.py           # write the card into every page in PAGES
    python3 tools/app_card.py --check   # say which pages are out of step, change nothing
    python3 tools/app_card.py --images  # remake the Android pictures from the app repo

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
Every picture is a capture of the real app, never a drawing of one. The iOS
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
] + [
    ("/img/guides/%szoom-android-widget.jpg" % ("" if lang == "en" else lang + "/"),
     "playstore/screenshots/raw-captures/%s/widget.png" % folder, (0, top, 1080, top + 648))
    for lang, folder, top in (
        ("en", "phone", 510), ("es", "phone-es-MX", 395), ("pt", "phone-pt-BR", 395),
        ("fr", "phone-fr-FR", 395), ("de", "phone-de-DE", 395), ("ja", "phone-ja", 395),
        ("it", "phone-it", 442), ("ko", "phone-ko", 506), ("zh-hant", "phone-zh-Hant", 442),
        ("nl", "phone-nl-NL", 395), ("sv", "phone-sv", 510), ("ar", "phone-ar-SA", 510),
        ("no", "phone-no", 442), ("pl", "phone-pl", 510))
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


def card(lang, variant, ct, location):
    src, w, h, alt, line = variant
    return (
        f'{START}\n'
        f'{INDENT}<aside class="app-card">\n'
        f'{INDENT}  <figure class="app-card-shot"><img src="{src}" width="{w}" height="{h}" loading="lazy" alt="{P.esc(alt)}"></figure>\n'
        f'{INDENT}  <div class="app-card-body">\n'
        f'{INDENT}    <p class="app-card-line">{phrases(line)}</p>\n'
        f'{INDENT}    {P.badge(lang, ct, location)}\n'
        f'{INDENT}  </div>\n'
        f'{INDENT}</aside>\n'
        f'{INDENT}{END}'
    )


# The comparison pages. WORDS: the card's line for a quote and for a verse
# (only where the Bible page exists). ALTS: the pictures' alt text.
COMPARE_CT = "web-comparecard"
COMPARE_LOCATION = "compare_card"
COMPARE = {  # English address: kind of card
    "/compare/best-motivational-quote-apps/": "widget",
    "/compare/best-daily-motivational-quote-apps/": "widget",
    "/compare/best-free-motivational-quote-apps/": "widget",
    "/compare/best-motivational-apps/": "widget",
    "/compare/best-affirmation-apps/": "widget",
    "/compare/motivation-app-alternatives/": "widget",
    "/compare/dailies-vs-motivation/": "widget",
    "/compare/top-10-quote-widget-apps/": "widget",
    "/compare/best-quote-widget-apps-android/": "android-widget",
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

ALTS = {
    "en": {
        "widget": 'A Dailies widget at the top of an iPhone Home Screen showing What can be done, you must do for yourself, Samuel Johnson',
        "android": 'The Dailies widget on an Android Home screen: “After the rain comes the sun. No storm lasts forever.”',
        "bible": 'An iPhone Home Screen with a Dailies widget showing They are new every morning. Great is your faithfulness, Lamentations 3:23',
    },
    "es": {
        "widget": 'Un widget de Dailies arriba de la pantalla de inicio de un iPhone con la frase Lo que se puede hacer, tienes que hacerlo tú, de Samuel Johnson',
        "android": 'El widget de Dailies en la pantalla de inicio de Android: “Después de la lluvia sale el sol. Ninguna tormenta dura para siempre.”',
        "bible": 'La pantalla de inicio de un iPhone con un widget de Dailies que muestra Nuevas son cada mañana; grande es tu fidelidad, Lamentaciones 3:23',
    },
    "pt": {
        "widget": 'Um widget do Dailies no alto da Tela de Início de um iPhone mostrando O que pode ser feito, você precisa fazer por conta própria, de Samuel Johnson',
        "android": 'O widget do Dailies na tela inicial do Android: “Depois da chuva vem o sol. Nenhuma tempestade dura para sempre.”',
        "bible": 'Uma Tela de Início de iPhone com um widget do Dailies mostrando Novas são cada manhã; grande é a tua fidelidade, Lamentações 3:23',
    },
    "fr": {
        "widget": 'Un widget Dailies en haut de l’écran d’accueil d’un iPhone avec la citation Ce qui peut être fait, tu dois le faire toi-même, de Samuel Johnson',
        "android": 'Le widget Dailies sur l’écran d’accueil d’Android\xa0: «\xa0Après la pluie, le beau temps. Aucune tempête ne dure éternellement.\xa0»',
    },
    "de": {
        "widget": 'Ein Dailies-Widget oben auf dem Home-Bildschirm eines iPhone mit dem Zitat „Was getan werden kann, musst du selbst tun.“ von Samuel Johnson',
        "android": 'Das Dailies-Widget auf einem Android-Startbildschirm: „Auf Regen folgt Sonnenschein. Kein Sturm dauert ewig.“',
        "bible": 'Der Home-Bildschirm eines iPhone mit einem Dailies-Widget, das „Sie ist alle Morgen neu, und deine Treue ist groß.“ zeigt, Klagelieder 3,23',
    },
    "ja": {
        "widget": 'iPhone のホーム画面の上部にある Dailies のウィジェット。サミュエル・ジョンソンの「自分でできることは、自分でやるしかない。」',
        "android": 'Android のホーム画面にある Dailies のウィジェット。「雨のあとには晴れが来る。永遠に続く嵐はない。」',
    },
    "it": {
        "widget": 'Un widget di Dailies in cima alla schermata Home di un iPhone con una frase di Samuel Johnson',
        "android": 'Il widget di Dailies sulla schermata Home di Android: «Dopo la pioggia torna il sole. Nessuna tempesta dura per sempre.»',
        "bible": 'La schermata Home di un iPhone con un widget di Dailies che mostra Si rinnovano ogni mattina. Grande è la tua fedeltà!, Lamentazioni 3:23',
    },
    "ko": {
        "widget": 'iPhone 홈 화면 맨 위의 Dailies 위젯. 새뮤얼 존슨의 글귀(What can be done, you must do for yourself)',
        "android": 'Android 홈 화면의 Dailies 위젯. “비가 그치면 해가 뜬다. 영원히 계속되는 폭풍은 없다.”',
    },
    "zh-hant": {
        "widget": 'iPhone 主畫面頂端的 Dailies 小工具，顯示山繆·約翰生的句子「能做的事，你必須自己去做。」',
        "android": 'Android 主畫面上的 Dailies 小工具：「雨過總會天晴。沒有永遠不停的風暴。」',
    },
    "nl": {
        "widget": 'Een widget van Dailies bovenaan het beginscherm van een iPhone met een quote van Samuel Johnson',
        "android": 'De widget van Dailies op een Android-startscherm: “Na regen komt zonneschijn. Geen storm duurt eeuwig.”',
    },
    "sv": {
        "widget": 'En widget från Dailies högst upp på hemskärmen på en iPhone, med ett citat av Samuel Johnson',
        "android": 'Widgeten från Dailies på startskärmen i Android: ”Efter regn kommer solsken. Ingen storm varar för evigt.”',
    },
    "ar": {
        "widget": 'أداة من Dailies في أعلى الشاشة الرئيسية في iPhone تعرض الاقتباس «ما يمكن فعله، فعلى المرء أن يفعله بنفسه»، صامويل جونسون',
        "android": 'أداة Dailies على الشاشة الرئيسية في Android: «بعد المطر تشرق الشمس، ولا عاصفة تدوم إلى الأبد.»',
    },
    "es-es": {
        "widget": 'Un widget de Dailies en la parte superior de la pantalla de inicio de un iPhone con la frase Lo que se puede hacer, tienes que hacerlo tú, de Samuel Johnson',
        "android": 'El widget de Dailies en la pantalla de inicio de Android: “Después de la lluvia sale el sol. Ninguna tormenta dura para siempre.”',
        "bible": 'La pantalla de inicio de un iPhone con un widget de Dailies que muestra Nuevas son cada mañana; grande es tu fidelidad, Lamentaciones 3:23',
    },
    "no": {
        "widget": 'En Dailies-widget øverst på Hjem-skjermen på en iPhone med et sitat av Samuel Johnson',
        "android": 'Dailies-widgeten på startskjermen i Android: «Etter regn kommer solskinn. Ingen storm varer evig.»',
    },
    "pl": {
        "widget": 'Widżet Dailies na górze ekranu głównego iPhone’a z cytatem Samuela Johnsona',
        "android": 'Widżet Dailies na ekranie głównym Androida: „Po deszczu wychodzi słońce. Żadna burza nie trwa wiecznie.”',
    },
}


def compare_variant(lang, kind):
    d = "" if lang == "en" else lang + "/"
    words, alts = WORDS[lang], ALTS[lang]
    if kind == "android-widget":
        # The Spain pages show the Latin American capture: same app, same words.
        d = "es/" if lang == "es-es" else d
        return ("/img/guides/%szoom-android-widget.jpg" % d, 1080, 648,
                alts["android"], words.get("android", words["quote"]))
    if kind == "bible":
        return ("/img/guides/%szoom-bible-home.jpg" % d, 1100, 600, alts["bible"], words["bible"])
    return ("/img/guides/%szoom-home-widget.jpg" % d, 1100, 600, alts["widget"], words["quote"])


def placements():
    """Every card on the site: (page, section it follows, the card)."""
    for lang, pages in PAGES.items():
        for rel, after, kind in pages:
            yield rel, after, card(lang, VARIANTS[lang][kind], CT, LOCATION)
    for row in L.PAGES:
        kind = COMPARE.get(row[0])
        if not kind:
            continue
        for (lang, *_), path in zip(L.LANGS, row):
            if path:
                yield path.strip("/"), "short", card(
                    lang, compare_variant(lang, kind), COMPARE_CT, COMPARE_LOCATION)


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
