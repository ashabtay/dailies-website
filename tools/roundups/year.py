"""
The words of the by-year roundup, "the best daily motivational quote apps in
<year>". tools/roundup_pages.py turns each entry of PAGES into a page.

The address carries no year, so the page keeps its place when the year in the
title, the heading and the questions moves on. Competitor figures are read from
each app's own store listing and dated; re-read them before changing the date.
"""

YEAR = "2026"
PUBLISHED = "2026-12-09"
MODIFIED = "2026-12-09"
READ_LONG = "9 December 2026"
READ_SHORT = "9 Dec 2026"

MOTIVATION = "https://apps.apple.com/us/app/motivation-daily-quotes/id876080126"
DAILY_QUOTE = "https://apps.apple.com/us/app/daily-quote-positive-quotes/id586028606"
MQD = "https://apps.apple.com/us/app/motivational-quotes-daily/id1440414093"
MQD_PLAY = "https://play.google.com/store/apps/details?id=net.sumitk.quotesmeditation"
IAM = "https://apps.apple.com/us/app/i-am-daily-affirmations/id874656917"
THINKUP = "https://apps.apple.com/us/app/thinkup-daily-affirmations-app/id906660772"
MOTIVATE = "https://apps.apple.com/us/app/motivate-daily-motivation/id1068278823"


def src(url, name):
    return '<a href="%s" rel="nofollow">%s</a>' % (url, name)


PAGES = {
    "en": {
        "path": "/compare/best-daily-motivational-quote-apps/",
        "title": "Best motivational quote apps in %s: 7 apps compared | Dailies" % YEAR,
        "description": "Seven apps that send you motivation every day in %s: Dailies, Motivation, Daily Quote, Motivational Quotes Daily, I am, ThinkUp and Motivate. What each one sends, what stands out, and dated ratings from the App Store." % YEAR,
        "og_title": "The best daily motivational quote apps in %s" % YEAR,
        "og_description": "Seven apps compared: what each one sends you every day, what stands out, and dated ratings from the App Store.",
        "h1": "The best daily motivational quote apps in %s" % YEAR,
        "lede": "If you want an app that sends you a motivational quote every day, seven names come up again and again in %s. They are less alike than their listings make them sound: four send quotes, two send affirmations, and one plays you a speech. Here is what each one sends, how it reaches you, what stands out, and the rating on its App Store listing, dated." % YEAR,
        "meta2": "Ratings read from the US App Store on %s &middot; Dailies described from the shipping build, without figures" % READ_LONG,
        "toc": [
            ("short", "The short answer"),
            ("glance", "At a glance"),
            ("dailies", "Dailies"),
            ("motivation", "Motivation"),
            ("daily-quote", "Daily Quote"),
            ("motivational-quotes-daily", "Motivational Quotes Daily"),
            ("i-am", "I am"),
            ("thinkup", "ThinkUp"),
            ("motivate", "Motivate"),
            ("every-day", "A quote every day"),
            ("choose", "How to choose"),
            ("faq", "Questions"),
        ],
        "body": """
      <section id="short">
        <h2>The short answer</h2>
        <ul>
          <li><strong>Dailies</strong> if you want quotes sent at a different moment each day, from narrow topics you pick, on a widget with quiet effects that move, with no ads and no sign-in.</li>
          <li><strong>Motivation</strong> if you want the biggest, most established quote app, on an Apple Watch as well, with streaks.</li>
          <li><strong>Daily Quote</strong> if you want one quote of the day each morning and nothing to set up.</li>
          <li><strong>Motivational Quotes Daily</strong> if you want quotes next to speeches, sleep sounds, meditations and a habit tracker, all in one app.</li>
          <li><strong>I am</strong> if you want affirmations, sentences about yourself to repeat, rather than quotes.</li>
          <li><strong>ThinkUp</strong> if you will sit down each day to listen to affirmations recorded in your own voice.</li>
          <li><strong>Motivate</strong> if what moves you is a speaker: video and audio you watch for a few minutes.</li>
        </ul>
      </section>

      <section id="glance">
        <h2>At a glance</h2>
        <div class="table-scroll">
          <table>
            <tr><th>App</th><th>What it sends each day</th><th>Widgets</th><th>Highlights</th><th>Rating, %(short)s</th></tr>
            <tr><td><strong>Dailies</strong></td><td>Quotes from topics you follow, at a different moment each day</td><td>Home Screen and Lock Screen</td><td>An envelope you send to someone, and an animated Home Screen widget</td><td>New, too few ratings</td></tr>
            <tr><td><strong>Motivation</strong></td><td>Quotes by category, as reminders through the day</td><td>Home Screen and Lock Screen</td><td>Apple Watch and Apple TV apps, and streaks</td><td>4.8 from 1.1M ratings</td></tr>
            <tr><td><strong>Daily Quote</strong></td><td>One quote of the day, with a reminder to read it</td><td>Not described on the listing</td><td>Siri reads quotes aloud</td><td>4.8 from 66K ratings</td></tr>
            <tr><td><strong>Motivational Quotes Daily</strong></td><td>Quote reminders on a schedule you set, plus speeches and sounds</td><td>Quote widgets</td><td>Speeches, sleep sounds, meditations and a habit tracker</td><td>4.9 from 38K ratings</td></tr>
            <tr><td><strong>I am</strong></td><td>Affirmations, in the first person, as reminders through the day</td><td>Home Screen and Lock Screen</td><td>The biggest affirmation library, with Apple Watch and Mac apps</td><td>4.8 from 743K ratings</td></tr>
            <tr><td><strong>ThinkUp</strong></td><td>A reminder to listen to affirmations you recorded</td><td>None listed</td><td>Affirmations in your own voice, over music</td><td>4.7 from 7.5K ratings</td></tr>
            <tr><td><strong>Motivate</strong></td><td>New motivational videos, and a notification to watch</td><td>Home Screen only</td><td>Full-length speeches, with new videos every day</td><td>4.8 from 8.3K ratings</td></tr>
          </table>
        </div>
        <p>All seven are free to download with a paid tier on top. Prices in this category are tested heavily, so they are on each app&rsquo;s own comparison page, dated, rather than here.</p>
      </section>

      <section id="dailies">
        <h2>Dailies</h2>
        <p>A quote app built around two choices: which quotes reach you, and what they look like. Rather than broad categories, you follow narrow topics, such as <em>when the worry won&rsquo;t sit down</em> or <em>you&rsquo;re allowed to be a beginner</em>, and your feed is made only of those. You set how many quotes a day and the hours they may arrive in, and the app picks a different moment each day, so each one still catches your eye. Between notifications, the current quote waits on a Home Screen widget and, on iPhone and iPad, a Lock Screen widget, on a photograph and in a typeface you chose, with optional quiet effects that move. There are no ads at any tier and no account.</p>
        <p><strong>Best for:</strong> people who want a calm app that gives them a small motivational boost whenever they pick up their phone. And when a quote makes you think of a friend or your partner, you can send it in an <a href="/words-of-encouragement/">envelope</a>: they get a little envelope that opens to your line, with no app needed. The trade: it is new, and it has no Apple Watch app.</p>
      </section>

      <section id="motivation">
        <h2>Motivation</h2>
        <p>The biggest quote app there is, made by Monkey Taps, with over a million ratings. It sends a handful of quotes through the day, keeps the current one on Home Screen and Lock Screen widgets, and lets you browse thousands more by category. It is on more devices than anything else here, Apple Watch and Apple TV included, it reads in fourteen languages, and it counts streaks if that is what keeps you coming back. Its free tier carries ads; premium removes them and unlocks more themes and your own photos.</p>
        <p><strong>Best for:</strong> the safe, well-reviewed choice, especially on an Apple Watch. <a href="/compare/dailies-vs-motivation/">Dailies vs Motivation</a> goes into the differences.</p>
      </section>

      <section id="daily-quote">
        <h2>Daily Quote</h2>
        <p>The simplest idea on this list, from Ultabit, and on the App Store since 2012: one hand-picked quote of the day, with a reminder to read it and a collection to browse when you want more. It runs on iPhone, iPad and Apple Watch, in English, and it is free with ads. Its paid extra is unusual: Siri reads quotes aloud when you ask. The latest version on its listing is dated 31 May 2024.</p>
        <p><strong>Best for:</strong> people who want one good line each morning and nothing to configure. <a href="/compare/dailies-vs-daily-quote/">Dailies vs Daily Quote</a> is about one quote for everyone versus topics of your own.</p>
      </section>

      <section id="motivational-quotes-daily">
        <h2>Motivational Quotes Daily</h2>
        <p>Sumit Kataria&rsquo;s app is a whole wellbeing shelf with quotes at the front. Next to daily quote reminders and quote widgets it carries motivational speeches and videos, affirmations, sleep sounds, meditations, a habit tracker and a focus timer. It runs on iPhone, iPad, Apple Watch and Android, in English.</p>
        <p><strong>Best for:</strong> people who would like one app for quotes, sleep and focus. <a href="/compare/dailies-vs-motivational-quotes-daily/">Dailies vs Motivational Quotes Daily</a> compares a toolbox with one tool.</p>
      </section>

      <section id="i-am">
        <h2>I am</h2>
        <p>Also from Monkey Taps, and the biggest affirmation app in the world. Instead of somebody else&rsquo;s sentence, it hands you one about yourself, in the first person, to be repeated: I am enough, I handle hard things. The lines arrive as reminders through the day and sit on Home Screen and Lock Screen widgets, and it runs on a Mac too.</p>
        <p><strong>Best for:</strong> people for whom affirmation is the practice they want. Some readers find a strong affirmation hard to say on a bad day; <a href="/compare/dailies-vs-i-am/">Dailies vs I am</a> is about that difference.</p>
      </section>

      <section id="thinkup">
        <h2>ThinkUp</h2>
        <p>An affirmation app with a twist: you record the affirmations in your own voice, over music, and listen back. It is a session rather than a glance, minutes with headphones on, and it logs mindful minutes to Apple Health.</p>
        <p><strong>Best for:</strong> people who will make time to listen every day. <a href="/compare/dailies-vs-thinkup/">Dailies vs ThinkUp</a> compares the effort each one asks of you.</p>
      </section>

      <section id="motivate">
        <h2>Motivate</h2>
        <p>Video and audio rather than text: speeches and motivational talks sorted into playlists, with new ones added daily. Nothing on this list reproduces what a good speech can do before a workout, and nothing on it asks more of your time.</p>
        <p><strong>Best for:</strong> people who are moved by a voice and have a few minutes and headphones. <a href="/compare/dailies-vs-motivate/">Dailies vs Motivate</a> is about watching versus glancing.</p>
      </section>

      <section id="every-day">
        <h2>Which app sends you a quote every day?</h2>
        <p>Four of the seven send quotes, and each does it its own way. Dailies sends as many or as few as you ask for, from the topics you follow, and picks a different moment each day inside the hours you set. Motivation sends reminders through the day, by category. Daily Quote keeps to one quote of the day, with a reminder to read it. Motivational Quotes Daily sends quote reminders on a schedule you set.</p>
        <p>The other three send something else every day: I am sends affirmations, ThinkUp reminds you to listen to yours, and Motivate adds new videos to watch.</p>
        <p>A widget does the same job without a notification. Dailies, Motivation and I am keep the current line on the Home Screen and the Lock Screen, so it is there each time you pick up your iPhone.</p>
      </section>

      <section id="choose">
        <h2>How to choose</h2>
        <p>Ask what you will be doing when the motivation reaches you. If the answer is queueing for coffee with one hand free, you want a line you can read in three seconds: Dailies, Motivation, Daily Quote or I am. If it is sitting on a train with headphones, ThinkUp or Motivate can give you more. Then ask whether you want somebody else&rsquo;s words or a sentence about yourself, and whether one quote a day is enough or you would like a few.</p>
        <p>All seven are free to try. Installing two for a fortnight and keeping the one you still read is a perfectly good way to decide.</p>
        <p>If it is mainly affirmations you are after, <a href="/compare/best-affirmation-apps/">the best affirmation apps</a> puts I am and ThinkUp next to Mantra and Innertune. If it is a Bible verse, <a href="/compare/best-bible-verse-widget-apps/">the best Bible verse widget apps</a> covers the apps made for that.</p>
      </section>
""" % {"short": READ_SHORT},
        "faq_h2": "Questions",
        "faq": [
            ("What is the best motivational quote app in %s?" % YEAR,
             "It depends on what you want reaching you. Dailies, if you want quotes at a different moment each day, from narrow topics you pick, on a widget you style yourself, with no ads. Motivation is the biggest and best reviewed, with over a million ratings, and it runs on Apple Watch. Daily Quote keeps it to one quote each morning. I am is the leader if you want affirmations rather than quotes."),
            ("Which app sends me a motivational quote every day?",
             "Dailies, Motivation, Daily Quote and Motivational Quotes Daily all send motivational quotes every day. Dailies sends them at a different moment each day inside the hours you set, from the topics you follow. Motivation sends reminders through the day by category, Daily Quote sends one quote of the day, and Motivational Quotes Daily sends quote reminders on a schedule you set."),
            ("Which motivational quote apps are free?",
             "All seven are free to download, with a paid tier on top. Dailies has no ads at any tier, free or paid. Motivation and Daily Quote show ads in their free tiers and remove them when you pay."),
            ("Which quote apps have a Lock Screen widget?",
             "Motivation, I am and Dailies have Lock Screen widgets that show the current line under the clock. Motivational Quotes Daily describes quote widgets on its listing, Motivate has a Home Screen widget only, and Daily Quote and ThinkUp list none."),
            ("Which of these apps are on Android?",
             "Dailies, Motivation, Motivational Quotes Daily, I am and ThinkUp are on Google Play. Daily Quote and Motivate are on Apple devices only."),
            ("What is the difference between a quote app and an affirmation app?",
             "A quote app gives you a line somebody else wrote, to read. An affirmation app gives you a sentence about yourself, in the first person, to repeat. Dailies, Motivation, Daily Quote and Motivational Quotes Daily are quote apps; I am and ThinkUp are affirmation apps."),
        ],
        "sources": """      <section id="sources">
        <h2>Sources</h2>
        <p>Ratings, rating counts, devices and languages were read from each app&rsquo;s US App Store listing on %(long)s: %(motivation)s, %(dq)s, %(mqd)s, %(iam)s, %(thinkup)s and %(motivate)s. Motivational Quotes Daily on Android was read from its %(mqd_play)s the same day. Feature claims come from the same listings and from the six comparison pages linked above, which also carry each app&rsquo;s prices with the date they were read. More apps have a comparison of their own on the <a href="/compare/">comparisons page</a>. Dailies is described from the shipping build, in words rather than figures.</p>
        <p class="doc-meta">App Store prices in this category change often and are frequently tested. Check the listing before you buy.</p>
      </section>""" % {
            "long": READ_LONG,
            "motivation": src(MOTIVATION, "Motivation"),
            "dq": src(DAILY_QUOTE, "Daily Quote"),
            "mqd": src(MQD, "Motivational Quotes Daily"),
            "iam": src(IAM, "I am"),
            "thinkup": src(THINKUP, "ThinkUp"),
            "motivate": src(MOTIVATE, "Motivate"),
            "mqd_play": src(MQD_PLAY, "Google Play listing"),
        },
        "published": PUBLISHED,
        "modified": MODIFIED,
    },
}

# The other languages, one module each in year_lang/, in the same shape.
import importlib  # noqa: E402

for _code in ("es", "pt", "fr", "de", "ja", "it", "ko", "zh-hant", "nl", "sv", "ar", "es-es"):
    _page = dict(importlib.import_module("roundups.year_lang." + _code.replace("-", "_")).PAGE)
    _page.update(published=PUBLISHED, modified=MODIFIED)
    PAGES[_code] = _page

