#!/usr/bin/env python3
"""
Keeps the site's fifteen languages wired together: English at /, Mexican
Spanish at /es/, Brazilian Portuguese at /pt/, French at /fr/, German at
/de/, Japanese at /ja/, Italian at /it/, Korean at /ko/, Traditional
Chinese (Taiwan) at /zh-hant/, Dutch at /nl/, Swedish at /sv/, Arabic
(right to left) at /ar/, Spain Spanish at /es-es/, Norwegian Bokmål
at /no/ and Polish at /pl/.

Run it from the root of this repo after adding or renaming a translated page:

    python3 tools/languages.py           # rewrite every page that is out of step
    python3 tools/languages.py --check   # say which are, change nothing

PAGES below is the one record of which page is a translation of which. From
it, the script writes three things into each page, so that none of them is
ever hand-maintained in thirty places:

  1. <html lang="...">: en, es-MX, pt-BR, fr-FR, de-DE, ja, it, ko, zh-Hant-TW, nl,
     sv, ar (with dir="rtl"), es-ES, no or pl.
  2. The hreflang block in <head>, right after the canonical link: one
     <link rel="alternate"> per language the page exists in, plus x-default
     (the English, or the page's first language when it has no English). Only real translations get one. A Spanish page that merely
     links to the English Terms is not their alternate, and saying it was
     would tell Google to show the wrong page to Spanish searchers.
  3. The language menu in the nav, just before the Get Dailies pill: the
     <details class="lang"> block. Its button names the page's language in
     full ("Español (España)", never "ES"), and it opens a list of all fifteen, each
     going to this page in that language, or to that language's home page
     when there is no translation (the legal pages are English only; see the
     README). A one-line script after it closes the list on a click outside
     it or on Escape, which <details> does not do by itself. Phones show the
     globe and the chevron without the name.
  4. On English pages that have a translation, a few lines of inline script
     right after the hreflang block: a visitor arriving from outside the site
     whose browser asks for another of the site's languages before English is sent on to
     this page in that language, the way the app follows the phone's language.
     A browser that asks for Spain Spanish (es-ES) goes to the Spain page
     where there is one, and to the Mexican one otherwise; every other
     Spanish goes to the Mexican one. A browser that asks for Norwegian in
     any of its three tags (nb, the older no, or nn) goes to the Norwegian,
     and one that asks for Polish (pl, pl-PL) to the Polish.
     Arriving from another page of the site never redirects, so choosing
     English in the menu sticks for the visit, and nothing is stored: the Cookie Policy
     says the consent answer is the only thing the site keeps. Crawlers
     report English, so they are never redirected and index every page.

The Spanish is es-MX, the Portuguese pt-BR, the French fr-FR and the German
de-DE because those are the app's own (see lib/l10n/app_locale.dart in the
dailies repo): every Portuguese phone gets pt-BR, every French one fr-FR and
every German one de-DE, and every Spanish phone gets es-MX except a phone set
to Spain Spanish, which gets the app's es-ES. The hreflang values are the bare
language, es, pt, fr and de, for the same reason: /es/ is the Spanish for
Argentina and the US as much as Mexico, and the one French for Quebec and
Belgium as much as France. Spain has its own pages at /es-es/, hreflang
es-ES: the Mexican pages with Spain's words (añadir, móvil, Mantén pulsado),
Spain's iPhone and Android labels and the Spain App Store. Their slugs are the
Mexican ones, except where a slug has a word Spain does not use (anadir for
agregar, movil for celular). Japanese is plain ja in both
places, and its pages keep the English slugs under /ja/: a Japanese slug is
nothing but percent-escapes in a shared link. Korean (/ko/) and Traditional
Chinese (/zh-hant/) keep them for the same reason; Italian has its own. The
Chinese is the app's zh-Hant, written the Taiwan way: <html lang> says
zh-Hant-TW, the hreflang says zh-Hant, and the redirect sends a browser that
asks for Hant, TW, HK or MO there and skips Simplified, which the site does not
have. Norwegian is the Bokmål the app ships (its nb): <html lang> and the
hreflang both say no (Ahrefs flags nb against no as a mismatch), the one
Norwegian a searcher in Norway gets, Nynorsk
readers included, and the folder is /no/. Polish is plain pl in <html lang>,
the hreflang and the folder (/pl/), and its slugs are Polish written in ASCII
(ą a, ć c, ę e, ł l, ń n, ó o, ś s, ź ż z), never agreeing with the reader's
gender.

sitemap.py reads PAGES too, for the translated pages' sitemap entries and
their xhtml:link alternates.
"""

import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://mydailies.app"

# (code, html lang, what it calls itself, its home page). The order is the
# order of PAGES' columns, the order the languages were added in.
LANGS = [
    ("en", "en", "English", "/"),
    ("es", "es-MX", "Español (Latinoamérica)", "/es/"),
    ("pt", "pt-BR", "Português", "/pt/"),
    ("fr", "fr-FR", "Français", "/fr/"),
    ("de", "de-DE", "Deutsch", "/de/"),
    ("ja", "ja", "日本語", "/ja/"),
    ("it", "it", "Italiano", "/it/"),
    ("ko", "ko", "한국어", "/ko/"),
    ("zh-hant", "zh-Hant-TW", "繁體中文", "/zh-hant/"),
    ("nl", "nl", "Nederlands", "/nl/"),
    ("sv", "sv", "Svenska", "/sv/"),
    ("ar", "ar", "العربية", "/ar/"),
    ("es-es", "es-ES", "Español (España)", "/es-es/"),
    ("no", "nb", "Norsk", "/no/"),
    ("pl", "pl", "Polski", "/pl/"),
]

# <html lang> where it is not the tag above: Norwegian says no, to match its
# hreflang. The menu and the JSON-LD keep nb, the Bokmål the text is in.
PAGE_LANG = {"no": "no"}

# Written right to left: <html> gets dir="rtl" as well as its lang.
RTL = {"ar"}

# The hreflang value, where it is not the code itself. Traditional Chinese is
# the script, not a country: Taiwan's text is what Hong Kong and Macau read too.
# Spain is a country: /es/ keeps the bare es, so it stays the page for every
# Spanish searcher outside Spain.
HREFLANG = {"zh-hant": "zh-Hant", "es-es": "es-ES"}

# The order the language menu lists them in, which is not the column order.
MENU_ORDER = ["en", "fr", "de", "it", "nl", "sv", "no", "pl", "es", "es-es", "pt", "ja", "ko", "zh-hant", "ar"]

# What the language menu is called, for screen readers, in the page's own language.
MENU_LABEL = {"en": "Language", "es": "Idioma", "pt": "Idioma", "fr": "Langue", "de": "Sprache", "ja": "言語",
              "it": "Lingua", "ko": "언어", "zh-hant": "語言",
              "nl": "Taal", "sv": "Språk", "ar": "اللغة", "es-es": "Idioma",
              "no": "Språk", "pl": "Język"}

# One row per page: its English, Spanish, Portuguese, French, German,
# Japanese, Italian, Korean, Traditional Chinese, Dutch, Swedish, Arabic,
# Spain Spanish, Norwegian and Polish URL. None where the page has no translation. The order is the
# sitemap's order. Spain has a page wherever Mexico has one.
PAGES = [
    ("/",
     "/es/",
     "/pt/",
     "/fr/",
     "/de/",
     "/ja/",
     "/it/",
     "/ko/",
     "/zh-hant/",
     "/nl/",
     "/sv/",
     "/ar/",
     "/es-es/",
     "/no/",
     "/pl/"),
    ("/motivational-wallpapers/",
     "/es/fondos-de-pantalla-motivadores/",
     "/pt/papeis-de-parede-motivacionais/",
     "/fr/fonds-d-ecran-motivants/",
     "/de/motivierende-hintergrundbilder/",
     "/ja/motivational-wallpapers/",
     "/it/sfondi-motivazionali/",
     "/ko/motivational-wallpapers/",
     "/zh-hant/motivational-wallpapers/",
     "/nl/motiverende-achtergronden/",
     "/sv/motiverande-bakgrundsbilder/",
     "/ar/motivational-wallpapers/",
     "/es-es/fondos-de-pantalla-motivadores/",
     "/no/motiverende-bakgrunnsbilder/",
     "/pl/tapety-motywacyjne/"),
    ("/words-of-encouragement/",
     "/es/palabras-de-aliento/",
     "/pt/palavras-de-incentivo/",
     "/fr/mots-d-encouragement/",
     "/de/aufmunternde-worte/",
     "/ja/words-of-encouragement/",
     "/it/parole-di-incoraggiamento/",
     "/ko/words-of-encouragement/",
     "/zh-hant/words-of-encouragement/",
     "/nl/bemoedigende-woorden/",
     "/sv/uppmuntrande-ord/",
     "/ar/words-of-encouragement/",
     "/es-es/palabras-de-aliento/",
     "/no/oppmuntrende-ord/",
     "/pl/slowa-otuchy/"),
    ("/inspirational-quotes-lock-screen/",
     "/es/frases-inspiradoras-pantalla-de-bloqueo/",
     "/pt/frases-inspiradoras-tela-bloqueada/",
     "/fr/citations-inspirantes-ecran-verrouille/",
     "/de/inspirierende-zitate-sperrbildschirm/",
     "/ja/inspirational-quotes-lock-screen/",
     "/it/frasi-ispiranti-schermata-di-blocco/",
     "/ko/inspirational-quotes-lock-screen/",
     "/zh-hant/inspirational-quotes-lock-screen/",
     "/nl/inspirerende-quotes-vergrendelscherm/",
     "/sv/inspirerande-citat-laskarm/",
     "/ar/inspirational-quotes-lock-screen/",
     "/es-es/frases-inspiradoras-pantalla-de-bloqueo/",
     "/no/inspirerende-sitater-laseskjerm/",
     "/pl/inspirujace-cytaty-ekran-blokady/"),
    ("/positive-quotes-lock-screen/",
     "/es/frases-positivas-pantalla-de-bloqueo/",
     "/pt/frases-positivas-tela-bloqueada/",
     "/fr/citations-positives-ecran-verrouille/",
     "/de/positive-sprueche-sperrbildschirm/",
     "/ja/positive-quotes-lock-screen/",
     "/it/frasi-positive-schermata-di-blocco/",
     "/ko/positive-quotes-lock-screen/",
     "/zh-hant/positive-quotes-lock-screen/",
     "/nl/positieve-quotes-vergrendelscherm/",
     "/sv/positiva-citat-laskarm/",
     "/ar/positive-quotes-lock-screen/",
     "/es-es/frases-positivas-pantalla-de-bloqueo/",
     "/no/positive-sitater-laseskjerm/",
     "/pl/pozytywne-cytaty-ekran-blokady/"),
    ("/motivational-quotes-for-a-friend/",
     "/es/frases-motivadoras-para-enviar/",
     "/pt/frases-motivacionais-para-enviar/",
     "/fr/citations-motivantes-a-envoyer/",
     "/de/motivierende-sprueche-zum-verschicken/",
     "/ja/motivational-quotes-for-a-friend/",
     "/it/frasi-motivazionali-da-inviare/",
     "/ko/motivational-quotes-for-a-friend/",
     "/zh-hant/motivational-quotes-for-a-friend/",
     "/nl/motiverende-quotes-om-te-sturen/",
     "/sv/motiverande-citat-att-skicka/",
     "/ar/motivational-quotes-for-a-friend/",
     "/es-es/frases-motivadoras-para-enviar/",
     "/no/motiverende-sitater-a-sende/",
     "/pl/cytaty-motywacyjne-do-wyslania/"),
    ("/love-quotes-for-your-partner/",
     "/es/frases-de-amor-para-tu-pareja/",
     "/pt/frases-de-amor-para-enviar/",
     "/fr/citations-d-amour-a-envoyer/",
     "/de/liebesspruche-zum-verschicken/",
     "/ja/love-quotes-for-your-partner/",
     "/it/frasi-d-amore-da-dedicare/",
     "/ko/love-quotes-for-your-partner/",
     "/zh-hant/love-quotes-for-your-partner/",
     "/nl/liefdesquotes-voor-je-partner/",
     "/sv/karlekscitat-till-din-partner/",
     "/ar/love-quotes-for-your-partner/",
     "/es-es/frases-de-amor-para-tu-pareja/",
     "/no/kjaerlighetssitater-til-kjaeresten/",
     "/pl/cytaty-o-milosci-dla-ukochanej-osoby/"),
    ("/good-morning-quotes/",
     "/es/frases-de-buenos-dias/",
     "/pt/frases-de-bom-dia/",
     "/fr/messages-de-bonjour/",
     "/de/guten-morgen-sprueche/",
     "/ja/good-morning-quotes/",
     "/it/frasi-del-buongiorno/",
     "/ko/good-morning-quotes/",
     "/zh-hant/good-morning-quotes/",
     "/nl/goedemorgen-spreuken/",
     "/sv/god-morgon-halsningar/",
     "/ar/good-morning-quotes/",
     "/es-es/frases-de-buenos-dias/",
     "/no/god-morgen-hilsener/",
     "/pl/cytaty-na-dzien-dobry/"),
    # The Open When letters page and its posts: English first, translated
    # once the English is approved.
    ("/blog/how-to-write-open-when-letters/", "/es/blog/como-escribir-cartas-abrela-cuando/", "/pt/blog/como-escrever-cartas-abra-quando/", "/fr/blog/comment-ecrire-des-lettres-a-ouvrir-quand/", "/de/blog/oeffne-wenn-briefe-schreiben/", "/ja/blog/how-to-write-open-when-letters/", "/it/blog/come-scrivere-lettere-apri-quando/", "/ko/blog/how-to-write-open-when-letters/", "/zh-hant/blog/how-to-write-open-when-letters/", "/nl/blog/open-when-brieven-schrijven/", "/sv/blog/sa-skriver-du-oppna-nar-brev/", "/ar/blog/how-to-write-open-when-letters/", "/es-es/blog/como-escribir-cartas-abrela-cuando/", "/no/blog/hvordan-skrive-apne-nar-brev/", "/pl/blog/jak-pisac-listy-otworz-gdy/"),
    ("/blog/open-when-letters-for-him/", "/es/blog/cartas-abrela-cuando-para-el/", "/pt/blog/cartas-abra-quando-para-ele/", "/fr/blog/lettres-a-ouvrir-quand-pour-lui/", "/de/blog/oeffne-wenn-briefe-fuer-ihn/", "/ja/blog/open-when-letters-for-him/", "/it/blog/lettere-apri-quando-per-lui/", "/ko/blog/open-when-letters-for-him/", "/zh-hant/blog/open-when-letters-for-him/", "/nl/blog/open-when-brieven-voor-hem/", "/sv/blog/oppna-nar-brev-till-honom/", "/ar/blog/open-when-letters-for-him/", "/es-es/blog/cartas-abrela-cuando-para-el/", "/no/blog/apne-nar-brev-til-ham/", "/pl/blog/listy-otworz-gdy-dla-niego/"),
    ("/blog/open-when-letters-for-best-friend/", "/es/blog/cartas-abrela-cuando-para-tu-mejor-amigo/", "/pt/blog/cartas-abra-quando-para-melhor-amiga-ou-amigo/", "/fr/blog/lettres-a-ouvrir-quand-meilleure-amie-meilleur-ami/", "/de/blog/oeffne-wenn-briefe-beste-freunde/", "/ja/blog/open-when-letters-for-best-friend/", "/it/blog/lettere-apri-quando-migliore-amica-o-amico/", "/ko/blog/open-when-letters-for-best-friend/", "/zh-hant/blog/open-when-letters-for-best-friend/", "/nl/blog/open-when-brieven-voor-beste-vriend-of-vriendin/", "/sv/blog/oppna-nar-brev-till-basta-vannen/", "/ar/blog/open-when-letters-for-best-friend/", "/es-es/blog/cartas-abrela-cuando-para-tu-mejor-amigo/", "/no/blog/apne-nar-brev-til-bestevennen/", "/pl/blog/listy-otworz-gdy-dla-przyjaciolki/"),
    ("/blog/open-when-letters-for-mom/", "/es/blog/cartas-abrela-cuando-para-mama/", "/pt/blog/cartas-abra-quando-para-mae/", "/fr/blog/lettres-a-ouvrir-quand-pour-maman/", "/de/blog/oeffne-wenn-briefe-fuer-mama/", "/ja/blog/open-when-letters-for-mom/", "/it/blog/lettere-apri-quando-per-la-mamma/", "/ko/blog/open-when-letters-for-mom/", "/zh-hant/blog/open-when-letters-for-mom/", "/nl/blog/open-when-brieven-voor-mama/", "/sv/blog/oppna-nar-brev-till-mamma/", "/ar/blog/open-when-letters-for-mom/", "/es-es/blog/cartas-abrela-cuando-para-mama/", "/no/blog/apne-nar-brev-til-mamma/", "/pl/blog/listy-otworz-gdy-dla-mamy/"),
    ("/blog/open-when-letters-valentines-day/", "/es/blog/cartas-abrela-cuando-san-valentin/", "/pt/blog/cartas-abra-quando-valentines-day/", "/fr/blog/lettres-a-ouvrir-quand-saint-valentin/", "/de/blog/oeffne-wenn-briefe-valentinstag/", "/ja/blog/open-when-letters-valentines-day/", "/it/blog/lettere-apri-quando-san-valentino/", "/ko/blog/open-when-letters-valentines-day/", "/zh-hant/blog/open-when-letters-valentines-day/", "/nl/blog/open-when-brieven-valentijnsdag/", "/sv/blog/oppna-nar-brev-alla-hjartans-dag/", "/ar/blog/open-when-letters-valentines-day/", "/es-es/blog/cartas-abrela-cuando-san-valentin/", "/no/blog/apne-nar-brev-til-valentinsdagen/", "/pl/blog/listy-otworz-gdy-na-walentynki/"),
    ("/compare/best-open-when-letter-websites/", "/es/comparar/mejores-sitios-de-cartas-abrela-cuando/", "/pt/comparar/melhores-sites-de-cartas-abra-quando/", "/fr/comparer/meilleurs-sites-de-lettres-a-ouvrir-quand/", "/de/vergleich/beste-websites-fuer-oeffne-wenn-briefe/", "/ja/compare/best-open-when-letter-websites/", "/it/confronto/migliori-siti-lettere-apri-quando/", "/ko/compare/best-open-when-letter-websites/", "/zh-hant/compare/best-open-when-letter-websites/", "/nl/vergelijken/beste-websites-open-when-brieven/", "/sv/jamfor/basta-sajterna-for-oppna-nar-brev/", "/ar/compare/best-open-when-letter-websites/", "/es-es/comparar/mejores-sitios-de-cartas-abrela-cuando/", "/no/sammenlign/beste-nettsider-for-apne-nar-brev/", "/pl/porownania/najlepsze-strony-z-listami-otworz-gdy/"),
    ("/compare/digital-vs-paper-open-when-letters/", "/es/comparar/cartas-abrela-cuando-digitales-o-en-papel/", "/pt/comparar/cartas-abra-quando-digitais-ou-de-papel/", "/fr/comparer/lettres-a-ouvrir-quand-numeriques-ou-papier/", "/de/vergleich/oeffne-wenn-briefe-digital-oder-papier/", "/ja/compare/digital-vs-paper-open-when-letters/", "/it/confronto/lettere-apri-quando-digitali-o-di-carta/", "/ko/compare/digital-vs-paper-open-when-letters/", "/zh-hant/compare/digital-vs-paper-open-when-letters/", "/nl/vergelijken/digitale-of-papieren-open-when-brieven/", "/sv/jamfor/oppna-nar-brev-digitalt-eller-pa-papper/", "/ar/compare/digital-vs-paper-open-when-letters/", "/es-es/comparar/cartas-abrela-cuando-digitales-o-en-papel/", "/no/sammenlign/apne-nar-brev-digitalt-eller-pa-papir/", "/pl/porownania/listy-otworz-gdy-cyfrowe-czy-papierowe/"),
    ("/help/",
     "/es/ayuda/",
     "/pt/ajuda/",
     "/fr/aide/",
     "/de/hilfe/",
     "/ja/help/",
     "/it/aiuto/",
     "/ko/help/",
     "/zh-hant/help/",
     "/nl/help/",
     "/sv/hjalp/",
     "/ar/help/",
     "/es-es/ayuda/",
     "/no/hjelp/",
     "/pl/pomoc/"),
    ("/guides/",
     "/es/guias/",
     "/pt/guias/",
     "/fr/guides/",
     "/de/anleitungen/",
     "/ja/guides/",
     "/it/guide/",
     "/ko/guides/",
     "/zh-hant/guides/",
     "/nl/handleidingen/",
     "/sv/guider/",
     "/ar/guides/",
     "/es-es/guias/",
     "/no/guider/",
     "/pl/poradniki/"),
    ("/guides/quotes-on-your-iphone-lock-screen/",
     "/es/guias/frases-en-la-pantalla-de-bloqueo-del-iphone/",
     "/pt/guias/frases-na-tela-bloqueada-do-iphone/",
     "/fr/guides/citations-sur-l-ecran-verrouille-de-l-iphone/",
     "/de/anleitungen/zitate-auf-dem-iphone-sperrbildschirm/",
     "/ja/guides/quotes-on-your-iphone-lock-screen/",
     "/it/guide/frasi-sulla-schermata-di-blocco-dell-iphone/",
     "/ko/guides/quotes-on-your-iphone-lock-screen/",
     "/zh-hant/guides/quotes-on-your-iphone-lock-screen/",
     "/nl/handleidingen/quotes-op-je-iphone-vergrendelscherm/",
     "/sv/guider/citat-pa-iphone-laskarmen/",
     "/ar/guides/quotes-on-your-iphone-lock-screen/",
     "/es-es/guias/frases-en-la-pantalla-de-bloqueo-del-iphone/",
     "/no/guider/sitater-pa-iphone-laseskjermen/",
     "/pl/poradniki/cytaty-na-ekranie-blokady-iphone/"),
    ("/guides/add-a-widget-to-your-home-screen/",
     "/es/guias/agregar-un-widget-a-la-pantalla-de-inicio/",
     "/pt/guias/adicionar-um-widget-na-tela-de-inicio/",
     "/fr/guides/ajouter-un-widget-a-l-ecran-d-accueil/",
     "/de/anleitungen/widget-zum-home-bildschirm-hinzufuegen/",
     "/ja/guides/add-a-widget-to-your-home-screen/",
     "/it/guide/aggiungere-un-widget-alla-schermata-home/",
     "/ko/guides/add-a-widget-to-your-home-screen/",
     "/zh-hant/guides/add-a-widget-to-your-home-screen/",
     "/nl/handleidingen/widget-toevoegen-aan-beginscherm/",
     "/sv/guider/lagga-till-widget-pa-hemskarmen/",
     "/ar/guides/add-a-widget-to-your-home-screen/",
     "/es-es/guias/anadir-un-widget-a-la-pantalla-de-inicio/",
     "/no/guider/legge-til-widget-pa-hjemskjermen/",
     "/pl/poradniki/jak-dodac-widzet-na-ekran-glowny/"),
    ("/guides/bible-verse-on-iphone-lock-screen/",
     "/es/guias/versiculo-biblico-en-la-pantalla-de-bloqueo-del-iphone/",
     "/pt/guias/versiculo-biblico-na-tela-bloqueada-do-iphone/",
     "/fr/guides/verset-biblique-sur-l-ecran-verrouille-de-l-iphone/",
     "/de/anleitungen/bibelvers-auf-dem-iphone-sperrbildschirm/",
     "/ja/guides/bible-verse-on-iphone-lock-screen/",
     "/it/guide/versetto-biblico-sulla-schermata-di-blocco-dell-iphone/",
     "/ko/guides/bible-verse-on-iphone-lock-screen/",
     "/zh-hant/guides/bible-verse-on-iphone-lock-screen/",
     "/nl/handleidingen/bijbeltekst-op-iphone-vergrendelscherm/",
     "/sv/guider/bibelvers-pa-iphone-laskarmen/",
     "/ar/guides/bible-verse-on-iphone-lock-screen/",
     "/es-es/guias/versiculo-biblico-en-la-pantalla-de-bloqueo-del-iphone/",
     "/no/guider/bibelvers-pa-iphone-laseskjermen/",
     "/pl/poradniki/werset-z-biblii-na-ekranie-blokady-iphone/"),
    ("/guides/focus-lock-screen-iphone/",
     "/es/guias/concentracion-pantalla-de-bloqueo-iphone/",
     "/pt/guias/foco-tela-bloqueada-iphone/",
     "/fr/guides/concentration-ecran-verrouille-iphone/",
     "/de/anleitungen/fokus-sperrbildschirm-iphone/",
     "/ja/guides/focus-lock-screen-iphone/",
     "/it/guide/full-immersion-schermata-di-blocco-iphone/",
     "/ko/guides/focus-lock-screen-iphone/",
     "/zh-hant/guides/focus-lock-screen-iphone/",
     "/nl/handleidingen/focus-vergrendelscherm-iphone/",
     "/sv/guider/fokus-laskarm-iphone/",
     "/ar/guides/focus-lock-screen-iphone/",
     "/es-es/guias/concentracion-pantalla-de-bloqueo-iphone/",
     "/no/guider/fokus-laseskjerm-iphone/",
     "/pl/poradniki/tryb-skupienia-ekran-blokady-iphone/"),
    ("/guides/iphone-widget-not-updating/",
     "/es/guias/widget-del-iphone-no-se-actualiza/",
     "/pt/guias/widget-do-iphone-nao-atualiza/",
     "/fr/guides/widget-iphone-ne-se-met-pas-a-jour/",
     "/de/anleitungen/iphone-widget-aktualisiert-nicht/",
     "/ja/guides/iphone-widget-not-updating/",
     "/it/guide/widget-iphone-non-si-aggiorna/",
     "/ko/guides/iphone-widget-not-updating/",
     "/zh-hant/guides/iphone-widget-not-updating/",
     "/nl/handleidingen/iphone-widget-wordt-niet-bijgewerkt/",
     "/sv/guider/iphone-widget-uppdateras-inte/",
     "/ar/guides/iphone-widget-not-updating/",
     "/es-es/guias/widget-del-iphone-no-se-actualiza/",
     "/no/guider/iphone-widget-oppdateres-ikke/",
     "/pl/poradniki/widzet-iphone-nie-aktualizuje-sie/"),
    ("/guides/iphone-notifications-not-working/",
     "/es/guias/no-me-llegan-las-notificaciones-del-iphone/",
     "/pt/guias/notificacoes-do-iphone-nao-chegam/",
     "/fr/guides/notifications-iphone-ne-fonctionnent-pas/",
     "/de/anleitungen/iphone-mitteilungen-kommen-nicht-an/",
     "/ja/guides/iphone-notifications-not-working/",
     "/it/guide/notifiche-iphone-non-arrivano/",
     "/ko/guides/iphone-notifications-not-working/",
     "/zh-hant/guides/iphone-notifications-not-working/",
     "/nl/handleidingen/iphone-meldingen-komen-niet-binnen/",
     "/sv/guider/iphone-notiser-fungerar-inte/",
     "/ar/guides/iphone-notifications-not-working/",
     "/es-es/guias/no-me-llegan-las-notificaciones-del-iphone/",
     "/no/guider/iphone-varslinger-fungerer-ikke/",
     "/pl/poradniki/powiadomienia-iphone-nie-dzialaja/"),
    ("/guides/customize-iphone-lock-screen/",
     "/es/guias/personalizar-la-pantalla-de-bloqueo-del-iphone/",
     "/pt/guias/personalizar-a-tela-bloqueada-do-iphone/",
     "/fr/guides/personnaliser-l-ecran-verrouille-de-l-iphone/",
     "/de/anleitungen/iphone-sperrbildschirm-anpassen/",
     "/ja/guides/customize-iphone-lock-screen/",
     "/it/guide/personalizzare-la-schermata-di-blocco-dell-iphone/",
     "/ko/guides/customize-iphone-lock-screen/",
     "/zh-hant/guides/customize-iphone-lock-screen/",
     "/nl/handleidingen/iphone-vergrendelscherm-aanpassen/",
     "/sv/guider/anpassa-laskarmen-pa-iphone/",
     "/ar/guides/customize-iphone-lock-screen/",
     "/es-es/guias/personalizar-la-pantalla-de-bloqueo-del-iphone/",
     "/no/guider/tilpasse-laseskjermen-pa-iphone/",
     "/pl/poradniki/personalizacja-ekranu-blokady-iphone/"),
    ("/guides/quote-wallpaper-iphone/",
     "/es/guias/fondo-de-pantalla-con-frases-en-el-iphone/",
     "/pt/guias/papel-de-parede-com-frases-no-iphone/",
     "/fr/guides/fond-d-ecran-avec-citation-iphone/",
     "/de/anleitungen/zitat-hintergrundbild-iphone/",
     "/ja/guides/quote-wallpaper-iphone/",
     "/it/guide/sfondo-con-frasi-iphone/",
     "/ko/guides/quote-wallpaper-iphone/",
     "/zh-hant/guides/quote-wallpaper-iphone/",
     "/nl/handleidingen/achtergrond-met-quote-iphone/",
     "/sv/guider/bakgrundsbild-med-citat-iphone/",
     "/ar/guides/quote-wallpaper-iphone/",
     "/es-es/guias/fondo-de-pantalla-con-frases-en-el-iphone/",
     "/no/guider/bakgrunnsbilde-med-sitat-iphone/",
     "/pl/poradniki/tapeta-z-cytatem-iphone/"),
    ("/guides/add-widgets-on-ipad/",
     "/es/guias/agregar-widgets-en-el-ipad/",
     "/pt/guias/adicionar-widgets-no-ipad/",
     "/fr/guides/ajouter-des-widgets-sur-l-ipad/",
     "/de/anleitungen/widgets-auf-dem-ipad-hinzufuegen/",
     "/ja/guides/add-widgets-on-ipad/",
     "/it/guide/aggiungere-widget-su-ipad/",
     "/ko/guides/add-widgets-on-ipad/",
     "/zh-hant/guides/add-widgets-on-ipad/",
     "/nl/handleidingen/widgets-toevoegen-op-ipad/",
     "/sv/guider/lagga-till-widgets-pa-ipad/",
     "/ar/guides/add-widgets-on-ipad/",
     "/es-es/guias/anadir-widgets-en-el-ipad/",
     "/no/guider/legge-til-widgeter-pa-ipad/",
     "/pl/poradniki/jak-dodac-widzety-na-ipadzie/"),
    ("/guides/christmas-lock-screen-ideas/",
     "/es/guias/ideas-de-pantalla-de-bloqueo-navidena/",
     "/pt/guias/ideias-de-tela-bloqueada-de-natal/",
     "/fr/guides/idees-d-ecran-verrouille-de-noel/",
     "/de/anleitungen/weihnachtliche-sperrbildschirm-ideen/",
     "/ja/guides/christmas-lock-screen-ideas/",
     "/it/guide/idee-schermata-di-blocco-natalizia/",
     "/ko/guides/christmas-lock-screen-ideas/",
     "/zh-hant/guides/christmas-lock-screen-ideas/",
     "/nl/handleidingen/kerst-vergrendelscherm-ideeen/",
     "/sv/guider/ideer-for-julig-laskarm/",
     "/ar/guides/christmas-lock-screen-ideas/",
     "/es-es/guias/ideas-de-pantalla-de-bloqueo-navidena/",
     "/no/guider/laseskjerm-ideer-til-jul/",
     "/pl/poradniki/pomysly-na-swiateczny-ekran-blokady/"),
    ("/guides/iphone-lock-screen-ideas/",
     "/es/guias/ideas-para-la-pantalla-de-bloqueo-del-iphone/",
     "/pt/guias/ideias-para-a-tela-bloqueada-do-iphone/",
     "/fr/guides/idees-d-ecran-verrouille-iphone/",
     "/de/anleitungen/iphone-sperrbildschirm-ideen/",
     "/ja/guides/iphone-lock-screen-ideas/",
     "/it/guide/idee-per-la-schermata-di-blocco-dell-iphone/",
     "/ko/guides/iphone-lock-screen-ideas/",
     "/zh-hant/guides/iphone-lock-screen-ideas/",
     "/nl/handleidingen/iphone-vergrendelscherm-ideeen/",
     "/sv/guider/iphone-laskarm-ideer/",
     "/ar/guides/iphone-lock-screen-ideas/",
     "/es-es/guias/ideas-para-la-pantalla-de-bloqueo-del-iphone/",
     "/no/guider/iphone-laseskjerm-ideer/",
     "/pl/poradniki/pomysly-na-ekran-blokady-iphone/"),
    ("/guides/new-iphone-setup/",
     "/es/guias/configurar-un-iphone-nuevo/",
     "/pt/guias/configurar-um-iphone-novo/",
     "/fr/guides/configurer-un-nouvel-iphone/",
     "/de/anleitungen/neues-iphone-einrichten/",
     "/ja/guides/new-iphone-setup/",
     "/it/guide/configurare-un-nuovo-iphone/",
     "/ko/guides/new-iphone-setup/",
     "/zh-hant/guides/new-iphone-setup/",
     "/nl/handleidingen/nieuwe-iphone-instellen/",
     "/sv/guider/stalla-in-ny-iphone/",
     "/ar/guides/new-iphone-setup/",
     "/es-es/guias/configurar-un-iphone-nuevo/",
     "/no/guider/sette-opp-ny-iphone/",
     "/pl/poradniki/konfiguracja-nowego-iphone/"),
    ("/guides/turn-on-notifications-iphone/",
     "/es/guias/activar-las-notificaciones-de-una-app-en-el-iphone/",
     "/pt/guias/ativar-notificacoes-de-um-app-no-iphone/",
     "/fr/guides/activer-les-notifications-d-une-app-sur-iphone/",
     "/de/anleitungen/mitteilungen-fuer-eine-app-aktivieren-iphone/",
     "/ja/guides/turn-on-notifications-iphone/",
     "/it/guide/attivare-le-notifiche-di-un-app-su-iphone/",
     "/ko/guides/turn-on-notifications-iphone/",
     "/zh-hant/guides/turn-on-notifications-iphone/",
     "/nl/handleidingen/meldingen-aanzetten-voor-een-app-iphone/",
     "/sv/guider/sla-pa-notiser-for-en-app-iphone/",
     "/ar/guides/turn-on-notifications-iphone/",
     "/es-es/guias/activar-las-notificaciones-de-una-app-en-el-iphone/",
     "/no/guider/sla-pa-varslinger-for-en-app-iphone/",
     "/pl/poradniki/jak-wlaczyc-powiadomienia-aplikacji-iphone/"),
    ("/guides/iphone-notification-banner-style/",
     "/es/guias/estilo-de-tira-de-notificaciones-del-iphone/",
     "/pt/guias/estilo-do-banner-de-notificacoes-do-iphone/",
     "/fr/guides/style-des-bannieres-de-notifications-iphone/",
     "/de/anleitungen/bannerstil-mitteilungen-iphone/",
     "/ja/guides/iphone-notification-banner-style/",
     "/it/guide/stile-dei-banner-delle-notifiche-iphone/",
     "/ko/guides/iphone-notification-banner-style/",
     "/zh-hant/guides/iphone-notification-banner-style/",
     "/nl/handleidingen/bannerstijl-meldingen-iphone/",
     "/sv/guider/bannerstil-notiser-iphone/",
     "/ar/guides/iphone-notification-banner-style/",
     "/es-es/guias/estilo-de-tira-de-notificaciones-del-iphone/",
     "/no/guider/bannerstil-varslinger-iphone/",
     "/pl/poradniki/styl-banerow-powiadomien-iphone/"),
    ("/guides/iphone-notification-center/",
     "/es/guias/centro-de-notificaciones-iphone/",
     "/pt/guias/central-de-notificacoes-iphone/",
     "/fr/guides/centre-de-notifications-iphone/",
     "/de/anleitungen/mitteilungszentrale-iphone/",
     "/ja/guides/iphone-notification-center/",
     "/it/guide/centro-notifiche-iphone/",
     "/ko/guides/iphone-notification-center/",
     "/zh-hant/guides/iphone-notification-center/",
     "/nl/handleidingen/meldingencentrum-iphone/",
     "/sv/guider/notiscenter-iphone/",
     "/ar/guides/iphone-notification-center/",
     "/es-es/guias/centro-de-notificaciones-iphone/",
     "/no/guider/varslingssenter-iphone/",
     "/pl/poradniki/centrum-powiadomien-iphone/"),
    ("/guides/iphone-notification-summary/",
     "/es/guias/resumen-de-notificaciones-iphone/",
     "/pt/guias/resumo-de-notificacoes-do-iphone/",
     "/fr/guides/resume-programme-des-notifications-iphone/",
     "/de/anleitungen/geplante-uebersicht-iphone/",
     "/ja/guides/iphone-notification-summary/",
     "/it/guide/riepilogo-notifiche-iphone/",
     "/ko/guides/iphone-notification-summary/",
     "/zh-hant/guides/iphone-notification-summary/",
     "/nl/handleidingen/gepland-overzicht-meldingen-iphone/",
     "/sv/guider/notissammanfattning-iphone/",
     "/ar/guides/iphone-notification-summary/",
     "/es-es/guias/resumen-de-notificaciones-iphone/",
     "/no/guider/varslingssammendrag-iphone/",
     "/pl/poradniki/podsumowanie-powiadomien-iphone/"),
    ("/guides/hide-notification-previews-iphone/",
     "/es/guias/ocultar-notificaciones-en-la-pantalla-de-bloqueo-del-iphone/",
     "/pt/guias/ocultar-conteudo-das-notificacoes-iphone/",
     "/fr/guides/masquer-l-apercu-des-notifications-iphone/",
     "/de/anleitungen/vorschau-sperrbildschirm-ausblenden-iphone/",
     "/ja/guides/hide-notification-previews-iphone/",
     "/it/guide/nascondere-anteprime-notifiche-iphone/",
     "/ko/guides/hide-notification-previews-iphone/",
     "/zh-hant/guides/hide-notification-previews-iphone/",
     "/nl/handleidingen/meldingen-verbergen-vergrendelscherm-iphone/",
     "/sv/guider/dolja-notiser-pa-laskarmen-iphone/",
     "/ar/guides/hide-notification-previews-iphone/",
     "/es-es/guias/ocultar-notificaciones-en-la-pantalla-de-bloqueo-del-iphone/",
     "/no/guider/skjule-varslinger-pa-laseskjermen-iphone/",
     "/pl/poradniki/jak-ukryc-powiadomienia-na-ekranie-blokady-iphone/"),
    ("/guides/iphone-focus-notifications/",
     "/es/guias/notificaciones-en-modo-enfoque-iphone/",
     "/pt/guias/notificacoes-no-modo-foco-do-iphone/",
     "/fr/guides/notifications-en-mode-concentration-iphone/",
     "/de/anleitungen/fokus-mitteilungen-erlauben-iphone/",
     "/ja/guides/iphone-focus-notifications/",
     "/it/guide/notifiche-durante-full-immersion-iphone/",
     "/ko/guides/iphone-focus-notifications/",
     "/zh-hant/guides/iphone-focus-notifications/",
     "/nl/handleidingen/meldingen-toestaan-tijdens-focus-iphone/",
     "/sv/guider/tillata-notiser-i-fokus-iphone/",
     "/ar/guides/iphone-focus-notifications/",
     "/es-es/guias/notificaciones-en-modo-concentracion-iphone/",
     "/no/guider/tillate-varslinger-i-fokus-iphone/",
     "/pl/poradniki/powiadomienia-w-trybie-skupienia-iphone/"),
    ("/guides/iphone-standby/",
     "/es/guias/modo-en-espera-iphone/",
     "/pt/guias/modo-em-espera-iphone/",
     "/fr/guides/mode-veille-iphone/",
     "/de/anleitungen/standby-modus-iphone/",
     "/ja/guides/iphone-standby/",
     "/it/guide/modalita-standby-iphone/",
     "/ko/guides/iphone-standby/",
     "/zh-hant/guides/iphone-standby/",
     "/nl/handleidingen/stand-by-modus-iphone/",
     "/sv/guider/standby-iphone/",
     "/ar/guides/iphone-standby/",
     "/es-es/guias/modo-en-reposo-iphone/",
     "/no/guider/standby-iphone/",
     "/pl/poradniki/tryb-czuwania-iphone/"),
    ("/guides/clear-widgets-iphone/",
     "/es/guias/iconos-y-widgets-transparentes-iphone/",
     "/pt/guias/icones-e-widgets-transparentes-no-iphone/",
     "/fr/guides/icones-et-widgets-transparents-iphone/",
     "/de/anleitungen/transparente-widgets-iphone/",
     "/ja/guides/clear-widgets-iphone/",
     "/it/guide/widget-trasparenti-iphone/",
     "/ko/guides/clear-widgets-iphone/",
     "/zh-hant/guides/clear-widgets-iphone/",
     "/nl/handleidingen/doorzichtige-widgets-iphone/",
     "/sv/guider/genomskinliga-widgetar-iphone/",
     "/ar/guides/clear-widgets-iphone/",
     "/es-es/guias/iconos-y-widgets-transparentes-iphone/",
     "/no/guider/gjennomsiktige-widgeter-iphone/",
     "/pl/poradniki/przezroczyste-widzety-iphone/"),
    ("/guides/add-a-widget-on-android/",
     "/es/guias/agregar-un-widget-en-android/",
     "/pt/guias/adicionar-um-widget-no-android/",
     "/fr/guides/ajouter-un-widget-sur-android/",
     "/de/anleitungen/widget-hinzufuegen-android/",
     "/ja/guides/add-a-widget-on-android/",
     "/it/guide/aggiungere-un-widget-su-android/",
     "/ko/guides/add-a-widget-on-android/",
     "/zh-hant/guides/add-a-widget-on-android/",
     "/nl/handleidingen/widget-toevoegen-android/",
     "/sv/guider/lagga-till-widget-android/",
     "/ar/guides/add-a-widget-on-android/",
     "/es-es/guias/anadir-un-widget-en-android/",
     "/no/guider/legge-til-widget-android/",
     "/pl/poradniki/jak-dodac-widzet-na-androidzie/"),
    ("/guides/quotes-on-your-android-home-screen/",
     "/es/guias/frases-en-la-pantalla-de-inicio-de-android/",
     "/pt/guias/frases-na-tela-inicial-do-android/",
     "/fr/guides/citations-sur-l-ecran-d-accueil-android/",
     "/de/anleitungen/zitate-auf-dem-android-startbildschirm/",
     "/ja/guides/quotes-on-your-android-home-screen/",
     "/it/guide/frasi-sulla-schermata-home-di-android/",
     "/ko/guides/quotes-on-your-android-home-screen/",
     "/zh-hant/guides/quotes-on-your-android-home-screen/",
     "/nl/handleidingen/quotes-op-je-android-startscherm/",
     "/sv/guider/citat-pa-android-startskarmen/",
     "/ar/guides/quotes-on-your-android-home-screen/",
     "/es-es/guias/frases-en-la-pantalla-de-inicio-de-android/",
     "/no/guider/sitater-pa-android-startskjermen/",
     "/pl/poradniki/cytaty-na-ekranie-glownym-androida/"),
    ("/guides/android-notifications-delayed/",
     "/es/guias/notificaciones-de-android-llegan-tarde/",
     "/pt/guias/notificacoes-do-android-atrasadas/",
     "/fr/guides/notifications-android-en-retard/",
     "/de/anleitungen/android-benachrichtigungen-kommen-spaet/",
     "/ja/guides/android-notifications-delayed/",
     "/it/guide/notifiche-android-in-ritardo/",
     "/ko/guides/android-notifications-delayed/",
     "/zh-hant/guides/android-notifications-delayed/",
     "/nl/handleidingen/android-meldingen-komen-te-laat/",
     "/sv/guider/android-aviseringar-forsenade/",
     "/ar/guides/android-notifications-delayed/",
     "/es-es/guias/notificaciones-de-android-llegan-tarde/",
     "/no/guider/android-varsler-forsinket/",
     "/pl/poradniki/opoznione-powiadomienia-android/"),
    ("/guides/change-or-delete-lock-screen-iphone/",
     "/es/guias/cambiar-o-borrar-la-pantalla-de-bloqueo-del-iphone/",
     "/pt/guias/mudar-ou-apagar-a-tela-bloqueada-do-iphone/",
     "/fr/guides/changer-ou-supprimer-l-ecran-verrouille-iphone/",
     "/de/anleitungen/iphone-sperrbildschirm-aendern-oder-loeschen/",
     "/ja/guides/change-or-delete-lock-screen-iphone/",
     "/it/guide/cambiare-o-eliminare-la-schermata-di-blocco-iphone/",
     "/ko/guides/change-or-delete-lock-screen-iphone/",
     "/zh-hant/guides/change-or-delete-lock-screen-iphone/",
     "/nl/handleidingen/iphone-vergrendelscherm-wijzigen-of-verwijderen/",
     "/sv/guider/andra-eller-ta-bort-laskarm-iphone/",
     "/ar/guides/change-or-delete-lock-screen-iphone/",
     "/es-es/guias/cambiar-o-borrar-la-pantalla-de-bloqueo-del-iphone/",
     "/no/guider/endre-eller-slette-laseskjerm-iphone/",
     "/pl/poradniki/jak-zmienic-lub-usunac-ekran-blokady-iphone/"),
    ("/guides/affirmations-on-iphone-lock-screen/",
     "/es/guias/afirmaciones-en-la-pantalla-de-bloqueo-del-iphone/",
     "/pt/guias/afirmacoes-na-tela-bloqueada-do-iphone/",
     "/fr/guides/affirmations-sur-l-ecran-verrouille-de-l-iphone/",
     "/de/anleitungen/affirmationen-auf-dem-iphone-sperrbildschirm/",
     "/ja/guides/affirmations-on-iphone-lock-screen/",
     "/it/guide/affermazioni-sulla-schermata-di-blocco-dell-iphone/",
     "/ko/guides/affirmations-on-iphone-lock-screen/",
     "/zh-hant/guides/affirmations-on-iphone-lock-screen/",
     "/nl/handleidingen/affirmaties-op-je-iphone-vergrendelscherm/",
     "/sv/guider/affirmationer-pa-iphone-laskarmen/",
     "/ar/guides/affirmations-on-iphone-lock-screen/",
     "/es-es/guias/afirmaciones-en-la-pantalla-de-bloqueo-del-iphone/",
     "/no/guider/affirmasjoner-pa-iphone-laseskjermen/",
     "/pl/poradniki/afirmacje-na-ekranie-blokady-iphone/"),
    ("/guides/motivational-quotes-at-random-times/",
     "/es/guias/frases-motivadoras-a-horas-aleatorias/",
     "/pt/guias/frases-motivacionais-em-horarios-aleatorios/",
     "/fr/guides/citations-motivantes-a-des-heures-aleatoires/",
     "/de/anleitungen/motivierende-sprueche-zu-zufaelligen-zeiten/",
     "/ja/guides/motivational-quotes-at-random-times/",
     "/it/guide/frasi-motivazionali-a-orari-casuali/",
     "/ko/guides/motivational-quotes-at-random-times/",
     "/zh-hant/guides/motivational-quotes-at-random-times/",
     "/nl/handleidingen/motiverende-quotes-op-willekeurige-momenten/",
     "/sv/guider/motiverande-citat-pa-slumpmassiga-tider/",
     "/ar/guides/motivational-quotes-at-random-times/",
     "/es-es/guias/frases-motivadoras-a-horas-aleatorias/",
     "/no/guider/motiverende-sitater-til-tilfeldige-tider/",
     "/pl/poradniki/cytaty-motywacyjne-o-losowych-porach/"),
    ("/guides/aesthetic-quote-widget-iphone/",
     "/es/guias/widget-de-frases-aesthetic-iphone/",
     "/pt/guias/widget-de-frases-aesthetic-iphone/",
     "/fr/guides/widget-de-citations-esthetique-iphone/",
     "/de/anleitungen/aesthetic-zitat-widget-iphone/",
     "/ja/guides/aesthetic-quote-widget-iphone/",
     "/it/guide/widget-di-frasi-aesthetic-iphone/",
     "/ko/guides/aesthetic-quote-widget-iphone/",
     "/zh-hant/guides/aesthetic-quote-widget-iphone/",
     "/nl/handleidingen/aesthetic-quote-widget-iphone/",
     "/sv/guider/aesthetic-citat-widget-iphone/",
     "/ar/guides/aesthetic-quote-widget-iphone/",
     "/es-es/guias/widget-de-frases-aesthetic-iphone/",
     "/no/guider/aesthetic-sitat-widget-iphone/",
     "/pl/poradniki/estetyczny-widzet-z-cytatami-iphone/"),
    ("/blog/",
     "/es/blog/",
     "/pt/blog/",
     "/fr/blog/",
     "/de/blog/",
     "/ja/blog/",
     "/it/blog/",
     "/ko/blog/",
     "/zh-hant/blog/",
     "/nl/blog/",
     "/sv/blog/",
     "/ar/blog/",
     "/es-es/blog/",
     "/no/blog/",
     "/pl/blog/"),
    ("/blog/how-to-motivate-yourself/",
     "/es/blog/como-motivarte/",
     "/pt/blog/como-se-motivar/",
     "/fr/blog/comment-se-motiver/",
     "/de/blog/sich-selbst-motivieren/",
     "/ja/blog/how-to-motivate-yourself/",
     "/it/blog/come-motivarsi/",
     "/ko/blog/how-to-motivate-yourself/",
     "/zh-hant/blog/how-to-motivate-yourself/",
     "/nl/blog/jezelf-motiveren/",
     "/sv/blog/motivera-dig-sjalv/",
     "/ar/blog/how-to-motivate-yourself/",
     "/es-es/blog/como-motivarte/",
     "/no/blog/motivere-deg-selv/",
     "/pl/blog/jak-sie-zmotywowac/"),
    ("/blog/motivation-vs-discipline/",
     "/es/blog/motivacion-vs-disciplina/",
     "/pt/blog/motivacao-vs-disciplina/",
     "/fr/blog/motivation-ou-discipline/",
     "/de/blog/motivation-oder-disziplin/",
     "/ja/blog/motivation-vs-discipline/",
     "/it/blog/motivazione-o-disciplina/",
     "/ko/blog/motivation-vs-discipline/",
     "/zh-hant/blog/motivation-vs-discipline/",
     "/nl/blog/motivatie-of-discipline/",
     "/sv/blog/motivation-eller-disciplin/",
     "/ar/blog/motivation-vs-discipline/",
     "/es-es/blog/motivacion-vs-disciplina/",
     "/no/blog/motivasjon-eller-disiplin/",
     "/pl/blog/motywacja-czy-dyscyplina/"),
    ("/blog/quotes-for-when-you-feel-stuck/",
     "/es/blog/frases-para-cuando-no-avanzas/",
     "/pt/blog/frases-para-quando-nada-anda/",
     "/fr/blog/citations-quand-rien-n-avance/",
     "/de/blog/zitate-wenn-nichts-vorangeht/",
     "/ja/blog/quotes-for-when-you-feel-stuck/",
     "/it/blog/frasi-per-quando-non-vai-avanti/",
     "/ko/blog/quotes-for-when-you-feel-stuck/",
     "/zh-hant/blog/quotes-for-when-you-feel-stuck/",
     "/nl/blog/quotes-als-je-vastzit/",
     "/sv/blog/citat-nar-du-kanner-dig-fast/",
     "/ar/blog/quotes-for-when-you-feel-stuck/",
     "/es-es/blog/frases-para-cuando-no-avanzas/",
     "/no/blog/sitater-nar-du-foler-deg-fastlast/",
     "/pl/blog/cytaty-gdy-stoisz-w-miejscu/"),
    ("/blog/motivational-quotes-for-hard-times/",
     "/es/blog/frases-motivadoras-para-tiempos-dificiles/",
     "/pt/blog/frases-motivacionais-para-tempos-dificeis/",
     "/fr/blog/citations-motivantes-pour-les-moments-difficiles/",
     "/de/blog/motivierende-zitate-fuer-schwere-zeiten/",
     "/ja/blog/motivational-quotes-for-hard-times/",
     "/it/blog/frasi-motivazionali-per-i-momenti-difficili/",
     "/ko/blog/motivational-quotes-for-hard-times/",
     "/zh-hant/blog/motivational-quotes-for-hard-times/",
     "/nl/blog/motiverende-quotes-voor-moeilijke-tijden/",
     "/sv/blog/motiverande-citat-for-tuffa-tider/",
     "/ar/blog/motivational-quotes-for-hard-times/",
     "/es-es/blog/frases-motivadoras-para-tiempos-dificiles/",
     "/no/blog/motiverende-sitater-for-tunge-tider/",
     "/pl/blog/cytaty-motywacyjne-na-trudne-chwile/"),
    ("/blog/christmas-quotes/",
     "/es/blog/frases-de-navidad/",
     "/pt/blog/frases-de-natal/",
     "/fr/blog/citations-de-noel/",
     "/de/blog/weihnachtssprueche/",
     "/ja/blog/christmas-quotes/",
     "/it/blog/frasi-di-natale/",
     "/ko/blog/christmas-quotes/",
     "/zh-hant/blog/christmas-quotes/",
     "/nl/blog/kerstspreuken/",
     "/sv/blog/julcitat/",
     "/ar/blog/christmas-quotes/",
     "/es-es/blog/frases-de-navidad/",
     "/no/blog/julesitater/",
     "/pl/blog/cytaty-swiateczne/"),
    ("/blog/daily-affirmations/",
     "/es/blog/afirmaciones-diarias/",
     "/pt/blog/afirmacoes-diarias/",
     "/fr/blog/affirmations-positives-quotidiennes/",
     "/de/blog/taegliche-affirmationen/",
     "/ja/blog/daily-affirmations/",
     "/it/blog/affermazioni-quotidiane/",
     "/ko/blog/daily-affirmations/",
     "/zh-hant/blog/daily-affirmations/", 
     "/nl/blog/dagelijkse-affirmaties/",
     "/sv/blog/dagliga-affirmationer/",
     "/ar/blog/daily-affirmations/",
     "/es-es/blog/afirmaciones-diarias/",
     "/no/blog/daglige-affirmasjoner/",
     "/pl/blog/codzienne-afirmacje/"),
    ("/blog/quotes-for-starting-over-after-losing-your-job/",
     "/es/blog/frases-para-empezar-de-nuevo-despues-de-perder-el-trabajo/",
     "/pt/blog/frases-para-recomecar-depois-de-perder-o-emprego/",
     "/fr/blog/citations-pour-rebondir-apres-la-perte-d-un-emploi/",
     "/de/blog/sprueche-fuer-den-neuanfang-nach-jobverlust/",
     "/ja/blog/quotes-for-starting-over-after-losing-your-job/",
     "/it/blog/frasi-per-ricominciare-dopo-aver-perso-il-lavoro/",
     "/ko/blog/quotes-for-starting-over-after-losing-your-job/",
     "/zh-hant/blog/quotes-for-starting-over-after-losing-your-job/", 
     "/nl/blog/quotes-voor-een-nieuwe-start-na-baanverlies/",
     "/sv/blog/citat-for-en-nystart-efter-jobbforlust/",
     "/ar/blog/quotes-for-starting-over-after-losing-your-job/",
     "/es-es/blog/frases-para-empezar-de-nuevo-despues-de-perder-el-trabajo/",
     "/no/blog/sitater-for-en-ny-start-etter-jobbtap/",
     "/pl/blog/cytaty-na-nowy-start-po-utracie-pracy/"),
    ("/blog/quotes-about-strength-to-keep-going/",
     "/es/blog/frases-de-fuerza-para-seguir-adelante/",
     "/pt/blog/frases-de-forca-para-seguir-em-frente/",
     "/fr/blog/citations-sur-la-force-pour-continuer/",
     "/de/blog/sprueche-fuer-kraft-zum-weitermachen/",
     "/ja/blog/quotes-about-strength-to-keep-going/",
     "/it/blog/frasi-sulla-forza-per-andare-avanti/",
     "/ko/blog/quotes-about-strength-to-keep-going/",
     "/zh-hant/blog/quotes-about-strength-to-keep-going/",
     "/nl/blog/quotes-over-kracht-om-door-te-gaan/",
     "/sv/blog/citat-om-styrka-att-fortsatta/",
     "/ar/blog/quotes-about-strength-to-keep-going/",
     "/es-es/blog/frases-de-fuerza-para-seguir-adelante/",
     "/no/blog/sitater-om-styrke-til-a-fortsette/",
     "/pl/blog/cytaty-o-sile-by-isc-dalej/"),
    ("/blog/motivational-quotes-for-work/",
     "/es/blog/frases-motivadoras-para-el-trabajo/",
     "/pt/blog/frases-motivacionais-para-o-trabalho/",
     "/fr/blog/citations-motivantes-pour-le-travail/",
     "/de/blog/motivierende-sprueche-fuer-die-arbeit/",
     "/ja/blog/motivational-quotes-for-work/",
     "/it/blog/frasi-motivazionali-per-il-lavoro/",
     "/ko/blog/motivational-quotes-for-work/",
     "/zh-hant/blog/motivational-quotes-for-work/",
     "/nl/blog/motiverende-quotes-voor-werk/",
     "/sv/blog/motiverande-citat-for-jobbet/",
     "/ar/blog/motivational-quotes-for-work/",
     "/es-es/blog/frases-motivadoras-para-el-trabajo/",
     "/no/blog/motiverende-sitater-for-jobben/",
     "/pl/blog/cytaty-motywacyjne-do-pracy/"),
    ("/blog/short-motivational-quotes/",
     "/es/blog/frases-motivadoras-cortas/",
     "/pt/blog/frases-motivacionais-curtas/",
     "/fr/blog/citations-motivantes-courtes/",
     "/de/blog/kurze-motivierende-sprueche/",
     "/ja/blog/short-motivational-quotes/",
     "/it/blog/frasi-motivazionali-brevi/",
     "/ko/blog/short-motivational-quotes/",
     "/zh-hant/blog/short-motivational-quotes/",
     "/nl/blog/korte-motiverende-quotes/",
     "/sv/blog/korta-motiverande-citat/",
     "/ar/blog/short-motivational-quotes/",
     "/es-es/blog/frases-motivadoras-cortas/",
     "/no/blog/korte-motiverende-sitater/",
     "/pl/blog/krotkie-cytaty-motywacyjne/"),
    ("/blog/feeling-trapped-quotes/",
     "/es/blog/frases-para-cuando-la-vida-se-siente-estancada/",
     "/pt/blog/frases-para-quando-a-vida-parece-sem-saida/",
     "/fr/blog/citations-quand-on-se-sent-dans-une-impasse/",
     "/de/blog/sprueche-wenn-man-sich-gefangen-fuehlt/",
     "/ja/blog/feeling-trapped-quotes/",
     "/it/blog/frasi-per-quando-ti-senti-in-trappola/",
     "/ko/blog/feeling-trapped-quotes/",
     "/zh-hant/blog/feeling-trapped-quotes/",
     "/nl/blog/quotes-als-je-je-gevangen-voelt/",
     "/sv/blog/citat-nar-du-kanner-dig-instangd/",
     "/ar/blog/feeling-trapped-quotes/",
     "/es-es/blog/frases-para-cuando-la-vida-se-siente-estancada/",
     "/no/blog/sitater-nar-du-foler-deg-innestengt/",
     "/pl/blog/cytaty-gdy-nie-widzisz-wyjscia/"),
    ("/blog/quotes-about-ego/", None, None, None, None, None, None, None, None, None, None, None, None, None, None),
    ("/blog/monday-motivation/", None, None, None, None, None, None, None, None, None, None, None, None, None, None),
    ("/blog/new-year-quotes/", None, None, None, None, None, None, None, None, None, None, None, None, None, None),
    (None, "/es/blog/frases-para-una-semana-dificil/", None, None, None, None, None, None, None, None, None, None, "/es-es/blog/frases-para-una-semana-dificil/", None, None),
    (None, None, "/pt/blog/falta-de-motivacao/", None, None, None, None, None, None, None, None, None, None, None, None),
    ("/blog/winter-quotes/", None, None, None, None, None, None, None, None, None, None, None, None, None, None),
    ("/blog/marcus-aurelius-quotes/",
     "/es/blog/frases-de-marco-aurelio/",
     "/pt/blog/frases-de-marco-aurelio/",
     "/fr/blog/citations-de-marc-aurele/",
     "/de/blog/mark-aurel-zitate/",
     "/ja/blog/marcus-aurelius-quotes/",
     "/it/blog/frasi-di-marco-aurelio/",
     "/ko/blog/marcus-aurelius-quotes/",
     "/zh-hant/blog/marcus-aurelius-quotes/",
     "/nl/blog/marcus-aurelius-quotes/",
     "/sv/blog/marcus-aurelius-citat/",
     "/ar/blog/marcus-aurelius-quotes/",
     "/es-es/blog/frases-de-marco-aurelio/",
     "/no/blog/marcus-aurelius-sitater/",
     "/pl/blog/marek-aureliusz-cytaty/"),
    ("/blog/rumi-quotes/",
     "/es/blog/frases-de-rumi/",
     "/pt/blog/frases-de-rumi/",
     "/fr/blog/citations-de-rumi/",
     "/de/blog/rumi-zitate/",
     "/ja/blog/rumi-quotes/",
     "/it/blog/frasi-di-rumi/",
     "/ko/blog/rumi-quotes/",
     "/zh-hant/blog/rumi-quotes/",
     "/nl/blog/rumi-quotes/",
     "/sv/blog/rumi-citat/",
     "/ar/blog/rumi-quotes/",
     "/es-es/blog/frases-de-rumi/",
     "/no/blog/rumi-sitater/",
     "/pl/blog/rumi-cytaty/"),
    ("/blog/goethe-quotes/",
     "/es/blog/frases-de-goethe/",
     "/pt/blog/frases-de-goethe/",
     "/fr/blog/citations-de-goethe/",
     "/de/blog/goethe-zitate/",
     "/ja/blog/goethe-quotes/",
     "/it/blog/frasi-di-goethe/",
     "/ko/blog/goethe-quotes/",
     "/zh-hant/blog/goethe-quotes/",
     "/nl/blog/goethe-quotes/",
     "/sv/blog/goethe-citat/",
     "/ar/blog/goethe-quotes/",
     "/es-es/blog/frases-de-goethe/",
     "/no/blog/goethe-sitater/",
     "/pl/blog/goethe-cytaty/"),
    ("/blog/victor-hugo-quotes/",
     "/es/blog/frases-de-victor-hugo/",
     "/pt/blog/frases-de-victor-hugo/",
     "/fr/blog/citations-de-victor-hugo/",
     "/de/blog/victor-hugo-zitate/",
     "/ja/blog/victor-hugo-quotes/",
     "/it/blog/frasi-di-victor-hugo/",
     "/ko/blog/victor-hugo-quotes/",
     "/zh-hant/blog/victor-hugo-quotes/",
     "/nl/blog/victor-hugo-quotes/",
     "/sv/blog/victor-hugo-citat/",
     "/ar/blog/victor-hugo-quotes/",
     "/es-es/blog/frases-de-victor-hugo/",
     "/no/blog/victor-hugo-sitater/",
     "/pl/blog/victor-hugo-cytaty/"),
    ("/blog/seneca-quotes/",
     "/es/blog/frases-de-seneca/",
     "/pt/blog/frases-de-seneca/",
     "/fr/blog/citations-de-seneque/",
     "/de/blog/seneca-zitate/",
     "/ja/blog/seneca-quotes/",
     "/it/blog/frasi-di-seneca/",
     "/ko/blog/seneca-quotes/",
     "/zh-hant/blog/seneca-quotes/",
     "/nl/blog/seneca-quotes/",
     "/sv/blog/seneca-citat/",
     "/ar/blog/seneca-quotes/",
     "/es-es/blog/frases-de-seneca/",
     "/no/blog/seneca-sitater/",
     "/pl/blog/seneka-cytaty/"),
    ("/blog/quotes-for-self-doubt/",
     "/es/blog/frases-para-cuando-dudas-de-ti/",
     "/pt/blog/frases-para-quando-voce-duvida-de-si/",
     "/fr/blog/citations-contre-le-doute-de-soi/",
     "/de/blog/zitate-gegen-selbstzweifel/",
     "/ja/blog/quotes-for-self-doubt/",
     "/it/blog/frasi-per-quando-dubiti-di-te/",
     "/ko/blog/quotes-for-self-doubt/",
     "/zh-hant/blog/quotes-for-self-doubt/",
     "/nl/blog/quotes-over-zelftwijfel/",
     "/sv/blog/citat-mot-sjalvtvivel/",
     "/ar/blog/quotes-for-self-doubt/",
     "/es-es/blog/frases-para-cuando-dudas-de-ti/",
     "/no/blog/sitater-mot-selvtvil/",
     "/pl/blog/cytaty-na-zwatpienie-w-siebie/"),
    ("/blog/morning-motivation-quotes/",
     "/es/blog/frases-de-motivacion-para-la-manana/",
     "/pt/blog/frases-de-motivacao-para-a-manha/",
     "/fr/blog/citations-de-motivation-du-matin/",
     "/de/blog/motivationszitate-fuer-den-morgen/",
     "/ja/blog/morning-motivation-quotes/",
     "/it/blog/frasi-motivazionali-del-mattino/",
     "/ko/blog/morning-motivation-quotes/",
     "/zh-hant/blog/morning-motivation-quotes/",
     "/nl/blog/motiverende-quotes-voor-de-ochtend/",
     "/sv/blog/motiverande-citat-for-morgonen/",
     "/ar/blog/morning-motivation-quotes/",
     "/es-es/blog/frases-de-motivacion-para-la-manana/",
     "/no/blog/motiverende-sitater-for-morgenen/",
     "/pl/blog/poranne-cytaty-motywacyjne/"),
    ("/blog/quotes-about-starting-over/",
     "/es/blog/frases-para-empezar-de-nuevo/",
     "/pt/blog/frases-para-recomecar/",
     "/fr/blog/citations-pour-recommencer/",
     "/de/blog/zitate-ueber-den-neuanfang/",
     "/ja/blog/quotes-about-starting-over/",
     "/it/blog/frasi-per-ricominciare/",
     "/ko/blog/quotes-about-starting-over/",
     "/zh-hant/blog/quotes-about-starting-over/",
     "/nl/blog/quotes-over-opnieuw-beginnen/",
     "/sv/blog/citat-om-att-borja-om/",
     "/ar/blog/quotes-about-starting-over/",
     "/es-es/blog/frases-para-empezar-de-nuevo/",
     "/no/blog/sitater-om-a-begynne-pa-nytt/",
     "/pl/blog/cytaty-o-zaczynaniu-od-nowa/"),
    ("/blog/discipline-and-consistency-quotes/",
     "/es/blog/frases-de-disciplina-y-constancia/",
     "/pt/blog/frases-de-disciplina-e-constancia/",
     "/fr/blog/citations-sur-la-discipline-et-la-constance/",
     "/de/blog/zitate-ueber-disziplin-und-bestaendigkeit/",
     "/ja/blog/discipline-and-consistency-quotes/",
     "/it/blog/frasi-su-disciplina-e-costanza/",
     "/ko/blog/discipline-and-consistency-quotes/",
     "/zh-hant/blog/discipline-and-consistency-quotes/",
     "/nl/blog/quotes-over-discipline-en-volharding/",
     "/sv/blog/citat-om-disciplin-och-uthallighet/",
     "/ar/blog/discipline-and-consistency-quotes/",
     "/es-es/blog/frases-de-disciplina-y-constancia/",
     "/no/blog/sitater-om-disiplin-og-utholdenhet/",
     "/pl/blog/cytaty-o-dyscyplinie-i-wytrwalosci/"),
    ("/blog/quotes-for-anxiety-and-overthinking/",
     "/es/blog/frases-para-la-ansiedad-y-el-sobrepensamiento/",
     "/pt/blog/frases-para-ansiedade-e-pensar-demais/",
     "/fr/blog/citations-contre-l-anxiete-et-la-rumination/",
     "/de/blog/zitate-gegen-angst-und-gedankenkarussell/",
     "/ja/blog/quotes-for-anxiety-and-overthinking/",
     "/it/blog/frasi-contro-ansia-e-pensieri-eccessivi/",
     "/ko/blog/quotes-for-anxiety-and-overthinking/",
     "/zh-hant/blog/quotes-for-anxiety-and-overthinking/",
     "/nl/blog/quotes-tegen-angst-en-piekeren/",
     "/sv/blog/citat-mot-angest-och-overtankande/",
     "/ar/blog/quotes-for-anxiety-and-overthinking/",
     "/es-es/blog/frases-para-la-ansiedad-y-el-sobrepensamiento/",
     "/no/blog/sitater-mot-angst-og-overtenking/",
     "/pl/blog/cytaty-na-lek-i-nadmierne-myslenie/"),
    ("/blog/new-years-resolutions/",
     "/es/blog/propositos-de-ano-nuevo/",
     "/pt/blog/resolucoes-de-ano-novo/",
     "/fr/blog/resolutions-du-nouvel-an/",
     "/de/blog/gute-vorsaetze-fuer-das-neue-jahr/",
     "/ja/blog/new-years-resolutions/",
     "/it/blog/buoni-propositi-per-il-nuovo-anno/",
     "/ko/blog/new-years-resolutions/",
     "/zh-hant/blog/new-years-resolutions/",
     "/nl/blog/goede-voornemens-voor-het-nieuwe-jaar/",
     "/sv/blog/nyarsloften/",
     "/ar/blog/new-years-resolutions/",
     "/es-es/blog/propositos-de-ano-nuevo/",
     "/no/blog/nyttarsforsetter/",
     "/pl/blog/postanowienia-noworoczne/"),
    ("/compare/",
     "/es/comparar/",
     "/pt/comparar/",
     "/fr/comparer/",
     "/de/vergleich/",
     "/ja/compare/",
     "/it/confronto/",
     "/ko/compare/",
     "/zh-hant/compare/",
     "/nl/vergelijken/",
     "/sv/jamfor/",
     "/ar/compare/",
     "/es-es/comparar/",
     "/no/sammenlign/",
     "/pl/porownania/"),
    ("/compare/dailies-vs-motivation/",
     "/es/comparar/dailies-vs-motivation/",
     "/pt/comparar/dailies-vs-motivation/",
     "/fr/comparer/dailies-vs-motivation/",
     "/de/vergleich/dailies-vs-motivation/",
     "/ja/compare/dailies-vs-motivation/",
     "/it/confronto/dailies-vs-motivation/",
     "/ko/compare/dailies-vs-motivation/",
     "/zh-hant/compare/dailies-vs-motivation/",
     "/nl/vergelijken/dailies-vs-motivation/",
     "/sv/jamfor/dailies-vs-motivation/",
     "/ar/compare/dailies-vs-motivation/",
     "/es-es/comparar/dailies-vs-motivation/",
     "/no/sammenlign/dailies-vs-motivation/",
     "/pl/porownania/dailies-vs-motivation/"),
    ("/compare/best-motivational-quote-apps/",
     "/es/comparar/mejores-apps-de-frases-motivadoras/",
     "/pt/comparar/melhores-apps-de-frases-motivacionais/",
     "/fr/comparer/meilleures-applis-de-citations-motivantes/",
     "/de/vergleich/beste-apps-fuer-motivationszitate/",
     "/ja/compare/best-motivational-quote-apps/",
     "/it/confronto/migliori-app-di-frasi-motivazionali/",
     "/ko/compare/best-motivational-quote-apps/",
     "/zh-hant/compare/best-motivational-quote-apps/",
     "/nl/vergelijken/beste-apps-met-motiverende-quotes/",
     "/sv/jamfor/basta-apparna-for-motiverande-citat/",
     "/ar/compare/best-motivational-quote-apps/",
     "/es-es/comparar/mejores-apps-de-frases-motivadoras/",
     "/no/sammenlign/beste-apper-for-motiverende-sitater/",
     "/pl/porownania/najlepsze-aplikacje-z-cytatami-motywacyjnymi/"),
    ("/compare/top-10-quote-widget-apps/",
     "/es/comparar/top-10-apps-de-widgets-de-frases/",
     "/pt/comparar/top-10-apps-de-widgets-de-frases/",
     "/fr/comparer/top-10-applis-widget-de-citations/",
     "/de/vergleich/top-10-zitate-widget-apps/",
     "/ja/compare/top-10-quote-widget-apps/",
     "/it/confronto/top-10-app-widget-di-frasi/",
     "/ko/compare/top-10-quote-widget-apps/",
     "/zh-hant/compare/top-10-quote-widget-apps/",
     "/nl/vergelijken/top-10-quote-widget-apps/",
     "/sv/jamfor/topp-10-citatwidget-appar/",
     "/ar/compare/top-10-quote-widget-apps/",
     "/es-es/comparar/top-10-apps-de-widgets-de-frases/",
     "/no/sammenlign/topp-10-sitatwidget-apper/",
     "/pl/porownania/top-10-aplikacji-z-widzetem-cytatow/"),
    ("/compare/best-motivational-apps/",
     "/es/comparar/mejores-apps-de-motivacion/",
     "/pt/comparar/melhores-apps-motivacionais/",
     "/fr/comparer/meilleures-applis-de-motivation/",
     "/de/vergleich/beste-motivations-apps/",
     "/ja/compare/best-motivational-apps/",
     "/it/confronto/migliori-app-motivazionali/",
     "/ko/compare/best-motivational-apps/",
     "/zh-hant/compare/best-motivational-apps/",
     "/nl/vergelijken/beste-motivatie-apps/",
     "/sv/jamfor/basta-motivationsapparna/",
     "/ar/compare/best-motivational-apps/",
     "/es-es/comparar/mejores-apps-de-motivacion/",
     "/no/sammenlign/beste-motivasjonsapper/",
     "/pl/porownania/najlepsze-aplikacje-motywacyjne/"),
    ("/compare/motivation-app-alternatives/",
     "/es/comparar/alternativas-a-la-app-motivation/",
     "/pt/comparar/alternativas-ao-app-motivation/",
     "/fr/comparer/alternatives-a-l-app-motivation/",
     "/de/vergleich/motivation-app-alternativen/",
     "/ja/compare/motivation-app-alternatives/",
     "/it/confronto/alternative-app-motivation/",
     "/ko/compare/motivation-app-alternatives/",
     "/zh-hant/compare/motivation-app-alternatives/",
     "/nl/vergelijken/alternatieven-voor-de-app-motivation/",
     "/sv/jamfor/alternativ-till-appen-motivation/",
     "/ar/compare/motivation-app-alternatives/",
     "/es-es/comparar/alternativas-a-la-app-motivation/",
     "/no/sammenlign/alternativer-til-motivation/",
     "/pl/porownania/alternatywy-dla-aplikacji-motivation/"),
    ("/compare/best-daily-motivational-quote-apps/",
     "/es/comparar/mejores-apps-de-frases-motivadoras-diarias/",
     "/pt/comparar/melhores-apps-de-frases-motivacionais-diarias/",
     "/fr/comparer/meilleures-applis-de-citations-motivantes-quotidiennes/",
     "/de/vergleich/beste-apps-fuer-taegliche-motivationszitate/",
     "/ja/compare/best-daily-motivational-quote-apps/",
     "/it/confronto/migliori-app-di-frasi-motivazionali-quotidiane/",
     "/ko/compare/best-daily-motivational-quote-apps/",
     "/zh-hant/compare/best-daily-motivational-quote-apps/",
     "/nl/vergelijken/beste-apps-dagelijkse-motiverende-quotes/",
     "/sv/jamfor/basta-apparna-for-dagliga-motiverande-citat/",
     "/ar/compare/best-daily-motivational-quote-apps/",
     "/es-es/comparar/mejores-apps-de-frases-motivadoras-diarias/",
     "/no/sammenlign/beste-apper-for-daglige-motiverende-sitater/",
     "/pl/porownania/najlepsze-aplikacje-z-codziennymi-cytatami/"),
    ("/compare/best-bible-verse-widget-apps/",
     "/es/comparar/mejores-apps-de-versiculos-biblicos/",
     "/pt/comparar/melhores-apps-de-versiculos-biblicos/",
     None,
     "/de/vergleich/beste-bibelvers-widget-apps/",
     None,
     "/it/confronto/migliori-app-di-versetti-biblici/",
     None,
     None,
     None,
     None,
     None,
     "/es-es/comparar/mejores-apps-de-versiculos-biblicos/",
     None,
     None),
    ("/compare/best-affirmation-apps/",
     "/es/comparar/mejores-apps-de-afirmaciones/",
     "/pt/comparar/melhores-apps-de-afirmacoes/",
     None,
     "/de/vergleich/beste-affirmations-apps/",
     "/ja/compare/best-affirmation-apps/",
     "/it/confronto/migliori-app-di-affermazioni/",
     None,
     "/zh-hant/compare/best-affirmation-apps/",
     None,
     None,
     None,
     "/es-es/comparar/mejores-apps-de-afirmaciones/",
     None,
     None),
    ("/about/",
     "/es/acerca-de/",
     "/pt/sobre/",
     "/fr/a-propos/",
     "/de/ueber/",
     "/ja/about/",
     "/it/chi-siamo/",
     "/ko/about/",
     "/zh-hant/about/",
     "/nl/over-ons/",
     "/sv/om-oss/",
     "/ar/about/",
     "/es-es/acerca-de/",
     "/no/om-oss/",
     "/pl/o-nas/"),
    # English only: a press kit is read by journalists and editors, and its
    # downloads (screenshots, icon, widget video) are the English app.
    ("/press/", None, None, None, None, None, None, None, None, None, None, None, None, None, None),
    # English only. The Terms, the Privacy Policy and the Cookie Policy are
    # the binding text, and a translation would be a second version of a
    # contract nobody has had reviewed. The translated footers link here.
    ("/terms/", None, None, None, None, None, None, None, None, None, None, None, None, None, None),
    ("/privacy/", None, None, None, None, None, None, None, None, None, None, None, None, None, None),
    ("/cookies/", None, None, None, None, None, None, None, None, None, None, None, None, None, None),
]

# Written right after the hreflang block on English pages that have one. It
# walks the browser's languages in order, the way the app walks the phone's:
# English first means stay, one the page has a translation in means go,
# anything else is skipped. es-ES (and es-ES-*) tries the Spain page first and
# falls back to the Mexican one; every other Spanish tag goes to the Mexican one.
# nb, no and nn all go to the Norwegian (hreflang no). pl (and pl-PL) goes to the
# Polish, whose hreflang is its two letters, so it needs no line of its own. A referrer on this site means the visitor is already
# browsing it and has seen the language links, so nothing happens.
REDIRECT = (
    "<script>/* Written by tools/languages.py: send a visitor whose browser asks for "
    "another of the site's languages before English to this page in that language. */\n"
    "(function(){try{\n"
    "  var r=document.referrer; if(r&&r.indexOf(location.origin+'/')===0) return;\n"
    "  var l=navigator.languages||[navigator.language||''];\n"
    "  for(var i=0;i<l.length;i++){\n"
    "    var t=String(l[i]).toLowerCase(), c=t.slice(0,2); if(c==='en') return;\n"
    "    if(c==='zh'){ if(!/hant|-tw|-hk|-mo/.test(t)) continue; c='zh-Hant'; }\n"
    "    if(c==='nb'||c==='nn') c='no';\n"
    "    var a=t.indexOf('es-es')===0&&document.querySelector('link[rel=\"alternate\"][hreflang=\"es-ES\"]')||\n"
    "      document.querySelector('link[rel=\"alternate\"][hreflang=\"'+c+'\"]');\n"
    "    if(a){location.replace(new URL(a.href).pathname+location.search+location.hash); return;}\n"
    "  }\n"
    "}catch(e){}})();</script>\n"
)

ALT_RE = re.compile(r'[ \t]*<link rel="alternate" hreflang="[^"]*" href="[^"]*">\n')
CANON_RE = re.compile(r'<link rel="canonical" href="[^"]*">\n')
LANG_ATTR_RE = re.compile(r'<html lang="[^"]*"(?: dir="rtl")?>')
REDIRECT_RE = re.compile(r'<script>/\* Written by tools/languages\.py:.*?</script>\n', re.S)
NAV_RE = re.compile(r'[ \t]*<details class="lang">.*?</details>(?:<script>.*?</script>)?\n', re.S)
PILL_RE = re.compile(r'([ \t]*)<a class="btn btn-primary" href="[^"]*#get">')

GLOBE = ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" '
         'stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/>'
         '<path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>')
CHEVRON = ('<svg class="chev" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" '
           'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>')
# Closes the open list on a click outside it or on Escape. The <details> is
# the element just before this script.
CLOSER = ("<script>(function(d){var l=d.currentScript.previousElementSibling;"
          "d.addEventListener('click',function(e){if(l.open&&!l.contains(e.target))l.open=false});"
          "d.addEventListener('keydown',function(e){if(e.key==='Escape'&&l.open){l.open=false;"
          "l.querySelector('summary').focus()}})})(document);</script>")


def file_for(url):
    return os.path.join(ROOT, url.strip("/"), "index.html") if url != "/" else os.path.join(ROOT, "index.html")


def every_page():
    """(url, lang code, row) for every page that exists in some language."""
    for row in PAGES:
        for i, url in enumerate(row):
            if url:
                yield url, LANGS[i][0], row


def alternates(row):
    """The hreflang block for a page, or '' when it exists in one language."""
    present = [(LANGS[i][0], url) for i, url in enumerate(row) if url]
    if len(present) < 2:
        return ""
    lines = ['<link rel="alternate" hreflang="%s" href="%s%s">\n' % (HREFLANG.get(code, code), BASE, url)
             for code, url in present]
    # x-default is the English; a page with no English (a Spanish-only post in
    # Mexico's and Spain's words) falls back to its first language, the Mexican.
    lines.append('<link rel="alternate" hreflang="x-default" href="%s%s">\n' % (BASE, row[0] or present[0][1]))
    return "".join(lines)


def menu(code, row, indent):
    """The language menu for a page in `code` whose translations are `row`."""
    links, here = [], None
    col = dict((l[0], i) for i, l in enumerate(LANGS))
    for c in MENU_ORDER:
        i = col[c]
        _, html_lang, name, home = LANGS[i]
        current = ' aria-current="true"' if c == code else ""
        if c == code:
            here = name
        links.append('<a href="%s" hreflang="%s" lang="%s"%s>%s</a>' % (
            row[i] or home, HREFLANG.get(c, c), html_lang, current, name))
    return ('%s<details class="lang"><summary aria-label="%s: %s"><span class="lang-btn">%s'
            '<span class="lang-name">%s</span>%s</span></summary><div class="lang-menu">%s</div></details>%s\n') % (
        indent, MENU_LABEL[code], here, GLOBE, here, CHEVRON, "".join(links), CLOSER)


def render(s, code, row, hreflang=True):
    html_lang = PAGE_LANG.get(code) or dict((l[0], l[1]) for l in LANGS)[code]
    direction = ' dir="rtl"' if code in RTL else ""
    s = LANG_ATTR_RE.sub('<html lang="%s"%s>' % (html_lang, direction), s, count=1)

    s = ALT_RE.sub("", s)
    s = REDIRECT_RE.sub("", s)
    alt = alternates(row) if hreflang else ""
    if alt:
        if code == "en":
            alt += REDIRECT
        m = CANON_RE.search(s)
        if not m:
            raise ValueError("no canonical link to put the hreflang block after")
        s = s[:m.end()] + alt + s[m.end():]

    s = NAV_RE.sub("", s)
    m = PILL_RE.search(s)
    if not m:
        raise ValueError("no Get Dailies pill in the nav to put the language menu before")
    s = s[:m.start()] + menu(code, row, m.group(1)) + s[m.start():]
    return s


def main():
    check = "--check" in sys.argv[1:]
    stale, missing = [], []
    for url, code, row in every_page():
        path = file_for(url)
        if not os.path.exists(path):
            missing.append(url)
            continue
        s = open(path, encoding="utf-8").read()
        try:
            out = render(s, code, row)
        except ValueError as e:
            sys.exit("%s: %s" % (os.path.relpath(path, ROOT), e))
        if out != s:
            stale.append(url)
            if not check:
                open(path, "w", encoding="utf-8").write(out)

    # The 404 is served at whatever address was asked for, so it gets the
    # language menu (each row goes to that language's home) but no hreflang:
    # it is noindex and is nobody's alternate. Its own script translates it
    # under every language's folder, the menu's button included.
    path = os.path.join(ROOT, "404.html")
    s = open(path, encoding="utf-8").read()
    out = render(s, "en", ("/",) + (None,) * (len(LANGS) - 1), hreflang=False)
    if out != s:
        stale.append("404.html")
        if not check:
            open(path, "w", encoding="utf-8").write(out)

    if missing:
        print("missing (listed in PAGES, no file):", ", ".join(missing))
    if check:
        if stale:
            print("out of step:", ", ".join(stale))
        if stale or missing:
            sys.exit(1)
        print("all pages in step")
    else:
        print("rewrote %d page(s)" % len(stale))
        if missing:
            sys.exit(1)


if __name__ == "__main__":
    main()
