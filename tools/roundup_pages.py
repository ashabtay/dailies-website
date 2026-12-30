#!/usr/bin/env python3
"""
Writes the "best ... apps" roundups that are not the original one: the Bible
verse widget apps, the by-year list, the iPhone and Android list and the rest, in every language they
exist in.

Run it from the root of this repo, then languages.py and sitemap.py:

    python3 tools/roundup_pages.py
    python3 tools/languages.py
    python3 tools/sitemap.py

Each page is built on the same language's
/compare/best-daily-motivational-quote-apps/ page (itself one of these), so the nav, the store badges (with that language's badge artwork and its
web-compare campaign token), the footer and the byline come from a page that
is already right. What this script puts in is the <title>, description,
canonical and og tags, the header, the article itself, and the three JSON-LD
blocks (Article, FAQPage, BreadcrumbList). The FAQPage is written from the
same list as the visible questions, so the two cannot drift apart.

The words live in tools/roundups/<topic>.py, one dict per language. When the
competitor figures are re-read, edit them there and run this again.
"""

import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://mydailies.app"
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import languages  # noqa: E402
from roundups import (  # noqa: E402
    alternatives, bible, motivation_apps, quote_apps, widgets, year)

TOPICS = [bible, year, widgets, motivation_apps, alternatives, quote_apps]
TEMPLATE_ROW = "/compare/best-daily-motivational-quote-apps/"
CODES = [c for c, *_ in languages.LANGS]


def template_for(code):
    row = next(r for r in languages.PAGES if r[0] == TEMPLATE_ROW)
    return open(languages.file_for(row[CODES.index(code)]), encoding="utf-8").read()


def text(s):
    """Visible text of a bit of HTML, for meta tags and JSON-LD."""
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()


def attr(s):
    return html.escape(text(s), quote=True)


def sub1(pattern, repl, s, flags=0):
    out, n = re.subn(pattern, lambda m: repl, s, count=1, flags=flags)
    if n != 1:
        sys.exit("pattern not found: " + pattern)
    return out


def with_store_badges(t):
    """The page's own store badges again, at the end of the Dailies entry.
    They report as `compare_entry`, so their taps read apart from the badges
    at the bottom of the page (`page`)."""
    strip = re.search(r'<section class="strip">.*?</section>', t, re.S).group(0)
    badges = re.search(r'<span class="store-badges">.*?</span>', strip, re.S).group(0)
    badges = badges.replace('data-download="page"', 'data-download="compare_entry"')
    entry = re.search(r'<section id="dailies">.*?(?=\n *</section>)', t, re.S)
    if not entry:
        sys.exit("no Dailies entry to put the badges in")
    return t[:entry.end()] + '\n        <p class="entry-badges">%s</p>' % badges + t[entry.end():]


def build(code, p):
    t = template_for(code)
    url = BASE + p["path"]

    t = sub1(r"<title>.*?</title>", "<title>%s</title>" % p["title"], t)
    t = sub1(r'<meta name="description" content="[^"]*">',
             '<meta name="description" content="%s">' % attr(p["description"]), t)
    t = sub1(r'<link rel="canonical" href="[^"]*">', '<link rel="canonical" href="%s">' % url, t)
    t = sub1(r'<meta property="og:title" content="[^"]*">',
             '<meta property="og:title" content="%s">' % attr(p["og_title"]), t)
    t = sub1(r'<meta property="og:description" content="[^"]*">',
             '<meta property="og:description" content="%s">' % attr(p["og_description"]), t)
    t = sub1(r'<meta property="og:url" content="[^"]*">', '<meta property="og:url" content="%s">' % url, t)

    # Header: keep the eyebrow and the byline, replace the rest.
    head = re.search(r'<header class="doc-head">.*?</header>', t, re.S).group(0)
    eyebrow = re.search(r'<div class="eyebrow">.*?</div>', head).group(0)
    byline = re.search(r'<p class="doc-meta">(<span>.*?</span>) ', head).group(1)
    new_head = (
        '<header class="doc-head">\n    <div class="wrap">\n      %s\n      <h1>%s</h1>\n'
        '      <p class="lede">%s</p>\n      <p class="doc-meta">%s <span>%s</span></p>\n'
        '    </div>\n  </header>' % (eyebrow, p["h1"], p["lede"], byline, p["meta2"]))
    t = t.replace(head, new_head)

    # Article: from the table of contents to the end of the prose.
    toc_label = re.search(r'<div class="toc-label">(.*?)</div>', t).group(1)
    toc = "\n".join('      <a href="#%s">%s</a>' % (i, label) for i, label in p["toc"])
    faq = "\n\n".join(
        '          <details%s><summary>%s</summary>\n            <div class="details-body">\n'
        '              <p>%s</p>\n            </div></details>' % (" open" if n == 0 else "", q, a)
        for n, (q, a) in enumerate(p["faq"]))
    doc = (
        '<div class="wrap doc">\n    <aside class="toc">\n      <div class="toc-label">%s</div>\n%s\n'
        '    </aside>\n\n    <div class="prose">\n\n%s\n\n'
        '      <section id="faq">\n        <h2>%s</h2>\n        <div class="faq">\n%s\n\n        </div>\n'
        '      </section>\n\n%s\n\n    </div>\n  </div>\n\n  ' % (
            toc_label, toc, p["body"].strip("\n"), p["faq_h2"], faq, p["sources"].strip("\n")))
    t = sub1(r'<div class="wrap doc">.*?(?=<section class="strip">)', doc, t, re.S)

    t = with_store_badges(t)

    # JSON-LD, rebuilt from the template's own blocks.
    blocks = re.findall(r'<script type="application/ld\+json">\n(.*?)\n</script>', t, re.S)
    article = json.loads(blocks[0])
    crumbs = json.loads(blocks[2])
    article.update({
        "headline": text(p["h1"]), "description": text(p["description"]),
        "mainEntityOfPage": {"@type": "WebPage", "@id": url}, "url": url,
        "datePublished": p["published"], "dateModified": p["modified"]})
    crumbs["itemListElement"][-1].update({"name": text(p["h1"]), "item": url})
    faq_ld = '{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[\n%s\n]}' % ",\n".join(
        json.dumps({"@type": "Question", "name": text(q),
                    "acceptedAnswer": {"@type": "Answer", "text": text(a)}},
                   ensure_ascii=False, separators=(",", ":"))
        for q, a in p["faq"])
    ld = "\n\n".join('<script type="application/ld+json">\n%s\n</script>' % b for b in (
        json.dumps(article, ensure_ascii=False, separators=(",", ":")), faq_ld,
        json.dumps(crumbs, ensure_ascii=False, separators=(",", ":"))))
    t = sub1(r'<script type="application/ld\+json">.*</script>\n(?=\n<script src="/analytics.js">)',
             ld + "\n", t, re.S)

    if re.search("—|–|&mdash;|&ndash;", t):
        sys.exit("dash in %s" % p["path"])
    # The hreflang block and the language menu, the way languages.py writes them.
    row = next((r for r in languages.PAGES if p["path"] in r), None)
    if row is None or row[CODES.index(code)] != p["path"]:
        sys.exit("%s is not in languages.PAGES under %s" % (p["path"], code))
    t = languages.render(t, code, row)
    out = languages.file_for(p["path"])
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        f.write(t)
    return out


def main():
    for topic in TOPICS:
        for code, p in topic.PAGES.items():
            print(build(code, p)[len(ROOT) + 1:])


if __name__ == "__main__":
    main()
