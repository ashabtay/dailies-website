"""
The words of "The best free motivational quote apps". tools/roundup_pages.py
turns each entry of PAGES into a page.

Competitor figures are read from each app's own US App Store or Google Play
listing and dated; re-read them before changing the date. A feature is only
claimed when the listing itself describes it.
"""

YEAR = "2026"
PUBLISHED = "2026-12-20"
MODIFIED = "2026-12-20"
READ_LONG = "20 December 2026"
READ_SHORT = "20 Dec 2026"

PLAY = "https://play.google.com/store/apps/details?id="
MOTIVATION = "https://apps.apple.com/us/app/motivation-daily-quotes/id876080126"
MOTIVATION_PLAY = PLAY + "com.hrd.motivation"
DAILYPLUS = "https://apps.apple.com/us/app/motivational-quotes-daily/id1440414093"
DAILYPLUS_PLAY = PLAY + "net.sumitk.quotesmeditation"
SKOL = "https://apps.apple.com/us/app/quotes-daily-inspiration/id627194294"
BRAINY = "https://apps.apple.com/us/app/brainyquote-famous-quotes/id916307096"
ENLIVEN = PLAY + "enliven.motivational.quotes"
QUOTESWIDGET = PLAY + "com.ashwin.apps.android.quoteswidget"


def src(url, name):
    return '<a href="%s" rel="nofollow">%s</a>' % (url, name)


PAGES = {
    "en": {
        "path": "/compare/best-free-motivational-quote-apps/",
        "title": "The best free motivational quote apps in %s | Dailies" % YEAR,
        "description": "Seven motivational quote apps you can use for free on iPhone or Android: what the free version gives you, which ones have ads, and what costs extra.",
        "og_title": "The best free motivational quote apps",
        "og_description": "Seven free motivational quote apps compared: what you get without paying, which ones have ads, and what costs extra.",
        "hub_label": "Free quote apps",
        "h1": "The best free motivational quote apps",
        "lede": "Most quote apps are free to download, and free means something different in each one. Some are paid for by ads, some keep part of the app for a subscription, and one or two have nothing to sell at all. Here is what seven of them give you without paying, on iPhone and Android.",
        "meta2": "Ratings read from the US App Store and Google Play on %s &middot; Dailies described from the shipping build, without figures" % READ_LONG,
        "toc": [
            ("short", "The short answer"),
            ("glance", "At a glance"),
            ("dailies", "Dailies"),
            ("motivation", "Motivation"),
            ("motivational-quotes-daily", "Motivational Quotes Daily+"),
            ("quotes-daily-inspiration", "Quotes Daily Inspiration"),
            ("brainyquote", "BrainyQuote"),
            ("enliven", "Enliven"),
            ("quotes-widget", "Quotes Widget"),
            ("choose", "How to choose"),
            ("faq", "Questions"),
        ],
        "body": """
      <section id="short">
        <h2>The short answer</h2>
        <ul>
          <li><strong>Dailies</strong> if you want a free version with no ads, with quotes that arrive at a different moment each day.</li>
          <li><strong>Motivation</strong> if you want the biggest, best known quote app and do not mind ads.</li>
          <li><strong>Motivational Quotes Daily+</strong> if you want speeches, sounds and quotes in one app, free with ads.</li>
          <li><strong>Quotes Daily Inspiration</strong> if you want a big, simple library of famous quotes on iPhone.</li>
          <li><strong>BrainyQuote</strong> if you like to look up quotes by author and turn them into pictures.</li>
          <li><strong>Enliven</strong> if you want one new quote a day on Android, at a time you choose.</li>
          <li><strong>Quotes Widget</strong> if you want only a widget on Android, with no ads and nothing to buy.</li>
        </ul>
      </section>

      <section id="glance">
        <h2>At a glance</h2>
        <div class="table-scroll">
          <table>
            <tr><th>App</th><th>Runs on</th><th>What you get for free</th><th>Ads</th><th>What costs extra</th><th>Rating, %(short)s</th></tr>
            <tr><td><strong>Dailies</strong></td><td>iPhone, iPad, Android</td><td>A set of topics, backgrounds and typefaces, the widget and notifications</td><td>None</td><td>The whole library, with Premium</td><td>New, too few ratings</td></tr>
            <tr><td><strong>Motivation</strong></td><td>iPhone, iPad, Android</td><td>Quotes by category, reminders and a widget</td><td>Yes</td><td>No ads, all themes and categories, unlimited reminders</td><td>App Store: 4.8 from 1.1M ratings</td></tr>
            <tr><td><strong>Motivational Quotes Daily+</strong></td><td>iPhone, iPad, Android</td><td>Quotes, speeches, sounds and daily reminders</td><td>Yes</td><td>On Android, nothing; the iPhone app has in-app purchases</td><td>Google Play: 4.7 from 321K ratings</td></tr>
            <tr><td><strong>Quotes Daily Inspiration</strong></td><td>iPhone, iPad</td><td>Famous quotes, wallpapers and a daily widget</td><td>Yes</td><td>Has in-app purchases</td><td>App Store: 4.8 from 14.7K ratings</td></tr>
            <tr><td><strong>BrainyQuote</strong></td><td>iPhone, iPad, Apple Watch</td><td>Quotes by author and topic, picture quotes</td><td>None listed</td><td>Nothing listed</td><td>App Store: 4.8 from 919 ratings</td></tr>
            <tr><td><strong>Enliven</strong></td><td>Android</td><td>A year of daily quotes in the Motivation topic</td><td>Yes</td><td>Has in-app purchases</td><td>Google Play: 4.6 from 8.6K ratings</td></tr>
            <tr><td><strong>Quotes Widget</strong></td><td>Android</td><td>Everything</td><td>None</td><td>Nothing</td><td>Google Play: 4.2 from 3.2K ratings</td></tr>
          </table>
        </div>
        <p>All seven are free to download. Prices in this category are tested often, so check the listing before you buy anything.</p>
      </section>

      <section id="dailies">
        <h2>Dailies</h2>
        <p>Dailies sends motivational quotes to your Home Screen, and on iPhone and iPad to your Lock Screen too. The free version comes with a set of topics, backgrounds and typefaces to choose from. You follow the topics you pick, set the hours that suit you, and the quotes arrive at a different moment each day. There are no ads at any tier and no account. Dailies Premium is an optional subscription that opens every topic, background, typeface and effect.</p>
        <p><strong>Best for:</strong> people who want a calm app that gives them a small motivational boost through the day. You can also send a quote to a friend as an <a href="/words-of-encouragement/">Open When letter</a>, free, from the app or from this website. The trade: part of the library is for Premium, and the app is new.</p>
      </section>

      <section id="motivation">
        <h2>Motivation</h2>
        <p>The biggest quote app there is, made by Monkey Taps. For free you can browse quotes by category, save and share them, change the font and colors, set reminders and add a widget. The free version has ads. Premium removes them, unlocks all the themes and categories, and adds unlimited reminders, quote search and your own background photo.</p>
        <p><strong>Best for:</strong> the safe, well-reviewed choice. <a href="/compare/dailies-vs-motivation/">Dailies vs Motivation</a> goes into the differences.</p>
      </section>

      <section id="motivational-quotes-daily">
        <h2>Motivational Quotes Daily+</h2>
        <p>Much more than quotes: speeches, sleep sounds, breathing exercises, and on Android a habit tracker, a focus timer and an alarm clock as well. On Google Play, where it is called Motivational Quotes - Daily, the listing says the app is supported by ads so that everything stays free, and it shows nothing to buy. The iPhone app has ads and in-app purchases.</p>
        <p><strong>Best for:</strong> people who would rather listen than read, and want a lot in one free app.</p>
      </section>

      <section id="quotes-daily-inspiration">
        <h2>Quotes Daily Inspiration</h2>
        <p>Skol Games&rsquo; app is a large library of famous quotes about success, love, life and hope, with a daily widget. You can put a quote on a new background, change the font and save it as a wallpaper. The listing says plainly that the app is supported by advertising.</p>
        <p><strong>Best for:</strong> people who want lots of well-known quotes on an iPhone and do not mind ads.</p>
      </section>

      <section id="brainyquote">
        <h2>BrainyQuote</h2>
        <p>The app of the quotation website. You look up quotes by author or topic, read a quote of the day, and place a quote on a photograph to share or keep as a wallpaper. Its listing shows no ads and no in-app purchases. The latest version there is dated 4 October 2022.</p>
        <p><strong>Best for:</strong> people looking for the right quote for a card, a speech or a post.</p>
      </section>

      <section id="enliven">
        <h2>Enliven</h2>
        <p>An Android app that shows one new quote a day, at the time you choose. The free Motivation topic holds a full year of daily quotes, plus a collection to read straight away. You can save favorites, share them and change the background. Other topics, such as success and hope, are extra. The app contains ads and has in-app purchases.</p>
        <p><strong>Best for:</strong> people who want one quote a day and no more.</p>
      </section>

      <section id="quotes-widget">
        <h2>Quotes Widget</h2>
        <p>A light Android widget by Ashwin Dinesh, completely free, with no ads and nothing to buy. You style the font, color and size, and you can add your own quotes. The latest version on its listing is dated 17 March 2024.</p>
        <p><strong>Best for:</strong> people who want a quote on the Home screen and nothing else. <a href="/compare/best-quote-widget-apps-android/">The best quote widget apps for Android</a> compares it with six others.</p>
      </section>

      <section id="choose">
        <h2>How to choose</h2>
        <p>Ask how the app pays its way. If it is ads, everything may be open, and you will see ads between the quotes. If it is a subscription, the free version is quieter, with a smaller choice. Then try the part you would use every day, the widget or the notifications, before you think about paying. A free version you enjoy for a month is worth more than a trial you forget about.</p>
        <p>For the paid versions too, see <a href="/compare/best-daily-motivational-quote-apps/">the best daily motivational quote apps</a>.</p>
      </section>
""" % {"short": READ_SHORT},
        "faq_h2": "Questions",
        "faq": [
            ("What is the best free motivational quote app?",
             "It depends on what you want for free. Dailies has a free version with no ads, with a set of topics, backgrounds and typefaces to choose from. Motivation is the biggest, with ads in the free version. Motivational Quotes Daily+ offers the most on Android without paying, supported by ads."),
            ("Is there a free quote app with no ads?",
             "Yes. Dailies has no ads at any tier, including the free version, on iPhone, iPad and Android. On Android, Quotes Widget is also free with no ads and nothing to buy."),
            ("Is Dailies free?",
             "Yes, there is a free version with a set of topics, backgrounds and typefaces to choose from. Dailies Premium is an optional subscription that opens the whole library."),
            ("Are there free quote apps in other languages?",
             "Yes. Dailies is in English, Spanish, French, German, Italian, Dutch, Swedish, Norwegian, Polish, Portuguese, Japanese, Korean, Chinese and Arabic, and the quotes are translated along with the app. Motivation is in several languages too."),
        ],
        "sources": """      <section id="sources">
        <h2>Sources</h2>
        <p>Ratings, rating counts, ads and features were read from each app&rsquo;s own US listing on %(long)s. On the App Store: %(motivation)s, %(dailyplus)s, %(skol)s and %(brainy)s. On Google Play: %(motivation_play)s, %(dailyplus_play)s, %(enliven)s and %(quoteswidget)s. A feature appears here only when the app&rsquo;s own listing describes it. Dailies is described from the shipping build, in words rather than figures. More apps have a comparison of their own on the <a href="/compare/">comparisons page</a>.</p>
        <p class="doc-meta">Prices and free versions in this category change often. Check the listing before you buy.</p>
      </section>""" % {
            "long": READ_LONG,
            "motivation": src(MOTIVATION, "Motivation"),
            "motivation_play": src(MOTIVATION_PLAY, "Motivation"),
            "dailyplus": src(DAILYPLUS, "Motivational Quotes Daily+"),
            "dailyplus_play": src(DAILYPLUS_PLAY, "Motivational Quotes - Daily"),
            "skol": src(SKOL, "Quotes Daily Inspiration"),
            "brainy": src(BRAINY, "BrainyQuote"),
            "enliven": src(ENLIVEN, "Enliven"),
            "quoteswidget": src(QUOTESWIDGET, "Quotes Widget"),
        },
        "published": PUBLISHED,
        "modified": MODIFIED,
    },
}

# The other languages, one module each in free_apps_lang/, in the same shape.
import importlib  # noqa: E402
import os  # noqa: E402

_HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "free_apps_lang")
for _code in ("es", "pt", "fr", "de", "ja", "it", "ko", "zh-hant", "nl", "sv", "ar", "es-es", "no", "pl"):
    if not os.path.exists(os.path.join(_HERE, _code.replace("-", "_") + ".py")):
        continue
    _page = dict(importlib.import_module("roundups.free_apps_lang." + _code.replace("-", "_")).PAGE)
    _page.update(published=PUBLISHED, modified=MODIFIED)
    PAGES[_code] = _page
