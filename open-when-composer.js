/* ============================================================================
   The Open When composer (PREVIEW): the one way to make an envelope on the
   site

   The app's three-step composer, full screen (lib/screens/envelope_screen.dart
   and lib/open_when/letter_kit.dart in the app repo), with its words
   (lib/l10n/open_when_preview.dart):

     1  Open When letter      the line pasted on the letter as a print, the
                              writer's words on its rules in their hand,
                              the paper (texture and color) and up to four
                              stickers, placed and dragged
     2  When to open it       the hand of envelopes, swiped (a moment of the
                              app's, none, or one of their own), and the
                              lock: none, or not before a time
     3  Address and seal it   the letter stands in the open envelope, the
                              names go on, and a hold on the wax seals it;
                              then the ways to send it

   Every letter made here opens on /sealed/: a short link (the envelope
   locked with a new key and stored at the link store, sealed.js shorten()),
   or the whole envelope in the link when storing fails.

   Needs /sealed.js loaded first (its pure functions, window.DailiesEnvelope:
   the house lines, letterJson, encode, shorten and the rest), and uses
   /envelope-seal.js when it is there (the writer's initial in the wax).
   Styles: /open-when-composer.css. play.js loads all three on demand on the
   envelope pages and /e/; /sealed/ has them in its page.

     OpenWhenComposer.open({
       mode      'back' (a reply) or 'new'
       line      {id, p, t, a, own}: the line the visitor picked (p with a
                 {name} token, or t as it reads), or null for a house line
       exclude   a corpus id the house line should not be (the one just read)
       lang      the page's language: the house lines and the few words
                 this has in Spanish follow it; the rest is English for now
       to, from  the names to start with
       replyTo, thread
                 a reply keeps the thread's count (thread + 1) while it goes
                 back to replyTo; to anyone else it is a new envelope
       b         the background the line was picked on, by the app's id
       words, moment, own
                 words and a moment to start with (one of the app's, or
                 their own words after "Open when")
       S         the page's own words for the parts it already says
                 (holdToSeal, sealHint, share, copy...), over the English
       message(to, link)
                 the text the link goes in; default /sealed/'s
       getApp    {href, onClick}: the Get Dailies link after sending
       track(action, props)
                 what happened (no names, no words), for the page's events
       onClose()
     })

   Text from a visitor only ever goes in with textContent.
   ========================================================================= */
(function () {
  'use strict';

  var E = window.DailiesEnvelope;
  if (!E || window.OpenWhenComposer) return;

  var reduceMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var EN = E.STRINGS.en;
  var FAN_KEY = 'dailies.fanSwiped';
  var SEAL_MS = 1000;
  var SVG_NS = 'http://www.w3.org/2000/svg';

  // The fonts the composer is drawn in that a page may not load.
  (function () {
    if (document.querySelector('link[data-owc-fonts]')) return;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.setAttribute('data-owc-fonts', '');
    l.href = 'https://fonts.googleapis.com/css2?family=Caprasimo&family=Caveat:wght@400&family=Figtree:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,400&display=swap';
    document.head.appendChild(l);
  })();

  /* ------------------------------------------------------------ helpers */

  function $(sel, ctx) { return (ctx || root).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || root).querySelectorAll(sel)); }
  function h(tag, cls, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(el, s) { if (el) el.textContent = s == null ? '' : s; return el; }
  function chars(s) { return Array.from(String(s || '')).length; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function clamp01(t) { return clamp(t, 0, 1); }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOutBack(t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function anim(el, frames, opts) {
    if (!el || !el.animate || reduceMotion) return Promise.resolve();
    var a = el.animate(frames, opts);
    return a.finished ? a.finished.catch(function () {}) : new Promise(function (r) { a.onfinish = r; });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function centerOf(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r };
  }
  function svgEl(name, attrs, parent) {
    var el = document.createElementNS(SVG_NS, name);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  }
  // A buzz only once the visitor has touched the page (browsers refuse it before).
  function touched() { return !navigator.userActivation || navigator.userActivation.hasBeenActive; }
  function stored(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function store(key, v) { try { localStorage.setItem(key, v); } catch (e) {} }

  /* {to} and {from} filled with names, each in its own dir="auto" span. */
  function fillNames(el, template, vars) {
    el.textContent = '';
    String(template).split(/(\{to\}|\{from\}|\{moment\}|\{zone\})/).forEach(function (p) {
      var m = /^\{(to|from|moment|zone)\}$/.exec(p);
      if (m) {
        var span = h('span', '', el);
        if (m[1] === 'to' || m[1] === 'from') span.setAttribute('dir', 'auto');
        else span.style.whiteSpace = 'nowrap';
        span.textContent = vars[m[1]] || '';
      } else if (p) el.appendChild(document.createTextNode(p));
    });
    return el;
  }

  /* ------------------------------------------------------------ sparkles */
  /* The app's star flare, thrown and drifted on a canvas over the composer:
     a glint when the wax arrives, heat as it is held, a burst when it
     lands. Nothing at all under reduced motion. */
  var sparkles = (function () {
    var none = { burst: function () {}, dust: function () {} };
    if (!window.requestAnimationFrame || !document.createElement('canvas').getContext) return none;
    var img = new Image();
    img.src = '/img/envelope/sparkle.webp';
    var cv = null, ctx = null, dpr = 1, ps = [], running = false, last = 0, tints = {};
    function setup() {
      if (cv) return !!ctx;
      cv = document.createElement('canvas');
      cv.className = 'owc-sparkles';
      cv.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cv);
      ctx = cv.getContext('2d');
      size();
      window.addEventListener('resize', size);
      return !!ctx;
    }
    function size() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(innerWidth * dpr);
      cv.height = Math.round(innerHeight * dpr);
    }
    function tinted(color) {
      if (tints[color]) return tints[color];
      if (!img.complete || !img.naturalWidth) return null;
      var c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      var x = c.getContext('2d');
      x.drawImage(img, 0, 0);
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = color;
      x.fillRect(0, 0, c.width, c.height);
      return (tints[color] = c);
    }
    function add(x, y, vx, vy, life, sz, color, rise) {
      ps.push({ x: x, y: y, vx: vx, vy: vy, age: 0, life: life, size: sz, rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 2, color: color, tw: Math.random() * 6.283, rise: rise });
      if (ps.length > 400) ps.shift();
      if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
    }
    function tick(now) {
      var dt = Math.min(0.05, (now - last) / 1000), t0 = now / 1000;
      last = now;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var drag = Math.pow(0.08, dt);
      for (var i = ps.length - 1; i >= 0; i--) {
        var p = ps[i];
        p.age += dt;
        if (p.age >= p.life) { ps.splice(i, 1); continue; }
        p.vx *= drag;
        p.vy = p.vy * drag - p.rise * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
        var t = p.age / p.life;
        var fade = t < 0.12 ? t / 0.12 : 1 - (t - 0.12) / 0.88;
        var tw = 0.65 + 0.35 * Math.sin(p.tw + t0 * 14);
        var sz = p.size * (0.7 + 0.3 * tw) * (1.1 - 0.4 * t);
        var sp = tinted(p.color);
        if (!sp) continue;
        ctx.globalAlpha = Math.max(0, fade * tw);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.drawImage(sp, -sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      if (ps.length) requestAnimationFrame(tick);
      else { running = false; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); }
    }
    var GOLD = '#FFD48A', EMBER = '#FF9A5C';
    return {
      burst: function (x, y, o) {
        if (reduceMotion || !setup()) return;
        o = o || {};
        for (var i = 0, n = o.count || 28; i < n; i++) {
          var a = Math.random() * 6.283, v = (o.speed || 220) * (0.35 + Math.random() * 0.75);
          add(x, y, Math.cos(a) * v, Math.sin(a) * v, (o.life || 1.1) * (0.6 + Math.random() * 0.6),
            (o.size || 22) * (0.4 + Math.random() * 0.8), o.ember ? EMBER : GOLD, 30);
        }
      },
      dust: function (x, y, o) {
        if (reduceMotion || !setup()) return;
        o = o || {};
        var j = o.jitter || 10, dx = o.dx || 0, dy = o.dy || 0;
        for (var i = 0, n = o.count || 2; i < n; i++) {
          add(x + (Math.random() - 0.5) * 2 * j, y + (Math.random() - 0.5) * 2 * (o.jitterY || j),
            dx + (Math.random() - 0.5) * 40, dy + (Math.random() - 0.5) * 40,
            (o.life || 1.3) * (0.6 + Math.random() * 0.7), (o.size || 16) * (0.35 + Math.random() * 0.85), GOLD, 18);
        }
      }
    };
  })();

  /* -------------------------------------------------------------- markup */
  /* Static: every word in it is set from the strings once it is built, and
     everything a visitor types goes in with textContent. */

  var CHEV = '<svg class="owc-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10.5V8a5 5 0 0 1 10 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="4.5" y="10" width="15" height="11" rx="3" fill="currentColor"/></svg>';
  var PEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21l1.2-4.6L16.6 4a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L7.6 19.8z" fill="currentColor"/></svg>';
  var MARKUP =
    '<header class="owc-head">' +
      '<button class="owc-icon" data-k="close" type="button">' +
        '<svg data-i="x" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>' +
        '<svg data-i="back" viewBox="0 0 24 24" aria-hidden="true" hidden><path d="M20 12H5M11 5.5L4.5 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '</button>' +
      '<h2 data-k="title"></h2>' +
      '<div class="owc-dots" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
    '</header>' +

    '<div class="owc-step" data-p="0">' +
      '<div class="owc-scroll"><div class="owc-col owc-mid"><div data-k="letter0"></div></div></div>' +
      '<div class="owc-bar">' +
        '<div class="owc-lineslot">' +
          '<div class="owc-linenav" data-k="lineNav">' +
            '<button type="button" data-k="prevLine"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span data-s="prevLine"></span></button>' +
            '<button type="button" data-k="nextLine"><span data-s="nextLine"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
          '</div>' +
          '<label class="owc-box owc-ownline" data-k="ownLineBox" hidden><textarea data-k="ownLine" rows="2" maxlength="200" dir="auto" autocapitalize="sentences"></textarea></label>' +
        '</div>' +
        '<button class="owc-ownbtn" data-k="ownBtn" type="button"></button>' +
        '<button class="owc-next" data-k="next0" type="button" data-s="next"></button>' +
      '</div>' +
    '</div>' +

    '<div class="owc-step" data-p="1">' +
      '<div class="owc-scroll"><div class="owc-col owc-mid">' +
        '<div data-k="letter"></div>' +
        '<label class="owc-box owc-words"><textarea data-k="words" rows="1" maxlength="300" dir="auto" autocapitalize="sentences"></textarea></label>' +
      '</div></div>' +
      '<div class="owc-bar">' +
        '<div class="owc-tray" data-k="paperTray" hidden>' +
          '<div class="owc-txrow" data-k="txRow"></div>' +
          '<div class="owc-strip" data-k="strip" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100">' +
            '<div class="owc-strip-bar" data-k="stripBar"></div><div class="owc-strip-thumb" data-k="stripThumb"></div>' +
          '</div>' +
        '</div>' +
        '<div class="owc-tray" data-k="stickerTray" hidden><div class="owc-stk" data-k="stk"></div></div>' +
        '<div class="owc-dress">' +
          '<button type="button" data-k="paperBtn" aria-expanded="false"><span class="owc-dot" data-k="paperDot"></span><span data-s="paper"></span>' + CHEV + '</button>' +
          '<button type="button" data-k="stickerBtn" aria-expanded="false"><span class="owc-emo" aria-hidden="true">\u{1F31F}</span><span data-s="stickers"></span>' + CHEV + '</button>' +
        '</div>' +
        '<button class="owc-next" data-k="next1" type="button" data-s="next"></button>' +
      '</div>' +
    '</div>' +

    '<div class="owc-step" data-p="2">' +
      '<div class="owc-scroll">' +
        '<p class="owc-sub" data-s="swipeHint"></p>' +
        '<div class="owc-fan" data-k="fan"></div>' +
        '<div class="owc-col owc-set">' +
          '<label class="owc-box owc-own is-off" data-k="ownBox"><span data-s="openWhen"></span>' +
            '<input data-k="own" type="text" maxlength="50" autocomplete="off" dir="auto" enterkeyhint="done"></label>' +
          '<div class="owc-locks">' +
            '<button class="owc-lt" data-k="noLock" type="button" aria-pressed="true">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 10.5V7.8a4.5 4.5 0 0 1 8.6-1.9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="4.5" y="10.5" width="15" height="10.5" rx="2.6" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="15.7" r="1.6" fill="currentColor"/></svg>' +
              '<b data-s="noLock"></b><span data-s="noLockBody"></span></button>' +
            '<button class="owc-lt" data-k="timeLock" type="button" aria-pressed="false">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 10V7.5a4.5 4.5 0 0 1 9 0V10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M13.2 21H5.6A2.1 2.1 0 0 1 3.5 18.9v-6.8A2.1 2.1 0 0 1 5.6 10h10.8a2.1 2.1 0 0 1 1.6.7A6 6 0 0 0 13.2 21z" fill="currentColor"/><circle cx="18" cy="17" r="4.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M18 14.8V17l1.5 1.1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>' +
              '<b data-s="timeLock"></b><span data-k="timeLockBody"></span></button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="owc-bar"><button class="owc-next" data-k="next2" type="button" data-s="next"></button></div>' +
    '</div>' +

    '<div class="owc-step" data-p="3">' +
      '<div class="owc-scroll"><div class="owc-col owc-seal">' +
        '<div class="owc-stage">' +
          '<div class="owc-env owc-mini is-open" data-k="mini">' +
            '<div class="owc-e-back"></div>' +
            '<div class="owc-e-flap"><div class="owc-e-fo"></div><div class="owc-e-fi"></div></div>' +
            '<div class="owc-e-inside"><div class="owc-e-letter"><div class="owc-inletter" data-k="miniLetter" aria-hidden="true"></div></div></div>' +
            '<div class="owc-e-pocket"></div>' +
            '<div class="owc-e-front">' +
              '<div class="owc-e-stamp" data-k="stamp"></div>' +
              '<div class="owc-e-pm" data-k="pm" hidden><svg viewBox="0 0 150 64" aria-hidden="true">' +
                '<path class="w" d="M82 23 q-4.5 -4.5 -9 0 t-9 0 t-9 0 t-9 0 t-9 0 t-9 0 t-9 0 t-9 0"/>' +
                '<path class="w" d="M82 32 q-4.5 -4.5 -9 0 t-9 0 t-9 0 t-9 0 t-9 0 t-9 0 t-9 0 t-9 0"/>' +
                '<path class="w" d="M82 41 q-4.5 -4.5 -9 0 t-9 0 t-9 0 t-9 0 t-9 0 t-9 0 t-9 0 t-9 0"/>' +
                '<circle class="r1" cx="118" cy="32" r="30"/><circle class="r2" cx="118" cy="32" r="24.75"/>' +
                '<text data-k="pmN" x="118" y="36.7" text-anchor="middle"></text></svg></div>' +
              '<p class="owc-e-from" data-k="eFrom" dir="auto" hidden></p>' +
              '<p class="owc-e-for" data-k="eFor" dir="auto"></p>' +
              '<p class="owc-e-note" data-k="eNote" dir="auto" hidden></p>' +
            '</div>' +
            '<span class="owc-e-ghost" aria-hidden="true"></span>' +
            '<svg class="owc-e-label" viewBox="0 0 200 200" aria-hidden="true" focusable="false">' +
              '<defs><path id="owcSealArc" d="M39.7,100 A60.3,60.3 0 0,0 160.3,100"/></defs>' +
              '<circle class="rp" cx="100" cy="100" r="38.7"/><circle class="rp r2" cx="100" cy="100" r="38.7"/>' +
              '<circle class="ht" cx="100" cy="100" r="44.7"/><circle class="ha" data-k="holdArc" cx="100" cy="100" r="44.7" pathLength="100"/>' +
              '<text><textPath href="#owcSealArc" startOffset="50%" text-anchor="middle" data-k="holdText"></textPath></text>' +
            '</svg>' +
            '<span class="owc-e-seal" data-k="seal" aria-hidden="true"><span class="owc-e-sbody">' +
              '<span class="owc-e-half l"><img src="/img/envelope/seal.webp" alt="" draggable="false"></span>' +
              '<span class="owc-e-half r"><img src="/img/envelope/seal.webp" alt="" draggable="false"></span>' +
            '</span></span>' +
            '<span class="owc-e-impact" data-k="impact"></span><span class="owc-e-sheen" data-k="sheen"></span>' +
            '<button class="owc-e-hit" data-k="hit" type="button"></button>' +
          '</div>' +
        '</div>' +
        '<p class="owc-say" data-k="say" aria-live="polite"></p>' +
        '<div class="owc-box owc-form">' +
          '<label class="owc-row"><span data-s="toLabel"></span><input data-k="to" type="text" maxlength="40" autocomplete="off" autocapitalize="words" spellcheck="false" dir="auto" enterkeyhint="next"></label>' +
          '<label class="owc-row"><span data-s="fromLabel"></span><input data-k="from" type="text" maxlength="40" autocomplete="given-name" autocapitalize="words" spellcheck="false" dir="auto" enterkeyhint="done"></label>' +
        '</div>' +
        '<div class="owc-locktag" data-k="lockTag" hidden><p>' + LOCK + '<span data-k="lockTagText"></span></p></div>' +
        '<p class="owc-explain" data-s="explainer"></p>' +
        '<div class="owc-dest">' +
          '<p class="owc-dest-title" data-s="sealedTitle"></p>' +
          '<div class="owc-grid">' +
            '<button class="owc-db" data-k="shareBtn" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5"/><path d="M8 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-2"/></svg><span data-s="share"></span></button>' +
            '<a class="owc-db" data-k="waBtn" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 11.6a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.5-4.2A8.5 8.5 0 1 1 20.5 11.6z"/><path d="M9 8.6c0 3.3 2.9 6.4 6.3 6.4l.9-1.6-1.9-1-.9.8a4.6 4.6 0 0 1-2.8-2.8l.8-.9-1-1.9L9 8.6z" stroke-width="1.2"/></svg><span data-s="whatsapp"></span></a>' +
            '<a class="owc-db" data-k="smsBtn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4c4.97 0 9 3.13 9 7s-4.03 7-9 7c-.9 0-1.8-.1-2.6-.3L5 20l1.1-3.6C4.2 15.1 3 13.2 3 11c0-3.87 4.03-7 9-7z"/></svg><span data-s="messages"></span></a>' +
            '<button class="owc-db" data-k="copyBtn" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg><span data-k="copyLbl"></span></button>' +
          '</div>' +
          '<div class="owc-editrow"><button class="owc-link" data-k="editBtn" type="button" data-s="edit"></button></div>' +
          '<div class="owc-sent" data-k="sentBlock" hidden>' +
            '<p class="owc-sent-mark"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5"/></svg><span data-s="sent"></span></p>' +
            '<p class="owc-nudge" data-s="nudge"></p>' +
            '<div class="owc-sentrow"><a class="owc-link" data-k="getApp" target="_blank" rel="noopener" data-s="getApp"></a>' +
              '<button class="owc-ghostbtn" data-k="doneBtn" type="button" data-s="done"></button></div>' +
            '<p class="owc-getnote" data-k="getNote" data-s="getNote" hidden></p>' +
          '</div>' +
        '</div>' +
      '</div></div>' +
    '</div>' +

    '<div class="owc-pscrim" data-k="pickScrim" hidden></div>' +
    '<div class="owc-pick" data-k="pick" role="dialog" hidden>' +
      '<h3 data-s="pickTitle"></h3>' +
      '<input class="owc-pin" data-k="pickIn" type="datetime-local" step="300">' +
      '<p class="owc-zone"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><span data-k="pickZone"></span></p>' +
      '<button class="owc-next" data-k="pickOk" type="button" data-s="lockIt"></button>' +
    '</div>';

  var root = null, K = {};
  var O = null;  // the options it was opened with
  var C = null;  // the letter being made
  var S = EN;    // the words it speaks
  var L0 = null, L1 = null, L3 = null;

  function said(key) { return (S && S[key] != null) ? S[key] : EN[key]; }

  function build() {
    root = h('section', 'owc');
    root.id = 'owc';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.className = 'owc ph-no-capture';
    root.innerHTML = MARKUP;
    document.body.appendChild(root);
    $all('[data-k]').forEach(function (el) { K[el.getAttribute('data-k')] = el; });
    var t = K.title;
    t.id = 'owcTitle';
    root.setAttribute('aria-labelledby', 'owcTitle');
    wire();
  }

  /* ------------------------------------------------------------- the letter */
  /* The app's OpenWhenLetter: the paper in its color and texture, the line
     pasted on as a white-bordered print, the words in the writer's hand on
     the rules, and the stickers where they were put. live: the one on the
     first step, whose stickers can be dragged and peeled off. */

  function letterShell(parent, live) {
    var L = { live: live };
    L.wrap = h('div', 'owc-l' + (live ? ' live' : ''), parent);
    L.sheet = h('div', 'owc-l-sheet', L.wrap);
    L.paper = h('div', 'owc-l-paper', L.sheet);
    h('div', 'owc-l-rules', L.paper);
    var body = h('div', 'owc-l-body', L.sheet);
    var print = h('div', 'owc-l-print', body);
    L.pic = h('div', 'owc-l-pic', print);
    L.img = h('img', '', L.pic);
    L.img.alt = '';
    L.img.decoding = 'async';
    h('div', 'owc-l-scrim', L.pic);
    var say = h('div', 'owc-l-say', L.pic);
    L.line = h('p', 'owc-l-line', say);
    L.line.setAttribute('dir', 'auto');
    L.by = h('p', 'owc-l-by', say);
    L.by.setAttribute('dir', 'auto');
    L.words = h('p', 'owc-l-words', body);
    L.words.setAttribute('dir', 'auto');
    L.stickers = [];
    if (live) L.words.addEventListener('click', function () { focusQuiet(K.words); });
    return L;
  }

  function paperNow() { return C.hue === null ? E.PAPERS.cream : E.paperHex(C.hue); }

  function paintLetter(L) {
    if (!L || !C) return;
    var paper = paperNow();
    L.sheet.style.setProperty('--paper', paper);
    L.sheet.style.setProperty('--rule', E.ruleColor(paper));
    L.paper.classList.toggle('tx', !!C.texture);
    L.paper.style.backgroundImage = C.texture ? 'url("/img/paper/' + C.texture + '.png")' : '';
    var src = C.look.src || E.HOUSE;
    if (L.img.getAttribute('src') !== src) L.img.src = src;
    var line = currentLine();
    L.line.textContent = line.text;
    var n = line.text.length;
    L.line.style.setProperty('--qs', ((n <= 60 ? 21 : n <= 120 ? 17 : n <= 220 ? 14 : 12) * 84 / 260).toFixed(3) + 'cqw');
    L.by.textContent = line.a || '';
    L.by.hidden = !line.a;
    L.words.textContent = K.words.value.trim();

    L.stickers.forEach(function (s) { s.remove(); });
    L.stickers = [];
    var need = 0;
    C.stickers.forEach(function (p, i) {
      var st = h('span', 'owc-l-st', L.sheet);
      place(st, p);
      var g = h('span', 'owc-dc', st);
      g.textContent = E.stickerGlyph(p[0]);
      g.style.setProperty('--a', E.stickerAngle(p[0]).toFixed(3) + 'rad');
      L.stickers.push(st);
      need = Math.max(need, p[2] * 100 + 12);
      if (L.live) liveSticker(L, st, i);
      if (L.live && i === C.fresh) {
        var a = E.stickerAngle(p[0]);
        anim(g, [{ transform: 'rotate(' + (a - 0.7) + 'rad) scale(.2)' }, { transform: 'rotate(' + a + 'rad) scale(1)' }],
          { duration: 520, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      }
    });
    if (L.live) C.fresh = -1;
    if (need) L.sheet.style.setProperty('--need', need.toFixed(1) + 'cqw');
    else L.sheet.style.removeProperty('--need');
  }

  function place(st, p) {
    st.style.left = (p[1] * 100 - 9.5).toFixed(2) + 'cqw';
    st.style.top = (p[2] * 100 - 9.5).toFixed(2) + 'cqw';
  }

  /* A sticker on the first step: dragged anywhere on the letter, or peeled
     off with its x. */
  function liveSticker(L, st, i) {
    st.setAttribute('role', 'img');
    st.setAttribute('aria-label', C.stickers[i][0].replace(/_/g, ' '));
    var x = h('button', 'owc-l-x', st);
    x.type = 'button';
    x.setAttribute('aria-label', said('remove'));
    x.innerHTML = '<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg></i>';
    x.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    x.addEventListener('click', function (e) {
      e.stopPropagation();
      C.stickers.splice(i, 1);
      C.fresh = -1;
      paintLetter(L1);
    });
    st.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      e.preventDefault();
      var w = L.wrap.getBoundingClientRect().width;
      var sx = e.clientX, sy = e.clientY, p0 = C.stickers[i].slice();
      try { st.setPointerCapture(e.pointerId); } catch (err) {}
      st.classList.add('drag');
      function move(ev) {
        var p = [p0[0], clamp(p0[1] + (ev.clientX - sx) / w, 0.04, 0.96), clamp(p0[2] + (ev.clientY - sy) / w, 0.04, 1.7)];
        C.stickers[i] = p;
        place(st, p);
      }
      function up() {
        st.removeEventListener('pointermove', move);
        st.removeEventListener('pointerup', up);
        st.removeEventListener('pointercancel', up);
        st.classList.remove('drag');
        paintLetter(L1);
      }
      st.addEventListener('pointermove', move);
      st.addEventListener('pointerup', up);
      st.addEventListener('pointercancel', up);
    });
  }

  function focusQuiet(el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }

  /* The line as it reads: their name written into a {name} line once there
     is one, and the line without it until then. */
  function currentLine() {
    var l = C.line, to = E.validName(K.to.value);
    if (l.p && l.p.indexOf('{name}') !== -1) {
      return { text: to ? E.personalize(l.p, to) : E.namelessLine(l.p), a: l.a };
    }
    return { text: l.t || l.p || '', a: l.a };
  }

  /* ------------------------------------------------------------- step 0 */
  /* Their line: one of the lines on offer, stepped through with Back and
     Next line, or words of their own in its place. */

  function lineFromList() { return C.lines[C.li]; }
  function setLine() {
    C.line = C.ownMode ? { t: K.ownLine.value.replace(/\s+/g, ' ').trim() || said('ownHint'), own: true, empty: !K.ownLine.value.trim() } : lineFromList();
  }
  function paintLineStep() {
    setLine();
    K.lineNav.hidden = C.ownMode;
    K.ownLineBox.hidden = !C.ownMode;
    text(K.ownBtn, said(C.ownMode ? 'useLine' : 'writeOwn'));
    K.next0.disabled = C.ownMode && !K.ownLine.value.trim();
    paintLetter(L0);
    L0.line.classList.toggle('ph', !!C.line.empty);
  }
  function stepLine(d) {
    var n = C.lines.length;
    C.li = (C.li + d + n) % n;
    paintLineStep();
  }

  /* ------------------------------------------------------------- step 1 */

  function paintDress() {
    K.paperDot.style.background = paperNow();
    K.paperBtn.setAttribute('aria-expanded', String(C.tray === 'paper'));
    K.stickerBtn.setAttribute('aria-expanded', String(C.tray === 'stickers'));
    K.paperTray.hidden = C.tray !== 'paper';
    K.stickerTray.hidden = C.tray !== 'stickers';
    if (C.tray === 'paper') paintPaperTray();
  }

  var TEX = [null, 'cotton', 'linen', 'laid', 'handmade'];
  // The strip: its first tenth is the cream, then round the wheel.
  var CREAM = 0.1;
  function paintPaperTray() {
    var paper = paperNow();
    K.txRow.textContent = '';
    TEX.forEach(function (t) {
      var b = h('button', 'owc-tx', K.txRow);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(C.texture === t));
      var sw = h('span', 'owc-sw', b);
      var i = h('i', '', sw);
      i.style.setProperty('--paper', paper);
      if (t) i.style.backgroundImage = 'url("/img/paper/' + t + '.png")';
      h('span', '', b).textContent = said('textures')[t || 'none'];
      b.addEventListener('click', function () {
        C.texture = t;
        paintLetter(L1);
        paintDress();
      });
    });
    var stops = ['#F6EFE2 0%', '#F6EFE2 ' + (CREAM * 100) + '%'];
    for (var k = 0; k <= 12; k++) stops.push(E.paperHex(k * 30) + ' ' + ((CREAM + (1 - CREAM) * k / 12) * 100).toFixed(2) + '%');
    K.stripBar.style.background = 'linear-gradient(90deg,' + stops.join(',') + ')';
    var v = C.hue === null ? CREAM / 2 : CREAM + (1 - CREAM) * C.hue / 360;
    K.stripThumb.style.left = 'calc(' + v + ' * (100% - 30px) - 4px)';
    K.stripThumb.style.background = paper;
    K.strip.setAttribute('aria-valuenow', String(Math.round(v * 100)));
  }

  function stripAt(clientX) {
    var r = K.strip.getBoundingClientRect();
    var v = clamp01((clientX - r.left - 15) / (r.width - 30));
    C.hue = v < CREAM ? null : (v - CREAM) / (1 - CREAM) * 360;
    paintLetter(L1);
    paintDress();
  }

  function stickerTray() {
    K.stk.textContent = '';
    E.STICKER_SHEET.forEach(function (key) {
      var b = h('button', '', K.stk);
      b.type = 'button';
      b.setAttribute('aria-label', key.replace(/_/g, ' '));
      h('span', 'owc-dc', b).textContent = E.stickerGlyph(key);
      b.addEventListener('click', function () {
        C.stickers = E.addSticker(C.stickers, key);
        C.fresh = C.stickers.length - 1;
        paintLetter(L1);
        track('sticker');
      });
    });
  }

  function sizeWords() {
    var ta = K.words;
    ta.style.height = 'auto';
    if (!ta.scrollHeight) return;
    ta.style.height = Math.min(ta.scrollHeight, 5 * 22.1 + 2) + 'px';
  }

  /* ------------------------------------------------------------- step 2 */
  /* The hand of envelopes (letter_kit.dart MomentFan): fanned like playing
     cards on a wide circle, the one in front lifted and full size, swiped
     with a spring, or tapped. The first time through it shows, once each
     visit, that it can be swiped: once dealt, it deals through the next two
     and comes back. Once this browser's visitor has swiped or tapped it,
     never again. */

  var FAN = null;
  function fanOptions() {
    return E.FAN_MOMENTS.map(function (k) { return { moment: k }; }).concat([{ none: true }, { own: true }]);
  }
  function whenLine(key) { return (S.when && S.when[key]) || EN.when[key]; }
  function fanLabel(o) {
    if (o.own) {
      var t = K.own.value.trim();
      return [said('openWhen'), t || said('youWriteIt'), !t];
    }
    if (o.none) return ['', ''];
    var w = whenLine(o.moment).split(' ');
    return [w.slice(0, 2).join(' '), w.slice(2).join(' ')];
  }

  function fanCard(o, i) {
    var c = h('div', 'owc-card');
    var env = h('div', 'owc-env', c);
    h('div', 'owc-e-back', env);
    var flap = h('div', 'owc-e-flap', env);
    h('div', 'owc-e-fo', flap);
    h('div', 'owc-e-pocket', env);
    var lab = h('div', 'owc-lab', env);
    c._a = h('span', 'a', lab);
    c._b = h('span', 'b', lab);
    if (o.own) {
      var pen = h('span', 'owc-pen', env);
      pen.innerHTML = PEN;
    }
    c._o = o;
    c._i = i;
    return c;
  }

  function paintFanLabels() {
    FAN.cards.forEach(function (c) {
      var l = fanLabel(c._o);
      c._a.textContent = l[0];
      c._b.textContent = l[1];
      c._b.classList.toggle('ph', !!l[2]);
      // Shrunk to fit, as the app's FittedBox.
      var n = chars(l[1]);
      c._b.style.setProperty('--bfs', Math.min(9.2, 84 / (0.4 * Math.max(1, n))).toFixed(2) + 'cqw');
      var label = c._o.none ? '' : (l[0] + ' ' + l[1]).trim();
      c.setAttribute('aria-label', label);
    });
  }

  function fanSize() {
    var area = K.fan.parentNode.clientHeight || innerHeight - 140;
    K.fan.style.height = Math.round(Math.min(area * 0.42, 290)) + 'px';
  }

  function fanLayout() {
    var W = K.fan.clientWidth, H = K.fan.clientHeight;
    var ew = Math.min(W * 0.64, 270), eh = ew / 1.36, radius = ew * 2.4, fanY = H * 0.5;
    var dv = FAN.deal, deal = easeOutBack(dv);
    FAN.step = ew * 0.55;
    FAN.cards.forEach(function (c, i) {
      var d = i - FAN.pos, ad = Math.abs(d);
      var f = clamp(1 - ad, 0, 1);
      var th = d * 0.2 * deal;
      var cx = W / 2 + radius * Math.sin(th);
      var cy = fanY + radius * (1 - Math.cos(th)) - f * ew * 0.1 + (1 - dv) * H * 0.3;
      var s = 0.86 + 0.14 * f;
      var op = clamp(3.3 - ad, 0, 1) * clamp(dv * 3, 0, 1);
      c.style.width = ew.toFixed(1) + 'px';
      c.style.transform = 'translate(' + (cx - ew / 2).toFixed(1) + 'px,' + (cy - eh / 2).toFixed(1) + 'px) perspective(1111px) rotateY(' +
        (-d * 0.22 * deal).toFixed(4) + 'rad) rotateZ(' + th.toFixed(4) + 'rad) scale(' + s.toFixed(4) + ')';
      c.style.opacity = op.toFixed(3);
      c.style.zIndex = String(100 - Math.round(ad * 10));
      // Out of the hand altogether, so a far card never makes the step
      // scroll (and the fan with it).
      c.style.display = op <= 0.001 ? 'none' : '';
    });
  }

  function fanChanged() {
    var i = clamp(Math.round(FAN.pos), 0, FAN.cards.length - 1);
    if (i === C.fan) return;
    C.fan = i;
    try { if (!FAN.auto && touched() && navigator.vibrate) navigator.vibrate(5); } catch (e) {}
    if (!fanOpt().own && document.activeElement === K.own) K.own.blur();
    paintSetup();
  }
  function fanOpt() { return fanOptions()[C.fan]; }

  function stopFan() {
    FAN.token++;
    if (FAN.raf) cancelAnimationFrame(FAN.raf);
    FAN.raf = 0;
  }

  /* Settles on [target] on a spring (the app's stiffness 230, damping 25),
     from where it is, at velocity [v] in envelopes a second. */
  function settle(target, v) {
    stopFan();
    FAN.target = target;
    var token = FAN.token, x = FAN.pos, vel = v || 0, last = performance.now();
    if (reduceMotion) { FAN.pos = target; fanLayout(); fanChanged(); return; }
    function frame(now) {
      if (token !== FAN.token) return;
      var dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      for (var k = 0; k < 4; k++) {
        var s = dt / 4, a = -230 * (x - target) - 25 * vel;
        vel += a * s;
        x += vel * s;
      }
      FAN.pos = x;
      var done = Math.abs(x - target) < 0.001 && Math.abs(vel) < 0.01;
      if (done) FAN.pos = target;
      fanLayout();
      fanChanged();
      if (!done) FAN.raf = requestAnimationFrame(frame);
      else FAN.raf = 0;
    }
    FAN.raf = requestAnimationFrame(frame);
  }

  /* Moves to [target] over [ms]: true when it got there, false when
     something else moved it first. */
  function animateTo(target, ms) {
    stopFan();
    var token = FAN.token, from = FAN.pos, start = performance.now();
    return new Promise(function (resolve) {
      function frame(now) {
        if (token !== FAN.token) { resolve(false); return; }
        var t = clamp01((now - start) / ms);
        FAN.pos = from + (target - from) * easeInOutCubic(t);
        fanLayout();
        fanChanged();
        if (t < 1) FAN.raf = requestAnimationFrame(frame);
        else { FAN.raf = 0; resolve(true); }
      }
      FAN.raf = requestAnimationFrame(frame);
    });
  }

  function fanTouched() {
    FAN.auto = false;
    if (!FAN.touched) {
      FAN.touched = true;
      store(FAN_KEY, '1');
    }
  }

  function fanTour() {
    if (reduceMotion || stored(FAN_KEY) === '1') return;
    var visit = FAN.visit, start = C.fan, n = FAN.cards.length;
    function alive() { return FAN.visit === visit && !FAN.touched && C && C.step === 2 && !root.hidden; }
    var p = wait(1100);
    [start + 1, start + 2, start].forEach(function (t) {
      p = p.then(function () {
        if (!alive()) throw 0;
        if (t >= n) return null;
        FAN.auto = true;
        return animateTo(t, 650).then(function (got) {
          if (!got || !alive()) throw 0;
          return t !== start ? wait(450) : null;
        });
      });
    });
    p.catch(function () {}).then(function () { FAN.auto = false; });
  }

  function enterFan() {
    if (!FAN) {
      FAN = { cards: [], pos: 0, deal: 1, token: 0, raf: 0, visit: 0, touched: false, auto: false, step: 150 };
      fanOptions().forEach(function (o, i) {
        var c = fanCard(o, i);
        K.fan.appendChild(c);
        FAN.cards.push(c);
      });
      wireFan();
    }
    FAN.visit++;
    FAN.touched = false;
    stopFan();
    FAN.pos = C.fan;
    paintFanLabels();
    fanSize();
    // Dealt in, as the app does each time the step is shown.
    if (reduceMotion) { FAN.deal = 1; fanLayout(); return; }
    FAN.deal = 0;
    fanLayout();
    var t0 = performance.now(), visit = FAN.visit;
    (function deal(now) {
      if (FAN.visit !== visit) return;
      FAN.deal = clamp01((now - t0) / 900);
      fanLayout();
      if (FAN.deal < 1) requestAnimationFrame(deal);
    })(t0);
    fanTour();
  }

  function wireFan() {
    var ptr = null;
    K.fan.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      stopFan();
      FAN.auto = false;
      ptr = { x: e.clientX, y: e.clientY, pos0: FAN.pos, drag: false, id: e.pointerId, hist: [[performance.now(), e.clientX]],
        card: e.target.closest ? e.target.closest('.owc-card') : null };
    });
    K.fan.addEventListener('pointermove', function (e) {
      if (!ptr || e.pointerId !== ptr.id) return;
      var dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
      if (!ptr.drag) {
        if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
          ptr.drag = true;
          fanTouched();
          try { K.fan.setPointerCapture(ptr.id); } catch (err) {}
        } else if (Math.abs(dy) > 10) { ptr = null; settle(clamp(Math.round(FAN.pos), 0, FAN.cards.length - 1), 0); return; }
        else return;
      }
      e.preventDefault();
      var n = FAN.cards.length;
      FAN.pos = clamp(ptr.pos0 - dx / FAN.step, -0.4, n - 0.6);
      ptr.hist.push([performance.now(), e.clientX]);
      if (ptr.hist.length > 6) ptr.hist.shift();
      fanLayout();
      fanChanged();
    });
    function end(e) {
      if (!ptr || (e && e.pointerId !== ptr.id)) return;
      var p = ptr, n = FAN.cards.length;
      ptr = null;
      if (p.drag) {
        var a = p.hist[0], b = p.hist[p.hist.length - 1];
        var dt = (b[0] - a[0]) / 1000;
        // Too short a sample to tell a fling from a jump: no fling.
        var vx = dt >= 0.02 ? (b[1] - a[1]) / dt : 0;
        var v = clamp(-vx / FAN.step, -20, 20);
        settle(clamp(Math.round(FAN.pos + v * 0.16), 0, n - 1), v);
        track('fan_swiped');
      } else if (e && e.type === 'pointerup' && p.card) {
        fanTouched();
        settle(p.card._i, 0);
      } else settle(clamp(Math.round(FAN.pos), 0, n - 1), 0);
    }
    K.fan.addEventListener('pointerup', end);
    K.fan.addEventListener('pointercancel', end);
    K.fan.addEventListener('lostpointercapture', function (e) { if (ptr && ptr.drag) end(e); });
    window.addEventListener('resize', function () {
      if (!root.hidden && C && C.step === 2) { fanSize(); fanLayout(); }
    });
    // The keyboard: left and right through the hand.
    K.fan.tabIndex = 0;
    K.fan.setAttribute('role', 'listbox');
    K.fan.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      fanTouched();
      // From where it is going, so presses in a row each move one on.
      var from = FAN.raf && FAN.target != null ? FAN.target : C.fan;
      settle(clamp(from + d, 0, FAN.cards.length - 1), 0);
    });
  }

  /* The moment and the lock, as the step shows them. */
  function paintSetup() {
    var own = fanOpt().own;
    // It keeps its place while hidden, so nothing moves when it shows.
    K.ownBox.classList.toggle('is-off', !own);
    K.own.tabIndex = own ? 0 : -1;
    K.next2.disabled = own && !K.own.value.trim();
    var locked = !!C.lockAt;
    K.noLock.setAttribute('aria-pressed', String(!locked));
    K.timeLock.setAttribute('aria-pressed', String(locked));
    if (locked) {
      var u = Math.floor(C.lockAt / 1000);
      fillNames(K.timeLockBody, said('timeLockSet'), { moment: E.lockMoment(u, locale()), zone: E.lockZone(u, locale()) });
    } else text(K.timeLockBody, said('timeLockBody'));
    var opt = K.fan.querySelector('.owc-card[aria-selected="true"]');
    if (opt) opt.removeAttribute('aria-selected');
    if (FAN && FAN.cards[C.fan]) FAN.cards[C.fan].setAttribute('aria-selected', 'true');
  }

  function locale() {
    var nav = String(navigator.language || '');
    return nav.toLowerCase().indexOf('en') === 0 ? nav : 'en-US';
  }

  /* The time picker: starts at the next five minutes (or the time already
     picked), never earlier, and says which time zone it is in. */
  function localValue(ms) {
    var d = new Date(ms);
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function parseLocal(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]).getTime() : null;
  }
  function openPicker() {
    var first = E.nextFive(Date.now());
    var picked = C.lockAt && C.lockAt > first ? C.lockAt : first;
    K.pickIn.min = localValue(first);
    K.pickIn.max = localValue(Date.now() + 5 * 365 * 864e5);
    K.pickIn.value = localValue(picked);
    paintZone();
    K.pickScrim.hidden = false;
    K.pick.hidden = false;
    setTimeout(function () { focusQuiet(K.pickIn); }, 50);
  }
  function paintZone() {
    var ms = parseLocal(K.pickIn.value) || Date.now();
    text(K.pickZone, said('yourZone').replace('{zone}', E.lockZone(Math.floor(ms / 1000), locale())));
  }
  function closePicker() {
    K.pickScrim.hidden = true;
    K.pick.hidden = true;
  }
  function pickerOpen() { return K.pick && !K.pick.hidden; }

  /* ------------------------------------------------------------- step 3 */

  function currentTo() { return K.to.value.trim(); }
  function currentFrom() { return K.from.value.trim(); }
  function sameName(a, b) { return String(a || '').trim().toLocaleLowerCase() === String(b || '').trim().toLocaleLowerCase(); }
  /* A reply keeps the thread's count only while it goes back to the one it
     answers; to someone else it is a new envelope. */
  function threadNo() {
    return O.mode === 'back' && O.replyTo && sameName(currentTo(), O.replyTo) ? (O.thread || 1) + 1 : 1;
  }
  function momentLine() {
    var o = fanOpt();
    if (o.own) { var t = K.own.value.trim(); return t ? said('openWhen') + ' ' + t : ''; }
    return o.moment ? whenLine(o.moment) : '';
  }
  function ready() { return !!(E.validName(currentTo()) && E.validName(currentFrom())); }

  function paintName(el, to) {
    el.classList.toggle('ph', !to);
    if (!to) { text(el, said('theirName')); el.style.setProperty('--nfs', '9cqw'); return; }
    fillNames(el, said('forName'), { to: to });
    var n = chars(said('forName').replace('{to}', '').trim()) + 1 + chars(to);
    el.style.setProperty('--nfs', Math.max(5.5, Math.min(10, 84 / (0.37 * n))).toFixed(2) + 'cqw');
  }
  function paintFrom(el, from) {
    if (!from) { el.hidden = true; return; }
    fillNames(el, said('from'), { from: from });
    var n = chars(said('from').replace('{from}', '').trim()) + 1 + chars(from);
    el.style.setProperty('--ffs', Math.max(4.2, Math.min(6.18, 48 / (0.37 * n))).toFixed(2) + 'cqw');
    el.hidden = false;
  }
  function paintNote(el, note) {
    if (!note) { el.hidden = true; return; }
    text(el, note);
    el.style.setProperty('--mfs', Math.max(3.6, Math.min(6.47, 84 / (0.37 * chars(note)))).toFixed(2) + 'cqw');
    el.hidden = false;
  }

  function paintSeal() {
    if (!C) return;
    var to = E.validName(currentTo()), from = E.validName(currentFrom());
    paintName(K.eFor, to);
    paintFrom(K.eFrom, from);
    if (window.DailiesSeal) window.DailiesSeal.apply(K.mini, currentFrom());
    paintNote(K.eNote, momentLine());
    var n = threadNo();
    K.pm.hidden = n < 2;
    text(K.pmN, said('postmark').replace('{n}', String(n)));
    paintLetter(L3);

    var ok = ready();
    var was = K.mini.classList.contains('ready');
    K.mini.classList.toggle('ready', ok);
    K.hit.disabled = !ok;
    text(K.say, ok ? said('sealHint') : !from && !to ? said('needNames') : said('needName'));
    K.say.classList.toggle('ready', ok);
    if (C.lockAt) {
      var u = Math.floor(C.lockAt / 1000);
      fillNames(K.lockTagText, said('lockedUntil'), { moment: E.lockMoment(u, locale()), zone: E.lockZone(u, locale()) });
    }
    K.lockTag.hidden = !C.lockAt;
    if (ok && !was && !C.sealed) {
      setTimeout(function () {
        if (!C || !K.mini.classList.contains('ready')) return;
        var g = centerOf($('.owc-e-ghost', K.mini));
        sparkles.burst(g.x, g.y, { count: 12, speed: 100, size: 14, life: 0.9 });
      }, 260);
    }
  }

  /* The postage stamp: a white perforated edge round the Dailies face. */
  var STAMP_MARK = 'M0.1722 0.9272L0.0828 0.8609Q0.1192 0.8146 0.1589 0.7285Q0.1987 0.6424 0.2235 0.5381Q0.2483 0.4338 0.2351 0.3344Q0.2119 0.3444 0.1921 0.3493Q0.1722 0.3543 0.1523 0.3543Q0.0894 0.3543 0.0447 0.3079Q0.0000 0.2616 0.0000 0.1921Q0.0000 0.0993 0.0546 0.0497Q0.1093 0.0000 0.1821 0.0000Q0.2980 0.0000 0.3576 0.0877Q0.4172 0.1755 0.4172 0.3013Q0.4172 0.3841 0.3858 0.5033Q0.3543 0.6225 0.2997 0.7368Q0.2450 0.8510 0.1722 0.9272ZM0.7550 0.9272L0.6656 0.8609Q0.7020 0.8146 0.7417 0.7285Q0.7815 0.6424 0.8063 0.5381Q0.8311 0.4338 0.8179 0.3344Q0.7947 0.3444 0.7748 0.3493Q0.7550 0.3543 0.7351 0.3543Q0.6722 0.3543 0.6275 0.3079Q0.5828 0.2616 0.5828 0.1921Q0.5828 0.0993 0.6374 0.0497Q0.6921 0.0000 0.7649 0.0000Q0.8808 0.0000 0.9404 0.0877Q1.0000 0.1755 1.0000 0.3013Q1.0000 0.3841 0.9685 0.5033Q0.9371 0.6225 0.8825 0.7368Q0.8278 0.8510 0.7550 0.9272Z';
  function paintStamp(box) {
    var W = 100, H = 122, R = 4.5, id = 'owcPerf';
    box.textContent = '';
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', focusable: 'false' }, box);
    var mask = svgEl('mask', { id: id }, svgEl('defs', {}, svg));
    svgEl('rect', { width: W, height: H, fill: '#fff' }, mask);
    var nx = Math.round(W / (R * 2.6)), ny = Math.round(H / (R * 2.6)), i;
    for (i = 0; i < nx; i++) {
      var x = ((i + 0.5) * W / nx).toFixed(2);
      svgEl('circle', { cx: x, cy: 0, r: R, fill: '#000' }, mask);
      svgEl('circle', { cx: x, cy: H, r: R, fill: '#000' }, mask);
    }
    for (i = 0; i < ny; i++) {
      var y = ((i + 0.5) * H / ny).toFixed(2);
      svgEl('circle', { cx: 0, cy: y, r: R, fill: '#000' }, mask);
      svgEl('circle', { cx: W, cy: y, r: R, fill: '#000' }, mask);
    }
    svgEl('rect', { width: W, height: H, fill: '#fff', mask: 'url(#' + id + ')' }, svg);
    var ix = 10, iy = 10, iw = W - 20, ih = H - 20;
    svgEl('rect', { x: ix, y: iy, width: iw, height: ih, fill: '#1E2942' }, svg);
    var inset = iw * 0.07, sw = iw * 0.025;
    svgEl('rect', { x: ix + inset, y: iy + inset, width: iw - 2 * inset, height: ih - 2 * inset,
      fill: 'none', stroke: '#C4A062', 'stroke-opacity': 0.85, 'stroke-width': sw }, svg);
    var mw = iw * 0.46, mh = mw * 0.9272;
    svgEl('path', { d: STAMP_MARK, fill: '#C4A062',
      transform: 'translate(' + (ix + (iw - mw) / 2).toFixed(2) + ' ' + (iy + (ih - mh) / 2 - ih * 0.02).toFixed(2) + ') scale(' + mw.toFixed(3) + ')' }, svg);
  }

  /* "Hold to seal" round the lower edge of the wax, never more than about
     two thirds of the way round. */
  function fitHoldText() {
    text(K.holdText, String(said('holdToSeal')).toUpperCase());
    try {
      // The arc is half a circle of radius 60.3: a little in from its ends.
      var most = Math.PI * 60.3 * 0.94;
      var len = K.holdText.getComputedTextLength();
      var t = K.holdText.parentNode;
      t.style.fontSize = '';
      t.style.letterSpacing = '';
      if (len > most) {
        var k = most / len;
        t.style.fontSize = (13 * k).toFixed(2) + 'px';
        t.style.letterSpacing = (2 * k).toFixed(2) + 'px';
      }
    } catch (e) {}
  }

  /* Into the third step: the letter rises out of the envelope with a little
     dust, as the app's intro. */
  function enterSeal() {
    paintSeal();
    fitHoldText();
    if (reduceMotion) return;
    K.mini.classList.add('intro');
    K.mini.style.setProperty('--down', '1');
    void K.mini.offsetWidth;
    K.mini.classList.remove('intro');
    K.mini.style.removeProperty('--down');
    setTimeout(function () {
      var m = K.mini.getBoundingClientRect();
      sparkles.dust(m.left + m.width / 2, m.top + 6, { count: 16, jitter: m.width * 0.32, jitterY: 4, dy: -70, size: 16, life: 1.5 });
    }, 520);
  }

  /* ---------------------------------------------------------------- seal */

  function buildLink() {
    var o = fanOpt();
    var obj = E.letterJson({
      to: currentTo(), from: currentFrom(), line: C.line, n: threadNo(), l: O.lang, b: C.look.b,
      words: K.words.value, paper: C.hue === null ? null : E.paperHex(C.hue), texture: C.texture,
      stickers: C.stickers, moment: o.moment || null, own: o.own ? K.own.value.trim() : null, lockAt: C.lockAt
    });
    if (!obj) return null;
    var link = location.origin + '/sealed/#' + E.encode(obj);
    return { link: link, message: message(obj.to, link), to: obj.to, json: JSON.stringify(obj), short: false, obj: obj };
  }
  function message(to, link) {
    return O.message ? O.message(to, link, !!(C && C.ownMode)) : E.messageFor(to, link, O.lang === 'es' || O.lang === 'es-es' ? O.lang : 'en');
  }

  function holdProgress(p) {
    if (!C || C.sealed) return;
    var m = K.mini;
    m.classList.toggle('holding', p > 0);
    var fold = ease(clamp01((p - 0.3) / 0.7));
    m.style.setProperty('--down', ease(clamp01(p / 0.45)).toFixed(4));
    m.style.setProperty('--fold', fold.toFixed(4));
    m.style.setProperty('--press', p.toFixed(4));
    m.classList.toggle('past', fold > 0.5);
    K.holdArc.style.strokeDashoffset = String(100 - p * 100);
    K.holdText.parentNode.style.opacity = String(1 - clamp01(p * 4));
    if (p > 0.05 && !reduceMotion && Math.random() < 0.3 + 0.4 * p) {
      var g = centerOf($('.owc-e-ghost', m));
      var a = Math.random() * 6.283, r = g.r.width * 0.42;
      sparkles.dust(g.x + Math.cos(a) * r, g.y + Math.sin(a) * r, { count: 1, jitter: 2, dy: -40, size: 10 + 8 * p, life: 0.8 });
    }
  }
  function clearHold() {
    var m = K.mini;
    m.classList.remove('holding', 'past');
    m.style.removeProperty('--down');
    m.style.removeProperty('--fold');
    m.style.removeProperty('--press');
    K.holdArc.style.strokeDashoffset = '100';
    K.holdText.parentNode.style.opacity = '';
  }
  function holdReleased(p) {
    if (!C || C.sealed) return;
    if (p > 0 && p < 1) {
      track('hold_released', { progress: Math.round(p * 100) / 100 });
      K.mini.classList.add('spring');
      setTimeout(function () { K.mini.classList.remove('spring'); }, 450);
    }
    clearHold();
  }

  /* The wax: pressed and held for a second it seals; let go early and the
     paper springs back open. Enter or Space on it seals too. */
  function wireHold() {
    var el = K.hit, raf = 0, start = 0, active = false, pid = null, last = 0;
    function paint(p) { last = p; holdProgress(p); }
    function stop() {
      active = false;
      cancelAnimationFrame(raf);
      // Held long enough though no frame came to say so (a busy or
      // background page): sealed all the same.
      if (performance.now() - start >= SEAL_MS) { last = 0; sealIt('hold'); return; }
      var got = last;
      last = 0;
      holdReleased(got);
    }
    function frame(now) {
      if (!active) return;
      var p = Math.min(1, (now - start) / SEAL_MS);
      paint(p);
      if (p >= 1) {
        active = false;
        try { if (touched() && navigator.vibrate) navigator.vibrate(20); } catch (e) {}
        sealIt('hold');
        return;
      }
      raf = requestAnimationFrame(frame);
    }
    el.addEventListener('pointerdown', function (e) {
      if (el.disabled || (e.button !== undefined && e.button > 0)) return;
      e.preventDefault();
      var ae = document.activeElement;
      if (ae && ae !== el && ae.blur && /INPUT|TEXTAREA/.test(ae.tagName)) ae.blur();
      pid = e.pointerId;
      try { el.setPointerCapture(pid); } catch (err) {}
      active = true;
      start = performance.now();
      raf = requestAnimationFrame(frame);
    });
    function up() { if (active) stop(); }
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('click', function (e) { if (e.detail === 0) sealIt('key'); });
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function sealIt(how) {
    if (!C || C.sealed) return;
    var built = buildLink();
    if (!built) { clearHold(); paintSeal(); return; }
    C.sealed = true;
    C.built = built;
    root.setAttribute('data-sealed', '');
    paintHead();
    track('web_sealed', { how: how === 'hold' ? 'hold' : 'key', open_when: built.obj.w || (built.obj.m ? 'own' : null),
      thread_n: built.obj.n || 1 });

    function setTargets(b) {
      K.waBtn.href = 'https://wa.me/?text=' + encodeURIComponent(b.message);
      K.smsBtn.href = (PLATFORM === 'android' ? 'sms:?body=' : 'sms:&body=') + encodeURIComponent(b.message);
    }
    setTargets(built);
    // The short link replaces the long one as soon as it is stored; until
    // then, and if storing fails, the long one goes.
    var sealedC = C;
    E.shorten(built.json, location.origin).then(function (link) {
      if (C !== sealedC || C.built !== built) return;
      built.link = link;
      built.message = message(built.to, link);
      built.short = true;
      setTargets(built);
    }, function () {});
    K.smsBtn.hidden = !(PLATFORM === 'ios' || PLATFORM === 'android' || /Macintosh/.test(navigator.userAgent));
    K.shareBtn.hidden = !navigator.share;
    K.sentBlock.hidden = true;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();

    var held = how === 'hold';
    var m = K.mini;
    m.classList.toggle('held', held);
    m.classList.remove('is-open', 'holding', 'past');
    m.classList.add('is-sealed');
    clearHold();

    var ms = K.seal;
    setTimeout(function () {
      var mc = centerOf(ms);
      sparkles.burst(mc.x, mc.y, { count: 40, speed: 260, size: 26, life: 1.3 });
      sparkles.burst(mc.x, mc.y, { count: 12, speed: 110, size: 12, life: 0.8, ember: true });
      anim(K.impact, [
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: 'translate(-50%,-50%) scale(3.6)', opacity: 0 }
      ], { duration: 820, easing: 'cubic-bezier(.2,.7,.3,1)' });
      anim(K.sheen, [
        { opacity: 1, transform: 'translateX(-100%)' },
        { opacity: 1, transform: 'translateX(100%)' }
      ], { duration: 900, delay: 280, easing: 'ease-in-out' });
    }, held ? 0 : 640);
    anim(ms, held ? [
      { transform: 'translate(-50%,-50%) scale(1.45)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(.95)', opacity: 1, offset: 0.35 },
      { transform: 'translate(-50%,-50%) scale(1.02)', opacity: 1, offset: 0.7 },
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }
    ] : [
      { transform: 'translate(-50%,-50%) scale(1.9)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(1.9)', opacity: 0, offset: 0.45 },
      { transform: 'translate(-50%,-50%) scale(.9)', opacity: 1, offset: 0.8 },
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }
    ], { duration: held ? 520 : 820, easing: 'cubic-bezier(.3,0,.3,1)' });
    K.step3.scrollTo ? K.step3.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }) : 0;
  }

  function unseal() {
    if (!C) return;
    track('edit');
    C.sealed = false;
    C.built = null;
    root.removeAttribute('data-sealed');
    K.mini.classList.remove('is-sealed', 'held');
    K.mini.classList.add('is-open');
    paintHead();
    paintSeal();
  }

  function markSent(dest) {
    if (C) C.sent = true;
    track('web_sent', { destination: dest, sent_short: !!(C && C.built && C.built.short) });
    var sb = K.sentBlock;
    if (sb.hidden) {
      sb.hidden = false;
      anim(sb, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'ease-out' });
    }
  }

  function legacyCopy(s) {
    var ta = document.createElement('textarea');
    ta.value = s;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
    return ok;
  }

  /* --------------------------------------------------------- the steps */

  var TITLES = ['lineTitle', 'owTitle', 'whenTitle', 'addressTitle'];
  function paintHead() {
    var first = C.step === 0 || C.sealed;
    text(K.title, said(C.sealed ? 'owTitle' : TITLES[C.step]));
    // SVG has no hidden property: the attribute, which the CSS hides.
    $('[data-i="x"]', K.close).toggleAttribute('hidden', !first);
    $('[data-i="back"]', K.close).toggleAttribute('hidden', first);
    K.close.setAttribute('aria-label', first ? said('close') : said('back'));
    $all('.owc-dots i').forEach(function (d, i) {
      d.classList.toggle('on', i <= C.step);
      d.classList.toggle('cur', i === C.step);
    });
  }

  function goStep(n) {
    if (document.activeElement && document.activeElement.blur && root.contains(document.activeElement)) document.activeElement.blur();
    C.step = n;
    C.tray = null;
    root.setAttribute('data-step', String(n));
    paintHead();
    var sc = $('.owc-step[data-p="' + n + '"] .owc-scroll');
    if (sc) sc.scrollTop = 0;
    if (n === 0) paintLineStep();
    if (n === 1) { setLine(); paintLetter(L1); paintDress(); }
    if (n === 2) { requestAnimationFrame(function () { enterFan(); paintSetup(); }); }
    if (n === 3) enterSeal();
  }

  function track(action, extra) {
    if (O && O.track) try { O.track(action, extra || {}); } catch (e) {}
  }

  var PLATFORM = (function () {
    var ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'desktop';
  })();

  /* ---------------------------------------------------------------- wire */

  function wire() {
    K.close.addEventListener('click', function () {
      if (C && C.step > 0 && !C.sealed) { track('back', { step: 'step_' + C.step }); goStep(C.step - 1); }
      else close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || root.hidden) return;
      if (pickerOpen()) closePicker(); else close();
    });

    // 0
    K.prevLine.addEventListener('click', function () { stepLine(-1); });
    K.nextLine.addEventListener('click', function () { stepLine(1); });
    K.ownBtn.addEventListener('click', function () {
      C.ownMode = !C.ownMode;
      paintLineStep();
      if (C.ownMode) focusQuiet(K.ownLine);
      track(C.ownMode ? 'write_own' : 'use_line');
    });
    K.ownLine.addEventListener('input', paintLineStep);
    K.next0.addEventListener('click', function () { track('next', { step: 'line', own: !!C.ownMode }); goStep(1); });

    // 1
    K.words.addEventListener('input', function () { sizeWords(); paintLetter(L1); });
    K.words.addEventListener('focus', function () { if (C && C.tray) { C.tray = null; paintDress(); } });
    K.paperBtn.addEventListener('click', function () {
      C.tray = C.tray === 'paper' ? null : 'paper';
      if (document.activeElement === K.words) K.words.blur();
      paintDress();
    });
    K.stickerBtn.addEventListener('click', function () {
      C.tray = C.tray === 'stickers' ? null : 'stickers';
      if (document.activeElement === K.words) K.words.blur();
      paintDress();
    });
    var stripDown = false;
    K.strip.addEventListener('pointerdown', function (e) {
      stripDown = true;
      try { K.strip.setPointerCapture(e.pointerId); } catch (err) {}
      stripAt(e.clientX);
    });
    K.strip.addEventListener('pointermove', function (e) { if (stripDown) stripAt(e.clientX); });
    K.strip.addEventListener('pointerup', function () { stripDown = false; });
    K.strip.addEventListener('pointercancel', function () { stripDown = false; });
    K.strip.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 15 : e.key === 'ArrowLeft' ? -15 : 0;
      if (!d) return;
      e.preventDefault();
      var hue = C.hue === null ? (d > 0 ? 0 : null) : C.hue + d;
      C.hue = hue === null || hue < 0 ? null : Math.min(360, hue);
      paintLetter(L1);
      paintDress();
    });
    K.next1.addEventListener('click', function () { track('next', { step: 'letter' }); goStep(2); });

    // 2
    K.own.addEventListener('input', function () { paintFanLabels(); paintSetup(); });
    K.own.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); K.own.blur(); } });
    K.noLock.addEventListener('click', function () { C.lockAt = null; paintSetup(); });
    K.timeLock.addEventListener('click', openPicker);
    K.pickScrim.addEventListener('click', closePicker);
    K.pickIn.addEventListener('input', paintZone);
    K.pickIn.addEventListener('change', paintZone);
    K.pickOk.addEventListener('click', function () {
      var first = E.nextFive(Date.now());
      var v = parseLocal(K.pickIn.value);
      // Whole five minutes, as the app's picker, and never before the next.
      if (v) v = Math.floor(v / 300000) * 300000;
      C.lockAt = !v || v < first ? first : v;
      closePicker();
      paintSetup();
      track('time_lock');
    });
    K.next2.addEventListener('click', function () {
      track('next', { step: 'moment', open_when: fanOpt().moment || (fanOpt().own ? 'own' : null) });
      goStep(3);
    });

    // 3
    K.step3 = $('.owc-step[data-p="3"] .owc-scroll');
    K.to.addEventListener('input', paintSeal);
    K.from.addEventListener('input', paintSeal);
    K.to.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault();
      if (!currentFrom()) focusQuiet(K.from); else K.to.blur();
    });
    K.from.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault();
      K.from.blur();
    });
    wireHold();
    K.editBtn.addEventListener('click', unseal);
    K.shareBtn.addEventListener('click', function () {
      if (!C || !C.built || !navigator.share) return;
      navigator.share({ text: C.built.message }).then(function () { markSent('share'); }, function () {});
    });
    K.waBtn.addEventListener('click', function () { markSent('whatsapp'); });
    K.smsBtn.addEventListener('click', function () { markSent('messages'); });
    K.copyBtn.addEventListener('click', function () {
      if (!C || !C.built) return;
      var msg = C.built.message;
      function done() {
        text(K.copyLbl, said('copied'));
        markSent('copy');
        setTimeout(function () { text(K.copyLbl, said('copy')); }, 2200);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg).then(done, function () { if (legacyCopy(msg)) done(); });
      } else if (legacyCopy(msg)) done();
    });
    K.doneBtn.addEventListener('click', close);
    K.getApp.addEventListener('click', function () {
      K.getNote.hidden = false;
      if (O && O.getApp && O.getApp.onClick) O.getApp.onClick();
    });

    L0 = letterShell(K.letter0, false);
    L1 = letterShell(K.letter, true);
    L3 = letterShell(K.miniLetter, false);
    stickerTray();
    paintStamp(K.stamp);
  }

  /* ------------------------------------------------------- open, close */

  function houseLine(lang, exclude) {
    var col = lang === 'es' || lang === 'es-es' ? 2 : 1;
    var lines = E.LINES.filter(function (l) { return l[0] !== exclude; });
    var l = lines[Math.floor(Math.random() * lines.length)];
    return { id: l[0], p: l[col], a: null };
  }

  var lastFocus = null;
  function open(opts) {
    if (!root) build();
    O = opts || {};
    O.lang = O.lang || 'en';
    S = Object.assign({}, E.STRINGS[O.lang === 'es-es' ? 'es-es' : O.lang] || {}, O.S || {});
    var look = O.b ? E.lookFor({ b: O.b }) : { src: E.HOUSE };
    var start = E.FAN_MOMENTS.indexOf(O.moment);
    // The lines on offer: the page's, or the house lines; the one they
    // came with first in the list when it is not already in it.
    var col = O.lang === 'es' || O.lang === 'es-es' ? 2 : 1;
    var list = (O.lines || []).filter(function (l) { return l && (l.p || l.t); });
    if (!list.length) list = E.LINES.map(function (l) { return { id: l[0], p: l[col], a: null }; });
    var given = O.line && !O.line.own && (O.line.p || O.line.t) ? O.line : null;
    var li = 0;
    if (given) {
      li = list.findIndex(function (l) { return (l.id && l.id === given.id) || (l.p || l.t) === (given.p || given.t); });
      if (li === -1) { list = [given].concat(list); li = 0; }
    } else if (!O.line) {
      var hl = houseLine(O.lang, O.exclude);
      li = Math.max(0, list.findIndex(function (l) { return l.id === hl.id; }));
    }
    C = {
      lines: list, li: li, ownMode: !!(O.line && O.line.own),
      line: null,
      look: { src: look.src || E.HOUSE, b: look.src && O.b ? O.b : null },
      hue: null, texture: null, stickers: [], fresh: -1, tray: null, step: 1,
      // Their own moment: the last envelope, the one they write on.
      fan: O.own ? E.FAN_MOMENTS.length + 1 : start === -1 ? 0 : start, lockAt: null, sealed: false, built: null, sent: false, closed: false
    };

    // Words.
    $all('[data-s]').forEach(function (el) { text(el, said(el.getAttribute('data-s'))); });
    K.words.placeholder = said('wordsHint');
    K.words.setAttribute('aria-label', said('wordsHint'));
    K.own.placeholder = said('ownMomentHint');
    K.to.placeholder = said('theirName');
    K.from.placeholder = said('yourName');
    K.hit.setAttribute('aria-label', said('holdToSeal'));
    K.strip.setAttribute('aria-label', said('paper'));
    K.pickIn.setAttribute('aria-label', said('pickTitle'));
    K.pick.setAttribute('aria-label', said('pickTitle'));
    K.fan.setAttribute('aria-label', said('swipeHint'));
    text(K.copyLbl, said('copy'));
    if (O.getApp && O.getApp.href) { K.getApp.href = O.getApp.href; K.getApp.hidden = false; }
    else K.getApp.hidden = true;
    K.getNote.hidden = true;

    K.words.value = O.words ? String(O.words).slice(0, 300) : '';
    K.ownLine.value = O.line && O.line.own ? String(O.line.t || '').slice(0, 200) : '';
    K.ownLine.placeholder = said('ownHint');
    K.ownLine.setAttribute('aria-label', said('ownHint'));
    K.own.value = O.own ? String(O.own).slice(0, 50) : '';
    K.to.value = O.to || '';
    K.from.value = O.from || '';
    K.mini.classList.remove('is-sealed', 'held', 'past', 'holding', 'spring', 'ready');
    K.mini.classList.add('is-open');
    root.removeAttribute('data-sealed');
    closePicker();
    goStep(0);
    sizeWords();
    track('composer_opened', { mode: O.mode === 'back' ? 'back' : 'new' });

    root.hidden = false;
    document.documentElement.classList.add('owc-open');
    lastFocus = document.activeElement;
    sizeWords();
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('on'); }); });
    setTimeout(function () { focusQuiet(K.close); }, reduceMotion ? 0 : 380);
  }

  function close() {
    if (!root || root.hidden) return;
    if (C && !C.closed) {
      C.closed = true;
      track('composer_closed', { step: C.sent ? 'sent' : C.sealed ? 'sealed' : 'step_' + C.step });
    }
    if (FAN) stopFan();
    root.classList.remove('on');
    document.documentElement.classList.remove('owc-open');
    setTimeout(function () {
      root.hidden = true;
      if (O && O.onClose) try { O.onClose(); } catch (e) {}
    }, reduceMotion ? 0 : 300);
    if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }

  window.OpenWhenComposer = {
    open: open,
    close: close,
    isOpen: function () { return !!(root && !root.hidden); }
  };
})();
