#!/usr/bin/env python3
"""
Keeps the site's thirteen languages wired together: English at /, Mexican
Spanish at /es/, Brazilian Portuguese at /pt/, French at /fr/, German at
/de/, Japanese at /ja/, Italian at /it/, Korean at /ko/, Traditional
Chinese (Taiwan) at /zh-hant/, Dutch at /nl/, Swedish at /sv/, Arabic
(right to left) at /ar/ and Spain Spanish at /es-es/.

Run it from the root of this repo after adding or renaming a translated page:

    python3 tools/languages.py           # rewrite every page that is out of step
    python3 tools/languages.py --check   # say which are, change nothing

PAGES below is the one record of which page is a translation of which. From
it, the script writes three things into each page, so that none of them is
ever hand-maintained in thirty places:

  1. <html lang="...">: en, es-MX, pt-BR, fr-FR, de-DE, ja, it, ko, zh-Hant-TW, nl,
     sv, ar (with dir="rtl") or es-ES.
  2. The hreflang block in <head>, right after the canonical link: one
     <link rel="alternate"> per language the page exists in, plus x-default
     (the English, when the page has one). Only real translations get one. A Spanish page that merely
     links to the English Terms is not their alternate, and saying it was
     would tell Google to show the wrong page to Spanish searchers.
  3. The language menu in the nav, just before the Get Dailies pill: the
     <details class="lang"> block. Its button names the page's language in
     full ("Español (España)", never "ES"), and it opens a list of all thirteen, each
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
     Spanish goes to the Mexican one.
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
have.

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
]

# Written right to left: <html> gets dir="rtl" as well as its lang.
RTL = {"ar"}

# The hreflang value, where it is not the code itself. Traditional Chinese is
# the script, not a country: Taiwan's text is what Hong Kong and Macau read too.
# Spain is a country: /es/ keeps the bare es, so it stays the page for every
# Spanish searcher outside Spain.
HREFLANG = {"zh-hant": "zh-Hant", "es-es": "es-ES"}

# The order the language menu lists them in, which is not the column order.
MENU_ORDER = ["en", "fr", "de", "it", "nl", "sv", "es", "es-es", "pt", "ja", "ko", "zh-hant", "ar"]

# What the language menu is called, for screen readers, in the page's own language.
MENU_LABEL = {"en": "Language", "es": "Idioma", "pt": "Idioma", "fr": "Langue", "de": "Sprache", "ja": "言語",
              "it": "Lingua", "ko": "언어", "zh-hant": "語言",
              "nl": "Taal", "sv": "Språk", "ar": "اللغة", "es-es": "Idioma"}

# One row per page: its English, Spanish, Portuguese, French, German,
# Japanese, Italian, Korean, Traditional Chinese, Dutch, Swedish, Arabic and
# Spain Spanish URL. None where the page has no translation. The order is the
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
     "/es-es/"),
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
     "/es-es/fondos-de-pantalla-motivadores/"),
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
     "/es-es/palabras-de-aliento/"),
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
     "/es-es/frases-inspiradoras-pantalla-de-bloqueo/"),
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
     "/es-es/frases-positivas-pantalla-de-bloqueo/"),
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
     "/es-es/frases-motivadoras-para-enviar/"),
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
     "/es-es/frases-de-amor-para-tu-pareja/"),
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
     "/es-es/frases-de-buenos-dias/"),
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
     "/es-es/ayuda/"),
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
     "/es-es/guias/"),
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
     "/es-es/guias/frases-en-la-pantalla-de-bloqueo-del-iphone/"),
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
     "/es-es/guias/anadir-un-widget-a-la-pantalla-de-inicio/"),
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
     "/es-es/guias/versiculo-biblico-en-la-pantalla-de-bloqueo-del-iphone/"),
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
     "/es-es/guias/concentracion-pantalla-de-bloqueo-iphone/"),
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
     "/es-es/guias/widget-del-iphone-no-se-actualiza/"),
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
     "/es-es/guias/no-me-llegan-las-notificaciones-del-iphone/"),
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
     "/es-es/guias/personalizar-la-pantalla-de-bloqueo-del-iphone/"),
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
     "/es-es/guias/fondo-de-pantalla-con-frases-en-el-iphone/"),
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
     "/es-es/guias/anadir-widgets-en-el-ipad/"),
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
     "/es-es/guias/ideas-de-pantalla-de-bloqueo-navidena/"),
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
     "/es-es/guias/ideas-para-la-pantalla-de-bloqueo-del-iphone/"),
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
     "/es-es/guias/configurar-un-iphone-nuevo/"),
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
     "/es-es/guias/activar-las-notificaciones-de-una-app-en-el-iphone/"),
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
     "/es-es/guias/estilo-de-tira-de-notificaciones-del-iphone/"),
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
     "/es-es/guias/centro-de-notificaciones-iphone/"),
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
     "/es-es/guias/anadir-un-widget-en-android/"),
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
     "/es-es/guias/frases-en-la-pantalla-de-inicio-de-android/"),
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
     "/es-es/guias/notificaciones-de-android-llegan-tarde/"),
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
     "/es-es/guias/cambiar-o-borrar-la-pantalla-de-bloqueo-del-iphone/"),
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
     "/es-es/guias/afirmaciones-en-la-pantalla-de-bloqueo-del-iphone/"),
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
     "/es-es/guias/frases-motivadoras-a-horas-aleatorias/"),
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
     "/es-es/guias/widget-de-frases-aesthetic-iphone/"),
    ("/guides/funny-daily-quotes-iphone/",
     "/es/guias/frases-graciosas-cada-dia-iphone/",
     "/pt/guias/frases-engracadas-todo-dia-iphone/",
     "/fr/guides/citations-droles-chaque-jour-iphone/",
     "/de/anleitungen/lustige-sprueche-jeden-tag-iphone/",
     "/ja/guides/funny-daily-quotes-iphone/",
     "/it/guide/frasi-divertenti-ogni-giorno-iphone/",
     "/ko/guides/funny-daily-quotes-iphone/",
     "/zh-hant/guides/funny-daily-quotes-iphone/",
     "/nl/handleidingen/grappige-quotes-elke-dag-iphone/",
     "/sv/guider/roliga-citat-varje-dag-iphone/",
     "/ar/guides/funny-daily-quotes-iphone/",
     "/es-es/guias/frases-graciosas-cada-dia-iphone/"),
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
     "/es-es/blog/"),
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
     "/es-es/blog/como-motivarte/"),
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
     "/es-es/blog/motivacion-vs-disciplina/"),
    ("/blog/how-to-stop-procrastinating/",
     "/es/blog/como-dejar-de-procrastinar/",
     "/pt/blog/como-parar-de-procrastinar/",
     "/fr/blog/comment-arreter-de-procrastiner/",
     "/de/blog/aufhoeren-zu-prokrastinieren/",
     "/ja/blog/how-to-stop-procrastinating/",
     "/it/blog/come-smettere-di-procrastinare/",
     "/ko/blog/how-to-stop-procrastinating/",
     "/zh-hant/blog/how-to-stop-procrastinating/",
     "/nl/blog/stoppen-met-uitstellen/",
     "/sv/blog/sluta-prokrastinera/",
     "/ar/blog/how-to-stop-procrastinating/",
     "/es-es/blog/como-dejar-de-procrastinar/"),
    ("/blog/how-to-stay-motivated/",
     "/es/blog/como-mantener-la-motivacion/",
     "/pt/blog/como-manter-a-motivacao/",
     "/fr/blog/garder-la-motivation/",
     "/de/blog/motiviert-bleiben/",
     "/ja/blog/how-to-stay-motivated/",
     "/it/blog/come-mantenere-la-motivazione/",
     "/ko/blog/how-to-stay-motivated/",
     "/zh-hant/blog/how-to-stay-motivated/",
     "/nl/blog/gemotiveerd-blijven/",
     "/sv/blog/halla-motivationen-uppe/",
     "/ar/blog/how-to-stay-motivated/",
     "/es-es/blog/como-mantener-la-motivacion/"),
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
     "/es-es/blog/frases-para-cuando-no-avanzas/"),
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
     "/es-es/blog/frases-motivadoras-para-tiempos-dificiles/"),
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
     "/es-es/blog/frases-de-navidad/"),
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
     "/es-es/blog/afirmaciones-diarias/"),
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
     "/es-es/blog/frases-para-empezar-de-nuevo-despues-de-perder-el-trabajo/"),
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
     "/es-es/blog/frases-de-fuerza-para-seguir-adelante/"),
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
     "/es-es/blog/frases-motivadoras-para-el-trabajo/"),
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
     "/es-es/blog/frases-motivadoras-cortas/"),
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
     "/es-es/blog/frases-para-cuando-la-vida-se-siente-estancada/"),
    ("/blog/quotes-about-ego/", None, None, None, None, None, None, None, None, None, None, None, None),
    ("/blog/monday-motivation/", None, None, None, None, None, None, None, None, None, None, None, None),
    ("/blog/new-year-quotes/", None, None, None, None, None, None, None, None, None, None, None, None),
    (None, "/es/blog/frases-para-una-semana-dificil/", None, None, None, None, None, None, None, None, None, None, "/es-es/blog/frases-para-una-semana-dificil/"),
    (None, None, "/pt/blog/falta-de-motivacao/", None, None, None, None, None, None, None, None, None, None),
    ("/blog/winter-quotes/", None, None, None, None, None, None, None, None, None, None, None, None),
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
     "/es-es/blog/frases-de-marco-aurelio/"),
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
     "/es-es/blog/frases-de-rumi/"),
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
     "/es-es/blog/frases-de-goethe/"),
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
     "/es-es/blog/frases-de-victor-hugo/"),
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
     "/es-es/blog/frases-de-seneca/"),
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
     "/es-es/blog/frases-para-cuando-dudas-de-ti/"),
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
     "/es-es/blog/frases-de-motivacion-para-la-manana/"),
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
     "/es-es/blog/frases-para-empezar-de-nuevo/"),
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
     "/es-es/blog/frases-de-disciplina-y-constancia/"),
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
     "/es-es/blog/frases-para-la-ansiedad-y-el-sobrepensamiento/"),
    ("/blog/how-to-stop-overthinking/",
     "/es/blog/como-dejar-de-sobrepensar/",
     "/pt/blog/como-parar-de-pensar-demais/",
     "/fr/blog/comment-arreter-de-trop-reflechir/",
     "/de/blog/aufhoeren-zu-gruebeln/",
     "/ja/blog/how-to-stop-overthinking/",
     "/it/blog/come-smettere-di-pensare-troppo/",
     "/ko/blog/how-to-stop-overthinking/",
     "/zh-hant/blog/how-to-stop-overthinking/",
     "/nl/blog/stoppen-met-piekeren/",
     "/sv/blog/sluta-tanka-for-mycket/",
     "/ar/blog/how-to-stop-overthinking/",
     "/es-es/blog/como-dejar-de-sobrepensar/"),
    ("/blog/how-long-does-it-take-to-form-a-habit/",
     "/es/blog/cuanto-tiempo-se-tarda-en-formar-un-habito/",
     "/pt/blog/quanto-tempo-leva-para-criar-um-habito/",
     "/fr/blog/combien-de-temps-pour-prendre-une-habitude/",
     "/de/blog/wie-lange-dauert-es-eine-gewohnheit-aufzubauen/",
     "/ja/blog/how-long-does-it-take-to-form-a-habit/",
     "/it/blog/quanto-tempo-ci-vuole-per-creare-un-abitudine/",
     "/ko/blog/how-long-does-it-take-to-form-a-habit/",
     "/zh-hant/blog/how-long-does-it-take-to-form-a-habit/",
     "/nl/blog/hoe-lang-duurt-het-om-een-gewoonte-aan-te-leren/",
     "/sv/blog/hur-lang-tid-tar-det-att-skapa-en-vana/",
     "/ar/blog/how-long-does-it-take-to-form-a-habit/",
     "/es-es/blog/cuanto-tiempo-se-tarda-en-formar-un-habito/"),
    ("/blog/do-affirmations-work/",
     "/es/blog/funcionan-las-afirmaciones/",
     "/pt/blog/afirmacoes-funcionam/",
     "/fr/blog/les-affirmations-fonctionnent-elles/",
     "/de/blog/funktionieren-affirmationen/",
     "/ja/blog/do-affirmations-work/",
     "/it/blog/le-affermazioni-funzionano/",
     "/ko/blog/do-affirmations-work/",
     "/zh-hant/blog/do-affirmations-work/",
     "/nl/blog/werken-affirmaties/",
     "/sv/blog/fungerar-affirmationer/",
     "/ar/blog/do-affirmations-work/",
     "/es-es/blog/funcionan-las-afirmaciones/"),
    ("/blog/how-to-use-your-phone-less/",
     "/es/blog/como-usar-menos-el-celular/",
     "/pt/blog/como-usar-menos-o-celular/",
     "/fr/blog/moins-utiliser-son-telephone/",
     "/de/blog/weniger-am-handy-sein/",
     "/ja/blog/how-to-use-your-phone-less/",
     "/it/blog/come-usare-meno-il-telefono/",
     "/ko/blog/how-to-use-your-phone-less/",
     "/zh-hant/blog/how-to-use-your-phone-less/",
     "/nl/blog/minder-op-je-telefoon/",
     "/sv/blog/anvanda-mobilen-mindre/",
     "/ar/blog/how-to-use-your-phone-less/",
     "/es-es/blog/como-usar-menos-el-movil/"),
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
     "/es-es/blog/propositos-de-ano-nuevo/"),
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
     "/es-es/comparar/"),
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
     "/es-es/comparar/dailies-vs-motivation/"),
    ("/compare/dailies-vs-i-am/",
     "/es/comparar/dailies-vs-i-am/",
     "/pt/comparar/dailies-vs-i-am/",
     "/fr/comparer/dailies-vs-i-am/",
     "/de/vergleich/dailies-vs-i-am/",
     "/ja/compare/dailies-vs-i-am/",
     "/it/confronto/dailies-vs-i-am/",
     "/ko/compare/dailies-vs-i-am/",
     "/zh-hant/compare/dailies-vs-i-am/",
     "/nl/vergelijken/dailies-vs-i-am/",
     "/sv/jamfor/dailies-vs-i-am/",
     "/ar/compare/dailies-vs-i-am/",
     "/es-es/comparar/dailies-vs-i-am/"),
    ("/compare/dailies-vs-thinkup/",
     "/es/comparar/dailies-vs-thinkup/",
     "/pt/comparar/dailies-vs-thinkup/",
     "/fr/comparer/dailies-vs-thinkup/",
     "/de/vergleich/dailies-vs-thinkup/",
     "/ja/compare/dailies-vs-thinkup/",
     "/it/confronto/dailies-vs-thinkup/",
     "/ko/compare/dailies-vs-thinkup/",
     "/zh-hant/compare/dailies-vs-thinkup/",
     "/nl/vergelijken/dailies-vs-thinkup/",
     "/sv/jamfor/dailies-vs-thinkup/",
     "/ar/compare/dailies-vs-thinkup/",
     "/es-es/comparar/dailies-vs-thinkup/"),
    ("/compare/dailies-vs-motivate/",
     "/es/comparar/dailies-vs-motivate/",
     "/pt/comparar/dailies-vs-motivate/",
     "/fr/comparer/dailies-vs-motivate/",
     "/de/vergleich/dailies-vs-motivate/",
     "/ja/compare/dailies-vs-motivate/",
     "/it/confronto/dailies-vs-motivate/",
     "/ko/compare/dailies-vs-motivate/",
     "/zh-hant/compare/dailies-vs-motivate/",
     "/nl/vergelijken/dailies-vs-motivate/",
     "/sv/jamfor/dailies-vs-motivate/",
     "/ar/compare/dailies-vs-motivate/",
     "/es-es/comparar/dailies-vs-motivate/"),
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
     "/es-es/comparar/mejores-apps-de-frases-motivadoras/"),
    ("/compare/dailies-vs-daily-quote/",
     "/es/comparar/dailies-vs-daily-quote/",
     "/pt/comparar/dailies-vs-daily-quote/",
     "/fr/comparer/dailies-vs-daily-quote/",
     "/de/vergleich/dailies-vs-daily-quote/",
     "/ja/compare/dailies-vs-daily-quote/",
     "/it/confronto/dailies-vs-daily-quote/",
     "/ko/compare/dailies-vs-daily-quote/",
     "/zh-hant/compare/dailies-vs-daily-quote/",
     "/nl/vergelijken/dailies-vs-daily-quote/",
     "/sv/jamfor/dailies-vs-daily-quote/",
     "/ar/compare/dailies-vs-daily-quote/",
     "/es-es/comparar/dailies-vs-daily-quote/"),
    ("/compare/dailies-vs-peptalk/",
     "/es/comparar/dailies-vs-peptalk/",
     "/pt/comparar/dailies-vs-peptalk/",
     "/fr/comparer/dailies-vs-peptalk/",
     "/de/vergleich/dailies-vs-peptalk/",
     "/ja/compare/dailies-vs-peptalk/",
     "/it/confronto/dailies-vs-peptalk/",
     "/ko/compare/dailies-vs-peptalk/",
     "/zh-hant/compare/dailies-vs-peptalk/",
     "/nl/vergelijken/dailies-vs-peptalk/",
     "/sv/jamfor/dailies-vs-peptalk/",
     "/ar/compare/dailies-vs-peptalk/",
     "/es-es/comparar/dailies-vs-peptalk/"),
    ("/compare/dailies-vs-motivational-quotes-daily/",
     "/es/comparar/dailies-vs-motivational-quotes-daily/",
     "/pt/comparar/dailies-vs-motivational-quotes-daily/",
     "/fr/comparer/dailies-vs-motivational-quotes-daily/",
     "/de/vergleich/dailies-vs-motivational-quotes-daily/",
     "/ja/compare/dailies-vs-motivational-quotes-daily/",
     "/it/confronto/dailies-vs-motivational-quotes-daily/",
     "/ko/compare/dailies-vs-motivational-quotes-daily/",
     "/zh-hant/compare/dailies-vs-motivational-quotes-daily/",
     "/nl/vergelijken/dailies-vs-motivational-quotes-daily/",
     "/sv/jamfor/dailies-vs-motivational-quotes-daily/",
     "/ar/compare/dailies-vs-motivational-quotes-daily/",
     "/es-es/comparar/dailies-vs-motivational-quotes-daily/"),
    ("/compare/dailies-vs-mantra/",
     "/es/comparar/dailies-vs-mantra/",
     "/pt/comparar/dailies-vs-mantra/",
     "/fr/comparer/dailies-vs-mantra/",
     "/de/vergleich/dailies-vs-mantra/",
     "/ja/compare/dailies-vs-mantra/",
     "/it/confronto/dailies-vs-mantra/",
     "/ko/compare/dailies-vs-mantra/",
     "/zh-hant/compare/dailies-vs-mantra/",
     "/nl/vergelijken/dailies-vs-mantra/",
     "/sv/jamfor/dailies-vs-mantra/",
     "/ar/compare/dailies-vs-mantra/",
     "/es-es/comparar/dailies-vs-mantra/"),
    ("/compare/dailies-vs-innertune/",
     "/es/comparar/dailies-vs-innertune/",
     "/pt/comparar/dailies-vs-innertune/",
     "/fr/comparer/dailies-vs-innertune/",
     "/de/vergleich/dailies-vs-innertune/",
     "/ja/compare/dailies-vs-innertune/",
     "/it/confronto/dailies-vs-innertune/",
     "/ko/compare/dailies-vs-innertune/",
     "/zh-hant/compare/dailies-vs-innertune/",
     "/nl/vergelijken/dailies-vs-innertune/",
     "/sv/jamfor/dailies-vs-innertune/",
     "/ar/compare/dailies-vs-innertune/",
     "/es-es/comparar/dailies-vs-innertune/"),
    ("/compare/dailies-vs-widgetsmith/",
     "/es/comparar/dailies-vs-widgetsmith/",
     "/pt/comparar/dailies-vs-widgetsmith/",
     "/fr/comparer/dailies-vs-widgetsmith/",
     "/de/vergleich/dailies-vs-widgetsmith/",
     "/ja/compare/dailies-vs-widgetsmith/",
     "/it/confronto/dailies-vs-widgetsmith/",
     "/ko/compare/dailies-vs-widgetsmith/",
     "/zh-hant/compare/dailies-vs-widgetsmith/",
     "/nl/vergelijken/dailies-vs-widgetsmith/",
     "/sv/jamfor/dailies-vs-widgetsmith/",
     "/ar/compare/dailies-vs-widgetsmith/",
     "/es-es/comparar/dailies-vs-widgetsmith/"),
    ("/compare/dailies-vs-locksmith/",
     "/es/comparar/dailies-vs-locksmith/",
     "/pt/comparar/dailies-vs-locksmith/",
     "/fr/comparer/dailies-vs-locksmith/",
     "/de/vergleich/dailies-vs-locksmith/",
     "/ja/compare/dailies-vs-locksmith/",
     "/it/confronto/dailies-vs-locksmith/",
     "/ko/compare/dailies-vs-locksmith/",
     "/zh-hant/compare/dailies-vs-locksmith/",
     "/nl/vergelijken/dailies-vs-locksmith/",
     "/sv/jamfor/dailies-vs-locksmith/",
     "/ar/compare/dailies-vs-locksmith/",
     "/es-es/comparar/dailies-vs-locksmith/"),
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
     "/es-es/acerca-de/"),
    # English only: a press kit is read by journalists and editors, and its
    # downloads (screenshots, icon, widget video) are the English app.
    ("/press/", None, None, None, None, None, None, None, None, None, None, None, None),
    # English only. The Terms, the Privacy Policy and the Cookie Policy are
    # the binding text, and a translation would be a second version of a
    # contract nobody has had reviewed. The translated footers link here.
    ("/terms/", None, None, None, None, None, None, None, None, None, None, None, None),
    ("/privacy/", None, None, None, None, None, None, None, None, None, None, None, None),
    ("/cookies/", None, None, None, None, None, None, None, None, None, None, None, None),
]

# Written right after the hreflang block on English pages that have one. It
# walks the browser's languages in order, the way the app walks the phone's:
# English first means stay, one the page has a translation in means go,
# anything else is skipped. es-ES (and es-ES-*) tries the Spain page first and
# falls back to the Mexican one; every other Spanish tag goes to the Mexican one. A referrer on this site means the visitor is already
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
    # Mexico's and Spain's words) has none.
    if row[0]:
        lines.append('<link rel="alternate" hreflang="x-default" href="%s%s">\n' % (BASE, row[0]))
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
    html_lang = dict((l[0], l[1]) for l in LANGS)[code]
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
