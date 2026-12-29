"""
The words of "The best motivational quote apps for iPhone and Android", one
module per language in quote_apps_lang/. tools/roundup_pages.py turns each
entry of PAGES into a page. It took in the Android quote widget roundup and
the hand-written iPhone one on 29 December 2026.

Competitor figures are read from each app's own US App Store or Google Play
listing and dated; re-read them before changing a date. A feature is only
claimed when the listing itself describes it.
"""

import importlib

PUBLISHED = "2026-11-03"
MODIFIED = "2026-12-29"

PAGES = {}
for _code in ("en", "es", "pt", "fr", "de", "ja", "it", "ko", "zh-hant", "nl", "ar"):
    _page = dict(importlib.import_module("roundups.quote_apps_lang." + _code.replace("-", "_")).PAGE)
    _page.update(published=PUBLISHED, modified=MODIFIED)
    PAGES[_code] = _page
