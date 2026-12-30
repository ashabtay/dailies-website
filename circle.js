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

  /* Something to start from, for whoever wants it: by the moment the reader
     would play it, then by who this person is to them. `any` is fine from
     anybody, and a line that ends in three dots is one to finish in your own
     words. The same as the app's (CircleCopy.ideas in
     lib/l10n/circle_copy.dart), and so are the other languages'
     (circle_<xx>.dart there, locket/words/ here). A child does not call a
     parent by name, so those have none. */
  var IDEAS = {
    just: {
      partner: [
        "{name}, you're my favorite part of every day. I love you.",
        "I'd choose you again. Every single day."
      ],
      parent: [
        'I love you, {name}. I always have, and I always will.',
        "Wherever you are, you're always in my heart."
      ],
      child: [
        'I love you. I just wanted you to hear me say it.',
        'Being your kid is one of the best things in my life.',
        'You make anywhere feel like home.'
      ],
      sibling: [
        "{name}, I'm so glad I got you. I couldn't have picked better.",
        "You were my first friend, and you're still one of my best."
      ],
      friend: [
        '{name}, my life is better with you in it.',
        "Some friends feel like family. You're one of them."
      ],
      family: [
        "{name}, I'm so glad we're family.",
        "Every get-together is better when you're there."
      ],
      any: [
        '{name}, I thought of you today, and it made me smile.',
        "The people around you are lucky. I'm one of them.",
        '{name}, you matter to me. I wanted you to hear it in my own voice.',
        "I'm so happy you're in my life.",
        'You make people feel good just by being there.',
        '{name}, I always look forward to seeing you.',
        'I could talk to you for hours.',
        "There's nobody quite like you."
      ]
    },
    proud: {
      partner: [
        "{name}, I'm so proud to be by your side.",
        "I look at you and think: that's my person."
      ],
      parent: [
        "{name}, I'm so proud of the person you've become.",
        'You make me proud just by being you.'
      ],
      child: [
        "I tell people about you all the time, because I'm proud of you.",
        'So much of what I like about myself comes from you.',
        "I'm so proud that you're mine."
      ],
      sibling: [
        '{name}, every time I talk about you, I sound proud. Because I am.',
        "I love telling people we're related."
      ],
      friend: [
        "{name}, I've seen how much you put into this. I'm so proud of you.",
        'I love watching you win.'
      ],
      family: [
        '{name}, the whole family is proud of you. I wanted to be the one to tell you.',
        'We talk about you all the time, and always with a smile.'
      ],
      any: [
        "{name}, look how far you've come. I'm proud of you.",
        'I admire you, and I want you to know it.',
        "{name}, I see everything you're doing, and it's really something.",
        "I've learned a lot just from watching you.",
        "You did that. All of it. I'm so proud.",
        "{name}, you've built something to be proud of.",
        "I love seeing you do what you're good at.",
        'You make hard things look easy.'
      ]
    },
    bigday: {
      partner: [
        '{name}, I believe in you more than anyone in the world.',
        "I'll be thinking of you all day. You're going to be wonderful."
      ],
      parent: [
        "{name}, I've believed in you since the day you were born.",
        "I love you, and I can't wait to see what you do today."
      ],
      child: [
        'You always believed in me. Today I believe in you.',
        "I'm with you today, the whole way.",
        "You're the strongest person I know."
      ],
      sibling: [
        "{name}, I've known you all my life, and I know you can do this.",
        "You've got this, and I've got you."
      ],
      friend: [
        "{name}, I'd bet on you every single time.",
        "I'll be the first one cheering when you're done."
      ],
      family: [
        '{name}, all of us are behind you today.',
        'Everyone here is cheering for you.'
      ],
      any: [
        "{name}, you're ready. I really believe that.",
        "You've put in the work. Today you get to show it.",
        "{name}, I'm thinking of you today, and I'm on your side.",
        "Whatever happens today, I'm already proud of you.",
        "You've done big things before. This is one more.",
        "{name}, if anyone can do this, it's you.",
        "They're lucky to have you there today.",
        "I can't wait to hear all about it."
      ]
    },
    morning: {
      partner: [
        'Good morning, {name}. I love you, and I love our life together.',
        'Good morning, my love. You were my first thought today.'
      ],
      parent: [
        'Good morning, {name}. I love you. Have a beautiful day.',
        'Good morning, sweetheart. You make every day brighter.'
      ],
      child: [
        'Good morning! I love you. Have a great day.',
        "Good morning! I'm thinking of you today.",
        "Good morning! You're the best."
      ],
      sibling: [
        "Good morning, {name}. I'm in your corner, today and every day.",
        "Good morning. I'm so glad you're my family."
      ],
      friend: [
        'Good morning, {name}. I hope something really good happens to you today.',
        "Good morning. I'm so glad we're friends."
      ],
      family: [
        "Good morning, {name}. We're all thinking of you today.",
        'Good morning. Sending you love from all of us.'
      ],
      any: [
        'Good morning, {name}. Today is yours.',
        'Good morning. I hope this is the first nice thing you hear today.',
        'Good morning, {name}. The world is better with you in it.',
        'Good morning. Something good is waiting for you today.',
        "Good morning. I'm sending you some sunshine.",
        "Good morning, {name}. I'm smiling just saying that.",
        "Good morning. Here's to a really good day.",
        "Good morning, {name}. It's a brand new day, and it's all yours."
      ]
    },
    thanks: {
      partner: [
        '{name}, thank you for loving me the way you do.',
        'Thank you for all the little things you do. I notice every one.'
      ],
      parent: [
        '{name}, being your parent is the joy of my life. Thank you.',
        "Thank you for everything you've taught me."
      ],
      child: [
        'Thank you for everything you do for me. I see it.',
        'The best thing you ever taught me is...',
        'Thank you for always believing in me.'
      ],
      sibling: [
        '{name}, thank you for always being on my side.',
        "Thank you for growing up with me. I'd do it all again."
      ],
      friend: [
        '{name}, thank you for being there every time I called.',
        'Thank you for being the kind of friend everyone should have.'
      ],
      family: [
        '{name}, thank you for everything you do for this family.',
        'You bring us all together. Thank you.'
      ],
      any: [
        "{name}, you were there when I needed you. I'll always remember that.",
        'Thank you for...',
        '{name}, I never told you how much it meant to me when you...',
        'Thank you for always making time for me.',
        'You really listen. Thank you for that.',
        "{name}, you've done more for me than you know.",
        'My life is better because of something you did. It was...',
        'Something I learned from you is...'
      ]
    },
    memory: {
      partner: [
        '{name}, I knew I loved you when...',
        'The day we met, I...'
      ],
      parent: [
        '{name}, when you were little, you used to...',
        'One of the proudest days of my life was when you...'
      ],
      child: [
        'My favorite thing we ever did together was...',
        'I still remember when you taught me to...',
        'I love it when we...'
      ],
      sibling: [
        '{name}, remember when we were kids and we...',
        'The most fun we ever had growing up was...'
      ],
      friend: [
        '{name}, one of my favorite days with you was when...',
        'When we first met, I...'
      ],
      family: [
        '{name}, my favorite family memory with you is...',
        'I always smile when I remember us all...'
      ],
      any: [
        '{name}, I still smile when I think about the time we...',
        "I'll always remember the day you...",
        '{name}, if I could live one day with you again, it would be...',
        'The story I always tell about you is...',
        'One thing you said that stayed with me is...',
        '{name}, I knew you were special when...',
        'A song that always makes me think of you is...',
        'The best meal we ever had together was...'
      ]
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
  var APP_LINK = 'https://mydailies.app/locket/open/';

  /* {r} is the reader who asked, {n} the person recording. */
  var S = {
    readHead: 'Hi {n}. {r} would love to hear your voice.',
    askedSub: '{r} is hoping for {w}. Say it in your own words. A few seconds is plenty.',
    ownSub: 'A few words is plenty. It goes in {r}\u2019s Voice Locket, to play whenever {r} needs to hear your voice.',
    readSub: 'Read this out loud, or say it your own way.',
    startSub: 'Start with this, then finish it your way.',
    own: 'Use my own words',
    ideas: 'Need an idea?',
    ideasHead: 'What would {r} love to hear?',
    ideasSub: 'Pick one to read, or let it start you off.',
    just: 'Just because',
    proud: 'I\u2019m proud of you',
    bigday: 'Before a big day',
    morning: 'Good morning',
    thanks: 'Thank you',
    memory: 'A memory',
    finish: 'You finish it',
    moreIdeas: 'More ideas',
    other: 'Pick another idea',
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
    reviewSub: 'This is what {r} will hear.',
    locket: 'Voice Locket',
    locketSub: 'Keep the voices you love close',
    fresh: 'New',
    from: 'From {n}',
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
    return Object.keys(WANTED).filter(function (n) { return n !== 'love' || CLOSE.indexOf(rel) !== -1; });
  }
  /* What this person is offered to say for one moment, closest first: written
     for the two of them, then fine from anybody. As ideasFor in the app: a
     Korean child only gets their own, since the rest speak as one speaks to a
     friend, and a line that says the name in the middle needs a name. */
  function ideasFor(rel, moment, reader) {
    var child = rel === 'child', lists = IDEAS[moment];
    if (child) reader = '';
    return (lists[rel] || []).concat(child && LANG === 'ko' ? [] : lists.any)
      .filter(function (l) { return reader || nameless(l).indexOf('{name}') === -1; })
      .map(function (l) { return line(l, reader); });
  }
  function unfinished(text) { return /(\.\.\.|\u2026)$/.test(text); }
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
      el.src = '/locket/words/' + l + '.js?v=2';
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
  var AT_A_TIME = 4, offered = AT_A_TIME;   // how many ideas are out
  var moment = 'just', idea = '';           // the idea they go with, '' for their own words
  var take = null;                          // {ms, blob, line, kind, bytes}, not sent yet
  var sentCount = 0, left = 0;

  // Said before consent.js loads, which asks in the language of the page.
  var HERE = readerLang(navigator.language);
  document.documentElement.lang = LANGS[HERE];

  function show(which) {
    $('loading').hidden = true;
    ['read', 'ideas', 'review', 'sent', 'stop'].forEach(function (s) { $(s).hidden = s !== which; });
    document.body.setAttribute('data-view', which);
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
    $('readSub').textContent = fill(names.need.length && LANG === 'en' ? S.askedSub : S.ownSub, names);
    $('lineSub').textContent = unfinished(idea) ? S.startSub : S.readSub;
    $('promise').textContent = fill(S.promise, names);
    $('line').textContent = idea;
    $('from').textContent = fill(S.from, names);
    $('line').hidden = $('lineSub').hidden = $('other').hidden = !idea;
    $('readSub').hidden = $('askIdeas').hidden = !!idea;
    $('read').classList.toggle('picked', !!idea);
    drawMic(false);
  }
  function drawIdeas() {
    $('ideasHead').textContent = fill(S.ideasHead, names);
    var chips = $('chips'), list = $('ideaList');
    chips.textContent = list.textContent = '';
    Object.keys(IDEAS).forEach(function (m) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = fill(S[m], names);
      b.setAttribute('aria-pressed', m === moment);
      b.onclick = function () {
        var x = chips.scrollLeft;
        moment = m;
        offered = AT_A_TIME;
        drawIdeas();
        chips.scrollLeft = x;
        var now = chips.querySelector('[aria-pressed=true]');
        now.focus({ preventScroll: true });
        now.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      };
      chips.appendChild(b);
    });
    var all = ideasFor(names.rel, moment, names.r);
    $('moreIdeas').hidden = all.length <= offered;
    all.slice(0, offered).forEach(function (text) {
      var li = document.createElement('li'), b = document.createElement('button'), words = document.createElement('span');
      b.type = 'button';
      b.className = 'idea';
      words.textContent = text;
      b.appendChild(words);
      if (unfinished(text)) {
        var small = document.createElement('small');
        small.textContent = S.finish;
        b.appendChild(small);
      }
      b.onclick = function () { idea = text; drawRead(); show('read'); $('mic').focus({ preventScroll: true }); };
      li.appendChild(b);
      list.appendChild(li);
    });
  }
  function drawMic(on) {
    $('read').classList.toggle('recording', on);
    $('mic').setAttribute('aria-label', on ? S.stopRec : S.record);
    $('hint').textContent = on ? S.tapDone + '  0:00' : S.tap;
    $('halo').style.transform = '';
    drawBars($('voice'), on ? [] : IDLE);
  }

  // Out of sight until somebody asks for them.
  $('askIdeas').onclick = $('other').onclick = function () { problem($('problem'), null); drawIdeas(); show('ideas'); };
  $('moreIdeas').onclick = function () {
    var next = offered;
    offered += AT_A_TIME;
    drawIdeas();
    $('ideaList').children[next].firstChild.focus({ preventScroll: true });
  };
  $('own').onclick = function () { idea = ''; drawRead(); show('read'); };

  /* ------------------------------------------------------- the voice, drawn */

  // Before anybody speaks: a voice, at rest.
  var IDLE = [6, 9, 15, 10, 19, 28, 17, 9, 6, 13, 23, 31, 20, 13, 24, 17, 9, 6, 11, 19, 26, 18, 22, 12, 6, 9, 15, 10, 19, 28, 17, 9, 6, 13].map(function (n) { return n / 100; });
  /* One bar for each of the levels, 0 to 1, stretched over as many as the
     page has room for (data-n). A take being made comes in from the end, the newest last. */
  function drawBars(el, levels, live) {
    while (el.children.length < +el.dataset.n) el.appendChild(document.createElement('i'));
    var n = el.children.length;
    for (var i = 0; i < n; i++) {
      var h = live ? levels[levels.length - n + i] : levels[Math.floor(i / n * levels.length)];
      el.children[i].style.height = 'max(' + (el === $('shape') ? '4px' : '5px') + ',' + Math.round((h || 0) * 100) + '%)';
    }
  }
  function drawPlayed(at) {
    var bars = $('shape').children;
    $('play').style.setProperty('--at', at);
    for (var i = 0; i < bars.length; i++) bars[i].classList.toggle('on', at > 0 && i / bars.length <= at);
  }
  /* How loud each stretch of the take is, without the silence at its ends, as
     VoiceShape does in the app. A browser that cannot open its own recording
     here still has the levels heard while it was made. */
  function shapeOf(blob, heard) {
    var C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    return blob.arrayBuffer().then(function (buf) {
      return new Promise(function (yes, no) { new C(1, 44100, 44100).decodeAudioData(buf, yes, no); });
    }).then(function (sound) {
      var d = sound.getChannelData(0), n = 200, step = Math.floor(d.length / n), out = [], i, j;
      for (i = 0; i < n; i++) {
        var sum = 0;
        for (j = i * step; j < (i + 1) * step; j += 4) sum += d[j] * d[j];
        out.push(Math.sqrt(sum / (step / 4)));
      }
      return out;
    }).catch(function () { return heard; }).then(function (all) {
      var top = Math.max.apply(null, all), from = 0, to = all.length - 1, out = [];
      if (!(top > 0)) return [0.1];
      while (all[from] < top * 0.06) from++;
      while (all[to] < top * 0.06) to--;
      all = all.slice(from, to + 1);
      for (var i = 0; i < 40; i++) {
        var a = Math.floor(i * all.length / 40), part = all.slice(a, Math.max(a + 1, Math.floor((i + 1) * all.length / 40)));
        out.push(part.reduce(function (x, y) { return x + y; }, 0) / part.length);
      }
      top = Math.max.apply(null, out);
      return out.map(function (x) { return Math.pow(x / top, 1.15); });
    });
  }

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
      var mine = { r: r, stream: stream, ctx: ctx, chunks: [], heard: [], ended: false };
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

  /* The ring and the bars that move with the voice, the time, and the end of it. */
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
      mine.heard.push(loud);
      drawBars($('voice'), mine.heard, true);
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
      return shapeOf(blob, mine.heard);
    }).then(function (shape) {
      take.shape = shape;
      report('recorded', { seconds: Math.round(mine.ms / 1000), kind: take.kind, kb: Math.round(take.bytes.length / 1024), own: !idea });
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
    // What was read is known word for word. What they finished themselves is not.
    var said = take.line && !unfinished(take.line) ? take.line : '';
    $('said').textContent = $('sentSaid').textContent = said;
    $('said').hidden = $('sentSaid').hidden = !said;
    $('takeFrom').textContent = $('sentFrom').textContent = fill(S.from, names);
    drawBars($('shape'), take.shape);
    drawBars($('sentShape'), take.shape);
    problem($('sendProblem'), null);
  }
  function quiet() {
    if (player) { player.onended = player.onerror = null; player.pause(); player = null; }
    if (playUrl) { URL.revokeObjectURL(playUrl); playUrl = null; }
    cancelAnimationFrame(raf);
    $('take').classList.remove('playing');
    $('play').setAttribute('aria-label', S.play);
    drawPlayed(0);
  }
  $('play').onclick = function () { player ? quiet() : listen(0); };
  // A tap on the voice plays from there.
  $('shape').onclick = function (e) {
    var b = $('shape').getBoundingClientRect(), x = (e.clientX - b.left) / b.width;
    quiet();
    listen(Math.max(0, Math.min(0.97, document.documentElement.dir === 'rtl' ? 1 - x : x)));
  };
  function listen(from) {
    playUrl = URL.createObjectURL(take.blob);
    player = new Audio(playUrl);
    player.onended = player.onerror = quiet;
    if (from) player.onloadedmetadata = function () { this.currentTime = from * take.ms / 1000; };
    $('take').classList.add('playing');
    $('play').setAttribute('aria-label', S.stop);
    var p = player.play();
    if (p) p.catch(quiet);
    var ms = take.ms;
    (function draw() {
      if (!player) return;
      drawPlayed(Math.max(0.001, Math.min(1, player.currentTime * 1000 / ms)));
      raf = requestAnimationFrame(draw);
    })();
  }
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
