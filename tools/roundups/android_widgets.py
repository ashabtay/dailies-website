"""
The words of "The best quote widget apps for Android". tools/roundup_pages.py
turns each entry of PAGES into a page.

Competitor figures are read from each app's own US Google Play listing and
dated; re-read them before changing the date. A feature is only claimed when
the listing itself describes it.
"""

YEAR = "2026"
PUBLISHED = "2026-12-20"
MODIFIED = "2026-12-20"
READ_LONG = "20 December 2026"
READ_SHORT = "20 Dec 2026"

PLAY = "https://play.google.com/store/apps/details?id="
MOTIVATION = PLAY + "com.hrd.motivation"
DAILY365 = PLAY + "com.krikasoft.motivationalquotes"
QUOTESWIDGET = PLAY + "com.ashwin.apps.android.quoteswidget"
MOTIV = PLAY + "dev.armandojimenez.motiv"
SIMPLE = PLAY + "com.light.simplequotewidget"
EPIGRAPH = PLAY + "com.gokhangokova.epigraph"


def src(url, name):
    return '<a href="%s" rel="nofollow">%s</a>' % (url, name)


PAGES = {
    "en": {
        "path": "/compare/best-quote-widget-apps-android/",
        "title": "The best quote widget apps for Android in %s | Dailies" % YEAR,
        "description": "Seven Android apps that keep a quote on your Home screen: what each widget shows, how you style it, which ones have ads, and dated Google Play ratings.",
        "og_title": "The best quote widget apps for Android",
        "og_description": "Seven Android quote widgets compared: what each one shows, how you style it, which have ads, and dated Google Play ratings.",
        "hub_label": "Quote widgets for Android",
        "h1": "The best quote widget apps for Android",
        "lede": "A quote widget puts a line on your Home screen, so you read it whenever you pick up your phone. These seven Android apps all have one. Here is what each widget shows, how you make it yours, whether the app carries ads, and its rating on Google Play, dated.",
        "meta2": "Ratings read from the US Google Play Store on %s &middot; Dailies described from the shipping build, without figures" % READ_LONG,
        "toc": [
            ("short", "The short answer"),
            ("glance", "At a glance"),
            ("dailies", "Dailies"),
            ("motivation", "Motivation"),
            ("daily-365", "Motivation - 365 Daily Quotes"),
            ("quotes-widget", "Quotes Widget"),
            ("motiv", "Motiv"),
            ("simple-quote-widget", "Simple Quote Widget"),
            ("epigraph", "Epigraph"),
            ("add", "How to add one"),
            ("faq", "Questions"),
        ],
        "body": """
      <section id="short">
        <h2>The short answer</h2>
        <ul>
          <li><strong>Dailies</strong> if you want quotes from topics you pick, on a photograph with quiet effects that move, with no ads.</li>
          <li><strong>Motivation</strong> if you want the biggest, best known quote app.</li>
          <li><strong>Motivation - 365 Daily Quotes</strong> if you want videos, an AI chat and a community around the widget.</li>
          <li><strong>Quotes Widget</strong> if you want a small widget that is completely free, with no ads.</li>
          <li><strong>Motiv</strong> if you want to match the quotes to how you feel right now.</li>
          <li><strong>Simple Quote Widget</strong> if you want to style every detail and bring your own quotes.</li>
          <li><strong>Epigraph</strong> if you want several widgets, each with its own topic and look.</li>
        </ul>
      </section>

      <section id="glance">
        <h2>At a glance</h2>
        <div class="table-scroll">
          <table>
            <tr><th>App</th><th>What the widget does</th><th>Make it yours</th><th>Ads</th><th>Google Play rating, %(short)s</th></tr>
            <tr><td><strong>Dailies</strong></td><td>A new quote through the day; step to the next, like or share it from the widget</td><td>Photographs, typefaces and effects that move</td><td>None</td><td>New, no rating shown yet</td></tr>
            <tr><td><strong>Motivation</strong></td><td>Inspiring quotes on your Home screen</td><td>Choose your categories</td><td>Yes</td><td>4.8 from 255K ratings</td></tr>
            <tr><td><strong>Motivation - 365 Daily Quotes</strong></td><td>Uplifting quotes on your Home screen</td><td>Customizable widgets</td><td>Yes</td><td>4.8 from 10.3K ratings</td></tr>
            <tr><td><strong>Quotes Widget</strong></td><td>Hand-picked quotes; tap for another</td><td>Font, color, size, alignment, style, your own quotes</td><td>None</td><td>4.2 from 3.2K ratings</td></tr>
            <tr><td><strong>Motiv</strong></td><td>A daily quote from the categories you choose</td><td>Custom themes, your own words</td><td>No banner or full-screen ads in the feed</td><td>4.7 from 762 ratings</td></tr>
            <tr><td><strong>Simple Quote Widget</strong></td><td>Tap for another quote, or set one to stay</td><td>Font, color, size, shadow, your own quotes</td><td>Yes</td><td>4.1 from 395 ratings</td></tr>
            <tr><td><strong>Epigraph</strong></td><td>A new line every 90 minutes, in two sizes</td><td>Each widget has its own topic and look</td><td>None</td><td>New, no rating shown yet</td></tr>
          </table>
        </div>
        <p>All seven are free to download. Quotes Widget and Simple Quote Widget list nothing to buy; the other five have a paid tier.</p>
      </section>

      <section id="dailies">
        <h2>Dailies</h2>
        <p>A quote app where the widget is the point. A quote waits on your Home screen, on a photograph and in a typeface you chose, with optional effects that move quietly behind the words: fireflies, drifting snow, sparkles. You can step to the next quote or like it without opening the app. You follow the topics you pick, and the widget shows only those. A few quotes a day can also arrive as notifications, at a different moment each day inside the hours you set. There are no ads at any tier and no account.</p>
        <p><strong>Best for:</strong> people who want a calm app that gives them a small motivational boost whenever they pick up their phone. When a quote makes you think of someone, you can send it to them as an <a href="/words-of-encouragement/">Open When letter</a>, which opens in any browser. The trade: it is new on Google Play.</p>
      </section>

      <section id="motivation">
        <h2>Motivation</h2>
        <p>The biggest quote app there is, made by Monkey Taps, with more than ten million downloads on Google Play. You choose the categories that interest you, from self-esteem and family to exercise and career, and get reminders through the day as well as quotes on the Home screen widget. It works on a Wear OS watch too. The app contains ads and has in-app purchases.</p>
        <p><strong>Best for:</strong> the safe, well-reviewed choice. <a href="/compare/dailies-vs-motivation/">Dailies vs Motivation</a> goes into the differences.</p>
      </section>

      <section id="daily-365">
        <h2>Motivation - 365 Daily Quotes</h2>
        <p>Krikasoft&rsquo;s app puts a lot around its customizable widget: daily quotes, short motivational videos, an AI chat, breathing exercises, a quote maker and a community where people share their own. It contains ads and has in-app purchases.</p>
        <p><strong>Best for:</strong> people who want one busy app for everything motivational, with a widget as one part of it.</p>
      </section>

      <section id="quotes-widget">
        <h2>Quotes Widget</h2>
        <p>Ashwin Dinesh&rsquo;s app is only a widget, and a light one. It is free, with no ads and nothing to buy, works offline and needs no special permissions. You set the font, color, size, alignment and style, and you can add your own quotes or import a list of them. Tap the widget for another quote. The latest version on its listing is dated 17 March 2024.</p>
        <p><strong>Best for:</strong> people who want a simple quote on the Home screen and nothing else.</p>
      </section>

      <section id="motiv">
        <h2>Motiv</h2>
        <p>Believe PR&rsquo;s app starts from the moment you are in: quotes for work, workouts, self-love, gratitude, sleep or a difficult day. You choose which categories can appear and when the quote of the day arrives, and the widget keeps it on your Home screen. You can add your own words and turn a favorite into quote art. The listing says the quote feed has no banner or full-screen ads.</p>
        <p><strong>Best for:</strong> people who look for a quote to fit a particular feeling.</p>
      </section>

      <section id="simple-quote-widget">
        <h2>Simple Quote Widget</h2>
        <p>A widget with many style settings: font, color, size, shadow and more. Tap it for another quote, or open the app to choose one quote to stay. You can import your own quotes and set several reminders from different categories. It contains ads, and its listing shows nothing to buy.</p>
        <p><strong>Best for:</strong> people who like to match the widget to the rest of the Home screen by hand.</p>
      </section>

      <section id="epigraph">
        <h2>Epigraph</h2>
        <p>A newer app from Gokhan Gokova, in English and Turkish. The widget comes in two sizes, 2x2 and 4x2, and shows a new line every 90 minutes. Each widget has its own topic and its own look, so you can keep more than one. It works offline, with no ads and no account. Some topics are free and others are part of Premium, which comes as a weekly, annual or one-time purchase.</p>
        <p><strong>Best for:</strong> people who want two or three different quote widgets side by side.</p>
      </section>

      <section id="add">
        <h2>How to add a quote widget on Android</h2>
        <p>Touch and hold an empty part of your Home screen, tap <strong>Widgets</strong>, find the app and drag its widget to where you want it. The names can differ a little from one phone to another. Our guide to <a href="/guides/add-a-widget-on-android/">adding a widget on Android</a> has the steps with pictures, and <a href="/guides/quotes-on-your-android-home-screen/">quotes on your Android Home screen</a> covers notifications and wallpapers too.</p>
        <p>For iPhone and iPad, see <a href="/compare/top-10-quote-widget-apps/">the top 10 quote widget apps</a>. To compare what you get without paying, see <a href="/compare/best-free-motivational-quote-apps/">the best free motivational quote apps</a>.</p>
      </section>
""" % {"short": READ_SHORT},
        "faq_h2": "Questions",
        "faq": [
            ("What is the best quote widget app for Android?",
             "It depends on what you want from the widget. Dailies, if you want quotes from topics you pick, on a photograph with quiet effects that move, with no ads. Motivation is the biggest and has the most ratings. Quotes Widget is the simplest, and completely free. Epigraph lets each widget have its own topic and look."),
            ("Is there a free quote widget for Android with no ads?",
             "Yes. Dailies has a free version with no ads, with a set of topics, backgrounds and typefaces to choose from. Quotes Widget by Ashwin Dinesh is completely free with no ads and nothing to buy. Epigraph also has a free version with no ads."),
            ("How do I put a quote on my Android Home screen?",
             "Install a quote widget app, touch and hold an empty part of your Home screen, tap Widgets, then find the app and drag its widget into place. Our <a href=\"/guides/add-a-widget-on-android/\">guide to adding a widget on Android</a> walks through it."),
            ("Can I put my own quotes on the widget?",
             "Yes, in several of these apps. Quotes Widget and Simple Quote Widget let you import your own quotes, and Motiv and Epigraph let you add your own in the app. You can write your own in Dailies too, and with Premium they come round with the rest."),
        ],
        "sources": """      <section id="sources">
        <h2>Sources</h2>
        <p>Ratings, rating counts, ads and features were read from each app&rsquo;s US Google Play listing on %(long)s: %(motivation)s, %(daily365)s, %(quoteswidget)s, %(motiv)s, %(simple)s and %(epigraph)s. A feature appears here only when the app&rsquo;s own listing describes it. Dailies is described from the shipping build, in words rather than figures. More apps have a comparison of their own on the <a href="/compare/">comparisons page</a>.</p>
      </section>""" % {
            "long": READ_LONG,
            "motivation": src(MOTIVATION, "Motivation"),
            "daily365": src(DAILY365, "Motivation - 365 Daily Quotes"),
            "quoteswidget": src(QUOTESWIDGET, "Quotes Widget"),
            "motiv": src(MOTIV, "Motiv"),
            "simple": src(SIMPLE, "Simple Quote Widget"),
            "epigraph": src(EPIGRAPH, "Epigraph"),
        },
        "published": PUBLISHED,
        "modified": MODIFIED,
    },
}

# The other languages, one module each in android_widgets_lang/, in the same shape.
import importlib  # noqa: E402
import os  # noqa: E402

_HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "android_widgets_lang")
for _code in ("es", "pt", "fr", "de", "ja", "it", "ko", "zh-hant", "nl", "sv", "ar", "es-es", "no", "pl"):
    if not os.path.exists(os.path.join(_HERE, _code.replace("-", "_") + ".py")):
        continue
    _page = dict(importlib.import_module("roundups.android_widgets_lang." + _code.replace("-", "_")).PAGE)
    _page.update(published=PUBLISHED, modified=MODIFIED)
    PAGES[_code] = _page
