"""
The words of "The best motivational apps", the wide roundup: quotes,
affirmations, habits, self-care, focus and learning. tools/roundup_pages.py
turns each entry of PAGES into a page.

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
IAM = "https://apps.apple.com/us/app/i-am-daily-affirmations/id874656917"
THINKUP = "https://apps.apple.com/us/app/thinkup-daily-affirmations-app/id906660772"
FABULOUS = "https://apps.apple.com/us/app/fabulous-daily-habit-tracker/id1203637303"
STREAKS = "https://apps.apple.com/us/app/streaks/id963034692"
HABITICA = "https://apps.apple.com/us/app/habitica-gamified-taskmanager/id994882113"
FINCH = "https://apps.apple.com/us/app/finch-self-care-pet/id1528595748"
FOREST = "https://apps.apple.com/us/app/forest-focus-for-productivity/id866450515"
HEADWAY = "https://apps.apple.com/us/app/headway-daily-micro-learning/id1457185832"


def src(url, name):
    return '<a href="%s" rel="nofollow">%s</a>' % (url, name)


PAGES = {
    "en": {
        "path": "/compare/best-motivational-apps/",
        "title": "The best motivational apps in %s: 10 apps compared | Dailies" % YEAR,
        "description": "Ten motivational apps compared for %s: quotes, affirmations, habit trackers, a self-care pet, a focus timer and book summaries. What each one does, who it suits, and dated App Store ratings." % YEAR,
        "og_title": "The best motivational apps in %s" % YEAR,
        "og_description": "Ten motivational apps compared: quotes, affirmations, habits, self-care, focus and learning, with dated App Store ratings.",
        "h1": "The best motivational apps in %s" % YEAR,
        "lede": "Motivation comes in different shapes. For some people it is a good line at the right moment, for others a habit that keeps going, a timer that keeps them off their phone, or a few minutes of a good book. Ten apps come up again and again when people ask for the best motivational app in %s, and they do quite different things. Here is what each one does, who it suits, and the rating on its App Store listing, dated." % YEAR,
        "meta2": "Ratings read from the US App Store on %s &middot; Dailies described from the shipping build, without figures" % READ_LONG,
        "toc": [
            ("short", "The short answer"),
            ("glance", "At a glance"),
            ("dailies", "Dailies"),
            ("motivation", "Motivation"),
            ("i-am", "I am"),
            ("thinkup", "ThinkUp"),
            ("fabulous", "Fabulous"),
            ("streaks", "Streaks"),
            ("habitica", "Habitica"),
            ("finch", "Finch"),
            ("forest", "Forest"),
            ("headway", "Headway"),
            ("choose", "How to choose"),
            ("faq", "Questions"),
        ],
        "body": """
      <section id="short">
        <h2>The short answer</h2>
        <ul>
          <li><strong>Dailies</strong> if you want motivational quotes that reach you at a different moment each day, from topics you pick, on a widget you style yourself, and you can send a sealed quote to a friend.</li>
          <li><strong>Motivation</strong> if you want the biggest, best known quote app, on an Apple Watch as well.</li>
          <li><strong>I am</strong> if you want affirmations, sentences about yourself to repeat, rather than quotes.</li>
          <li><strong>ThinkUp</strong> if you will sit down each day to listen to affirmations recorded in your own voice.</li>
          <li><strong>Fabulous</strong> if you want a coach to help you build a morning routine, step by step.</li>
          <li><strong>Streaks</strong> if you want a clean habit tracker that fills itself in from Apple Health.</li>
          <li><strong>Habitica</strong> if you would rather turn your to-do list into a game.</li>
          <li><strong>Finch</strong> if you want a gentle check-in each day, with a pet that grows when you look after yourself.</li>
          <li><strong>Forest</strong> if what you need most is to stay off your phone and get the work done.</li>
          <li><strong>Headway</strong> if you are motivated by ideas, and like the key points of a nonfiction book in fifteen minutes.</li>
        </ul>
      </section>

      <section id="glance">
        <h2>At a glance</h2>
        <div class="table-scroll">
          <table>
            <tr><th>App</th><th>Kind of motivation</th><th>How it reaches you</th><th>Highlights</th><th>Rating, %(short)s</th></tr>
            <tr><td><strong>Dailies</strong></td><td>Quotes</td><td>Notifications at a different moment each day, Home Screen and Lock Screen widgets</td><td>Send a sealed quote to a friend, and an animated Home Screen widget</td><td>New, too few ratings</td></tr>
            <tr><td><strong>Motivation</strong></td><td>Quotes</td><td>Reminders through the day, Home Screen widgets</td><td>The biggest quote library, and Apple Watch</td><td>4.8 from 1.1M ratings</td></tr>
            <tr><td><strong>I am</strong></td><td>Affirmations</td><td>Reminders through the day, widgets</td><td>The biggest affirmation library</td><td>4.8 from 743K ratings</td></tr>
            <tr><td><strong>ThinkUp</strong></td><td>Affirmations</td><td>A daily session you listen to</td><td>Affirmations in your own voice, over music</td><td>4.7 from 7.5K ratings</td></tr>
            <tr><td><strong>Fabulous</strong></td><td>Routines and habits</td><td>A daily coaching series and a routine planner</td><td>Morning routines, a journal, short workouts and challenges</td><td>4.4 from 90K ratings</td></tr>
            <tr><td><strong>Streaks</strong></td><td>Habits</td><td>Reminders, Home Screen and Lock Screen widgets, Apple Watch</td><td>Habits completed from Apple Health; a one-time purchase with no ads</td><td>4.8 from 27K ratings</td></tr>
            <tr><td><strong>Habitica</strong></td><td>Tasks as a game</td><td>Reminders and widgets</td><td>Gold, levels and pets for real tasks; parties with friends</td><td>4.3 from 3.8K ratings</td></tr>
            <tr><td><strong>Finch</strong></td><td>Self-care</td><td>Morning and evening check-ins with a pet</td><td>Mood checks, journaling and breathing exercises</td><td>4.9 from 785K ratings</td></tr>
            <tr><td><strong>Forest</strong></td><td>Focus</td><td>A focus timer that grows a tree</td><td>App blocking, and real trees planted with a partner</td><td>4.8 from 50K ratings</td></tr>
            <tr><td><strong>Headway</strong></td><td>Learning</td><td>A daily session of bite-sized ideas, widgets</td><td>Book summaries you read or listen to</td><td>4.6 from 117K ratings</td></tr>
          </table>
        </div>
        <p>Nine of the ten are free to download with a paid tier on top; Streaks is a one-time purchase. Prices in this category are tested heavily, so check each listing before you buy.</p>
      </section>

      <section id="dailies">
        <h2>Dailies</h2>
        <p>A motivational quote app built around two choices: which quotes reach you, and what they look like. You follow topics you pick, such as <em>when the worry won&rsquo;t sit down</em> or <em>you&rsquo;re allowed to be a beginner</em>, and your feed is made only of those. When a quote makes you think of someone, you can send it to them sealed in an <a href="/words-of-encouragement/">envelope</a>: they open it to find your line, with no app needed. You set how many quotes a day and the hours they may arrive in, and the app picks a different moment each day, so each one still catches your eye. Between notifications, the current quote waits on a Home Screen widget and, on iPhone and iPad, a Lock Screen widget, on a photograph and in a typeface you chose, with optional quiet effects that move. There are no ads at any tier and no account. It is on Android too.</p>
        <p><strong>Best for:</strong> people who want a calm app that gives them a small motivational boost whenever they pick up their phone.</p>
      </section>

      <section id="motivation">
        <h2>Motivation</h2>
        <p>The biggest quote app there is, made by Monkey Taps, with over a million ratings. It sends quotes as reminders through the day, keeps the current one on Home Screen widgets, as many as you want, and lets you browse by category. It runs on Apple Watch as well and reads in fourteen languages. The free tier carries ads; premium removes them and adds themes and your own background photo.</p>
        <p><strong>Best for:</strong> the safe, well-reviewed choice. <a href="/compare/dailies-vs-motivation/">Dailies vs Motivation</a> goes into the differences.</p>
      </section>

      <section id="i-am">
        <h2>I am</h2>
        <p>Also from Monkey Taps, and the biggest affirmation app there is. Instead of somebody else&rsquo;s sentence, it hands you one about yourself, in the first person, to repeat. The lines arrive as reminders through the day and sit on widgets.</p>
        <p><strong>Best for:</strong> people for whom affirmation is the practice they want.</p>
      </section>

      <section id="thinkup">
        <h2>ThinkUp</h2>
        <p>An affirmation app with a twist: you record the affirmations in your own voice, over music, and listen back. It is a session rather than a glance, a few minutes with headphones on. The free version builds a short program; premium opens the rest.</p>
        <p><strong>Best for:</strong> people who will make time to listen every day.</p>
      </section>

      <section id="fabulous">
        <h2>Fabulous</h2>
        <p>Fabulous began as a habit tracker and grew into a coaching app. It helps you build a morning and evening routine one step at a time, with a daily coaching series, a to-do list, a journal, short workouts, breathing exercises and live challenges you join with other members. Premium adds coaching series by topic and unlimited habits.</p>
        <p><strong>Best for:</strong> people who want structure for the whole day, and a guide to build it.</p>
      </section>

      <section id="streaks">
        <h2>Streaks</h2>
        <p>An Apple Design Award winner from Crunchy Bagel. You choose up to twenty-four habits and build a streak of days in a row, and Streaks can tick many of them off for you from Apple Health: steps, workouts, sleep, water, mindful minutes. Home Screen and Lock Screen widgets let you complete a habit without opening the app, and there is a full Apple Watch app. Its listing says it has no ads and does not track you, and it is a one-time purchase.</p>
        <p><strong>Best for:</strong> people who are motivated by seeing a chain of days they do not want to break.</p>
      </section>

      <section id="habitica">
        <h2>Habitica</h2>
        <p>A habit and task app dressed as a retro role-playing game. You make an avatar, and every real task you tick off earns gold, experience and items. You can team up with friends in parties for accountability, join challenges and guilds, and keep daily, weekly and monthly routines. It can be used fully for free, with optional subscriptions, and it is open source.</p>
        <p><strong>Best for:</strong> people who play games and would like their chores to feel like one.</p>
      </section>

      <section id="finch">
        <h2>Finch</h2>
        <p>A self-care pet. You start the morning with a quick mood check and end the day with a moment of gratitude, and each small self-care exercise you complete, from a goal to a breathing exercise to a journal entry, helps your pet grow and go on adventures.</p>
        <p><strong>Best for:</strong> people who want a kind, light way to check in with themselves every day.</p>
      </section>

      <section id="forest">
        <h2>Forest</h2>
        <p>A focus timer: stay off your phone and a tree grows; leave early and it withers. It can block distracting apps during a session or on a schedule, and it tracks your screen time. Through a partner, its community plants real trees. Forest Plus adds more tree species and rewards.</p>
        <p><strong>Best for:</strong> people whose motivation runs out the moment their phone lights up.</p>
      </section>

      <section id="headway">
        <h2>Headway</h2>
        <p>Book summaries: the key ideas of a nonfiction bestseller in about fifteen minutes, to read or listen to, with a daily session of bite-sized ideas, self-growth challenges and widgets. It is a subscription with a free trial.</p>
        <p><strong>Best for:</strong> people who are motivated by learning something new.</p>
      </section>

      <section id="choose">
        <h2>How to choose</h2>
        <p>Start with what usually stops you. If it is a low mood or a hard moment, a good line at the right time helps, and that is what Dailies, Motivation, I am and ThinkUp do. If it is not knowing where to start, Fabulous gives you a routine. If it is keeping going, Streaks and Habitica make a chain or a game of it. If it is the phone itself, Forest. If you want to feel better about yourself first, Finch. If you want new ideas, Headway.</p>
        <p>They also work together. A quote widget on your Home Screen and a habit tracker sit side by side well: one reminds you why, the other keeps count.</p>
        <p>For quote apps only, see <a href="/compare/best-daily-motivational-quote-apps/">the best daily motivational quote apps</a> and <a href="/compare/top-10-quote-widget-apps/">the top 10 quote widget apps</a>. For affirmations, <a href="/compare/best-affirmation-apps/">the best affirmation apps</a>.</p>
      </section>
""" % {"short": READ_SHORT},
        "faq_h2": "Questions",
        "faq": [
            ("What is the best motivational app in %s?" % YEAR,
             "It depends on what motivates you. For motivational quotes, Dailies, if you want them at a different moment each day, from topics you pick, on a widget you style yourself, with no ads; Motivation is the biggest. For affirmations, I am. For habits, Fabulous or Streaks. For self-care, Finch. For focus, Forest. For learning, Headway."),
            ("What is the best app for daily motivational quotes?",
             "Dailies sends motivational quotes at a different moment each day inside the hours you set, from the topics you follow, and keeps the current one on your Home Screen and Lock Screen. Motivation is the biggest quote app, with reminders through the day. Our <a href=\"/compare/best-daily-motivational-quote-apps/\">best daily motivational quote apps</a> compares seven of them."),
            ("Can I send a motivational quote to a friend?",
             "Yes. With Dailies you can send a quote sealed in an envelope. Your friend opens it to find your line, with no app needed."),
            ("Are motivational apps free?",
             "Nine of these ten are free to download, with a paid tier on top; Streaks is a one-time purchase. Dailies has no ads at any tier. Habitica can be used fully for free."),
            ("What is the difference between a motivational app and a habit tracker?",
             "A habit tracker counts what you did. A motivational app gives you a reason to do it: a quote, an affirmation, a coach or a goal. Streaks and Habitica are habit trackers; Dailies, Motivation, I am and ThinkUp give you the words; Fabulous does a little of both."),
            ("Which motivational apps have a widget?",
             "Dailies has Home Screen and Lock Screen widgets with the current quote, and Motivation and I am have widgets too. Streaks has Home Screen and Lock Screen widgets for your habits. Habitica and Headway describe widgets on their listings."),
        ],
        "sources": """      <section id="sources">
        <h2>Sources</h2>
        <p>Ratings, rating counts and features were read from each app&rsquo;s US App Store listing on %(long)s: %(motivation)s, %(iam)s, %(thinkup)s, %(fabulous)s, %(streaks)s, %(habitica)s, %(finch)s, %(forest)s and %(headway)s. A feature appears here only when the app&rsquo;s own listing describes it. Dailies is described from the shipping build, in words rather than figures. More apps have a comparison of their own on the <a href="/compare/">comparisons page</a>.</p>
        <p class="doc-meta">App Store prices in this category change often and are frequently tested. Check the listing before you buy.</p>
      </section>""" % {
            "long": READ_LONG,
            "motivation": src(MOTIVATION, "Motivation"),
            "iam": src(IAM, "I am"),
            "thinkup": src(THINKUP, "ThinkUp"),
            "fabulous": src(FABULOUS, "Fabulous"),
            "streaks": src(STREAKS, "Streaks"),
            "habitica": src(HABITICA, "Habitica"),
            "finch": src(FINCH, "Finch"),
            "forest": src(FOREST, "Forest"),
            "headway": src(HEADWAY, "Headway"),
        },
        "published": PUBLISHED,
        "modified": MODIFIED,
    },
}

# The other languages, one module each in motivation_apps_lang/, in the same shape.
import importlib  # noqa: E402
import os  # noqa: E402

_HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "motivation_apps_lang")
for _code in ("es", "pt", "fr", "de", "ja", "it", "ko", "zh-hant", "nl", "sv", "ar", "es-es", "no", "pl"):
    if not os.path.exists(os.path.join(_HERE, _code.replace("-", "_") + ".py")):
        continue
    _page = dict(importlib.import_module("roundups.motivation_apps_lang." + _code.replace("-", "_")).PAGE)
    _page.update(published=PUBLISHED, modified=MODIFIED)
    PAGES[_code] = _page
