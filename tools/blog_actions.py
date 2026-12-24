#!/usr/bin/env python3
"""Two small buttons under every quote on the blog and the author pages.

    Make it a wallpaper     the wallpaper maker, opened on that quote
    Send it in an envelope  the envelope composer, opened on that quote

Run from the root of the repo, after editing a post (and after
tools/author_pages.py, which writes the author pages):

    python3 tools/blog_actions.py

It does two things, in every language:

  1. Writes lines/blog-<lang>.json: every quote on that language's blog posts
     and author pages that may go on a picture, by the first eight characters
     of its quote id, as [text, author], word for word from the app's
     assets/quotes.db. play.js fetches the file only when an address names
     one of its lines (#q=b-<id>, or an envelope link with q "b-<id>"), so
     the address can never put words on a picture that are not the app's.

  2. Writes the buttons after each quote's </blockquote> (after the photo
     card's </figure>, for the quote on a picture), replacing the ones it
     wrote last time. A quote gets no buttons when:
       - it is from the `modern` source: living authors' grants cover
         quotation, not pictures (the same rule as tools/play/lines.json);
       - it is longer than the maker or the envelope can hold (WALL_MAX and
         ENV_MAX characters), button by button.

A quote that is not in quotes.db stops the run, before any page is written:
the blog's own rule is that every quote is the database's, word for word.
The one exception is tools/kept-lines.json: lines that were in quotes.db when
their page was written and that the app has since removed, or whose
translation it withdrew. They keep their place and their buttons until the
page itself changes; the run lists how many it read from there.

tools/retired-lines.json holds the lines of pages taken off the site. They stay
in lines/blog-<lang>.json for good, so a letter already sent on one still opens.
"""
import glob
import html
import json
import os
import re
import sqlite3
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# $DAILIES_DB points it at another quotes.db (an app worktree's), else the
# dailies repo next to this one.
DB = os.environ.get("DAILIES_DB") or os.path.join(ROOT, "..", "dailies", "assets", "quotes.db")
KEPT = os.path.join(ROOT, "tools", "kept-lines.json")
RETIRED = os.path.join(ROOT, "tools", "retired-lines.json")

# The site's languages, and each one's column suffix in quotes.db. Spain
# Spanish quotes the same Spanish columns as Mexico (the app has one Spanish
# corpus), so lines/blog-es-es.json is the Spanish file under Spain's name.
# Norwegian is the app's Bokmål, whose columns end in Nb; its pages are /no/.
# Polish is Pl, on /pl/.
COL = {"en": "", "es": "Es", "pt": "Pt", "fr": "Fr", "de": "De", "ja": "Ja", "it": "It",
       "ko": "Ko", "zh-hant": "Hant", "nl": "Nl", "sv": "Sv", "ar": "Ar", "es-es": "Es", "no": "Nb",
       "pl": "Pl"}

WALL_MAX = 140   # the maker's own-words limit (wallpaper.js)
ENV_MAX = 200    # the envelope's (play.js, MAX_OWN)

LABELS = {
    "en": ("Make it a wallpaper", "Send it in an envelope"),
    "es": ("Hazla fondo de pantalla", "Envíala en un sobre"),
    "pt": ("Transformar em papel de parede", "Enviar em um envelope"),
    "fr": ("En faire un fond d’écran", "L’envoyer dans une enveloppe"),
    "de": ("Als Hintergrundbild", "Im Umschlag verschicken"),
    "ja": ("壁紙にする", "封筒で送る"),
    "it": ("Trasformala in uno sfondo", "Inviala in una busta"),
    "ko": ("배경화면으로 만들기", "봉투에 담아 보내기"),
    "zh-hant": ("做成背景圖片", "裝進信封送出"),
    "nl": ("Maak er een achtergrond van", "Verstuur hem in een envelop"),
    "sv": ("Gör den till bakgrundsbild", "Skicka den i ett kuvert"),
    "ar": ("تحويلها إلى خلفية", "إرسالها في ظرف"),
    "es-es": ("Hazla fondo de pantalla", "Envíala en un sobre"),
    "no": ("Gjør det til bakgrunnsbilde", "Send det i en konvolutt"),
    "pl": ("Zrób z tego tapetę", "Wyślij w kopercie"),
}

# On the Open When posts, a line sits in a <section data-w="<moment>">, and
# its envelope button opens the Open When composer in place on that line at
# that moment (data-write, /write-letter.js), in the languages that have the
# posts. Without the script it is the usual link to the envelope page.
OW_LABEL = {"en": "Put it in an Open When letter", "zh-hant": "把它放進一封 Open When 信", "sv": "Lägg det i ett öppna när-brev", "no": "Legg det i et åpne når-brev", "ja": "オープンウェンレターに入れる", "it": "Mettila in una lettera Apri quando…", "nl": "Zet hem in een Open when-brief", "pt": "Coloque numa carta Abra quando…", "fr": "Mets-la dans une lettre à ouvrir quand…", "ko": "Open When 편지에 담아 보세요", "de": "Steck es in einen Öffne-wenn-Brief", "ar": "وضعه في رسالة Open When", "pl": "Włóż do listu „Otwórz, gdy…”", "es": "Ponla en una carta «Ábrela cuando»", "es-es": "Ponla en una carta «Ábrela cuando»"}
WHEN_AT = re.compile(r'<section [^>]*data-w="([a-z_]+)"')

# Pages that carry quotes, besides the blog posts. tools/author_pages.py
# writes these; their paths are its AUTHORS' slugs, in every language.
AUTHOR_PAGES = os.path.join(ROOT, "tools", "authors", "pages.json")

QUOTE = re.compile(r"<blockquote><p>(.*?)</p>.*?</blockquote>(\s*</figure>)?", re.S)
OLD = re.compile(r"\n?<div class=\"qa[^\"]*\">.*?</div>", re.S)


def lang_of(path):
    first = path.split("/")[0]
    return first if first in COL and first != "en" else "en"


def pages():
    out = sorted(glob.glob("blog/*/index.html"))
    for l in COL:
        if l != "en":
            out += sorted(glob.glob(l + "/blog/*/index.html"))
    if os.path.exists(AUTHOR_PAGES):
        out += json.load(open(AUTHOR_PAGES, encoding="utf-8"))
    return out


def play_urls():
    s = open("play-lines.js", encoding="utf-8").read()
    d = json.loads(s[s.index("=") + 1:].strip().rstrip(";"))
    return d["wallUrl"], d["encUrl"]


def lookup(db):
    """{lang: {text: (quoteId, source, author)}}. A language whose columns
    this quotes.db does not have yet (an app that has not shipped it) gets
    no lines, so its pages stop the run but the other languages' do not."""
    out = {}
    have = {r[1] for r in db.execute("pragma table_info(quotes)")}
    for l, s in COL.items():
        m = {}
        if "text" + s not in have:
            out[l] = m
            continue
        q = (f"select q.quoteId, q.text{s}, q.sourceDbId, coalesce(a.name{s}, a.name) "
             f"from quotes q left join authors a using(authorId) where q.text{s} is not null") if s else (
             "select q.quoteId, q.text, q.sourceDbId, a.name "
             "from quotes q left join authors a using(authorId) where q.text is not null")
        for qid, text, src, author in db.execute(q):
            m.setdefault(text, (qid, src, author or ""))
        out[l] = m
    return out


def kept():
    """{lang: {text: (quoteId, source, author)}} from tools/kept-lines.json.
    Spain reads the Spanish lines, as it reads the Spanish columns."""
    lines = json.load(open(KEPT, encoding="utf-8"))["lines"]
    out = {l: {} for l in COL}
    for l in COL:
        for qid, k in lines.get("es" if l == "es-es" else l, {}).items():
            out[l][k["text"]] = (qid, k["sourceDbId"], k["author"])
    return out


def row(l, sid, text, wall, enc, fig, w=""):
    a, b = LABELS[l]
    ow = bool(w and l in OW_LABEL)
    if ow:
        b = OW_LABEL[l]
    links = []
    if len(text) <= WALL_MAX:
        links.append('<a class="qa-wall" href="%s#q=b-%s">%s</a>' % (wall, sid, html.escape(a)))
    if len(text) <= ENV_MAX:
        links.append('<a class="qa-env" href="%s#q=b-%s"%s>%s</a>' % (
            enc, sid, ' data-write data-q="%s" data-w="%s"' % (sid, w) if ow else "", html.escape(b)))
    if not links:
        return ""
    return '\n<div class="qa%s">%s</div>' % (" qa-fig" if fig else "", "".join(links))


def main():
    os.chdir(ROOT)
    db = sqlite3.connect(DB)
    known = lookup(db)
    spare = kept()
    from_kept = set()
    wall_url, enc_url = play_urls()
    lines = {l: {} for l in COL}
    missing, writes, changed, buttons = [], [], 0, 0

    for path in pages():
        l = lang_of(path)
        src = open(path, encoding="utf-8").read()
        body = OLD.sub("", src)

        def put(m):
            nonlocal buttons
            text = html.unescape(m.group(1))
            hit = known[l].get(text)
            if not hit:
                hit = spare[l].get(text)
                if hit:
                    from_kept.add((l, hit[0]))
            if not hit:
                missing.append((path, text))
                return m.group(0)
            qid, source, author = hit
            if source == "modern":
                return m.group(0)
            sid = qid.split("-")[0]
            seen = lines[l].get(sid)
            if seen and seen[0] != text:
                sys.exit("Two quotes share the short id %s in %s" % (sid, l))
            lines[l][sid] = [text, author]
            before = body[:m.start()]
            sec = before[before.rfind("<section "):]
            when = WHEN_AT.match(sec)
            r = row(l, sid, text, wall_url[l], enc_url[l], bool(m.group(2)), when.group(1) if when else "")
            buttons += bool(r)
            return m.group(0) + r

        out = QUOTE.sub(put, body)
        if out != src:
            writes.append((path, out))

    if missing:
        for path, text in missing:
            print("NOT IN quotes.db or tools/kept-lines.json:", path, text[:80])
        sys.exit("nothing written")

    for path, out in writes:
        open(path, "w", encoding="utf-8").write(out)
        changed += 1

    # A page taken off the site leaves its lines behind: a letter already sent
    # on one of them must still open.
    for l, m in json.load(open(RETIRED, encoding="utf-8"))["lines"].items():
        for sid, v in m.items():
            lines[l].setdefault(sid, v)

    os.makedirs("lines", exist_ok=True)
    for l, m in lines.items():
        with open("lines/blog-%s.json" % l, "w", encoding="utf-8") as f:
            json.dump(dict(sorted(m.items())), f, ensure_ascii=False, separators=(",", ":"))
            f.write("\n")
    print("%d pages changed, %d quotes with buttons, %s" % (
        changed, buttons, ", ".join("%s %d" % (l, len(m)) for l, m in lines.items())))
    if from_kept:
        print("%d lines read from tools/kept-lines.json (no longer in quotes.db)" % len(from_kept))


if __name__ == "__main__":
    main()
