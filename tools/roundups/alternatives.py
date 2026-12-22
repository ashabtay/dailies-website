"""
The words of "Motivation app alternatives": the apps people try next to, or
instead of, Motivation by Monkey Taps. tools/roundup_pages.py turns each entry
of PAGES into a page.

Competitor figures are read from each app's own US App Store listing and dated;
re-read them before changing the date. A feature is only claimed when the
listing itself describes it.
"""

YEAR = "2026"
PUBLISHED = "2026-12-14"
MODIFIED = "2026-12-14"
READ_LONG = "14 December 2026"
READ_SHORT = "14 Dec 2026"

MOTIVATION = "https://apps.apple.com/us/app/motivation-daily-quotes/id876080126"
DAILY_QUOTE = "https://apps.apple.com/us/app/daily-quote-positive-quotes/id586028606"
MQD = "https://apps.apple.com/us/app/motivational-quotes-daily/id1440414093"
SKOL = "https://apps.apple.com/us/app/quotes-daily-inspiration/id627194294"
IAM = "https://apps.apple.com/us/app/i-am-daily-affirmations/id874656917"
THINKUP = "https://apps.apple.com/us/app/thinkup-daily-affirmations-app/id906660772"
MOTIVATE = "https://apps.apple.com/us/app/motivate-daily-motivation/id1068278823"


def src(url, name):
    return '<a href="%s" rel="nofollow">%s</a>' % (url, name)


PAGES = {
    "en": {
        "path": "/compare/motivation-app-alternatives/",
        "title": "Motivation app alternatives in %s: 7 apps compared | Dailies" % YEAR,
        "description": "The best alternatives to the Motivation app in %s: Dailies, Daily Quote, Motivational Quotes Daily, Quotes Daily Inspiration, I am, ThinkUp and Motivate. How each one differs, with dated App Store ratings." % YEAR,
        "og_title": "The best Motivation app alternatives in %s" % YEAR,
        "og_description": "Seven alternatives to the Motivation app compared: how each one differs, and dated App Store ratings.",
        "h1": "The best Motivation app alternatives in %s" % YEAR,
        "lede": "Motivation, by Monkey Taps, is the biggest quote app there is, with over a million ratings, and for many people it is exactly right. Others want something a little different: topics you pick, a different look, one quote a day and nothing else, affirmations instead of quotes, or a voice instead of text. These seven apps are where people look next. Here is how each one differs from Motivation, with the rating on its App Store listing, dated.",
        "meta2": "Ratings read from the US App Store on %s &middot; Dailies described from the shipping build" % READ_LONG,
        "toc": [
            ("short", "The short answer"),
            ("glance", "At a glance"),
            ("motivation", "What Motivation does well"),
            ("dailies", "Dailies"),
            ("daily-quote", "Daily Quote"),
            ("motivational-quotes-daily", "Motivational Quotes Daily"),
            ("quotes-daily-inspiration", "Quotes Daily Inspiration"),
            ("i-am", "I am"),
            ("thinkup", "ThinkUp"),
            ("motivate", "Motivate"),
            ("choose", "How to choose"),
            ("faq", "Questions"),
        ],
        "body": """
      <section id="short">
        <h2>The short answer</h2>
        <ul>
          <li><strong>Dailies</strong> if you want topics you pick, quotes at a different moment each day, a widget you style yourself, and the chance to send a sealed quote to a friend.</li>
          <li><strong>Daily Quote</strong> if you want one quote of the day each morning and nothing to set up.</li>
          <li><strong>Motivational Quotes Daily</strong> if you want quotes next to speeches, sleep sounds and a habit tracker, all in one app.</li>
          <li><strong>Quotes Daily Inspiration</strong> if you want a big, simple library of famous quotes to turn into wallpapers.</li>
          <li><strong>I am</strong> if you want affirmations, sentences about yourself, from the same maker as Motivation.</li>
          <li><strong>ThinkUp</strong> if you would like to hear affirmations in your own voice.</li>
          <li><strong>Motivate</strong> if what moves you is a speaker rather than a line of text.</li>
        </ul>
      </section>

      <section id="glance">
        <h2>At a glance</h2>
        <div class="table-scroll">
          <table>
            <tr><th>App</th><th>How it differs from Motivation</th><th>Widgets</th><th>Rating, %(short)s</th></tr>
            <tr><td><strong>Motivation</strong></td><td>The one to compare against: the biggest library, reminders through the day, Apple Watch</td><td>Home Screen</td><td>4.8 from 1.1M ratings</td></tr>
            <tr><td><strong>Dailies</strong></td><td>Topics you pick, a different moment each day, and a sealed quote you can send to a friend</td><td>Home Screen and Lock Screen</td><td>4.8</td></tr>
            <tr><td><strong>Daily Quote</strong></td><td>One quote of the day, and Siri reads quotes aloud</td><td>Not described on the listing</td><td>4.8 from 66K ratings</td></tr>
            <tr><td><strong>Motivational Quotes Daily</strong></td><td>Quotes with speeches, sleep sounds, meditations and a habit tracker</td><td>Quote widgets</td><td>4.9 from 38K ratings</td></tr>
            <tr><td><strong>Quotes Daily Inspiration</strong></td><td>Famous quotes as full screen wallpapers</td><td>A daily quotes widget</td><td>4.8 from 14.7K ratings</td></tr>
            <tr><td><strong>I am</strong></td><td>Affirmations instead of quotes, same maker</td><td>Home Screen and Lock Screen</td><td>4.8 from 743K ratings</td></tr>
            <tr><td><strong>ThinkUp</strong></td><td>Affirmations you record and listen to</td><td>None listed</td><td>4.7 from 7.5K ratings</td></tr>
            <tr><td><strong>Motivate</strong></td><td>Motivational videos and speeches</td><td>Home Screen</td><td>4.8 from 8.3K ratings</td></tr>
          </table>
        </div>
        <p>All of them are free to download, and most add a paid tier. Prices in this category are tested heavily, so check each listing before you buy.</p>
      </section>

      <section id="motivation">
        <h2>What Motivation does well</h2>
        <p>Before looking elsewhere, it is worth saying what Motivation gets right. It has the biggest quote library of any app, sorted into categories, it sends reminders through the day, and you can have as many Home Screen widgets as you like. It runs on Apple Watch, reads in fourteen languages, and over a million people have rated it. The free tier carries ads; premium removes them and adds themes and your own background photo. If that is what you want, it is a fine choice. The apps below are for when you want something it does not set out to do.</p>
      </section>

      <section id="dailies">
        <h2>Dailies</h2>
        <p>The closest alternative, and the one that differs in the most ways. You follow topics you pick, such as <em>when the worry won&rsquo;t sit down</em> or <em>you&rsquo;re allowed to be a beginner</em>, and your feed is made only of those. When a quote makes you think of someone, you can send it to them sealed in an <a href="/words-of-encouragement/">envelope</a>: they open it to find your line, with no app needed. You set how many quotes a day and the hours they may arrive in, and the app picks a different moment each day, so each one still catches your eye. The current quote waits on a Home Screen widget and, on iPhone and iPad, a Lock Screen widget, on a photograph and in a typeface you chose, with optional quiet effects that move. There are no ads at any tier and no account. It is on Android too.</p>
        <p><strong>Best for:</strong> people who like what Motivation does but want it calmer and more their own. <a href="/compare/dailies-vs-motivation/">Dailies vs Motivation</a> goes into every difference.</p>
      </section>

      <section id="daily-quote">
        <h2>Daily Quote</h2>
        <p>The simplest idea here, from Ultabit, and on the App Store since 2012: one hand-picked quote of the day, with a reminder to read it and a collection to browse when you want more. You can set a background photo of your own. It is free with ads; premium adds quote search, ad-free use and audio quotes, read aloud by Siri. The latest version on its listing is dated 31 May 2024.</p>
        <p><strong>Best for:</strong> people who want one good line each morning and nothing to configure.</p>
      </section>

      <section id="motivational-quotes-daily">
        <h2>Motivational Quotes Daily</h2>
        <p>Sumit Kataria&rsquo;s app is a whole wellbeing shelf with quotes at the front. Next to daily quote reminders and quote widgets it carries motivational speeches and videos, affirmations, sleep sounds, meditations, a habit tracker and a focus timer. Its listing describes it as always free.</p>
        <p><strong>Best for:</strong> people who would like one app for quotes, sleep and focus.</p>
      </section>

      <section id="quotes-daily-inspiration">
        <h2>Quotes Daily Inspiration</h2>
        <p>Skol Games&rsquo; app is a large library of famous quotes, on success, love, life, hope and humor, with a daily quotes widget. You can dress a quote in a new background and font, save it as a full screen wallpaper and share it. The listing says plainly that the app is advertising supported.</p>
        <p><strong>Best for:</strong> people who want lots of well-known quotes and do not mind ads.</p>
      </section>

      <section id="i-am">
        <h2>I am</h2>
        <p>From Monkey Taps, the same maker as Motivation, and the biggest affirmation app there is. Instead of somebody else&rsquo;s sentence, it hands you one about yourself, in the first person, to repeat. The lines arrive as reminders through the day and sit on Home Screen and Lock Screen widgets.</p>
        <p><strong>Best for:</strong> people who like how Motivation works and want affirmations rather than quotes.</p>
      </section>

      <section id="thinkup">
        <h2>ThinkUp</h2>
        <p>An affirmation app with a twist: you record the affirmations in your own voice, over music, and listen back. It is a session rather than a glance, a few minutes with headphones on.</p>
        <p><strong>Best for:</strong> people who will make time to listen every day.</p>
      </section>

      <section id="motivate">
        <h2>Motivate</h2>
        <p>Video and audio rather than text: speeches and motivational talks sorted into playlists, with new ones added daily, and a Home Screen quotes widget.</p>
        <p><strong>Best for:</strong> people who are moved by a voice and have a few minutes and headphones.</p>
      </section>

      <section id="choose">
        <h2>How to choose</h2>
        <p>Ask what you would change about Motivation. If it is the topics, the timing or the look, try Dailies. If it is that you want less, Daily Quote. If it is that you want more in one place, Motivational Quotes Daily. If it is quotes at all, and you would rather say something about yourself, I am or ThinkUp. If you would rather listen than read, Motivate.</p>
        <p>All of them are free to try. Installing one next to Motivation for a week and keeping the one you still read is a good way to decide.</p>
        <p>For more side by side, see <a href="/compare/best-daily-motivational-quote-apps/">the best daily motivational quote apps</a> and <a href="/compare/top-10-quote-widget-apps/">the top 10 quote widget apps</a>.</p>
        <p>For habit trackers, self-care and focus apps next to the quote apps, see <a href="/compare/best-motivational-apps/">the best motivational apps</a>.</p>
      </section>
""" % {"short": READ_SHORT},
        "faq_h2": "Questions",
        "faq": [
            ("What is the best alternative to the Motivation app?",
             "Dailies is the closest alternative: also a motivational quote app with widgets, but you follow topics you pick, quotes arrive at a different moment each day inside the hours you set, you style the widget with photographs and effects that move, and there are no ads at any tier. Daily Quote is the simplest, with one quote a day. I am, from the same maker, is the pick for affirmations."),
            ("Is there a Motivation app alternative without ads?",
             "Dailies has no ads at any tier, free or paid. Daily Quote removes its ads when you pay, and Motivation removes them with premium."),
            ("Can I send a motivational quote to a friend?",
             "Yes. With Dailies you can send a quote sealed in an envelope. Your friend opens it to find your line, with no app needed."),
            ("Is I am made by the same company as Motivation?",
             "Yes. Both are made by Monkey Taps. Motivation sends quotes; I am sends affirmations, sentences about yourself in the first person."),
            ("Which Motivation alternatives have a Lock Screen widget?",
             "Dailies and I am have Lock Screen widgets that show the current line under the clock. Motivational Quotes Daily describes quote widgets, Quotes Daily Inspiration a daily quotes widget and Motivate a Home Screen widget."),
            ("Which Motivation alternatives are on Android?",
             "Dailies, Motivational Quotes Daily, I am and ThinkUp are on Google Play. Daily Quote and Motivate are on Apple devices only."),
        ],
        "sources": """      <section id="sources">
        <h2>Sources</h2>
        <p>Ratings, rating counts and features were read from each app&rsquo;s US App Store listing on %(long)s: %(motivation)s, %(dq)s, %(mqd)s, %(skol)s, %(iam)s, %(thinkup)s and %(motivate)s. Which apps are on Google Play was read on 9 December 2026 for <a href="/compare/best-daily-motivational-quote-apps/">the best daily motivational quote apps</a>. A feature appears here only when the app&rsquo;s own listing describes it. Dailies is described from the shipping build. Its rating is the App Store average across all countries. More apps have a comparison of their own on the <a href="/compare/">comparisons page</a>.</p>
        <p class="doc-meta">App Store prices in this category change often and are frequently tested. Check the listing before you buy.</p>
      </section>""" % {
            "long": READ_LONG,
            "motivation": src(MOTIVATION, "Motivation"),
            "dq": src(DAILY_QUOTE, "Daily Quote"),
            "mqd": src(MQD, "Motivational Quotes Daily"),
            "skol": src(SKOL, "Quotes Daily Inspiration"),
            "iam": src(IAM, "I am"),
            "thinkup": src(THINKUP, "ThinkUp"),
            "motivate": src(MOTIVATE, "Motivate"),
        },
        "published": PUBLISHED,
        "modified": MODIFIED,
    },
}

# The other languages, one module each in alternatives_lang/, in the same shape.
import importlib  # noqa: E402
import os  # noqa: E402

_HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "alternatives_lang")
for _code in ("es", "pt", "fr", "de", "ja", "it", "ko", "zh-hant", "nl", "sv", "ar", "es-es", "no", "pl"):
    if not os.path.exists(os.path.join(_HERE, _code.replace("-", "_") + ".py")):
        continue
    _page = dict(importlib.import_module("roundups.alternatives_lang." + _code.replace("-", "_")).PAGE)
    _page.update(published=PUBLISHED, modified=MODIFIED)
    PAGES[_code] = _page
