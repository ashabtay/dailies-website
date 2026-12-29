/* ============================================================================
   Cookie consent + tag loading for mydailies.app

   Loaded by every page. Nothing that tracks is allowed to load itself: the
   Google, Meta and TikTok pixels and the PostHog snippet all live inside this
   file, behind a stored decision, so that "no non-essential cookie is set
   until you agree" is enforced by the code rather than promised by the
   policy.

   Two categories the visitor can decide on:

     analytics  - PostHog. How the site is used, in aggregate.
     marketing  - Google, Meta and TikTok pixels. Which ad brought someone
                  here.

   Necessary is not offered as a choice because there is nothing in it: the
   site has no login and no basket, and the only thing stored is the consent
   decision itself, which is exempt.

   ---------------------------------------------------------------------------
   BEFORE THIS DOES ANYTHING, FILL IN THE IDS IN `CONFIG` BELOW.
   While an id is left empty its tag is skipped, so the banner works and the
   site stays clean until you are ready.
   ---------------------------------------------------------------------------
   ========================================================================= */
(function () {
  'use strict';

  var CONFIG = {
    posthogKey:  'phc_qy5EH82DNeGBwiQKuvWiULJ4CgvvByDZzLC7zTc9gqGa',                        // e.g. 'phc_xxxxxxxxxxxxxxxxxxxx'
    posthogHost: 'https://eu.i.posthog.com', // EU host keeps data in the EU
    googleId:    '',                        // e.g. 'AW-123456789' or 'G-XXXXXXX'
    metaPixelId: '',                        // e.g. '1234567890123456'
    tiktokPixelId: ''                       // e.g. 'CQ1A2B3C4D5E6F7G8H9I' (20 chars)
  };

  var STORE = 'dailies_consent';
  var VERSION = 1;               // bump to re-ask everyone after a material change
  var MAX_AGE_DAYS = 365;        // re-ask once a year

  /* --------------------------------------------------------------- signals */

  /* A browser-level opt-out. Global Privacy Control is a real legal signal: 
     California treats it as a valid opt-out a business must honour, and it is
     a clear expression of objection anywhere else. Do Not Track has no legal
     force and Safari dropped it, but a visitor who switched it on has said the
     same thing, so it is treated the same way here.

     Read fresh on every load and never persisted: someone who turns the signal
     off should stop being opted out, and a stored copy would outlive it. */
  function privacySignal() {
    try {
      if (navigator.globalPrivacyControl === true) return 'gpc';
      var dnt = navigator.doNotTrack || window.doNotTrack || navigator.msDoNotTrack;
      if (dnt === '1' || dnt === 'yes') return 'dnt';
    } catch (e) {}
    return null;
  }

  var SIGNAL = privacySignal();

  /* ------------------------------------------------------- page switches */
  /* Two opt-in attributes on <body>, used by the envelope page (/e/) and by
     nothing else. A page without them behaves exactly as it always has.

     data-consent="deferred"  - hold the banner back until the page fires
       `dailies:consent-ready` on document. A decision already stored still
       applies at once; only the question waits. The envelope page asks after
       the envelope is open, so the first thing a friend sees is the envelope,
       not a cookie dialog.

     data-analytics="private" - the page is made of somebody's own words (an
       envelope link carries two names and a line). PostHog is started without
       autocapture, heatmaps or performance capture. The ad pixels, which report
       the full page URL themselves, are not loaded on such a page at all. */
  var BODY = document.body;
  var DEFERRED = !!(BODY && BODY.getAttribute('data-consent') === 'deferred');
  var PRIVATE = !!(BODY && BODY.getAttribute('data-analytics') === 'private');

  /* No page's #fragment is ever sent, private or not: the part after the #
     stays in the browser. Cuts it off every URL in [obj], however deep, and
     off URLs used as keys (heatmaps file their points under the page's). */
  function stripFragments(obj, depth) {
    if (!obj || typeof obj !== 'object' || depth > 6) return;
    Object.keys(obj).forEach(function (k) {
      var v = obj[k];
      if (typeof v === 'string') {
        if (isUrlWithFragment(v)) obj[k] = v.replace(/#[^]*$/, '');
      } else stripFragments(v, (depth || 0) + 1);
      if (isUrlWithFragment(k)) {
        v = obj[k];
        delete obj[k];
        obj[k.replace(/#[^]*$/, '')] = v;
      }
    });
  }
  function isUrlWithFragment(s) { return s.indexOf('#') !== -1 && /^https?:/i.test(s); }

  /* ---------------------------------------------------------------- state */

  function read() {
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return null;
      var v = JSON.parse(raw);
      if (!v || v.v !== VERSION) return null;
      if (Date.now() - v.ts > MAX_AGE_DAYS * 864e5) return null;
      return v;
    } catch (e) {
      // Private browsing, or storage disabled. Treat as "not asked yet" and
      // simply do not track; never fall through to loading the tags.
      return null;
    }
  }

  /* [override] marks a choice made *while* a browser signal was active; the
     visitor was told it was on and switched something on anyway. Only that
     beats the signal on the next load; an ordinary stored decision does not,
     because it may predate the signal being turned on. */
  function write(analytics, marketing, override) {
    var v = { v: VERSION, ts: Date.now(), analytics: !!analytics, marketing: !!marketing };
    if (override) v.override = true;
    try { localStorage.setItem(STORE, JSON.stringify(v)); } catch (e) {}
    return v;
  }

  /* ------------------------------------------------------------ the tags */
  /* Each loader is idempotent: reopening the panel and pressing Save again
     must not inject a second copy of a script. */

  var loaded = { analytics: false, marketing: false };

  function loadAnalytics() {
    if (loaded.analytics || !CONFIG.posthogKey) return;
    loaded.analytics = true;

    !function (t, e) {
      var o, n, p, r; e.__SV || (window.posthog = e, e._i = [], e.init = function (i, s, a) {
        function g(t, e) { var o = e.split('.'); 2 == o.length && (t = t[o[0]], e = o[1]);
          t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; }
        (p = t.createElement('script')).type = 'text/javascript'; p.async = !0;
        p.src = s.api_host + '/static/array.js';
        (r = t.getElementsByTagName('script')[0]).parentNode.insertBefore(p, r);
        var u = e; for (void 0 !== a ? u = e[a] = [] : a = 'posthog', u.people = u.people || [],
          u.toString = function (t) { var e = 'posthog'; return 'posthog' !== a && (e += '.' + a), t || (e += ' (stub)'), e; },
          u.people.toString = function () { return u.toString(1) + '.people (stub)'; },
          o = 'capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled onFeatureFlags getFeatureFlag getFeatureFlagPayload reloadFeatureFlags group updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures getActiveMatchingSurveys getSurveys getNextSurveyStep'.split(' '),
          n = 0; n < o.length; n++) g(u, o[n]);
        e._i.push([i, s, a]);
      }, e.__SV = 1);
    }(document, window.posthog || []);

    var options = {
      api_host: CONFIG.posthogHost,
      persistence: 'localStorage+cookie',
      // The policy says approximate location only, and that no recording of
      // the screen takes place. This is the line that makes the second true.
      disable_session_recording: true,
      // Off so that the pageview can be sent by hand below, *after* the
      // platform super property is registered. Left on, PostHog sends it from
      // inside init() (before any register() call can reach it), and the
      // single most important event on this site would be the one event
      // without `platform` on it, missing from exactly the charts that
      // property exists to make possible. Nothing is given up: this is a
      // static multi-page site, so one pageview per load is all the automatic
      // capture would have sent anyway.
      capture_pageview: false,
      // PostHog's own switch: drops the #fragment from every URL it records,
      // including the first-visit URL it keeps in its cookie. before_send
      // is a second net for anything that option does not reach.
      disable_capture_url_hashes: true,
      before_send: function (ev) {
        if (ev) {
          stripFragments(ev.properties);
          stripFragments(ev.$set);
          stripFragments(ev.$set_once);
        }
        return ev;
      }
    };
    if (PRIVATE) {
      options.autocapture = false;          // would record button text, and the names are in it
      options.rageclick = false;
      options.capture_dead_clicks = false;
      options.enable_heatmaps = false;      // keyed by the full URL
      options.capture_performance = false;  // resource timings name the page URL
    }
    window.posthog.init(CONFIG.posthogKey, options);

    // Which platform, on every event this site sends. The site has its own
    // PostHog project, separate from the app's, so this no longer holds two
    // streams apart. It stays so that the events still say where they came
    // from if they are ever exported next to the app's, which registers the
    // matching `ios` in lib/services/analytics_service.dart.
    window.posthog.register({ platform: 'web' });

    // The page that was open when consent was granted. On a return visit this
    // runs at parse time and reports the load as normal; on the visit where
    // the banner was just accepted it reports the page they accepted on,
    // which is the same page they arrived at.
    window.posthog.capture('$pageview');
  }

  function loadMarketing() {
    if (loaded.marketing) return;
    loaded.marketing = true;
    if (PRIVATE) return; // see data-analytics="private" above

    if (CONFIG.googleId) {
      var gs = document.createElement('script');
      gs.async = true;
      gs.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CONFIG.googleId);
      document.head.appendChild(gs);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', CONFIG.googleId, { anonymize_ip: true });
    }

    if (CONFIG.metaPixelId) {
      !function (f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function () {
          n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
        };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
        t = b.createElement(e); t.async = !0; t.src = v;
        s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
      }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', CONFIG.metaPixelId);
      window.fbq('track', 'PageView');
    }

    if (CONFIG.tiktokPixelId) {
      !function (w, d, t) {
        w.TiktokAnalyticsObject = t;
        var ttq = w[t] = w[t] || [];
        ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off',
          'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie',
          'holdConsent', 'revokeConsent', 'grantConsent'];
        ttq.setAndDefer = function (e, n) {
          e[n] = function () { e.push([n].concat(Array.prototype.slice.call(arguments, 0))); };
        };
        for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
        ttq.instance = function (e) {
          var n = ttq._i[e] || [];
          for (var o = 0; o < ttq.methods.length; o++) ttq.setAndDefer(n, ttq.methods[o]);
          return n;
        };
        ttq.load = function (e, n) {
          var r = 'https://analytics.tiktok.com/i18n/pixel/events.js';
          ttq._i = ttq._i || {}; ttq._i[e] = []; ttq._i[e]._u = r;
          ttq._t = ttq._t || {}; ttq._t[e] = +new Date();
          ttq._o = ttq._o || {}; ttq._o[e] = n || {};
          var s = d.createElement('script');
          s.type = 'text/javascript'; s.async = !0;
          s.src = r + '?sdkid=' + e + '&lib=' + t;
          var a = d.getElementsByTagName('script')[0];
          a.parentNode.insertBefore(s, a);
        };
        ttq.load(CONFIG.tiktokPixelId);
        ttq.page();
      }(window, document, 'ttq');
    }
  }

  /* ------------------------------------------------------- the conversion */
  /* The one thing this site does that an ad platform is buying: somebody
     presses "Download for iPhone" and leaves for the App Store. It is reported
     from here rather than from analytics.js because every tag lives in this
     file, and because a pixel that was never loaded should be a no-op rather
     than a consent check sitting somewhere else. PostHog's own
     `download_clicked` measures the same press on the other switch, and stays
     where the site's events live. */

  function downloadClicked() {
    if (window.ttq) {
      try { window.ttq.track('Download'); } catch (e) {}
    }
  }

  function apply(state) {
    if (!state) return;
    if (state.analytics) loadAnalytics();
    if (state.marketing) loadMarketing();
    // Nothing is "unloaded" on withdrawal: a script already in the page cannot
    // be recalled. Withdrawing stops it firing again from the next page load,
    // and the panel says so rather than implying otherwise.
    if (window.posthog && window.posthog.set_config && !state.analytics) {
      try { window.posthog.opt_out_capturing(); } catch (e) {}
    }
  }

  /* ---------------------------------------------------------------- markup */

  var CSS = [
    '.cc-scrim{position:fixed;inset:0;z-index:998;background:rgba(8,10,9,.45);backdrop-filter:blur(2px)}',
    '.cc{position:fixed;z-index:999;left:50%;translate:-50% 0;bottom:18px;width:min(100% - 28px,560px);',
      'background:var(--panel,#202523);color:var(--text,#f0e6d2);border:1px solid var(--rule,rgba(240,230,210,.13));',
      'border-radius:18px;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,.45);',
      'font-family:var(--f-body,ui-sans-serif,-apple-system,"Segoe UI",sans-serif);font-size:15px;line-height:1.55}',
    '.cc h2{font-family:var(--f-display,Georgia,serif);font-weight:400;font-size:21px;line-height:1.2;margin:0 0 9px}',
    '.cc p{margin:0 0 14px;color:var(--text-dim,#aeaa9c);font-size:14.5px}',
    '.cc a{color:var(--accent,#9db081)}',
    '.cc-row{display:flex;gap:9px;flex-wrap:wrap}',
    '.cc-btn{font:600 14px/1 var(--f-body,sans-serif);padding:12px 18px;border-radius:999px;border:1px solid var(--rule,rgba(240,230,210,.13));',
      'background:none;color:var(--text,#f0e6d2);cursor:pointer;transition:border-color .2s,color .2s}',
    '.cc-btn:hover{border-color:var(--accent-dim,#7d8f63);color:var(--accent,#9db081)}',
    '.cc-btn.primary{background:var(--text,#f0e6d2);color:var(--ground,#191c1d);border-color:transparent}',
    '.cc-btn.primary:hover{color:var(--ground,#191c1d);opacity:.9}',
    '.cc-btn.link{border:0;padding:12px 6px;font-weight:500;color:var(--text-dim,#aeaa9c);text-decoration:underline}',
    '.cc-signal{background:var(--chip-on,rgba(157,176,129,.14));border:1px solid var(--accent-dim,#7d8f63);',
      'border-radius:11px;padding:12px 14px;margin:0 0 15px;font-size:13.5px;line-height:1.5;color:var(--text,#f0e6d2)}',
    '.cc-opts{display:flex;flex-direction:column;gap:2px;margin:0 0 16px}',
    '.cc-opt{display:flex;gap:13px;align-items:flex-start;padding:13px 0;border-top:1px solid var(--rule-soft,rgba(240,230,210,.07))}',
    '.cc-opt input{margin:3px 0 0;width:17px;height:17px;accent-color:var(--accent,#9db081);flex:none}',
    '.cc-opt label{font-weight:600;font-size:14.5px;cursor:pointer;display:block}',
    '.cc-opt span{display:block;color:var(--text-dim,#aeaa9c);font-size:13.5px;margin-top:3px}',
    '.cc-opt.fixed input{opacity:.5;cursor:not-allowed}',
    '@media (max-width:520px){.cc{padding:19px}.cc-row{flex-direction:column}.cc-btn{width:100%}}',
    '@media (prefers-reduced-motion:reduce){.cc,.cc-scrim{animation:none!important}}'
  ].join('');

  function injectCSS() {
    if (document.getElementById('cc-css')) return;
    var s = document.createElement('style');
    s.id = 'cc-css'; s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------------- the words */
  /* The banner speaks the page's language, read off <html lang>: es-MX on
     /es/, pt-BR on /pt/, fr-FR on /fr/, de-DE on /de/, ja on /ja/, it on /it/,
     ko on /ko/, zh-Hant-TW on /zh-hant/, nl on /nl/, ar on /ar/,
     es-ES on /es-es/, English everywhere else. sv, nb and pl are for /locket/ only, which speaks
     the app's languages, not the site's. The Cookie Policy itself is English only (see tools/languages.py),
     and the translated banners say so where they link to it. Same meaning in
     all fifteen; change one, change the others. */

  var WORDS = {
    en: {
      askTitle: 'A quick word about cookies',
      askBody: 'This site would like to measure how it is used, and which advert brought you here. ' +
        'Nothing is set unless you say yes, and the app itself is a separate question. Both are ' +
        'explained in the <a href="/cookies/">Cookie Policy</a>.',
      all: 'Accept all', none: 'Reject all', choose: 'Choose',
      chooseTitle: 'Choose what you allow',
      chooseBody: 'You can change this whenever you like from the <strong>Cookie settings</strong> link in the footer.',
      signal: function (name) {
        return '<strong>Your browser is asking sites not to track you</strong>' +
          ' \u2014 ' + name + ' is switched on and is being' +
          ' honoured: everything below is off, and nothing has been loaded. Ticking a box overrides that for this site only.';
      },
      necLabel: 'Strictly necessary',
      necBody: 'Only your answer to this question. It cannot be switched off, and it is the sole thing stored without consent.',
      anaLabel: 'Analytics',
      anaBody: 'PostHog. Which pages are read and how people move through the site, so it can be improved.',
      mktLabel: 'Advertising',
      mktBody: 'Google, Meta and TikTok pixels. Measures which advert led to a download, and lets those platforms show you ads.',
      save: 'Save choices'
    },
    es: {
      askTitle: 'Unas palabras sobre las cookies',
      askBody: 'Este sitio quiere medir cómo se usa y qué anuncio te trajo hasta aquí. ' +
        'No se guarda nada a menos que digas que sí, y la app es un tema aparte. Ambas cosas se ' +
        'explican en la <a href="/cookies/" hreflang="en">Política de cookies</a> (en inglés).',
      all: 'Aceptar todo', none: 'Rechazar todo', choose: 'Elegir',
      chooseTitle: 'Elige lo que permites',
      chooseBody: 'Puedes cambiarlo cuando quieras desde el enlace <strong>Configuración de cookies</strong> del pie de página.',
      signal: function (name) {
        return '<strong>Tu navegador pide a los sitios que no te rastreen.</strong> ' + name +
          ' está activado y lo estamos respetando: todo lo de abajo está desactivado y no se ha cargado nada.' +
          ' Marcar una casilla lo anula solo para este sitio.';
      },
      necLabel: 'Estrictamente necesarias',
      necBody: 'Solo tu respuesta a esta pregunta. No se puede desactivar, y es lo único que se guarda sin consentimiento.',
      anaLabel: 'Analítica',
      anaBody: 'PostHog. Qué páginas se leen y cómo se recorre el sitio, para poder mejorarlo.',
      mktLabel: 'Publicidad',
      mktBody: 'Píxeles de Google, Meta y TikTok. Miden qué anuncio llevó a una descarga y permiten que esas plataformas te muestren anuncios.',
      save: 'Guardar mis opciones'
    },
    pt: {
      askTitle: 'Uma palavrinha sobre cookies',
      askBody: 'Este site gostaria de medir como é usado e qual anúncio trouxe você até aqui. ' +
        'Nada é gravado a menos que você aceite, e o app é uma questão à parte. As duas coisas estão ' +
        'explicadas na <a href="/cookies/" hreflang="en">Política de Cookies</a> (em inglês).',
      all: 'Aceitar tudo', none: 'Recusar tudo', choose: 'Escolher',
      chooseTitle: 'Escolha o que você permite',
      chooseBody: 'Você pode mudar isso quando quiser pelo link <strong>Configurações de cookies</strong> no rodapé.',
      signal: function (name) {
        return '<strong>Seu navegador está pedindo aos sites que não rastreiem você.</strong> O ' + name +
          ' está ativado e está sendo respeitado: tudo abaixo está desligado e nada foi carregado.' +
          ' Marcar uma opção substitui isso só para este site.';
      },
      necLabel: 'Estritamente necessários',
      necBody: 'Só a sua resposta a esta pergunta. Não pode ser desligado, e é a única coisa guardada sem consentimento.',
      anaLabel: 'Análise',
      anaBody: 'PostHog. Quais páginas são lidas e como as pessoas navegam pelo site, para que ele possa melhorar.',
      mktLabel: 'Publicidade',
      mktBody: 'Pixels do Google, da Meta e do TikTok. Medem qual anúncio levou a um download e permitem que essas plataformas mostrem anúncios para você.',
      save: 'Salvar escolhas'
    },
    fr: {
      askTitle: 'Un petit mot sur les cookies',
      askBody: 'Ce site aimerait mesurer comment il est utilisé, et quelle publicité t’a fait venir ici.' +
        'Rien n’est enregistré si tu ne dis pas oui, et l’app est une autre question. Les deux sont ' +
        'expliqués dans la <a href="/cookies/" hreflang="en">Politique relative aux cookies</a> (en anglais).',
      all: 'Tout accepter', none: 'Tout refuser', choose: 'Choisir',
      chooseTitle: 'Choisis ce que tu autorises',
      chooseBody: 'Tu peux changer d’avis quand tu veux avec le lien <strong>Paramètres des cookies</strong> en bas de page.',
      signal: function (name) {
        return '<strong>Ton navigateur demande aux sites de ne pas te suivre.</strong> ' + name +
          ' est activé et respecté : tout ce qui suit est désactivé, et rien n’a été chargé.' +
          ' Cocher une case passe outre, pour ce site seulement.';
      },
      necLabel: 'Strictement nécessaires',
      necBody: 'Seulement ta réponse à cette question. Impossible de la désactiver, et c’est la seule chose gardée sans consentement.',
      anaLabel: 'Mesure d’audience',
      anaBody: 'PostHog. Quelles pages sont lues et comment on circule sur le site, pour pouvoir l’améliorer.',
      mktLabel: 'Publicité',
      mktBody: 'Pixels de Google, Meta et TikTok. Ils mesurent quelle publicité a mené à un téléchargement, et permettent à ces plateformes de te montrer des publicités.',
      save: 'Enregistrer mes choix'
    },
    de: {
      askTitle: 'Kurz zu Cookies',
      askBody: 'Diese Website würde gern messen, wie sie genutzt wird und welche Anzeige dich hergebracht hat. ' +
        'Nichts wird gespeichert, solange du nicht zustimmst, und die App ist eine eigene Frage. Beides steht ' +
        'in der <a href="/cookies/" hreflang="en">Cookie-Richtlinie</a> (auf Englisch).',
      all: 'Alle akzeptieren', none: 'Alle ablehnen', choose: 'Auswählen',
      chooseTitle: 'Wähle, was du erlaubst',
      chooseBody: 'Du kannst das jederzeit über den Link <strong>Cookie-Einstellungen</strong> unten auf der Seite ändern.',
      signal: function (name) {
        return '<strong>Dein Browser bittet Websites, dich nicht zu verfolgen.</strong> ' + name +
          ' ist eingeschaltet und wird respektiert: Alles unten ist aus, und nichts wurde geladen.' +
          ' Ein Häkchen setzt das nur für diese Website außer Kraft.';
      },
      necLabel: 'Unbedingt erforderlich',
      necBody: 'Nur deine Antwort auf diese Frage. Sie lässt sich nicht ausschalten und ist das Einzige, was ohne Einwilligung gespeichert wird.',
      anaLabel: 'Statistik',
      anaBody: 'PostHog. Welche Seiten gelesen werden und wie man sich durch die Website bewegt, damit sie besser werden kann.',
      mktLabel: 'Werbung',
      mktBody: 'Pixel von Google, Meta und TikTok. Sie messen, welche Anzeige zu einem Download geführt hat, und lassen diese Plattformen dir Werbung zeigen.',
      save: 'Auswahl speichern'
    },
    ja: {
      askTitle: 'Cookie について',
      askBody: 'このサイトでは、どのように使われているか、どの広告からいらしたかを計測したいと考えています。' +
        '同意いただかない限り何も保存しません。App のほうは別の話です。どちらも' +
        '<a href="/cookies/" hreflang="en">Cookie ポリシー</a>（英語）で説明しています。',
      all: 'すべて許可', none: 'すべて拒否', choose: '選択する',
      chooseTitle: '許可するものを選んでください',
      chooseBody: 'ページ下部の<strong>Cookie 設定</strong>から、いつでも変更できます。',
      signal: function (name) {
        return '<strong>お使いのブラウザは、サイトに追跡しないよう求めています。</strong>' + name +
          ' がオンになっており、その設定を尊重しています。下の項目はすべてオフで、何も読み込んでいません。' +
          'チェックを入れると、このサイトに限りその設定より優先されます。';
      },
      necLabel: '必須',
      necBody: 'この質問へのお答えだけです。オフにはできず、同意なしに保存されるのはこれだけです。',
      anaLabel: 'アクセス解析',
      anaBody: 'PostHog。どのページが読まれ、サイト内をどう移動しているかを把握して、サイトの改善に役立てます。',
      mktLabel: '広告',
      mktBody: 'Google、Meta、TikTok のピクセル。どの広告がダウンロードにつながったかを計測し、各プラットフォームが広告を表示できるようにします。',
      save: '選択を保存'
    },
    it: {
      askTitle: 'Due parole sui cookie',
      askBody: 'Questo sito vorrebbe misurare come viene usato e quale annuncio ti ha portato qui. ' +
        'Non viene salvato nulla se non dici di sì, e l’app è una questione a parte. Trovi tutto ' +
        'nella <a href="/cookies/" hreflang="en">Cookie Policy</a> (in inglese).',
      all: 'Accetta tutto', none: 'Rifiuta tutto', choose: 'Scegli',
      chooseTitle: 'Scegli cosa permettere',
      chooseBody: 'Puoi cambiare idea quando vuoi dal link <strong>Impostazioni cookie</strong> in fondo alla pagina.',
      signal: function (name) {
        return '<strong>Il tuo browser chiede ai siti di non tracciarti.</strong> ' + name +
          ' è attivo e viene rispettato: tutto qui sotto è spento e non è stato caricato nulla.' +
          ' Spuntare una casella lo scavalca, solo per questo sito.';
      },
      necLabel: 'Strettamente necessari',
      necBody: 'Solo la tua risposta a questa domanda. Non si può disattivare ed è l’unica cosa salvata senza consenso.',
      anaLabel: 'Statistiche',
      anaBody: 'PostHog. Quali pagine vengono lette e come ci si muove nel sito, per poterlo migliorare.',
      mktLabel: 'Pubblicità',
      mktBody: 'Pixel di Google, Meta e TikTok. Misurano quale annuncio ha portato a un download e permettono a queste piattaforme di mostrarti pubblicità.',
      save: 'Salva le scelte'
    },
    ko: {
      askTitle: '쿠키에 관한 짧은 안내',
      askBody: '이 사이트는 어떻게 이용되는지, 어떤 광고를 보고 오셨는지 측정하고 싶어요. ' +
        '동의하지 않으면 아무것도 저장하지 않으며, 앱은 별개의 문제예요. 두 가지 모두 ' +
        '<a href="/cookies/" hreflang="en">쿠키 정책</a>(영어)에 설명되어 있어요.',
      all: '모두 허용', none: '모두 거부', choose: '선택하기',
      chooseTitle: '허용할 항목을 선택하세요',
      chooseBody: '페이지 하단의 <strong>쿠키 설정</strong> 링크에서 언제든지 바꿀 수 있어요.',
      signal: function (name) {
        return '<strong>사용 중인 브라우저가 사이트에 추적하지 말라고 요청하고 있어요.</strong> ' + name +
          ' 설정이 켜져 있고 이를 존중해요. 아래 항목은 모두 꺼져 있으며 아무것도 불러오지 않았어요.' +
          ' 항목을 체크하면 이 사이트에서만 그 설정보다 우선해요.';
      },
      necLabel: '필수',
      necBody: '이 질문에 대한 답변만 저장해요. 끌 수 없으며, 동의 없이 저장되는 유일한 항목이에요.',
      anaLabel: '분석',
      anaBody: 'PostHog. 어떤 페이지를 읽고 사이트 안에서 어떻게 이동하는지 파악해 사이트를 개선해요.',
      mktLabel: '광고',
      mktBody: 'Google, Meta, TikTok 픽셀. 어떤 광고가 다운로드로 이어졌는지 측정하고, 이 플랫폼들이 광고를 보여 줄 수 있게 해요.',
      save: '선택 저장'
    },
    /* Traditional Chinese (zh-Hant-TW). The site has no Simplified pages, so
       every zh page is this one. */
    zh: {
      askTitle: '關於 Cookie 的簡短說明',
      askBody: '本網站想了解大家如何使用網站，以及你是從哪則廣告來到這裡的。' +
        '除非你同意，否則不會儲存任何資料；App 則是另一回事。兩者都在' +
        '<a href="/cookies/" hreflang="en">Cookie 政策</a>（英文）中說明。',
      all: '全部接受', none: '全部拒絕', choose: '自行選擇',
      chooseTitle: '選擇你要允許的項目',
      chooseBody: '你隨時可以從頁面底部的<strong>Cookie 設定</strong>連結更改。',
      signal: function (name) {
        return '<strong>你的瀏覽器要求網站不要追蹤你。</strong>' + name +
          ' 已開啟，我們會遵守：下方所有項目都已關閉，也沒有載入任何內容。' +
          '勾選任一項目，只會在本網站覆蓋這項設定。';
      },
      necLabel: '絕對必要',
      necBody: '只有你對這個問題的回答。無法關閉，也是唯一在未經同意下儲存的資料。',
      anaLabel: '分析',
      anaBody: 'PostHog。了解哪些頁面被閱讀、大家如何瀏覽網站，以便改進網站。',
      mktLabel: '廣告',
      mktBody: 'Google、Meta 和 TikTok 的像素。用來衡量哪則廣告帶來了下載，並讓這些平台向你顯示廣告。',
      save: '儲存選擇'
    },
    nl: {
      askTitle: 'Even over cookies',
      askBody: 'Deze site wil graag meten hoe hij wordt gebruikt, en via welke advertentie je hier bent gekomen. ' +
        'Er wordt niets opgeslagen tenzij je ja zegt, en de app is een aparte kwestie. Allebei staat het ' +
        'uitgelegd in het <a href="/cookies/" hreflang="en">cookiebeleid</a> (in het Engels).',
      all: 'Alles accepteren', none: 'Alles weigeren', choose: 'Zelf kiezen',
      chooseTitle: 'Kies wat je toestaat',
      chooseBody: 'Je kunt dit altijd wijzigen via de link <strong>Cookie-instellingen</strong> onderaan de pagina.',
      signal: function (name) {
        return '<strong>Je browser vraagt sites om je niet te volgen.</strong> ' + name +
          ' staat aan en wordt gerespecteerd: alles hieronder staat uit, en er is niets geladen.' +
          ' Een vinkje zetten gaat daar alleen voor deze site overheen.';
      },
      necLabel: 'Strikt noodzakelijk',
      necBody: 'Alleen je antwoord op deze vraag. Dit kan niet uit, en het is het enige dat zonder toestemming wordt opgeslagen.',
      anaLabel: 'Statistieken',
      anaBody: 'PostHog. Welke pagina’s worden gelezen en hoe mensen door de site gaan, zodat hij beter kan worden.',
      mktLabel: 'Advertenties',
      mktBody: 'Pixels van Google, Meta en TikTok. Ze meten welke advertentie tot een download heeft geleid, en laten die platforms je advertenties tonen.',
      save: 'Keuzes opslaan'
    },
    sv: {
      askTitle: 'Kort om cookies',
      askBody: 'Den här webbplatsen vill gärna mäta hur den används och vilken annons som fick dig hit. ' +
        'Inget sparas om du inte säger ja, och appen är en fråga för sig. Båda förklaras i ' +
        '<a href="/cookies/" hreflang="en">cookiepolicyn</a> (på engelska).',
      all: 'Godkänn alla', none: 'Avvisa alla', choose: 'Välj själv',
      chooseTitle: 'Välj vad du tillåter',
      chooseBody: 'Du kan ändra det när du vill via länken <strong>Cookieinställningar</strong> längst ned på sidan.',
      signal: function (name) {
        return '<strong>Din webbläsare ber webbplatser att inte spåra dig.</strong> ' + name +
          ' är påslaget och respekteras: allt nedan är avstängt, och inget har laddats.' +
          ' En bock i en ruta går före det, bara på den här webbplatsen.';
      },
      necLabel: 'Strikt nödvändiga',
      necBody: 'Bara ditt svar på den här frågan. Det går inte att stänga av, och det är det enda som sparas utan samtycke.',
      anaLabel: 'Statistik',
      anaBody: 'PostHog. Vilka sidor som läses och hur man rör sig på webbplatsen, så att den kan bli bättre.',
      mktLabel: 'Annonser',
      mktBody: 'Pixlar från Google, Meta och TikTok. De mäter vilken annons som ledde till en nedladdning och låter de plattformarna visa annonser för dig.',
      save: 'Spara val'
    },
    /* Norwegian Bokmål. WORDS.no, below, is the same words. */
    nb: {
      askTitle: 'Kort om informasjonskapsler',
      askBody: 'Dette nettstedet vil gjerne måle hvordan det brukes, og hvilken annonse som fikk deg hit. ' +
        'Ingenting lagres hvis du ikke sier ja, og appen er et eget spørsmål. Begge deler er forklart i ' +
        '<a href="/cookies/" hreflang="en">retningslinjene for informasjonskapsler</a> (på engelsk).',
      all: 'Godta alle', none: 'Avvis alle', choose: 'Velg selv',
      chooseTitle: 'Velg hva du tillater',
      chooseBody: 'Du kan endre dette når du vil, via lenken <strong>Cookieinnstillinger</strong> nederst på siden.',
      signal: function (name) {
        return '<strong>Nettleseren din ber nettsteder om ikke å spore deg.</strong> ' + name +
          ' er slått på og respekteres: alt nedenfor er slått av, og ingenting er lastet inn.' +
          ' Et kryss i en boks går foran det, bare på dette nettstedet.';
      },
      necLabel: 'Strengt nødvendige',
      necBody: 'Bare svaret ditt på dette spørsmålet. Det kan ikke slås av, og det er det eneste som lagres uten samtykke.',
      anaLabel: 'Statistikk',
      anaBody: 'PostHog. Hvilke sider som leses og hvordan folk beveger seg på nettstedet, så det kan bli bedre.',
      mktLabel: 'Annonser',
      mktBody: 'Piksler fra Google, Meta og TikTok. De måler hvilken annonse som førte til en nedlasting, og lar disse plattformene vise deg annonser.',
      save: 'Lagre valg'
    },
    /* Polish. The reader's gender is never
       decided: present tense, imperatives and impersonal forms only. */
    pl: {
      askTitle: 'Krótko o plikach cookie',
      askBody: 'Ta strona chce mierzyć, jak jest używana i która reklama cię tu przyprowadziła. ' +
        'Nic nie zostanie zapisane, dopóki się nie zgodzisz, a aplikacja to osobna sprawa. Oba tematy wyjaśnia ' +
        '<a href="/cookies/" hreflang="en">Polityka plików cookie</a> (po angielsku).',
      all: 'Akceptuj wszystkie', none: 'Odrzuć wszystkie', choose: 'Wybierz',
      chooseTitle: 'Wybierz, na co się zgadzasz',
      chooseBody: 'Możesz to zmienić w każdej chwili przez link <strong>Ustawienia plików cookie</strong> na dole strony.',
      signal: function (name) {
        return '<strong>Twoja przeglądarka prosi strony, by cię nie śledziły.</strong> Ustawienie ' + name +
          ' jest włączone i szanowane: wszystko poniżej jest wyłączone i nic nie zostało wczytane.' +
          ' Zaznaczenie pola ma pierwszeństwo, tylko na tej stronie.';
      },
      necLabel: 'Niezbędne',
      necBody: 'Tylko twoja odpowiedź na to pytanie. Nie da się jej wyłączyć i to jedyna rzecz zapisywana bez zgody.',
      anaLabel: 'Statystyki',
      anaBody: 'PostHog. Które strony są czytane i jak ludzie poruszają się po witrynie, żeby można ją było ulepszać.',
      mktLabel: 'Reklamy',
      mktBody: 'Piksele Google, Meta i TikTok. Mierzą, która reklama doprowadziła do pobrania, i pozwalają tym platformom pokazywać ci reklamy.',
      save: 'Zapisz wybór'
    },
    /* Arabic: the reader's gender is never decided, so the buttons are
       verbal nouns and the rest is impersonal or uses the neutral ـك. */
    ar: {
      askTitle: 'كلمة سريعة عن ملفات تعريف الارتباط',
      askBody: 'يودّ هذا الموقع قياس طريقة استخدامه، ومعرفة الإعلان الذي أوصلك إلى هنا. ' +
        'لا يُحفظ شيء إلا بموافقتك، أما التطبيق فمسألة منفصلة. وكلاهما موضّح في ' +
        '<a href="/cookies/" hreflang="en">سياسة ملفات تعريف الارتباط</a> (بالإنجليزية).',
      all: 'قبول الكل', none: 'رفض الكل', choose: 'اختيار',
      chooseTitle: 'اختيار ما يُسمح به',
      chooseBody: 'يمكن تغيير ذلك في أي وقت من رابط <strong>إعدادات ملفات تعريف الارتباط</strong> أسفل الصفحة.',
      signal: function (name) {
        return '<strong>متصفحك يطلب من المواقع عدم تتبعك.</strong> الإعداد ' + name +
          ' مفعّل ونحترمه: كل ما يلي متوقف، ولم يُحمَّل أي شيء.' +
          ' ووضع علامة في أي خانة يتجاوز ذلك لهذا الموقع فقط.';
      },
      necLabel: 'ضرورية تمامًا',
      necBody: 'إجابتك عن هذا السؤال فقط. لا يمكن إيقافها، وهي الشيء الوحيد الذي يُحفظ دون موافقة.',
      anaLabel: 'التحليلات',
      anaBody: 'PostHog. أي الصفحات تُقرأ وكيف يتنقل الناس في الموقع، من أجل تحسينه.',
      mktLabel: 'الإعلانات',
      mktBody: 'وحدات بكسل من Google وMeta وTikTok. تقيس أي إعلان أدى إلى تنزيل، وتتيح لهذه المنصات عرض الإعلانات لك.',
      save: 'حفظ الاختيارات'
    }
  };
  /* Spain Spanish (/es-es/): the Mexican banner with Spain's present perfect. */
  WORDS['es-es'] = Object.assign({}, WORDS.es, {
    askBody: 'Este sitio quiere medir cómo se usa y qué anuncio te ha traído hasta aquí. ' +
      'No se guarda nada a menos que digas que sí, y la app es un tema aparte. Ambas cosas se ' +
      'explican en la <a href="/cookies/" hreflang="en">Política de cookies</a> (en inglés).'
  });
  WORDS.no = WORDS.nb;
  var HTML_LANG = (document.documentElement.lang || 'en').toLowerCase();
  var T = WORDS[HTML_LANG] || WORDS[HTML_LANG.slice(0, 2)] || WORDS.en;

  var el = null, scrim = null, lastFocus = null;

  function close() {
    if (el) { el.remove(); el = null; }
    if (scrim) { scrim.remove(); scrim = null; }
    document.removeEventListener('keydown', onKey);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function onKey(e) {
    if (e.key !== 'Tab' || !el) return;
    // Trap focus: the panel is a decision, and tabbing off into the page
    // behind it loses people who navigate by keyboard.
    var f = el.querySelectorAll('button,input,a[href]');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function open(showDetail) {
    injectCSS();
    close();
    lastFocus = document.activeElement;

    scrim = document.createElement('div');
    scrim.className = 'cc-scrim';
    document.body.appendChild(scrim);

    el = document.createElement('div');
    el.className = 'cc';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'cc-title');

    var cur = read() || { analytics: false, marketing: false };

    if (!showDetail) {
      el.innerHTML =
        '<h2 id="cc-title">' + T.askTitle + '</h2>' +
        '<p>' + T.askBody + '</p>' +
        '<div class="cc-row">' +
          '<button class="cc-btn primary" data-act="all">' + T.all + '</button>' +
          '<button class="cc-btn" data-act="none">' + T.none + '</button>' +
          '<button class="cc-btn link" data-act="detail">' + T.choose + '</button>' +
        '</div>';
    } else {
      el.innerHTML =
        '<h2 id="cc-title">' + T.chooseTitle + '</h2>' +
        '<p>' + T.chooseBody + '</p>' +
        (SIGNAL
          ? '<div class="cc-signal">' +
            T.signal(SIGNAL === 'gpc' ? 'Global Privacy Control' : 'Do Not Track') + '</div>'
          : '') +
        '<div class="cc-opts">' +
          '<div class="cc-opt fixed">' +
            '<input type="checkbox" id="cc-nec" checked disabled>' +
            '<div><label for="cc-nec">' + T.necLabel + '</label>' +
            '<span>' + T.necBody + '</span></div>' +
          '</div>' +
          '<div class="cc-opt">' +
            '<input type="checkbox" id="cc-ana"' + (cur.analytics ? ' checked' : '') + '>' +
            '<div><label for="cc-ana">' + T.anaLabel + '</label>' +
            '<span>' + T.anaBody + '</span></div>' +
          '</div>' +
          '<div class="cc-opt">' +
            '<input type="checkbox" id="cc-mkt"' + (cur.marketing ? ' checked' : '') + '>' +
            '<div><label for="cc-mkt">' + T.mktLabel + '</label>' +
            '<span>' + T.mktBody + '</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="cc-row">' +
          '<button class="cc-btn primary" data-act="save">' + T.save + '</button>' +
          '<button class="cc-btn" data-act="none">' + T.none + '</button>' +
        '</div>';
    }

    document.body.appendChild(el);

    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'detail') { open(true); return; }
      var state, ana, mkt;
      if (act === 'all') { ana = true; mkt = true; }
      else if (act === 'none') { ana = false; mkt = false; }
      else {
        ana = el.querySelector('#cc-ana').checked;
        mkt = el.querySelector('#cc-mkt').checked;
      }
      // Only switching something *on* overrides the signal. Agreeing with it
      // needs no override, and recording one would quietly outlive the signal.
      state = write(ana, mkt, SIGNAL && (ana || mkt));
      close();
      apply(state);
      // After apply(), so that on an acceptance PostHog is already loading and
      // the event has somewhere to land. On a refusal it goes nowhere at all,
      // which is the point (see the note on consentDecided in analytics.js).
      if (window.dailiesAnalytics) window.dailiesAnalytics.consentDecided(state, act);
    });

    document.addEventListener('keydown', onKey);
    var focusFirst = el.querySelector('button');
    if (focusFirst) focusFirst.focus();
  }

  /* ------------------------------------------------------------------ boot */

  var saved = read();

  /* The signal is an answer. Honouring it means neither loading anything nor
     showing the banner: asking again would be asking someone to repeat
     themselves, and popping a dialog at a visitor who has already opted out at
     browser level is precisely the pattern the signal exists to end.

     An explicit override survives it; anything else is overruled. */
  if (SIGNAL && !(saved && saved.override)) {
    saved = { v: VERSION, ts: Date.now(), analytics: false, marketing: false, signal: SIGNAL };
  }

  if (saved) apply(saved);

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    // A "Cookie settings" control anywhere on the page reopens the panel. This
    // is the withdrawal route the policy promises, so every page carries one.
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-cookie-settings]');
      if (!t) return;
      e.preventDefault();
      open(true);
    });
    if (!saved && !DEFERRED) open(false);
  });

  // The deferred page says when. Listened for at once rather than inside
  // ready(), so an early event is not missed; open() itself waits for the DOM.
  if (DEFERRED) {
    document.addEventListener('dailies:consent-ready', function onReady() {
      document.removeEventListener('dailies:consent-ready', onReady);
      ready(function () {
        // Answered meanwhile through a Cookie settings link, or the panel is
        // already up: nothing left to ask.
        if (saved || read() || el) return;
        open(false);
      });
    });
  }

  // Small public surface, so a page can check state without reading storage.
  window.dailiesConsent = {
    signal: SIGNAL,
    get: read,
    open: function () { open(true); }
  };

  // What analytics.js calls when the CTA is pressed. Absent from nothing: the
  // file is on every page, and each tag inside it checks itself.
  window.dailiesTags = {
    downloadClicked: downloadClicked
  };
})();
