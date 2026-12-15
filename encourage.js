/* ============================================================================
   The envelope composer, on /words-of-encouragement/ and its translations

   Like the wallpaper page, the page stands without this file: every line is
   in the HTML under its occasion's heading. This wires up the composer at the
   top (the occasion chips, Back and Next line, "Write your own", the two
   names) and the "Send this one" button beside every line below, which opens
   that line in the composer.

   The preview is the app's envelope (envelope-art.js): the line stands in it
   as a letter and their name is written on the front. One tap on the wax
   (or "Send this one") takes the letter on into the Open When composer
   (play.js openLetter), which seals it to open on /sealed/.

   An opened envelope's "Send one back" arrives here as #to=<name>&from=<name>
   (the names swapped round), fills them in, and clears them from the address.
   "Send it in an envelope" under a quote on a blog post arrives as
   #q=b-<id> (see play.js) and opens the composer on that quote.
   ========================================================================= */
(function () {
  'use strict';

  // A blog line named in the address loads first (play.js, ready()); the
  // rest of this file runs once it is in.
  if (window.DailiesPlay) window.DailiesPlay.ready(start);

  function start() {

  var P = window.DailiesPlay;
  var A = window.DailiesEnvelopeArt;
  var form = document.getElementById('composer');
  var stringsEl = document.getElementById('play-strings');
  if (!P || !A || !form || !stringsEl) return;
  var D = P.data;
  var S = JSON.parse(stringsEl.textContent);
  var lang = form.getAttribute('data-lang') || 'en';
  // This page's lines by occasion: each envelope page (encouragement,
  // friends, love, good morning) has its own set in play-lines.js.
  var pageKey = D.sets[form.getAttribute('data-page')] ? form.getAttribute('data-page') : 'encouragement';
  var G = D.sets[pageKey].groups;

  var state = { occ: Object.keys(G)[0], i: 0, q: form.getAttribute('data-q'), k: +form.getAttribute('data-k') || 0 };
  var PS = P.strings();
  // The envelope takes the place of the plain card the page is written with.
  var stage = form.querySelector('.en-stage');
  // One tap on the wax opens the Open When composer.
  var TAP = PS.tapToWrite || 'Tap to write';
  var TAP_HINT = PS.tapHint || 'Tap the wax to write your letter.';
  var parts = A.build('compose', { holdLabel: TAP });
  var room = P.h('div', 'ea-room');
  room.appendChild(parts.el);
  stage.textContent = '';
  stage.appendChild(room);
  var card = P.h('figure', 'ea-card');
  card.setAttribute('aria-hidden', 'true');
  var cardImg = document.createElement('img');
  cardImg.alt = '';
  card.appendChild(cardImg);
  var cardQ = P.h('blockquote');
  var cardP = P.h('p');
  cardP.setAttribute('dir', 'auto');
  cardQ.appendChild(cardP);
  card.appendChild(cardQ);
  parts.letter.appendChild(card);
  var env = A.composer(parts, {
    holdLabel: TAP,
    onTap: send
  });
  var own = form.querySelector('.pl-own');
  var nav = form.querySelector('.pl-linenav');
  var to = form.querySelector('input[name="to"]');
  var from = form.querySelector('input[name="from"]');
  var hint = form.querySelector('.pl-hint');
  var chips = Array.prototype.slice.call(form.querySelectorAll('.pl-chip'));
  // An Open When letters page: each chip is a moment, written on
  // the envelope's front, and the sender can add words of their own under
  // the line. Both travel in the link (play.js w and x).
  var isWhen = pageKey === 'openwhen';
  var wordsEl = form.querySelector('.ow-words');
  // A link from a blog post can name the moment too (#q=b-<id>&w=<moment>):
  // state.w holds it until the sender picks a chip of their own.
  function moment() {
    if (!isWhen || isOwn()) return '';
    if (state.w) return state.w;
    return G[state.occ] ? state.occ : '';
  }

  function locate(q) {
    for (var o in G) {
      for (var i = 0; i < G[o].length; i++) {
        if (G[o][i][0] === q) { state.occ = o; state.i = i; return; }
      }
    }
  }
  locate(state.q);
  readHash();

  function readHash() {
    var raw = location.hash.slice(1);
    if (!raw || raw.indexOf('=') === -1) return;
    var w = '';
    raw.split('&').forEach(function (kv) {
      var i = kv.indexOf('=');
      if (i < 1) return;
      var v = '';
      try { v = P.clean(decodeURIComponent(kv.slice(i + 1)), P.MAX_NAME); } catch (e) {}
      if (kv.slice(0, i) === 'to') to.value = v;
      if (kv.slice(0, i) === 'from') from.value = v;
      if (kv.slice(0, i) === 'w') w = v;
      if (kv.slice(0, i) === 'q' && P.line(v) && !P.isNamed(v)) {
        // A line from elsewhere on the site: no occasion is picked until
        // the visitor picks one.
        state.q = v;
        state.away = true;
        locate(v);
        P.ev('envelope_picked', { from: P.isBlog(v) ? 'blog' : 'link' });
      }
    });
    if (w && isWhen && PS.when && Object.prototype.hasOwnProperty.call(PS.when, w)) {
      state.w = w;
      if (G[w]) state.occ = w;
    }
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }

  function isOwn() { return state.occ === 'own'; }
  function ownText() { return P.clean(own.value, P.MAX_OWN); }

  function draw() {
    var name = P.clean(to.value, P.MAX_NAME);
    var mine = isOwn();
    own.hidden = !mine;
    nav.hidden = mine;
    card.classList.toggle('is-own', mine);
    cardImg.src = P.bgUrl(state.k);
    cardP.textContent = '';
    var t, a = '';
    if (mine) {
      t = ownText() || S.ownEmpty;
      cardP.textContent = t;
      cardP.classList.toggle('is-placeholder', !ownText());
    } else {
      cardP.classList.remove('is-placeholder');
      t = P.lineText(state.q, lang, name || S.nameph);
      a = P.lineAuthor(state.q, lang);
      if (P.isNamed(state.q) && !name) {
        // The placeholder shows where their name goes until there is one.
        var raw = P.lineText(state.q, lang, '\u0000').split('\u0000');
        cardP.appendChild(document.createTextNode(raw[0]));
        cardP.appendChild(P.h('span', 'en-name', S.nameph));
        cardP.appendChild(document.createTextNode(raw[1] || ''));
      } else cardP.textContent = t;
    }
    card.style.setProperty('--fs', A.textSize(A.chars(t)));
    if (name) A.paintName(parts.name, fillName(name), false);
    else A.paintName(parts.name, PS.forYou, false);
    if (A.paintWhen) A.paintWhen(parts, moment() && PS.when ? PS.when[moment()] : '');
    var cite = cardQ.querySelector('cite');
    if (a) {
      if (!cite) { cite = P.h('cite'); cardQ.appendChild(cite); }
      cite.textContent = a;
    } else if (cite) cite.remove();
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String((state.w ? state.w : !state.away && state.occ) === c.getAttribute('data-occ'))); });
    // Their names are asked for in the composer's last step.
    var ok = mine ? !!ownText() : true;
    env.setReady(ok);
    hint.textContent = ok ? TAP_HINT : '';
    hint.classList.toggle('is-ready', ok);
  }

  // "For Dana", as /e/ will show it.
  function fillName(name) { return PS.forName.split('{to}').join(name); }

  // A new line: the letter drops into the envelope and comes back up with
  // it. Typing (a name, your own words) just redraws.
  function redraw() { env.swap(draw); }

  function set(entry) { state.q = entry[0]; state.k = entry[1]; }

  var counts = 0;
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      state.occ = c.getAttribute('data-occ');
      state.i = 0;
      state.away = false;
      state.w = '';
      if (!isOwn()) set(G[state.occ][0]);
      if (++counts <= 3) P.ev('envelope_picked', { from: isOwn() ? 'own' : 'occasion' });
      redraw();
      if (isOwn()) own.focus();
    });
  });

  Array.prototype.forEach.call(form.querySelectorAll('[data-step]'), function (b) {
    b.addEventListener('click', function () {
      var list = G[state.occ];
      var step = +b.getAttribute('data-step');
      if (state.away) { state.away = false; state.i = step > 0 ? 0 : list.length - 1; }
      else state.i = (state.i + step + list.length) % list.length;
      set(list[state.i]);
      redraw();
    });
  });

  to.addEventListener('input', draw);
  // The wax takes the initial of whoever is sealing it, as they type.
  function pressSeal() { if (window.DailiesSeal) window.DailiesSeal.apply(parts.el, from.value); }
  from.addEventListener('input', pressSeal);
  pressSeal();
  own.addEventListener('input', draw);

  Array.prototype.forEach.call(document.querySelectorAll('.en-send'), function (b) {
    b.hidden = false;
    b.addEventListener('click', function () {
      state.q = b.getAttribute('data-q');
      state.k = +b.getAttribute('data-k');
      state.away = false;
      locate(state.q);
      P.ev('envelope_picked', { from: 'list' });
      draw();
      if (env.state.sealed) env.unseal();
      // Straight into the Open When composer on that line; should it not
      // load, the line waits in the envelope at the top as before.
      P.openLetter(picked()).catch(function () {
        var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
        setTimeout(function () { to.focus({ preventScroll: true }); }, reduce ? 0 : 450);
      });
    });
  });

  // Return in a name field does what a tap on the wax does: it opens the
  // Open When composer. (The form has no submit button.)
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  [to, from].forEach(function (input) {
    input.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault();
      if (!env.state.ready) { own.focus(); return; }
      send();
    });
  });

  /* What the page has picked, for the Open When composer (play.js
     openLetter): the line or their own words, the background, the
     names, and on the Open When page the moment and their words. */
  function picked() {
    var mine = isOwn();
    return {
      line: mine ? { t: ownText(), own: true } : P.letterLine(state.q),
      // The lines of the moment they are on, to step through in the composer.
      lines: (G[state.occ] || G[Object.keys(G)[0]]).map(function (e) { return P.letterLine(e[0]); }).filter(Boolean),
      k: state.k,
      to: P.clean(to.value, P.MAX_NAME), from: P.clean(from.value, P.MAX_NAME),
      moment: moment(), words: wordsEl ? P.words(wordsEl.value) : '',
      mode: mine ? 'own' : P.isBlog(state.q) ? 'blog' : 'page'
    };
  }

  // A tap on the wax: the letter goes on in the Open When composer, where it
  // is dressed, given its moment, addressed and sealed. Should the composer
  // not load, the envelope goes as it always has (an /e/ link).
  function send() {
    var o = picked();
    o.onClose = function () { env.unseal(); };
    P.openLetter(o).catch(function () {
      var e = { to: o.to, f: o.from, l: lang, k: state.k, p: pageKey };
      if (isOwn()) e.t = ownText(); else e.q = state.q;
      if (o.moment) e.w = o.moment;
      if (o.words) e.x = o.words;
      P.ev('envelope_sealed', { mode: o.mode, has_to: !!e.to, has_from: !!e.f });
      P.sent(null, e, isOwn() ? 'own' : 'page', function () { env.unseal(); });
    });
  }

  draw();
  }
})();
