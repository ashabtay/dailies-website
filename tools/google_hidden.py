#!/usr/bin/env python3
"""
Keeps two kinds of page out of Google: every page in the languages of
HIDDEN_LANGS below, and the pages listed in tools/google-hidden.txt.

Run it from the root of this repo, last, after any script that writes pages
and before sitemap.py:

    python3 tools/google_hidden.py           # write the tag where it belongs
    python3 tools/google_hidden.py --check   # say which pages are out of step, change nothing

Such a page gets <meta name="googlebot" content="noindex"> right before its
canonical link. Only Google reads that tag: Bing and the other search engines
keep the page, and readers still reach it from the menus and links. To put a
page back in Google, take its line out of the list (or its language out of
HIDDEN_LANGS) and run this again.

The page stays in PAGES (languages.py) and in the sitemap: the hreflang links
also send a visitor to their own language, and the sitemap entry is what gets
Google to come back and see the tag.
"""

import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import languages  # noqa: E402

LIST = os.path.join(os.path.dirname(os.path.abspath(__file__)), "google-hidden.txt")
# The site's languages in Google are English, Spanish, French and German.
HIDDEN_LANGS = {"pt", "ja", "it", "ko", "zh-hant", "nl", "ar"}
TAG = '<meta name="googlebot" content="noindex">\n'
CANON = '<link rel="canonical"'


def hidden():
    """The listed addresses, one a line; blank lines and # comments are skipped."""
    lines = (line.strip() for line in open(LIST, encoding="utf-8"))
    return {line for line in lines if line and not line.startswith("#")}


def main():
    check = "--check" in sys.argv
    listed = hidden()
    pages = {url: code for url, code, _ in languages.every_page()}
    unknown = sorted(listed - set(pages))
    if unknown:
        sys.exit("listed but not in PAGES: " + ", ".join(unknown))
    listed |= {url for url, code in pages.items() if code in HIDDEN_LANGS}

    stale = []
    for url in sorted(pages):
        path = languages.file_for(url)
        old = open(path, encoding="utf-8").read()
        new = old.replace(TAG, "")
        if url in listed:
            if new.count(CANON) != 1:
                sys.exit("no single canonical link in " + path)
            new = new.replace(CANON, TAG + CANON)
        if new != old:
            stale.append(url)
            if not check:
                open(path, "w", encoding="utf-8").write(new)
    print("%s %d page(s), %d hidden" % ("out of step" if check else "rewrote", len(stale), len(listed)))
    if check and stale:
        sys.exit("\n".join(stale))


if __name__ == "__main__":
    main()
