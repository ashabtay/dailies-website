"""
The words of "Top 10 quote widget apps". tools/roundup_pages.py turns each
entry of PAGES into a page.

Competitor figures are read from each app's own US App Store listing and dated;
re-read them before changing the date. A feature is only claimed when the
listing itself describes it.
"""

YEAR = "2026"
PUBLISHED = "2026-12-11"
MODIFIED = "2026-12-11"
READ_LONG = "11 December 2026"
READ_SHORT = "11 Dec 2026"

MOTIVATION = "https://apps.apple.com/us/app/motivation-daily-quotes/id876080126"
SKOL = "https://apps.apple.com/us/app/quotes-daily-inspiration/id627194294"
APPTORO = "https://apps.apple.com/us/app/affirmations-quote-widget/id1513892101"
GENERAL = "https://apps.apple.com/us/app/motivation-widget-and-quotes/id1668567814"
QWPLUS = "https://apps.apple.com/us/app/quote-widget/id1159644585"
TENDR = "https://apps.apple.com/us/app/tendr-widgets-quotes/id6757603618"
ROSSET = "https://apps.apple.com/us/app/quote-widget-daily-motivation/id6443703993"
OSAWA = "https://apps.apple.com/us/app/quotes-widget-daily-motivation/id1540493973"
FLINT = "https://apps.apple.com/us/app/quotes-widget-flint/id6777640612"


def src(url, name):
    return '<a href="%s" rel="nofollow">%s</a>' % (url, name)


PAGES = {
    "en": {
        "path": "/compare/top-10-quote-widget-apps/",
        "title": "Top 10 quote widget apps in %s, compared | Dailies" % YEAR,
        "description": "Ten apps that keep a quote on your Home Screen or Lock Screen: what each widget shows, how you style it, what else the app does, and dated App Store ratings.",
        "og_title": "Top 10 quote widget apps",
        "og_description": "Ten quote widget apps compared: what each widget shows, how you style it, and dated App Store ratings.",
        "h1": "Top 10 quote widget apps",
        "lede": "A quote widget puts a line on your Home Screen or Lock Screen, so you read it every time you pick up your phone, without opening anything. Ten apps come up again and again when people ask for one. Here is where each one puts its quote, how you make it your own, what else it does, and the rating on its App Store listing, dated.",
        "meta2": "Ratings read from the US App Store on %s &middot; Dailies described from the shipping build" % READ_LONG,
        "toc": [
            ("short", "The short answer"),
            ("glance", "At a glance"),
            ("dailies", "Dailies"),
            ("motivation", "Motivation"),
            ("quotes-daily-inspiration", "Quotes Daily Inspiration"),
            ("affirmations-quote-widget", "Affirmations &amp; Quote Widget"),
            ("motivation-widget", "Motivation Widget and Quotes"),
            ("quote-widget-plus", "Quote widget+"),
            ("tendr", "Tendr"),
            ("quote-widget-rosset", "Quote Widget (Paul Rosset)"),
            ("quotes-widget-osawa", "Quotes Widget (Osawa Shunsuke)"),
            ("flint", "Flint"),
            ("choose", "How to choose"),
            ("faq", "Questions"),
        ],
        "body": """
      <section id="short">
        <h2>The short answer</h2>
        <ul>
          <li><strong>Dailies</strong> if you want the widget to change through the day, from topics you pick, on a photograph with quiet effects that move, with no ads and no sign-in.</li>
          <li><strong>Motivation</strong> if you want the biggest, best known quote app, with as many widgets as you like.</li>
          <li><strong>Quotes Daily Inspiration</strong> if you want a big, simple library of famous quotes, free with ads.</li>
          <li><strong>Affirmations &amp; Quote Widget</strong> if you want quote widgets next to time, date and battery widgets, in many languages.</li>
          <li><strong>Motivation Widget and Quotes</strong> if you like quotes, affirmations and Stoic lines on one widget.</li>
          <li><strong>Quote widget+</strong> if you want to follow named voices, from Buddha to Steve Jobs.</li>
          <li><strong>Tendr</strong> if you want Bible verses, love quotes and motivation in a plain, quiet design.</li>
          <li><strong>Quote Widget by Paul Rosset</strong> if you want AI to write affirmations around your own goals.</li>
          <li><strong>Quotes Widget by Osawa Shunsuke</strong> if you want StandBy and a one-time purchase instead of a subscription.</li>
          <li><strong>Flint</strong> if you care most about typography and sourced quotes from people you admire.</li>
        </ul>
      </section>

      <section id="glance">
        <h2>At a glance</h2>
        <div class="table-scroll">
          <table>
            <tr><th>App</th><th>Where the quote shows</th><th>Make it yours</th><th>Highlights</th><th>Rating, %(short)s</th></tr>
            <tr><td><strong>Dailies</strong></td><td>Home Screen and Lock Screen</td><td>Photographs, typefaces and effects that move</td><td>An envelope you send to someone, and an animated Home Screen widget</td><td>4.8</td></tr>
            <tr><td><strong>Motivation</strong></td><td>Home Screen and Lock Screen</td><td>Fonts, colors, themes, your own photo with premium</td><td>The biggest library, and Apple Watch</td><td>4.8 from 1.1M ratings</td></tr>
            <tr><td><strong>Quotes Daily Inspiration</strong></td><td>A daily quotes widget</td><td>Backgrounds and fonts</td><td>Thousands of famous quotes, as full screen wallpapers</td><td>4.8 from 14.7K ratings</td></tr>
            <tr><td><strong>Affirmations &amp; Quote Widget</strong></td><td>Home Screen and Lock Screen</td><td>40+ designs, fonts, colors, your own photo</td><td>Time, date and battery widgets too; 33 languages</td><td>4.5 from 322 ratings</td></tr>
            <tr><td><strong>Motivation Widget and Quotes</strong></td><td>Home Screen and Lock Screen</td><td>Customizable widgets</td><td>Quotes, affirmations and Stoic philosophers together</td><td>4.8 from 176 ratings</td></tr>
            <tr><td><strong>Quote widget+</strong></td><td>Home Screen and Lock Screen</td><td>Font color, background image, transparency</td><td>Topics by voice, from Buddha to Steve Jobs</td><td>4.4 from 169 ratings</td></tr>
            <tr><td><strong>Tendr</strong></td><td>Home Screen (small, medium) and Lock Screen</td><td>Colors, show or hide author and emoji</td><td>Bible verses, love quotes and motivation</td><td>4.8 from 77 ratings</td></tr>
            <tr><td><strong>Quote Widget (Paul Rosset)</strong></td><td>Home Screen and Lock Screen</td><td>Fonts, themes, layouts</td><td>AI affirmations written for your goals</td><td>4.0 from 31 ratings</td></tr>
            <tr><td><strong>Quotes Widget (Osawa Shunsuke)</strong></td><td>Home Screen (three sizes), Lock Screen and StandBy</td><td>Each widget with its own quotes, design and refresh</td><td>One-time Pro purchase, no subscription</td><td>4.7 from 26 ratings</td></tr>
            <tr><td><strong>Flint</strong></td><td>Home Screen (three sizes) and Lock Screen</td><td>Light or dark, how often it refreshes</td><td>Sourced quotes from people you follow</td><td>New, too few ratings</td></tr>
          </table>
        </div>
        <p>All ten are free to download. Most add a paid tier, and prices in this category are tested heavily, so check each listing before you buy.</p>
      </section>

      <section id="dailies">
        <h2>Dailies</h2>
        <p>A quote app where the widget is the point. The current quote waits on your Home Screen and, on iPhone and iPad, your Lock Screen, on a photograph and in a typeface you chose, with optional quiet effects that move behind the words: fireflies, drifting snow, sparkles. You follow the topics you pick, and the widget shows only those. You can also have a few quotes a day arrive as notifications, at a different moment each day inside the hours you set, so they still catch your eye. There are no ads at any tier and no account. It is on Android too, with a Home screen widget.</p>
        <p><strong>Best for:</strong> people who want a calm app that gives them a small motivational boost whenever they pick up their phone. And when a quote makes you think of a friend or your partner, you can send it in an <a href="/words-of-encouragement/">envelope</a>: they get a little envelope that opens to your line, with no app needed. The trade: it is new, and it has no Apple Watch app.</p>
      </section>

      <section id="motivation">
        <h2>Motivation</h2>
        <p>The biggest quote app there is, made by Monkey Taps, with over a million ratings. Its listing describes Home Screen widgets, as many as you want, styled from inside the app with fonts and colors, plus reminders through the day and quotes by category. It runs on Apple Watch as well and reads in fourteen languages. The free tier carries ads; premium removes them and adds themes and your own background photo.</p>
        <p><strong>Best for:</strong> the safe, well-reviewed choice. <a href="/compare/dailies-vs-motivation/">Dailies vs Motivation</a> goes into the differences.</p>
      </section>

      <section id="quotes-daily-inspiration">
        <h2>Quotes Daily Inspiration</h2>
        <p>Skol Games&rsquo; app is a large library of famous quotes, on success, love, life, hope and humor, with a daily quotes widget. You can dress a quote in a new background and font, save it as a full screen wallpaper and share it. The listing says plainly that the app is advertising supported.</p>
        <p><strong>Best for:</strong> people who want lots of well-known quotes and do not mind ads.</p>
      </section>

      <section id="affirmations-quote-widget">
        <h2>Affirmations &amp; Quote Widget</h2>
        <p>App Toro&rsquo;s Custom Widget puts a new quote on your Lock Screen every day, with quote and affirmation widgets drawn from 500 lines in ten categories, such as confidence, mindfulness and gratitude. Alongside them sit widgets for time, date and battery, and Lock Screen shortcuts to call a favorite person or open a website. It runs on iPhone and iPad in 33 languages, and it is free with ads.</p>
        <p><strong>Best for:</strong> people who want to redo their whole Home Screen, with quotes as one part of it.</p>
      </section>

      <section id="motivation-widget">
        <h2>Motivation Widget and Quotes</h2>
        <p>From General Studios: customizable widgets for the Home Screen and the Lock Screen, filled from one collection that mixes quotes from famous people, affirmations and lines from Stoic philosophers.</p>
        <p><strong>Best for:</strong> people who want a mix of voices on one widget, without choosing between quotes and affirmations.</p>
      </section>

      <section id="quote-widget-plus">
        <h2>Quote widget+</h2>
        <p>One of the oldest apps here, from Tien Long Nguyen, with Lock Screen and Home Screen widgets you style with a font color, a background image and transparency. You follow topics by voice, such as Buddha, the Bible, Gandhi, Churchill or Steve Jobs. Full access is a subscription. The latest version on its listing is dated 19 February 2025.</p>
        <p><strong>Best for:</strong> people who know whose words they want to see.</p>
      </section>

      <section id="tendr">
        <h2>Tendr</h2>
        <p>A newer app, from January 2026, with small and medium Home Screen widgets and Lock Screen widgets, the Lock Screen one with a clear background. It carries Bible verses, love quotes and motivational quotes, and lets you show or hide the author, the quote text and an emoji, and pick the colors.</p>
        <p><strong>Best for:</strong> people who want something simple, with faith and love alongside motivation.</p>
      </section>

      <section id="quote-widget-rosset">
        <h2>Quote Widget: Daily Motivation, by Paul Rosset</h2>
        <p>Widgets for the Home Screen and the Lock Screen with fonts, themes and layouts to choose from, and an AI that writes quotes and affirmations for a mood or a goal you describe. Your lists sync to an iPad through iCloud.</p>
        <p><strong>Best for:</strong> people who would rather have lines written for them than chosen from a library.</p>
      </section>

      <section id="quotes-widget-osawa">
        <h2>Quotes Widget: Daily Motivation, by Osawa Shunsuke</h2>
        <p>The most complete widget set on this list: small, medium and large Home Screen widgets, Lock Screen widgets and StandBy. Each widget can have its own quotes, design and refresh timing, drawn from more than twenty categories, your favorites or lines you wrote yourself. A Today&rsquo;s Quote notification arrives at the time you pick, with no sound or badge. Pro is a one-time purchase with no subscription, and it removes the ads.</p>
        <p><strong>Best for:</strong> people who want several different quote widgets and would rather pay once.</p>
      </section>

      <section id="flint">
        <h2>Quotes Widget: Flint</h2>
        <p>The newest here, from Dmitry Leshchenko: Home Screen widgets in three sizes and a Lock Screen widget, built around careful typography. You follow people you admire, across music, film, design, sport and science, and the quotes are sourced. You set how often the widget refreshes and choose light or dark.</p>
        <p><strong>Best for:</strong> people who want a quiet, well-set widget of quotes they can trace.</p>
      </section>

      <section id="choose">
        <h2>How to choose</h2>
        <p>Start with where you want the quote. Every app here does the Home Screen; for the Lock Screen, Dailies, Affirmations &amp; Quote Widget, Motivation Widget and Quotes, Quote widget+, Tendr, Flint and both Quote Widget apps describe one on their listings. Motivation has one too. Then ask what should change on it: one quote a day, a new one every time you look, or a few through the day. Last, decide whose words you want: a famous library, people you follow, topics you pick, or lines written for you.</p>
        <p>All ten are free to try. Add two widgets side by side for a week and keep the one you still read.</p>
        <p>For apps that send you a quote every day, see <a href="/compare/best-daily-motivational-quote-apps/">the best daily motivational quote apps</a>. For a Bible verse, <a href="/compare/best-bible-verse-widget-apps/">the best Bible verse widget apps</a> covers the apps made for that.</p>
        <p>For habit trackers, self-care and focus apps next to the quote apps, see <a href="/compare/best-motivational-apps/">the best motivational apps</a>.</p>
      </section>
""" % {"short": READ_SHORT},
        "faq_h2": "Questions",
        "faq": [
            ("What is the best quote widget app?",
             "It depends on what you want from the widget. Dailies, if you want it to change through the day, from topics you pick, on a photograph with quiet effects that move, with no ads. Motivation is the biggest and best reviewed. Quotes Widget by Osawa Shunsuke has the most widget sizes, plus StandBy. Flint is the pick for careful typography and sourced quotes."),
            ("How do I put a quote on my Home Screen?",
             "Install a quote widget app, then touch and hold an empty part of your Home Screen until the icons jiggle. Tap Edit (or + on older versions), then Add Widget, and choose the app. Swipe to the size you want and tap Add Widget. Most apps let you choose the topics and the look from inside the app. Our <a href=\"/guides/add-a-widget-to-your-home-screen/\">guide to adding a widget</a> walks through it."),
            ("Which quote widget apps work on the Lock Screen?",
             "Dailies, Affirmations &amp; Quote Widget, Motivation Widget and Quotes, Quote widget+, Tendr, Quote Widget by Paul Rosset, Quotes Widget by Osawa Shunsuke and Flint all describe a Lock Screen widget on their App Store listings. Motivation has one too."),
            ("Are quote widget apps free?",
             "All ten are free to download, and most add a paid tier. Dailies has no ads at any tier. Motivation, Quotes Daily Inspiration and Affirmations &amp; Quote Widget show ads in their free versions, and Quotes Widget by Osawa Shunsuke removes its ads with a one-time purchase."),
            ("Is there a quote widget app for Android?",
             "Yes. Dailies has a Home screen widget on Android, and Motivation is on Google Play too. The other apps on this list were read from the App Store."),
        ],
        "sources": """      <section id="sources">
        <h2>Sources</h2>
        <p>Ratings, rating counts and features were read from each app&rsquo;s US App Store listing on %(long)s: %(motivation)s, %(skol)s, %(apptoro)s, %(general)s, %(qwplus)s, %(tendr)s, %(rosset)s, %(osawa)s and %(flint)s. A feature appears here only when the app&rsquo;s own listing describes it. Dailies is described from the shipping build. Its rating is the App Store average across all countries. More apps have a comparison of their own on the <a href="/compare/">comparisons page</a>.</p>
        <p class="doc-meta">App Store prices in this category change often and are frequently tested. Check the listing before you buy.</p>
      </section>""" % {
            "long": READ_LONG,
            "motivation": src(MOTIVATION, "Motivation"),
            "skol": src(SKOL, "Quotes Daily Inspiration"),
            "apptoro": src(APPTORO, "Affirmations &amp; Quote Widget"),
            "general": src(GENERAL, "Motivation Widget and Quotes"),
            "qwplus": src(QWPLUS, "Quote widget+"),
            "tendr": src(TENDR, "Tendr"),
            "rosset": src(ROSSET, "Quote Widget: Daily Motivation"),
            "osawa": src(OSAWA, "Quotes Widget: Daily Motivation"),
            "flint": src(FLINT, "Quotes Widget: Flint"),
        },
        "published": PUBLISHED,
        "modified": MODIFIED,
    },
}

# The other languages, one module each in widgets_lang/, in the same shape.
import importlib  # noqa: E402
import os  # noqa: E402

_HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "widgets_lang")
for _code in ("es", "pt", "fr", "de", "ja", "it", "ko", "zh-hant", "nl", "ar"):
    if not os.path.exists(os.path.join(_HERE, _code.replace("-", "_") + ".py")):
        continue
    _page = dict(importlib.import_module("roundups.widgets_lang." + _code.replace("-", "_")).PAGE)
    _page.update(published=PUBLISHED, modified=MODIFIED)
    PAGES[_code] = _page
