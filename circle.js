/* ============================================================================
   /locket/: somebody records something for a Dailies reader's Voice Locket,
   which was called Circle until 28 December 2026.

   The reader's app stores an invitation (the two names and who this person is
   to the reader, locked) and sends the link,
   /locket/?by=<whatsapp, messages, copy or system>#<id>.<key>. This page opens it, records, locks the recording
   with the same key and stores it for the reader's app to collect. The key is
   in the #fragment, which no browser sends to a server, so the store
   (server/envelope-links/src/circle.js in the app repo) holds a voice it
   cannot hear. Collecting takes a second secret that only the app has, so
   this link records and never plays back what was sent.

   What is locked, as bytes: how long the JSON is (4 bytes, big-endian), the
   JSON, then the sound. The JSON is {v: 1, k: 'm4a' or 'caf', ms, line}, with
   the line they were offered, or '' when they said their own. The app writes
   down what was actually said; the line only helps it with punctuation.

   The words are here in English, and in locket/words/ in the app's other
   languages. The page speaks the reader's language, which the invitation
   carries (l), and the browser's when it has none.
   Nothing on this page is reported but the counts in analytics.js.
   ========================================================================= */
(function () {
  'use strict';

  var SHORTEST = 700, LONGEST = 30000;      // ms, as in the app (Circle)
  var MAX_BYTES = 600 * 1024;               // MAX_RECORDING in the Worker
  var LINK_RE = /^([A-Za-z0-9_-]{10})\.([A-Za-z0-9_-]{22})$/;

  /* Something to start from, for whoever wants it: by what it gives the
     reader, then by who this person is to them. `any` is fine from anybody. The
     same as the app's (CircleCopy.ideas in lib/l10n/circle_copy.dart), and so
     are the other languages' (circle_<xx>.dart there, locket/words/ here). A
     child does not call a parent by name, so those have none. */
  var IDEAS = {
    encouragement: {
      any: [
        '{name}, I believe in you.',
        "Keep going, {name}. You're closer than you think.",
        "{name}, you've got this.",
        "{name}, I'm cheering for you today.",
        "You're doing better than you think, {name}.",
        '{name}, every step you take counts.',
        "{name}, it's a joy to watch you go after what you want.",
        "{name}, whatever you're working on, I'm behind you."
      ],
      partner: ["Whatever today brings, {name}, we're in it together."],
      parent: ["I'm so proud of you, {name}. Keep going."],
      child: ["You always cheer for me. Today I'm cheering for you."],
      sibling: ["{name}, I've been on your side since day one, and I still am."],
      friend: ["{name}, I'm in your corner, always."],
      family: ['{name}, the whole family is behind you.']
    },
    confidence: {
      any: [
        "{name}, I've seen what you can do. Go do it.",
        "{name}, you're ready for this.",
        '{name}, I never doubted you for a second.',
        '{name}, trust yourself. I do.',
        'You know more than you give yourself credit for, {name}.',
        '{name}, walk in like you belong there, because you do.',
        "{name}, you've done big things before, and you did them well.",
        '{name}, if anyone can do it, you can.'
      ],
      partner: ['{name}, nobody I know is braver than you.'],
      parent: ["{name}, I've watched you become someone remarkable."],
      child: ["You taught me to be brave. You're the bravest person I know."],
      sibling: ["{name}, I've looked up to you for longer than I've admitted."],
      friend: ["{name}, I'd bet on you every single time."],
      family: ["{name}, you've always had it in you. We all see it."]
    },
    push: {
      any: [
        '{name}, today is a good day to start.',
        "Go on, {name}. One step and you're moving.",
        '{name}, go show them.',
        '{name}, this is your moment. Take it.',
        'Ready, {name}? Three, two, one, go.',
        '{name}, start small, but start now.',
        '{name}, the first step is the one that counts. Take it today.',
        "{name}, I can't wait to hear how it goes."
      ],
      partner: ["Go get it, {name}. I can't wait to celebrate with you."],
      parent: ['Off you go, {name}. You were made for this.'],
      child: ["You always tell me to try. Now it's your turn!"],
      sibling: ['Up you get, {name}. I want to brag about you later.'],
      friend: ['Come on, {name}. Go do it, then call me and tell me everything.'],
      family: ['Go for it, {name}. You have a whole family cheering.']
    },
    calm: {
      any: [
        "Take a slow breath, {name}. You're doing great.",
        "{name}, there's no rush. One thing at a time.",
        "You've got time, {name}. All the time you need.",
        '{name}, drop your shoulders and breathe with me.',
        'Let today be simple, {name}.',
        "{name}, you're exactly where you need to be.",
        '{name}, sit back for a minute. The world can wait.',
        "One breath in, one breath out, {name}. That's all for now."
      ],
      partner: ["Take a breath, {name}. I'm right here."],
      parent: ["Slow down a moment, {name}. You're doing beautifully."],
      child: ['Take a big breath with me. In, and out.'],
      sibling: ['Easy, {name}. We always figure it out.'],
      friend: ["Breathe, {name}. I'm only a phone call away."],
      family: ["{name}, take a breath. We're all right here."]
    },
    comfort: {
      any: [
        "{name}, I'm thinking of you.",
        '{name}, you mean more to people than you know.',
        "{name}, I'm so glad you're here.",
        '{name}, call me any time. I mean it.',
        '{name}, this is me giving you a hug from here.',
        "{name}, you're one of the good ones.",
        '{name}, I hope you feel how much you matter.',
        "{name}, I'm right beside you."
      ],
      partner: ["{name}, here's a hug until I see you."],
      parent: ['{name}, you always have a home with me.'],
      child: ["I'm sending you the biggest hug."],
      sibling: ["{name}, wherever you are, you've got me."],
      friend: ["{name}, I'm here for you, day or night."],
      family: ["{name}, there's always a seat for you at our table."]
    },
    love: {
      partner: [
        'I love you, {name}. Every single day.',
        "{name}, you're my favorite person.",
        "You're the best part of my day, {name}.",
        "{name}, I'd choose you again today.",
        '{name}, home is wherever you are.',
        '{name}, I fall for you a little more every day.',
        "I love the life we're making, {name}.",
        '{name}, I love you just the way you are.'
      ],
      parent: [
        'I love you, {name}. Always have, always will.',
        "{name}, being your parent is the best thing I've ever done.",
        'I love you exactly as you are, {name}.',
        '{name}, I love you to the moon and back.',
        '{name}, you make me so proud, every single day.',
        '{name}, my heart is full because of you.',
        "{name}, you'll always be my baby, however tall you get.",
        "I love the person you've become, {name}."
      ],
      child: [
        'I love you so much.',
        "I'm so lucky you're mine.",
        "You're my favorite person in the whole world.",
        'I love you to the moon and back.',
        'Thank you for everything you do for me.',
        'You give the best hugs in the world.',
        'I love spending time with you.',
        "My heart is happy when I'm with you."
      ],
      sibling: [
        'I love you, {name}. I should say it more often.',
        "{name}, I'm so glad I got you.",
        "Of everyone I could have grown up with, {name}, I'd pick you.",
        '{name}, life is better with you as my teammate.',
        "I love that we'll always have each other, {name}.",
        "{name}, you'll always be my favorite.",
        '{name}, nobody knows me like you do, and I love that.',
        "{name}, you were my first friend, and you're still the best one."
      ],
      family: [
        'We love you, {name}.',
        "{name}, I'm so proud you're family.",
        "{name}, you're one of the best parts of this family.",
        "{name}, you're loved by every one of us.",
        "{name}, this family is better because you're in it.",
        "{name}, there's so much love here for you.",
        "{name}, we're so lucky you're ours.",
        "{name}, I love you, and I'm glad I get to say it."
      ]
    },
    smile: {
      any: [
        '{name}, you make the people around you better.',
        '{name}, the room gets brighter when you walk in.',
        'I hope something lovely finds you today, {name}.',
        '{name}, your laugh is one of my favorite sounds.',
        '{name}, this is your sign to do something fun today.',
        "{name}, I'd pick you for my team every time.",
        '{name}, thanks for being exactly who you are.',
        "{name}, somebody is smiling because of you right now. It's me."
      ],
      partner: ["{name}, I'm smiling just thinking about you."],
      parent: ["{name}, you've made me smile since the day I met you."],
      child: ['You make me laugh more than anyone.'],
      sibling: ['{name}, nobody makes me laugh like you do.'],
      friend: ['{name}, life is a lot more fun with you in it.'],
      family: ['{name}, every family get-together is better with you there.']
    },
    memory: {
      any: [
        '{name}, I still smile when I think about the time we...',
        '{name}, one of my favorite moments with you was...',
        "{name}, I'll never forget the day we...",
        "{name}, do you remember that time we couldn't stop laughing?",
        "{name}, a day with you I'd happily live again is...",
        '{name}, I knew you were special when you...',
        '{name}, the story I always tell about us is...',
        '{name}, thank you for the time you...'
      ],
      partner: ['{name}, I still think about the day we met.'],
      parent: ['{name}, when you were little, you used to...'],
      child: ['My favorite thing we do together is...'],
      sibling: ['{name}, remember when we were kids and...'],
      friend: ['{name}, remember the time we...'],
      family: ['{name}, one of my favorite family days with you was...']
    }
  };
  var RELATIONS = ['partner', 'parent', 'child', 'sibling', 'friend', 'family', 'other'];
  var CLOSE = ['partner', 'parent', 'child', 'sibling', 'family'];

  /* What was asked for, as this person reads it. Only in invitations from 27
     and 28 December 2026, when the app had that question and was in English
     here: no other language says it. */
  var WANTED = {
    encouragement: 'some encouragement',
    confidence: 'a boost of confidence',
    push: 'a push',
    calm: 'a moment of calm',
    comfort: 'a hug',
    love: 'a little love',
    smile: 'a smile',
    memory: 'a favorite memory of you two'
  };
  var IDEAS_SHOWN = 4;
  var APP_LINK = 'https://mydailies.app/locket/open/';

  /* {r} is the reader who asked, {n} the person recording. */
  var S = {
    readHead: 'Hi {n}. {r} would love to hear your voice.',
    askedSub: '{r} is hoping for {w}. Say it in your own words. A few seconds is plenty.',
    ownSub: 'Record something short, in your own words. It goes in {r}\u2019s Voice Locket, to play whenever {r} needs to hear your voice.',
    readSub: 'Read this out loud, or use it as a start.',
    own: 'Use my own words',
    ideas: 'Need an idea?',
    moreIdeas: 'More ideas',
    tap: 'Tap to record',
    tapDone: 'Tap when you are done',
    record: 'Record',
    stopRec: 'Stop recording',
    promise: 'Only {r} can hear it.',
    short: 'That was very short. Try once more.',
    failed: 'That did not record. Try once more.',
    silent: 'Nothing could be heard. Check that your microphone is on, then try once more.',
    denied: 'Your browser needs the microphone to record. Allow it for this page in your browser settings, then tap record again.',
    noMic: 'No microphone was found. Try opening this link on your phone.',
    reviewHead: 'Have a listen',
    reviewSub: 'Happy with it? Send it to {r}.',
    play: 'Play',
    stop: 'Stop',
    send: 'Send to {r}',
    sending: 'Sending',
    again: 'Record again',
    sendFailed: 'That did not send. Your recording is still here, so check your connection and try again.',
    sendLater: 'That could not be sent right now. Your recording is still here, so keep this page open and try again a little later.',
    sentHead: 'Thank you, {n}.',
    sentSub: 'Your voice is in {r}\u2019s Voice Locket now. Let them know it is there.',
    tell: 'Tell {r}',
    tellWhatsapp: 'Tell {r} on WhatsApp',
    tellMessages: 'Text {r}',
    tellCopy: 'Copy a message for {r}',
    otherWay: 'Send it another way',
    tellText: '{r}, I just recorded something for your Voice Locket. Play it whenever you need to hear me:',
    copied: 'Copied',
    more: 'Record another one',
    getApp: 'Get Dailies',
    goneHead: 'This link no longer works',
    goneSub: 'Ask the person who sent it for a new one.',
    fullHead: 'Your recordings are with {r}',
    fullSub: 'This link has taken all it can. Ask {r} for a new one to send more.',
    offHead: 'This did not load',
    offSub: 'Check your connection and try again.',
    retry: 'Try again',
    cantHead: 'This browser cannot record',
    cantSub: 'Open the link in Safari or Chrome to record for {r}.',
    copyLink: 'Copy link',
    title: '{r} would love to hear your voice',
    privacy: 'Privacy',
    cookies: 'Cookies',
    loading: 'Loading'
  };

  /* The languages of locket/words/, and what <html lang> calls them. */
  var LANGS = { en: 'en', es: 'es-MX', 'es-es': 'es-ES', pt: 'pt-BR', fr: 'fr-FR', it: 'it', de: 'de-DE', nl: 'nl', sv: 'sv', no: 'nb', pl: 'pl',
    'zh-hans': 'zh-Hans', 'zh-hant': 'zh-Hant-TW', ja: 'ja', ko: 'ko', ar: 'ar' };
  var LANG = 'en';
  function known(l) { return typeof l === 'string' && Object.prototype.hasOwnProperty.call(LANGS, l); }

  /* The browser's language, as the app reads a phone's. */
  function readerLang(tag) {
    var t = String(tag || '').toLowerCase(), l = t.split('-')[0];
    if (l === 'zh') return /hant|-(tw|hk|mo)\b/.test(t) ? 'zh-hant' : 'zh-hans';
    if (l === 'nb' || l === 'nn') return 'no';
    if (t.indexOf('es-es') === 0) return 'es-es';
    return known(l) ? l : 'en';
  }
  /* The one the page speaks: the reader's who asked, else the browser's. Two
     people with Spanish get the Spanish of the one who is here. */
  function pageLang(sent, reader) {
    if (!known(sent)) return reader;
    return /^es/.test(sent) && /^es/.test(reader) ? reader : sent;
  }

  /* ------------------------------------------------------------- pure */

  function fill(text, names) {
    return text.replace(/\{([rnw])\}/g, function (_, k) { return names[k]; });
  }
  /* A line with the reader's name, or with the name and its commas taken out. */
  function line(template, reader) {
    if (reader) return template.split('{name}').join(reader);
    return nameless(template).replace(/\p{L}/u, function (c) { return c.toUpperCase(); });
  }
  function nameless(template) { return template.replace(/^\{name\}[,，、،]\s*/, '').replace(/[,，、،]\s*\{name\}/, ''); }
  function needsOf(rel) {
    return Object.keys(IDEAS).filter(function (n) { return n !== 'love' || CLOSE.indexOf(rel) !== -1; });
  }
  /* What this person is offered to say, closest first: written for the two of
     them, then fine from anybody. As ideasFor in the app: a Korean child only
     gets their own, since the rest speak as one speaks to a friend, and a line
     that says the name in the middle needs a name. */
  function ideasFor(rel, need, reader) {
    var out = [], wanted = need.length ? need : needsOf(rel), child = rel === 'child';
    if (child) reader = '';
    (child && LANG === 'ko' ? [rel] : [rel, 'any']).forEach(function (who) {
      var lists = wanted.map(function (n) { return IDEAS[n][who] || []; });
      for (var i = 0; lists.some(function (l) { return i < l.length; }); i++) {
        lists.forEach(function (l) { if (i < l.length && (reader || nameless(l[i]).indexOf('{name}') === -1)) out.push(line(l[i], reader)); });
      }
    });
    return out;
  }
  function wanted(need) { return need.map(function (n) { return WANTED[n]; }).join(' and '); }

  function fromB64(s) {
    var bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function openBox(box, key) {
    var b = fromB64(box);
    return crypto.subtle.importKey('raw', fromB64(key), 'AES-GCM', false, ['decrypt'])
      .then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12)); })
      .then(function (plain) { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(plain)); });
  }

  /* A name as the app sends it: a short single line, or null. */
  function name(raw) {
    if (typeof raw !== 'string') return null;
    var s = raw.replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim();
    return s && Array.from(s).length <= 40 ? s : null;
  }
  /* What was asked for is a list, of one thing or two. Most invitations have
     none (see WANTED), the first ones have no relationship either, and
     anything this page does not know is as good as not said. */
  function validInvite(o) {
    var r = o && o.v === 1 && name(o.from), n = r && name(o.to);
    if (!n) return null;
    var rel = RELATIONS.indexOf(o.rel) !== -1 ? o.rel : 'other', can = needsOf(rel);
    var need = (Array.isArray(o.need) ? o.need : []).filter(function (x, i, all) {
      return can.indexOf(x) !== -1 && all.indexOf(x) === i;
    }).slice(0, 2);
    return { r: r, n: n, rel: rel, need: need, w: wanted(need), l: known(o.l) ? o.l : '' };
  }

  /* The way back: the one the invitation came by. No number is known, so
     WhatsApp and Messages open with the words written and the person to pick.
     A computer has no Messages to count on. */
  function wayBack(by, platform) {
    if (by === 'whatsapp') return 'whatsapp';
    if (by === 'messages') return platform === 'other' ? 'copy' : 'messages';
    if (by === 'copy' || platform === 'other') return 'copy';
    return 'share';
  }
  function wayUrl(way, text, platform) {
    if (way === 'whatsapp') return 'https://wa.me/?text=' + encodeURIComponent(text);
    if (way === 'messages') return 'sms:' + (platform === 'android' ? '?' : '&') + 'body=' + encodeURIComponent(text);
    return null;
  }

  /* The length, the JSON and the sound, as one run of bytes. */
  function pack(meta, sound) {
    var json = new TextEncoder().encode(JSON.stringify(meta));
    var out = new Uint8Array(4 + json.length + sound.length);
    new DataView(out.buffer).setUint32(0, json.length);
    out.set(json, 4);
    out.set(sound, 4 + json.length);
    return out;
  }
  /* A 12-byte nonce, then ciphertext and tag. */
  function lock(plain, key, nonce) {
    var iv = nonce || crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.importKey('raw', fromB64(key), 'AES-GCM', false, ['encrypt'])
      .then(function (k) { return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, plain); })
      .then(function (ct) {
        var out = new Uint8Array(12 + ct.byteLength);
        out.set(iv);
        out.set(new Uint8Array(ct), 12);
        return out;
      });
  }
  function clock(ms) {
    var s = Math.floor(ms / 1000);
    return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
  }

  /* The page in one language, when its words are here. A file that does not
     come leaves the page as it is: in English. Answers what it speaks. */
  var ENGLISH = { s: S, ideas: IDEAS }, words = { en: ENGLISH };
  function speak(l) {
    function use() {
      LANG = words[l] ? l : 'en';
      S = {};
      Object.keys(ENGLISH.s).forEach(function (k) { S[k] = words[LANG].s[k] || ENGLISH.s[k]; });
      IDEAS = words[LANG].ideas;
      document.documentElement.lang = LANGS[LANG];
      document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
      document.querySelectorAll('[data-s]').forEach(function (el) { el.textContent = S[el.getAttribute('data-s')]; });
      return LANG;
    }
    if (words[l] || !known(l)) return Promise.resolve(use());
    return new Promise(function (done) {
      var el = document.createElement('script'), t = setTimeout(done, 8000);
      el.onload = function () { if (window.DailiesCircleWords) words[l] = window.DailiesCircleWords; window.DailiesCircleWords = null; clearTimeout(t); done(); };
      el.onerror = function () { clearTimeout(t); done(); };
      el.src = '/locket/words/' + l + '.js';
      document.head.appendChild(el);
    }).then(use);
  }

  window.DailiesCircle = { speak: speak, words: function () { return { s: S, ideas: IDEAS }; }, langs: Object.keys(LANGS), readerLang: readerLang, pageLang: pageLang, fill: fill, ideasFor: ideasFor, needsOf: needsOf, wayBack: wayBack, wayUrl: wayUrl, openBox: openBox, name: name, validInvite: validInvite, pack: pack, lock: lock, clock: clock };

  var stage = document.getElementById('stage');
  if (!stage) return;                       // test.html: the functions only

  /* ------------------------------------------------------------- page */

  function $(id) { return document.getElementById(id); }
  function report(kind, props) {
    if (window.dailiesAnalytics && window.dailiesAnalytics.circle) window.dailiesAnalytics.circle(kind, props);
  }

  /* On this machine only, ?keys=http://localhost:8787 points the page at a
     local copy of the Worker, as on /sealed/. */
  var WORKER = (function () {
    var live = 'https://envelope-links.hi-569.workers.dev';
    if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return live;
    var k = new URLSearchParams(location.search).get('keys');
    return k && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(k) ? k : live;
  })();

  var PLATFORM = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 'ios'
    : /Android/i.test(navigator.userAgent) ? 'android' : 'other';
  var BY = new URLSearchParams(location.search).get('by');

  var names = { r: 'them', n: '', rel: 'other', need: [], w: '' };
  var id, key, format;
  var ideas = [], at = 0, idea = '';        // the idea they go with, '' for their own words
  var take = null;                          // {ms, blob, line, kind, bytes}, not sent yet
  var sentCount = 0, left = 0;

  // Said before consent.js loads, which asks in the language of the page.
  var HERE = readerLang(navigator.language);
  document.documentElement.lang = LANGS[HERE];

  function show(which) {
    $('loading').hidden = true;
    ['read', 'review', 'sent', 'stop'].forEach(function (s) { $(s).hidden = s !== which; });
    window.scrollTo(0, 0);
    var head = $(which + 'Head');
    if (head) head.focus({ preventScroll: true });
  }
  function stopPage(head, sub, button, act) {
    $('stopHead').textContent = fill(head, names);
    $('stopSub').textContent = fill(sub, names);
    $('stopBtn').hidden = !button;
    if (button) { $('stopBtn').textContent = button; $('stopBtn').onclick = act; }
    show('stop');
  }
  function problem(el, text) { el.textContent = text || ''; el.hidden = !text; }

  function request(path, options, ms) {
    var ctl = new AbortController();
    var t = setTimeout(function () { ctl.abort(); }, ms);
    options = options || {};
    options.signal = ctl.signal;
    options.cache = 'no-store';
    options.referrerPolicy = 'no-referrer';
    return fetch(WORKER + '/v1/circle/invites/' + id + path, options).then(
      function (r) { clearTimeout(t); return r; },
      function (e) { clearTimeout(t); throw e; });
  }

  function load() {
    var m = LINK_RE.exec(location.hash.slice(1));
    if (!m || !window.crypto || !crypto.subtle) {
      return speak(HERE).then(function () {
        report('invalid', { reason: m ? 'crypto' : 'link' });
        stopPage(S.goneHead, S.goneSub);
      });
    }
    id = m[1]; key = m[2];
    request('', null, 12000).then(function (r) {
      if (r.status === 404) throw 'missing';
      if (!r.ok) throw 'fetch';
      return r.json();
    }, function () { throw 'fetch'; }).then(function (j) {
      return openBox(j.box, key).then(validInvite, function () { throw 'decrypt'; }).then(function (invite) {
        if (!invite) throw 'field';
        return speak(pageLang(invite.l, HERE)).then(function () { return invite; });
      }).then(function (invite) {
        names = invite;
        left = j.left;
        ideas = ideasFor(names.rel, names.need, names.r);
        document.title = fill(S.title, names);
        format = window.MediaRecorder && MediaRecorder.isTypeSupported && navigator.mediaDevices && navigator.mediaDevices.getUserMedia
          ? CircleAudio.pick(function (t) { return MediaRecorder.isTypeSupported(t); }) : null;
        if (left < 1) return stopPage(S.fullHead, S.fullSub);
        report('viewed', { can_record: !!format });
        if (!format) return stopPage(S.cantHead, S.cantSub, S.copyLink, function () { copy(location.href, $('stopBtn')); });
        drawRead();
        show('read');
      });
    }).catch(function (reason) {
      reason = typeof reason === 'string' ? reason : 'page';
      report('invalid', { reason: reason });
      return speak(HERE).then(function () { return reason; });
    }).then(function (reason) {
      if (!reason) return;
      if (reason === 'fetch') stopPage(S.offHead, S.offSub, S.retry, function () { $('stop').hidden = true; $('loading').hidden = false; load(); });
      // Something of the page's own did not arrive. The link is fine.
      else if (reason === 'page') stopPage(S.offHead, S.offSub, S.retry, function () { location.reload(); });
      else stopPage(S.goneHead, S.goneSub);
    });
  }

  function drawRead() {
    $('readHead').textContent = fill(S.readHead, names);
    $('readSub').textContent = fill(idea ? S.readSub : names.need.length && LANG === 'en' ? S.askedSub : S.ownSub, names);
    $('promise').textContent = fill(S.promise, names);
    $('line').textContent = idea;
    $('picked').hidden = !idea;
    $('ideas').hidden = !!idea;
    drawIdeas();
    drawMic(false);
  }
  function drawIdeas() {
    var list = $('ideaList');
    list.textContent = '';
    ideas.slice(0, IDEAS_SHOWN).forEach(function (_, i) {
      var text = ideas[(at + i) % ideas.length], li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button';
      b.className = 'idea';
      b.dir = 'auto';
      b.textContent = text;
      b.onclick = function () { idea = text; drawRead(); window.scrollTo(0, 0); $('mic').focus({ preventScroll: true }); };
      li.appendChild(b);
      list.appendChild(li);
    });
  }
  function drawMic(on) {
    $('read').classList.toggle('recording', on);
    $('mic').setAttribute('aria-label', on ? S.stopRec : S.record);
    $('hint').textContent = on ? S.tapDone + '  0:00' : S.tap;
    $('halo').style.transform = '';
  }

  // Out of sight until somebody asks for them.
  $('askIdeas').onclick = function () {
    var open = $('ideaBox').hidden;
    $('ideaBox').hidden = !open;
    $('askIdeas').setAttribute('aria-expanded', open);
    if (open) $('ideaBox').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  $('moreIdeas').onclick = function () { at = (at + IDEAS_SHOWN) % ideas.length; drawIdeas(); };
  $('own').onclick = function () { idea = ''; drawRead(); };

  /* -------------------------------------------------------- recording */

  var rec = null;                           // the take being made
  var starting = false;

  $('mic').onclick = function () { rec ? finish() : start(); };

  function start() {
    if (starting) return;
    starting = true;
    problem($('problem'), null);
    // Made inside the tap, or iOS leaves it asleep. It only draws the level.
    var Ctx = window.AudioContext || window.webkitAudioContext, ctx = null;
    try { ctx = new Ctx(); if (ctx.resume) ctx.resume(); } catch (e) {}
    navigator.mediaDevices.getUserMedia({
      // One voice. Echo is off because nothing plays meanwhile, and taking it
      // out thins the voice.
      audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true }
    }).then(function (stream) {
      var r = new MediaRecorder(stream, { mimeType: format.mime, audioBitsPerSecond: format.bits });
      var mine = { r: r, stream: stream, ctx: ctx, chunks: [], ended: false };
      r.ondataavailable = function (e) { if (e.data && e.data.size) mine.chunks.push(e.data); };
      r.onstop = function () { made(mine); };
      r.onerror = function () { finish(); };
      r.onstart = function () { mine.from = performance.now(); };
      // The microphone taken away: a call came in, or it was unplugged.
      stream.getAudioTracks()[0].onended = function () { finish(); };
      r.start();
      mine.from = performance.now();
      rec = mine;
      starting = false;
      drawMic(true);
      watch(mine);
    }).catch(function (e) {
      starting = false;
      if (ctx) ctx.close();
      var why = e && e.name;
      var denied = why === 'NotAllowedError' || why === 'SecurityError';
      problem($('problem'), denied ? S.denied : why === 'NotFoundError' ? S.noMic : S.failed);
      report('failed', { step: 'record', reason: denied ? 'denied' : why === 'NotFoundError' ? 'no_mic' : 'other' });
    });
  }

  /* The ring that moves with the voice, the time, and the end of it. */
  function watch(mine) {
    var level = null, data;
    try {
      level = mine.ctx.createAnalyser();
      level.fftSize = 1024;
      data = new Uint8Array(level.fftSize);
      mine.ctx.createMediaStreamSource(mine.stream).connect(level);
    } catch (e) { level = null; }
    mine.timer = setInterval(function () {
      var ms = performance.now() - mine.from;
      if (ms >= LONGEST) return finish();
      $('hint').textContent = S.tapDone + '  ' + clock(ms);
      if (!level) return;
      level.getByteTimeDomainData(data);
      var sum = 0;
      for (var i = 0; i < data.length; i++) sum += (data[i] - 128) * (data[i] - 128);
      var loud = Math.min(1, Math.sqrt(sum / data.length) / 26);
      $('halo').style.transform = 'scale(' + (0.92 + 0.4 * loud).toFixed(3) + ')';
    }, 90);
  }

  function finish() {
    var mine = rec;
    if (!mine || mine.ended) return;
    mine.ended = true;
    mine.ms = Math.min(LONGEST, Math.round(performance.now() - mine.from));
    clearInterval(mine.timer);
    if (mine.r.state === 'inactive') made(mine); else mine.r.stop();
  }

  function made(mine) {
    if (rec !== mine) return;
    if (!mine.ended) { mine.ended = true; mine.ms = Math.round(performance.now() - mine.from); clearInterval(mine.timer); }
    rec = null;
    mine.stream.getTracks().forEach(function (t) { t.onended = null; t.stop(); });   // the browser's red dot goes with it
    if (mine.ctx) mine.ctx.close();
    drawMic(false);
    if (mine.ms < SHORTEST) return problem($('problem'), S.short);
    var blob = new Blob(mine.chunks, { type: mine.r.mimeType || format.mime });
    blob.arrayBuffer().then(function (buf) {
      var done = CircleAudio.finish(new Uint8Array(buf), blob.type || format.mime);
      if (CircleAudio.silent(done, mine.ms)) throw new Error('silent');
      if (done.bytes.length > MAX_BYTES - 2048) throw new Error('size');
      take = { ms: mine.ms, blob: blob, line: idea, kind: done.kind, bytes: done.bytes };
      report('recorded', { seconds: Math.round(mine.ms / 1000), kind: done.kind, kb: Math.round(done.bytes.length / 1024), own: !idea });
      drawReview();
      show('review');
    }).catch(function (e) {
      take = null;
      var why = e && (e.message === 'size' || e.message === 'silent') ? e.message : 'format';
      problem($('problem'), why === 'silent' ? S.silent : S.failed);
      report('failed', { step: 'record', reason: why });
    });
  }

  // Away from the page the microphone may go silent, so the take ends here
  // and is kept to listen to.
  document.addEventListener('visibilitychange', function () { if (document.hidden && rec) finish(); });
  window.addEventListener('beforeunload', function (e) { if (take || rec) { e.preventDefault(); e.returnValue = ''; } });

  /* ----------------------------------------------------------- review */

  var player = null, playUrl = null, raf = 0;

  function drawReview() {
    quiet();
    $('reviewSub').textContent = fill(S.reviewSub, names);
    $('sendLabel').textContent = fill(S.send, names);
    $('secs').textContent = clock(Math.max(1000, take.ms));
    problem($('sendProblem'), null);
  }
  function quiet() {
    if (player) { player.onended = player.onerror = null; player.pause(); player = null; }
    if (playUrl) { URL.revokeObjectURL(playUrl); playUrl = null; }
    cancelAnimationFrame(raf);
    $('take').classList.remove('playing');
    $('play').setAttribute('aria-label', S.play);
    $('fill').style.transform = 'scaleX(0)';
  }
  $('play').onclick = function () {
    if (player) return quiet();
    playUrl = URL.createObjectURL(take.blob);
    player = new Audio(playUrl);
    player.onended = player.onerror = quiet;
    $('take').classList.add('playing');
    $('play').setAttribute('aria-label', S.stop);
    var p = player.play();
    if (p) p.catch(quiet);
    var ms = take.ms;
    (function draw() {
      if (!player) return;
      $('fill').style.transform = 'scaleX(' + Math.min(1, player.currentTime * 1000 / ms) + ')';
      raf = requestAnimationFrame(draw);
    })();
  };
  $('again').onclick = function () { quiet(); take = null; drawRead(); show('read'); };

  function busy(on) {
    $('send').disabled = $('again').disabled = on;
    $('sendSpin').hidden = !on;
    $('sendLabel').textContent = on ? S.sending : fill(S.send, names);
  }

  $('send').onclick = function () {
    quiet();
    problem($('sendProblem'), null);
    busy(true);
    var mine = take;
    // Locked once: a second try sends the very same bytes.
    var ready = mine.locked ? Promise.resolve(mine.locked)
      : lock(pack({ v: 1, k: mine.kind, ms: mine.ms, line: mine.line }, mine.bytes), key).then(function (b) { return (mine.locked = b); });
    ready.then(function (body) {
      return request('/recordings', { method: 'POST', body: new Blob([body], { type: 'application/octet-stream' }) }, 45000);
    }).then(function (r) {
      if (r.status === 201) return r.json();
      throw r.status === 404 ? 'missing' : r.status === 409 ? 'full' : r.status === 429 ? 'later' : 'http';
    }).then(function (j) {
      busy(false);
      take = null;
      sentCount++;
      left = j.left;
      report('sent', { seconds: Math.round(mine.ms / 1000), kind: mine.kind, nth: sentCount });
      drawSent();
      show('sent');
    }).catch(function (why) {
      busy(false);
      why = typeof why === 'string' ? why : 'network';
      report('failed', { step: 'send', reason: why });
      if (why === 'missing' || why === 'full') {
        take = null;
        return why === 'full' ? stopPage(S.fullHead, S.fullSub) : stopPage(S.goneHead, S.goneSub);
      }
      problem($('sendProblem'), why === 'later' ? S.sendLater : S.sendFailed);
    });
  };

  /* ------------------------------------------------------------- sent */

  function drawSent() {
    $('sentHead').textContent = fill(S.sentHead, names);
    $('sentSub').textContent = fill(S.sentSub, names);
    var way = wayBack(BY, PLATFORM);
    $('tell').textContent = fill({ whatsapp: S.tellWhatsapp, messages: S.tellMessages, copy: S.tellCopy, share: S.tell }[way], names);
    // A real link, which is what a phone hands to WhatsApp or Messages.
    var url = wayUrl(way, message(), PLATFORM);
    $('tell').href = url || '#';
    if (url && PLATFORM === 'other') { $('tell').target = '_blank'; $('tell').rel = 'noopener'; }
    $('otherWay').hidden = way === 'share' || (way === 'copy' && !navigator.share);
    $('more').hidden = left < 1;
  }
  function copy(text, button) {
    var was = button.textContent;
    navigator.clipboard.writeText(text).then(function () {
      button.textContent = S.copied;
      setTimeout(function () { button.textContent = was; }, 1800);
    }, function () {});
  }
  /* The cookie question waits for this too (consent.js). Telling them is the
     only way the reader hears of it before next opening the app, and the
     question would stand right on top of the button. */
  function told() { document.dispatchEvent(new CustomEvent('dailies:consent-ready')); }
  function message() { return fill(S.tellText, names) + '\n' + APP_LINK; }
  function tell(way, button) {
    if (way === 'share' && !navigator.share) way = 'copy';
    report('told', { how: way });
    if (way === 'share') navigator.share({ text: message() }).then(told, function () {});
    else { if (way === 'copy') copy(message(), button); setTimeout(told, 1800); }
  }
  $('tell').onclick = function (e) {
    var way = wayBack(BY, PLATFORM);
    if (way === 'share' || way === 'copy') e.preventDefault();
    tell(way, $('tell'));
  };
  $('otherWay').onclick = function () { tell('share', $('otherWay')); };
  $('more').onclick = function () { idea = ''; drawRead(); show('read'); };

  load();
})();
