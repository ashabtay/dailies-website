/* ============================================================================
   The receiving end of a Dailies envelope - mydailies.app/sealed/#<payload>

   Somebody sealed a quote for a friend in the app and sent it as a text
   message. This file opens it: decodes the link, shows the sealed envelope,
   plays the opening, shows the quote, and offers the way back - "Send one
   back", which hands off to the app when it is installed and falls back to
   the site's Open When composer (open-when-composer.js) when it is not.

   ---------------------------------------------------------------------------
   The link
   ---------------------------------------------------------------------------
   Three shapes, all entirely in the fragment, which a browser never sends
   to a server:

     long   https://mydailies.app/sealed/#<base64url(JSON)>, padding stripped:
            the whole envelope in the link.
     short  https://mydailies.app/sealed/#<id>.<key>: an 8-character id and a
            22-character AES-GCM key. The envelope's JSON, encrypted with that
            key on the sender's device, is stored by id at STORE
            (server/envelope-links in the app repo). This page fetches it and
            opens it with the key, so the store holds envelopes it cannot
            read. Older app builds only; it still opens.
     letter https://mydailies.app/sealed/#<id>.<key>: a 10-character id and
            a 22-character key, the Open When letter as the app (1.19 on)
            and this site's composer seal it. The letter is encrypted on the
            sender's device with that key in two boxes: the outside (what
            is written on the envelope: v, to, from, and n, w, l, m, y when
            present) and the inside (everything else: t, a, q, o, p, b, c,
            x, g, tx, s, r, i), both stored at LETTERS (/v3/letters, the same
            Worker) with the moment it may be opened. The key never leaves
            the link. The store hands the outside out at any time, and the
            inside only once its own clock has passed that moment (423 with
            {outside, unlock, now} before). So a locked letter cannot be read
            early by decoding the link (it holds none of the letter) or by
            changing the reader's clock: the countdown runs on the server's
            time, and the words are not on this page until the inside comes.
            A letter never carries `u`. Its photo (`i`) is locked with the
            letter's key.
     The id's length tells a letter from a short link, and a dot never
     appears in base64url, so a long link is never mistaken for either.

   The JSON's fields:

     v     1                      (anything else: invalid, reason `version`)
     to    receiver name          1-40 characters
     from  sender name            1-40 characters
     t     the quote as read      1-600 characters, may hold newlines
     a     author or null
     q     corpus quote id or null
     o     true when the sender wrote the line themselves
     p     optional: the line with a {name} token, so it can be passed on
     n     optional: this envelope's place in the back-and-forth (1 = first)
     w     optional: "open when" key - hard, doubt, night, win, friend.
           Older links only: neither the app nor the web composer below
           sends it any more, but a link that carries it still shows it.
     l     optional: the sender's language, en, es or es-es (the app sends
           en or es; this page's composer sends es-es from Spain). Spanish
           is shown as Spain's or Mexico's by the reader: see LANG below.
     b     optional: the sender's background, by the app's id
           (mtn_peak_dawn), when it is one of the bundled photographs
     c     optional: the sender's background when it is a flat color, #rrggbb
     i     optional, short and letter links only: the id of the sender's
           own photo (their background), stored next to the envelope and
           locked with the same key. Fetched and opened here; if it cannot
           be, the house photograph stands in.

   Open When letters add these, all optional and all decoration:
   a bad one is dropped, never the envelope (the app's EnvelopePayload does
   the same):

     w     also the letters' moments: push, courage, corner, smile, hug,
           miss (and big, fresh, big_day, done from earlier builds)
     m     a moment the sender wrote: "Open when you land in Tokyo"
     x     the sender's own words, handwritten under the line (300 max)
     g     the paper: cream, blush, sky, mint, butter, or #rrggbb
     tx    the paper's texture: cotton, linen, laid, handmade
     s     stickers: up to 4 of [key, x, y], the center as a percentage of
           the letter's width (x 0-100, y 0-200), or one legacy key
     u     long and short links only: not to be opened before this moment,
           in seconds since the epoch (2020 to 2100), checked on the reader's
           clock. A letter link's lock is on the server instead.

   A malformed b or c is dropped, not fatal: the envelope still opens on the
   house photograph. The background shows on the letter and the opened card
   (the postage stamp is the same Dailies stamp on every envelope); only ids
   in BACKGROUNDS below are ever requested.

   ---------------------------------------------------------------------------
   Rules this file keeps
   ---------------------------------------------------------------------------
   - Every name and every quote goes into the page with textContent, never
     innerHTML, on an element with dir="auto" so a Hebrew or Arabic name reads
     the right way round inside English copy.
   - No event is named here. Measurement goes through
     window.dailiesAnalytics.envelope(), which lives in analytics.js with the
     rest of the site's events and never accepts a name or a line of text.
   - The cookie banner waits for the envelope. consent.js holds it back on a
     page whose body says data-consent="deferred", and this file releases it
     with a `dailies:consent-ready` event once the opening has finished.

   The pure functions (decode, encode, validate, textSize, personalize,
   ordinal, lookFor, messageFor, readerLang, pageLang) are exposed on
   window.DailiesEnvelope for /sealed/test.html.
   ========================================================================= */
(function () {
  'use strict';

  // Where the Get Dailies link goes, with this page's own campaign token so its
  // installs read apart from /e/'s `web-envelope`. On Google Play the token
  // rides in the install referrer, as utm_campaign. A computer gets /get/,
  // which shows both badges and passes the same token on to either store.
  var APP_URL = 'https://apps.apple.com/us/app/dailies-motivational-quotes/id6804210416?pt=129347926&ct=web-app-envelope&mt=8';
  var PLAY_URL = 'https://play.google.com/store/apps/details?id=com.ashabtay.dailies&referrer=' +
    encodeURIComponent('utm_source=mydailies.app&utm_medium=web&utm_campaign=web-app-envelope');
  var GET_URL = '/get/?c=web-app-envelope';
  // Spain's readers get Spain's App Store, as everywhere else on the site.
  var APP_URL_ES_ES = APP_URL.replace('apps.apple.com/us/', 'apps.apple.com/es/');

  var MAX_NAME = 40;
  var MAX_TEXT = 600;
  // Open When letters add smile, big, fresh and miss: the moments
  // the app and the site's composer offer. hard, doubt, night and win stay
  // for older links.
  var WHEN_KEYS = ['hard', 'doubt', 'night', 'win', 'friend', 'smile', 'big', 'fresh', 'miss',
    'push', 'big_day', 'done', 'corner', 'courage', 'hug'];
  // Moments only an Open When letter carries: a link with one is a letter.
  var LETTER_WHEN = ['smile', 'big', 'fresh', 'miss', 'push', 'big_day', 'done', 'corner', 'courage', 'hug'];

  /* Open When letters: what the sender dresses the letter in, as
     the app draws it (lib/widgets/open_when_letter.dart LetterLook). Keep in
     step with the app. */
  var PAPERS = { cream: '#F6EFE2', blush: '#F7E2DC', sky: '#E1EBF4', mint: '#E0EFE5', butter: '#F8EBC4' };
  var TEXTURES = ['cotton', 'linen', 'laid', 'handmade'];
  // In the app's LetterSticker order: a sticker's tilt comes from its place
  // in this list, so the order matters.
  var STICKERS = [
    ['sunflower', '\u{1F33B}'], ['heart', '\u2764\uFE0F'], ['star', '\u2B50'], ['rainbow', '\u{1F308}'],
    ['clover', '\u{1F340}'], ['balloon', '\u{1F388}'], ['coffee', '\u2615'], ['tulip', '\u{1F337}'],
    ['blossom', '\u{1F338}'], ['butterfly', '\u{1F98B}'], ['bee', '\u{1F41D}'], ['sun', '\u2600\uFE0F'],
    ['sparkles', '\u2728'], ['love_letter', '\u{1F48C}'], ['strawberry', '\u{1F353}'], ['cake', '\u{1F382}'],
    ['party', '\u{1F389}'], ['rocket', '\u{1F680}'], ['crown', '\u{1F451}'], ['moon', '\u{1F319}'],
    ['teddy', '\u{1F9F8}'], ['hug', '\u{1FAF6}'], ['muscle', '\u{1F4AA}'], ['glowing_star', '\u{1F31F}'],
    ['trophy', '\u{1F3C6}'], ['target', '\u{1F3AF}'], ['mountain', '\u26F0\uFE0F'], ['seedling', '\u{1F331}'],
    ['fire', '\u{1F525}'], ['raised_hands', '\u{1F64C}'], ['clap', '\u{1F44F}'], ['yellow_heart', '\u{1F49B}'],
    ['hugging', '\u{1F917}'], ['confetti', '\u{1F38A}']
  ];
  var MAX_STICKERS = 4;
  // A lock outside 2020 to 2100 is not a real one.
  var LOCK_MIN = 1577836800, LOCK_MAX = 4102444800;

  /* Every background the app offers, so an envelope is printed with exactly
     what its sender sees. Photographs live at /img/wallpapers/bg/<id with
     hyphens>.jpg, copied from the app's assets/backgrounds/ (the same
     1080x1920 files). Gradients are drawn here from the app's own two colors
     (lib/models/backgrounds.dart), running from a quarter in at the top to
     three quarters in at the bottom, as Flutter's Alignment(-0.5,-1) to
     (0.5,1) does. An id outside both lists, from a newer app, gets the house
     photograph. Keep these in step with the app when a background is added. */
  var BACKGROUNDS = [
    'desert_cactus', 'desert_dune_ridge', 'desert_dusk', 'desert_from_above',
    'desert_red_dune', 'desert_red_rock', 'field_dandelions', 'field_first_light',
    'field_grass_trail', 'field_storm', 'field_valley_dawn', 'field_wheatfield',
    'forest_autumn_wood', 'forest_crossing', 'forest_fog_canopy', 'forest_mirror_lake',
    'forest_river', 'forest_trail', 'mtn_alpine_peak', 'mtn_alpine_ridge',
    'mtn_blue_ridges', 'mtn_fjord', 'mtn_peak_dawn', 'mtn_valley',
    'night_aurora', 'night_boathouse', 'night_lake', 'night_milky_way',
    'night_starlit_peaks', 'night_stars_over_pines', 'sea_black_sand', 'sea_boardwalk',
    'sea_glass_water', 'sea_steps_down', 'sea_sunset_surf', 'sea_under_pier',
    'sil_confidence', 'sil_in_profile', 'sil_looking_up', 'sky_above_the_clouds',
    'sky_cloud_line', 'sky_cloud_over_pines', 'sky_fog_roll', 'sky_storm_front',
    'sky_thunderhead', 'zen_bench', 'zen_misty_pier', 'zen_stone_in_water'
  ];
  var GRADIENTS = {
    plain_dusk: ['#8c491a', '#402310'],
    plain_slate: ['#4a5560', '#171d23'],
    plain_navy: ['#26364f', '#0b111b'],
    plain_charcoal: ['#3a3a3a', '#151515'],
    plain_moss: ['#3d4c34', '#121a0f'],
    plain_indigo: ['#2f3059', '#0d0e1c']
  };
  // Ids the app has retired, and what stands in their place (the app's
  // kRetiredBackgroundIds).
  var RETIRED = { sea_turquoise_bay: 'sea_glass_water' };
  var HOUSE = '/sealed/house.jpg';
  var BG_ID = /^[a-z0-9_]{1,40}$/;
  var HEX = /^#[0-9a-fA-F]{6}$/;

  /* ------------------------------------------------------------ the lines */
  /* The house lines the web composer offers. Each has a personalized form;
     ids are the corpus ids, so an envelope sealed on the web is the same
     quote the app would have sent. */

  var LINES = [
    ['03944f7f-93c1-4d96-bba1-47761e9c72be', 'You showed up, {name}. That is not nothing. That is most of it.', 'Te presentaste, {name}. Eso no es poca cosa. Eso es casi todo.'],
    ['0a18924d-9789-4a5a-a2d7-c6b2562f2029', 'You did what you could with the day you had, {name}.', 'Hiciste lo que pudiste con el día que tenías, {name}.'],
    ['26024202-a121-44cc-95a7-649d06a80b30', 'You will not see it, {name}. Other people will, before you do.', 'Tú no lo vas a ver, {name}. Otros sí, antes que tú.'],
    ['2610a697-225e-4578-b44a-62a081a331c0', 'You were wanted before you were useful, {name}.', 'Te quisieron antes de que fueras útil, {name}.'],
    ['5e8505ab-f839-4354-8db0-f501d48b115e', 'You have already changed enormously and hardly noticed, {name}.', 'Ya cambiaste muchísimo y casi no lo notaste, {name}.'],
    ['61c9fdaa-797b-47a0-a284-ece0fd0cfc31', 'You are allowed to rest, {name}.', 'Tienes permiso de descansar, {name}.'],
    ['6bc02a4d-3126-4fa9-beeb-2788d07cc098', 'You are not alone in this, {name}.', 'No estás en esto por tu cuenta, {name}.'],
    ['78c819d8-b29f-4e14-9e9d-c01f8aacaa82', '{name}, you are early, not late.', 'Vas temprano, no tarde, {name}.'],
    ['b43fe8bd-f189-4dc7-811b-b7dd5c8cf660', 'You are on your own timeline and there is no other one, {name}.', 'Vas en tu propia línea de tiempo y no hay otra, {name}.'],
    ['c3f5df9d-cd41-4d81-9ee6-8ae50daeb9ec', 'You are further along than you feel, {name}.', 'Vas más adelante de lo que sientes, {name}.'],
    ['c8e3d4bf-4ed0-4306-80c6-93e341be6f14', 'You are not behind, {name}.', 'No te has quedado atrás, {name}.'],
    ['d193ee19-f84e-43a0-9c37-459db8c21ec2', 'You have solved problems you no longer remember having, {name}.', 'Has resuelto problemas que ya ni recuerdas haber tenido, {name}.'],
    ['d3b6119c-cf07-42a8-9a65-d3d073ee6a2a', 'You are doing better than you think, {name}.', 'Lo estás haciendo mejor de lo que crees, {name}.'],
    ['e2665eba-bd1c-4549-ba25-e33421c28cc5', 'You are not required to be all right, {name}. Only to be here.', 'No se te exige estar bien, {name}. Solo estar aquí.']
  ];

  /* -------------------------------------------------------------- strings */
  /* {to} and {from} are names and are never interpolated as text: fill()
     splits the string around them and drops each name into its own
     dir="auto" span. */

  var STRINGS = {
    en: {
      title: 'A letter for you',
      titleWhen: 'An Open When letter for you',
      forName: 'For {to}',
      forYou: 'For you',
      youWord: 'you',
      from: 'From {from}',
      sealedA11y: 'A letter for {to}, sealed by {from}',
      openIt: 'Open it',
      sealAria: 'Press and hold the seal to break it',
      when: {
        hard: 'Open when it’s a hard day',
        doubt: 'Open when you doubt yourself',
        night: 'Open when you can’t sleep',
        win: 'Open when something goes right',
        friend: 'Open when you need a friend',
        smile: 'Open when you need a smile',
        big: 'Open before something big',
        fresh: 'Open when you start something new',
        miss: 'Open when you miss me',
        push: 'Open when you need a little push',
        big_day: 'Open when the big day comes',
        done: 'Open when you’ve done it',
        corner: 'Open when you need someone in your corner',
        courage: 'Open when you need some courage',
        hug: 'Open when you need a hug'
      },
      // Open When letters.
      letterFrom: 'A letter from {from}',
      lockedUntil: 'Locked until {moment} {zone}',
      lockedAria: 'This letter is locked until {moment} {zone}',
      opensIn: 'Opens in {t}',
      readyNow: 'It’s time. Open it.',
      units: { d: ['day', 'days'], h: ['hour', 'hours'], m: ['minute', 'minutes'], s: ['second', 'seconds'] },
      letterOffline: 'This letter can’t be opened right now. Check your internet connection or try again later.',
      postmark: 'No. {n}',
      picked: '{from} picked this one for you.',
      thread: 'Your {ord} letter with {from}',
      threadNo: 'Letter No. {n} with {from}',
      ordinals: ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'],
      sendBack: 'Send one back',
      getApp: 'Get Dailies',
      getNote: 'Once Dailies is installed, come back to this letter and tap Send one back.',
      privacy: 'Privacy',
      cookies: 'Cookie settings',
      badTitle: 'This letter didn’t make it.',
      badBody: 'Ask whoever sent it to send it again, or get the app and seal one yourself.',
      noscript: 'This letter needs JavaScript to open.',
      // composer
      backTitle: 'Send one back',
      close: 'Close',
      toLabel: 'To',
      theirName: 'Their name',
      noteLabel: 'A short line',
      noteHint: 'Optional, under their name',
      yourName: 'Your name',
      someone: 'someone',
      lineTitle: 'Pick a line',
      prevLine: 'Back',
      nextLine: 'Next line',
      changeLine: 'Change line',
      writeOwn: 'Write your own',
      useLine: 'Use a line',
      ownHint: 'Write your own words',
      holdToSeal: 'Hold to seal',
      sealHint: 'Press and hold the wax to seal it.',
      needNames: 'Add both names, then hold the wax to seal it.',
      sealedTitle: 'Sealed. Now send it.',
      share: 'Share',
      whatsapp: 'WhatsApp',
      messages: 'Messages',
      copy: 'Copy',
      copied: 'Copied',
      sealFailed: 'Couldn’t seal your letter. Check your internet connection or try again later.',
      edit: 'Change something',
      sent: 'Sent',
      nudge: 'Dailies can put a line like this on your Lock Screen every day, some with your name in them.',
      done: 'Done',
      // The text message the link rides in: the words /e/ sends (play.js
      // msgRead), so neither envelope says "envelope" before it is opened.
      message: '{to}, I thought of you when I read this.',
      // The Open When composer: the app's
      // own words (lib/l10n/app_strings.dart, letter_kit.dart and
      // envelope_screen.dart).
      owTitle: 'Open When letter',
      whenTitle: 'When to open it',
      addressTitle: 'Address and seal it',
      back: 'Back',
      wordsHint: 'Optional: Write them a message',
      paper: 'Paper',
      stickers: 'Stickers',
      remove: 'Remove',
      next: 'Next',
      textures: { none: 'None', cotton: 'Cotton', linen: 'Linen', laid: 'Laid', handmade: 'Handmade' },
      swipeHint: 'Swipe through the envelopes and pick one.',
      openWhen: 'Open when',
      youWriteIt: 'you write it…',
      ownMomentHint: 'it’s your birthday',
      noLock: 'No lock',
      noLockBody: 'Open it any time',
      timeLock: 'Time lock',
      timeLockBody: 'Not before a time you pick',
      timeLockSet: 'Not before {moment}, {zone}',
      pickTitle: 'Not to be opened before…',
      yourZone: 'Your time zone: {zone}',
      lockIt: 'Lock it till then',
      fromLabel: 'From',
      needName: 'Add their name, then hold the wax to seal it.',
      explainer: 'They open it in any browser, no app needed: your line, your words, and when to open it on the front.'
    },
    es: {
      // Open When letters: generated by gen_web.py.
      titleWhen: "Una carta para ti, para abrir en su momento",
      letterFrom: "Una carta de {from}",
      lockedUntil: "Con candado hasta {moment} {zone}",
      lockedAria: "Esta carta tiene candado hasta {moment} {zone}",
      opensIn: "Se abre en {t}",
      readyNow: "Llegó el momento. Ábrela.",
      units: {"d": ["día", "días"], "h": ["hora", "horas"], "m": ["minuto", "minutos"], "s": ["segundo", "segundos"]},
      whenAll: {"push": "Ábrela cuando necesites un empujoncito", "smile": "Ábrela cuando necesites una sonrisa", "courage": "Ábrela cuando necesites valor", "corner": "Ábrela cuando necesites a alguien de tu lado", "hug": "Ábrela cuando necesites un abrazo", "miss": "Ábrela cuando me extrañes", "big": "Ábrela antes de algo grande", "fresh": "Ábrela cuando empieces algo nuevo", "friend": "Ábrela cuando necesites compañía", "hard": "Ábrela cuando tengas un día difícil", "doubt": "Ábrela cuando dudes de ti", "night": "Ábrela cuando no puedas dormir", "win": "Ábrela cuando algo salga bien", "big_day": "Ábrela cuando llegue el gran día", "done": "Ábrela cuando lo hayas logrado"},
      // end Open When letters
      letterOffline: 'Esta carta no se puede abrir en este momento. Revisa tu conexión a internet o inténtalo más tarde.',
      title: 'Una carta para ti',
      forName: 'Para {to}',
      forYou: 'Para ti',
      youWord: 'ti',
      from: 'De {from}',
      sealedA11y: 'Una carta para {to}, sellada por {from}',
      openIt: 'Ábrela',
      sealAria: 'Mantén presionado el sello para romperlo',
      when: {
        hard: 'Ábrelo en un día difícil',
        doubt: 'Ábrelo cuando dudes de ti',
        night: 'Ábrelo cuando no puedas dormir',
        win: 'Ábrelo cuando algo salga bien',
        friend: 'Ábrelo cuando necesites compañía'
      },
      postmark: 'N.º {n}',
      picked: '{from} eligió esta frase para ti.',
      thread: 'Tu {ord} carta con {from}',
      threadNo: 'Carta n.º {n} con {from}',
      ordinals: ['primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima', 'octava', 'novena', 'décima'],
      sendBack: 'Mándale una',
      getApp: 'Descarga Dailies',
      getNote: 'Cuando tengas Dailies, vuelve a esta carta y toca Mándale una.',
      privacy: 'Privacidad',
      cookies: 'Cookies',
      badTitle: 'Esta carta no llegó completa.',
      badBody: 'Pídele a quien te la mandó que la envíe de nuevo, o descarga la app y sella una tú.',
      noscript: 'Esta carta necesita JavaScript para abrirse.',
      backTitle: 'Mándale una',
      close: 'Cerrar',
      toLabel: 'Para',
      theirName: 'Su nombre',
      noteLabel: 'Una frase corta',
      noteHint: 'Opcional, bajo su nombre',
      yourName: 'Tu nombre',
      someone: 'alguien',
      changeLine: 'Cambiar frase',
      writeOwn: 'Escribe la tuya',
      useLine: 'Usar una frase',
      ownHint: 'Escribe tus propias palabras',
      holdToSeal: 'Mantén presionado para sellar',
      sealHint: 'Mantén presionada la cera para sellarla.',
      needNames: 'Escribe los dos nombres y mantén presionada la cera para sellarla.',
      sealedTitle: 'Listo, está sellado. Ahora envíalo.',
      share: 'Compartir',
      whatsapp: 'WhatsApp',
      messages: 'Mensajes',
      copy: 'Copiar',
      copied: 'Copiado',
      edit: 'Cambiar algo',
      sent: 'Enviado',
      nudge: 'Dailies puede poner una frase así en tu pantalla bloqueada cada día, algunas con tu nombre.',
      done: 'Listo',
      message: '{to}, pensé en ti cuando leí esto.',
      // The app's own words for the seal step. The rest of the Open When
      // composer is English for now (said() falls back).
      needName: 'Escribe su nombre y mantén presionada la cera para sellarla.'
    }
  };
  /* Spain: the Mexican words with Spain's (Mantén pulsado, the present
     perfect for what has just happened), as the app's StringsEsEs and the
     site's play.js. The house lines stay the Spanish column of LINES. */
  STRINGS['es-es'] = Object.assign({}, STRINGS.es, {
    // Open When letters (Spain): generated by gen_web.py.
    titleWhen: "Una carta para ti, para abrir en su momento",
    letterFrom: "Una carta de {from}",
    lockedUntil: "Con candado hasta {moment} {zone}",
    lockedAria: "Esta carta tiene candado hasta {moment} {zone}",
    opensIn: "Se abre en {t}",
    readyNow: "Ha llegado el momento. Ábrela.",
    units: {"d": ["día", "días"], "h": ["hora", "horas"], "m": ["minuto", "minutos"], "s": ["segundo", "segundos"]},
    whenAll: {"push": "Ábrela cuando necesites un empujoncito", "smile": "Ábrela cuando necesites una sonrisa", "courage": "Ábrela cuando necesites valor", "corner": "Ábrela cuando necesites a alguien de tu lado", "hug": "Ábrela cuando necesites un abrazo", "miss": "Ábrela cuando me eches de menos", "big": "Ábrela antes de algo grande", "fresh": "Ábrela cuando empieces algo nuevo", "friend": "Ábrela cuando necesites compañía", "hard": "Ábrela cuando tengas un día difícil", "doubt": "Ábrela cuando dudes de ti", "night": "Ábrela cuando no puedas dormir", "win": "Ábrela cuando algo salga bien", "big_day": "Ábrela cuando llegue el gran día", "done": "Ábrela cuando lo hayas logrado"},
    // end Open When letters (Spain)
    letterOffline: 'Esta carta no se puede abrir en este momento. Comprueba tu conexión a internet o vuelve a intentarlo más tarde.',
    sealAria: 'Mantén pulsado el sello para romperlo',
    picked: '{from} ha elegido esta frase para ti.',
    badTitle: 'Esta carta no ha llegado completa.',
    badBody: 'Pídele a quien te la ha mandado que la envíe de nuevo, o descarga la app y sella una tú.',
    holdToSeal: 'Mantén pulsado para sellar',
    sealHint: 'Mantén pulsada la cera para sellarla.',
    needNames: 'Escribe los dos nombres y mantén pulsada la cera para sellarla.',
    needName: 'Escribe su nombre y mantén pulsada la cera para sellarla.',
    message: '{to}, he pensado en ti al leer esto.'
  });
  // The moments the letters added, in each language's words; an older
  // envelope's moments keep the words they were sent with.
  Object.keys(STRINGS).forEach(function (l) {
    var s = STRINGS[l];
    if (s.whenAll) s.when = Object.assign({}, s.whenAll, s.when);
  });
  /* Spain Spanish reads Mexico's Spanish wherever it has nothing of its own
     (the house lines' column). */
  var SAME_AS = { 'es-es': 'es' };

  /* The reader's language from a browser tag and the page's path: Spanish is
     Spain's only when the tag says Spain (es-ES) or the page is under
     /es-es/, and Mexico's for every other Spanish, as the app and play.js
     do. Anything else is English. */
  function readerLang(tag, path) {
    var t = String(tag || '').toLowerCase();
    if (/^\/es-es(\/|$)/.test(String(path || '')) || t.indexOf('es-es') === 0) return 'es-es';
    return t.indexOf('es') === 0 ? 'es' : 'en';
  }

  /* The language the page speaks: the sender's, else the reader's. Spanish
     is one language with two sets of words, so a Spanish envelope (the app
     writes `es` from Mexico and Spain alike) is shown in the reader's
     Spanish when the reader reads Spanish. */
  function pageLang(sent, reader) {
    var l = sent || reader;
    if ((SAME_AS[l] || l) === 'es' && (SAME_AS[reader] || reader) === 'es') return reader;
    return l;
  }

  /* ====================================================== pure functions */

  function b64urlEncode(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function b64urlDecode(s) {
    if (!/^[A-Za-z0-9_-]*$/.test(s) || s.length % 4 === 1) throw new Error('alphabet');
    var b64 = s.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    // fatal: a link cut short in the middle of a multi-byte name is broken,
    // not something to render with replacement characters.
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }

  // Length the way a reader counts it: an emoji or a Hebrew letter is one.
  function chars(s) { return Array.from(s).length; }

  var CONTROL = /[\u0000-\u001f\u007f]/;
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  function validName(s) {
    if (typeof s !== 'string') return null;
    var t = s.trim();
    var n = chars(t);
    if (n < 1 || n > MAX_NAME || CONTROL.test(t)) return null;
    return t;
  }

  /* Checks a decoded object and returns the envelope, or {error: reason}. */
  function validate(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return { error: 'field' };
    if (obj.v !== 1) return { error: 'version' };

    var to = validName(obj.to);
    var from = validName(obj.from);
    if (!to || !from) return { error: 'field' };

    if (typeof obj.t !== 'string') return { error: 'field' };
    var t = obj.t.replace(/\r\n?/g, '\n');
    if (!t.trim() || chars(t) > MAX_TEXT) return { error: 'field' };

    var a = obj.a === undefined ? null : obj.a;
    if (a !== null) {
      if (typeof a !== 'string') return { error: 'field' };
      a = a.trim();
      if (chars(a) > 200) return { error: 'field' };
      if (!a) a = null;
    }

    var q = obj.q === undefined ? null : obj.q;
    if (q !== null && (typeof q !== 'string' || !UUID.test(q))) return { error: 'field' };

    var o = obj.o === undefined ? false : obj.o;
    if (typeof o !== 'boolean') return { error: 'field' };

    var env = { v: 1, to: to, from: from, t: t, a: a, q: q ? q.toLowerCase() : null, o: o };

    // Prototype additions. Absent in older links; checked when present.
    if (obj.p !== undefined && obj.p !== null) {
      if (typeof obj.p !== 'string' || !obj.p.trim() || chars(obj.p) > MAX_TEXT) return { error: 'field' };
      env.p = obj.p.replace(/\r\n?/g, '\n');
    }
    if (obj.n !== undefined && obj.n !== null) {
      if (typeof obj.n !== 'number' || !Number.isInteger(obj.n) || obj.n < 1 || obj.n > 99999) return { error: 'field' };
      env.n = obj.n;
    }
    // An unknown "open when" key is ignored rather than fatal: a newer app
    // may know a key this page does not yet.
    if (typeof obj.w === 'string' && WHEN_KEYS.indexOf(obj.w) !== -1) env.w = obj.w;
    if (obj.l !== undefined && obj.l !== null) {
      if (typeof obj.l !== 'string') return { error: 'field' };
      if (obj.l === 'en' || obj.l === 'es' || obj.l === 'es-es') env.l = obj.l;
    }
    // The sender's look. Decoration, so a bad value drops the field and
    // never the envelope.
    if (typeof obj.b === 'string' && BG_ID.test(obj.b)) env.b = obj.b;
    if (typeof obj.c === 'string' && HEX.test(obj.c)) env.c = obj.c;
    var m = cleanNote(obj.m);
    if (m) env.m = m;
    // The sender's own words: a few lines under the line, kept
    // as written. Decoration too: a bad one is dropped, never the letter.
    var x = cleanWords(obj.x);
    if (x) env.x = x;
    if (typeof obj.i === 'string' && PHOTO_ID.test(obj.i)) env.i = obj.i;
    // Addressed to nobody in particular: "For you", and `to` is only a
    // placeholder for a page that does not know this.
    if (obj.y === true) env.y = true;
    // Open When letters: the paper, its texture, the stickers
    // and the lock. Each is decoration: a bad one is dropped.
    if (typeof obj.g === 'string' && (HEX.test(obj.g) || PAPERS.hasOwnProperty(obj.g))) env.g = obj.g;
    if (typeof obj.tx === 'string' && TEXTURES.indexOf(obj.tx) !== -1) env.tx = obj.tx;
    if (Array.isArray(obj.s)) {
      // The first four, as the app takes them, then any it cannot place left off.
      var placed = obj.s.slice(0, MAX_STICKERS).map(placedSticker).filter(Boolean);
      if (placed.length) env.s = placed;
    } else if (typeof obj.s === 'string' && stickerIndex(obj.s) !== -1) env.s = obj.s;
    if (typeof obj.u === 'number' && Number.isInteger(obj.u) && obj.u >= LOCK_MIN && obj.u <= LOCK_MAX) env.u = obj.u;
    return env;
  }

  function stickerIndex(key) {
    for (var i = 0; i < STICKERS.length; i++) if (STICKERS[i][0] === key) return i;
    return -1;
  }

  /* [key, x, y] to a placed sticker, or null: x 0-100 and y 0-200, both
     whole percentages of the letter's width, as the app's PlacedSticker. */
  function placedSticker(raw) {
    if (!Array.isArray(raw) || raw.length !== 3) return null;
    var k = raw[0], x = raw[1], y = raw[2];
    if (typeof k !== 'string' || stickerIndex(k) === -1) return null;
    if (typeof x !== 'number' || typeof y !== 'number' || !Number.isInteger(x) || !Number.isInteger(y)) return null;
    if (x < 0 || x > 100 || y < 0 || y > 200) return null;
    return [k, x, y];
  }

  /* An Open When letter rather than an older envelope: anything a
     letter carries and an envelope never did. */
  function isLetter(env) {
    if (!env || env.error) return false;
    return !!(env.x || env.g || env.tx || env.s || env.u || (env.w && LETTER_WHEN.indexOf(env.w) !== -1));
  }

  /* The paper's color, and the ruled lines a shade of it toward blue (the
     app's LetterLook.ruleOn). */
  function paperColor(env) {
    var g = env && env.g;
    if (g && HEX.test(g)) return g.toUpperCase();
    return PAPERS[g] || PAPERS.cream;
  }
  function ruleColor(paper) {
    var a = parseInt(paper.slice(1), 16), b = 0x6C86B0, t = 0.22, out = '#';
    for (var sh = 16; sh >= 0; sh -= 8) {
      var c = Math.round(((a >> sh) & 255) + (((b >> sh) & 255) - ((a >> sh) & 255)) * t);
      out += (c < 16 ? '0' : '') + c.toString(16);
    }
    return out.toUpperCase();
  }

  /* A sticker's emoji, and its tilt in radians: a little crooked, each its
     own way, from its place in the app's list. */
  function stickerGlyph(key) { var i = stickerIndex(key); return i === -1 ? '' : STICKERS[i][1]; }
  function stickerAngle(key) {
    var i = stickerIndex(key);
    return i === -1 ? 0 : ((i * 37) % 11 - 5) * 0.045;
  }

  /* "Fri, Dec 25, 9:00 AM" in the reader's own clock (the year when it is
     not this one), and their time zone as the app's lockZone writes it:
     "GMT (UTC+0)", "PST (UTC-8)", or just "UTC+1" when the zone has no
     short name of its own. */
  function lockMoment(u, locale, now) {
    var d = new Date(u * 1000), n = now ? new Date(now) : new Date();
    var opts = { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' };
    if (d.getFullYear() !== n.getFullYear()) opts.year = 'numeric';
    try { return new Intl.DateTimeFormat(locale, opts).format(d); }
    catch (e) { return d.toLocaleString(); }
  }
  function lockZone(u, locale) {
    var d = new Date(u * 1000);
    var o = -d.getTimezoneOffset(), a = Math.abs(o);
    var utc = 'UTC' + (o < 0 ? '-' : '+') + Math.floor(a / 60) + (a % 60 ? ':' + (a % 60 < 10 ? '0' : '') + (a % 60) : '');
    var name = '';
    try {
      var parts = new Intl.DateTimeFormat(locale, { timeZoneName: 'short' }).formatToParts(d);
      for (var i = 0; i < parts.length; i++) if (parts[i].type === 'timeZoneName') name = parts[i].value;
    } catch (e) {}
    if (name === 'UTC') return 'UTC';
    return !name || /^(GMT|UTC)[+-]/.test(name) ? utc : name + ' (' + utc + ')';
  }

  /* What is left before a lock opens, in words: "2 days, 3 hours". */
  function countdown(ms, units) {
    var t = Math.max(0, Math.ceil(ms / 1000));
    var d = Math.floor(t / 86400), h = Math.floor(t % 86400 / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
    function say(n, u) { return n + ' ' + units[u][n === 1 ? 0 : 1]; }
    if (d) return say(d, 'd') + (h ? ', ' + say(h, 'h') : '');
    if (h) return say(h, 'h') + (m ? ', ' + say(m, 'm') : '');
    if (m) return say(m, 'm') + (s ? ', ' + say(s, 's') : '');
    return say(s, 's');
  }

  /* A short line written under the name: one line, at most MAX_NOTE
     characters, or nothing. Decoration, so a bad one is dropped, never the
     envelope. The app's EnvelopePayload.cleanNote does the same. */
  var MAX_NOTE = 60;
  function cleanNote(raw) {
    if (typeof raw !== 'string') return null;
    var s = raw.replace(/\s+/g, ' ').trim();
    if (!s || chars(s) > MAX_NOTE) return null;
    return s;
  }

  var MAX_WORDS = 300;
  function cleanWords(raw) {
    if (typeof raw !== 'string') return null;
    var s = raw.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ')
      .replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (!s || chars(s) > MAX_WORDS) return null;
    return s;
  }

  /* ------------------------------------------------------- short links */

  /* The Worker. On this machine only (localhost), ?keys=http://localhost:8787
     points the page at a local copy for testing; mydailies.app never reads it. */
  var WORKER = (function () {
    var live = 'https://envelope-links.hi-569.workers.dev';
    try {
      if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return live;
      var k = new URLSearchParams(location.search).get('keys');
      return k && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(k) ? k : live;
    } catch (e) { return live; }
  })();
  var STORE = WORKER + '/v1/envelopes';
  var PHOTOS = WORKER + '/v1/photos';
  var LETTERS = WORKER + '/v3/letters';
  var PHOTO_ID = /^[A-Za-z0-9_-]{8}$/;
  var SHORT_RE = /^[A-Za-z0-9_-]{8}\.[A-Za-z0-9_-]{22}$/;
  // A letter's link: a 10-character id, so it never reads as an envelope's.
  var LETTER_RE = /^[A-Za-z0-9_-]{10}\.[A-Za-z0-9_-]{22}$/;
  var BOX_RE = /^[A-Za-z0-9_-]{40,}$/;
  // A letter's outside: what is written on the envelope.
  var OUTSIDE = ['v', 'to', 'from', 'n', 'w', 'l', 'm', 'y'];

  function b64urlBytes(s) {
    var b64 = s.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function bytesB64url(bytes) {
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  /* The JSON in a stored box: a 12-byte nonce, then AES-GCM ciphertext and
     tag, all base64url. Rejects when the key does not open it. */
  function openBytes(b, key) {
    return crypto.subtle.importKey('raw', b64urlBytes(key), 'AES-GCM', false, ['decrypt'])
      .then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12)); });
  }
  function openBox(box, key) {
    return openBytes(b64urlBytes(box), key)
      .then(function (plain) { return new TextDecoder('utf-8', { fatal: true }).decode(plain); });
  }

  /* The sender's own photo, as an object URL for <img> and the stamp, or
     null when it cannot be fetched or opened (the house photograph then). */
  function fetchPhoto(id, key) {
    return withTimeout(fetch(PHOTOS + '/' + id), 10000).then(function (r) {
      if (!r.ok) throw new Error('photo ' + r.status);
      return r.arrayBuffer();
    }).then(function (buf) {
      return openBytes(new Uint8Array(buf), key);
    }).then(function (jpeg) {
      return URL.createObjectURL(new Blob([jpeg], { type: 'image/jpeg' }));
    }).catch(function () { return null; });
  }

  /* Locks a JSON string with key (16 bytes): the box, base64url. */
  function lockJson(json, key) {
    var iv = crypto.getRandomValues(new Uint8Array(12));
    return crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt'])
      .then(function (k) { return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(json)); })
      .then(function (ct) {
        var all = new Uint8Array(12 + ct.byteLength);
        all.set(iv, 0);
        all.set(new Uint8Array(ct), 12);
        return bytesB64url(all);
      });
  }

  /* Locks a JSON string with a new key: {box, key}, as the app does. */
  function sealBox(json) {
    var key = crypto.getRandomValues(new Uint8Array(16));
    return lockJson(json, key).then(function (box) { return { box: box, key: bytesB64url(key) }; });
  }

  /* A letter's JSON object to {outside, inside}: what is written on the
     envelope, and everything else. `u` goes in neither: a letter's
     lock is the server's. */
  function splitLetter(obj) {
    var out = {}, ins = {};
    Object.keys(obj).forEach(function (k) {
      if (k === 'u') return;
      (OUTSIDE.indexOf(k) !== -1 ? out : ins)[k] = obj[k];
    });
    return { outside: out, inside: ins };
  }
  /* The two halves back to one object: outside keys only from the outside,
     the rest only from the inside. */
  function mergeLetter(out, ins) {
    var o = {};
    OUTSIDE.forEach(function (k) { if (out && Object.prototype.hasOwnProperty.call(out, k)) o[k] = out[k]; });
    Object.keys(ins || {}).forEach(function (k) { if (OUTSIDE.indexOf(k) === -1 && k !== 'u') o[k] = ins[k]; });
    return o;
  }
  /* What can be shown of a letter before its inside comes: the
     envelope's outside, validated, with no line and no words. */
  function outsideEnv(out) {
    if (!out || typeof out !== 'object' || Array.isArray(out)) return { error: 'field' };
    var env = validate(mergeLetter(out, { t: '.' }));
    if (env.error) return env;
    env.t = '';
    return env;
  }

  /* A letter's two boxes from the store: {outside, inside}, or {outside,
     locked: {unlock, now}} while it holds the inside back. Rejects with
     missing (no such id) or fetch (no answer, or not one it would give). */
  function fetchLetter(id) {
    return withTimeout(fetch(LETTERS + '/' + id, { cache: 'no-store' }), 10000).then(function (r) {
      if (r.status === 404) throw 'missing';
      if (r.status !== 200 && r.status !== 423) throw 'fetch';
      return r.json().then(function (j) {
        if (!j || typeof j.outside !== 'string' || !BOX_RE.test(j.outside)) throw 'fetch';
        if (r.status === 423) {
          if (!Number.isInteger(j.unlock) || !Number.isInteger(j.now)) throw 'fetch';
          return { outside: j.outside, locked: { unlock: j.unlock, now: j.now } };
        }
        if (typeof j.inside !== 'string' || !BOX_RE.test(j.inside)) throw 'fetch';
        return { outside: j.outside, inside: j.inside };
      });
    }).catch(function (e) { throw typeof e === 'string' ? e : 'fetch'; });
  }

  /* A letter's link (#<id>.<key>) to {raw, env, photo}, as fetchShort.
     Rejects with {reason, outside, lock}: reason locked (lock is the
     server's {unlock, now}, outside the envelope's outside, shown sealed),
     fetch, missing, decode, decrypt or a validate() reason. */
  function fetchLetterLink(fragment) {
    var dot = fragment.indexOf('.');
    var id = fragment.slice(0, dot), key = fragment.slice(dot + 1);
    if (!window.crypto || !crypto.subtle) return Promise.reject({ reason: 'decrypt' });
    function parse(json) {
      var obj;
      try { obj = JSON.parse(json); } catch (e) { throw { reason: 'decode' }; }
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw { reason: 'decode' };
      return obj;
    }
    return fetchLetter(id).then(function (got) {
      return openBox(got.outside, key).then(parse, function () { throw { reason: 'decrypt' }; }).then(function (outside) {
        var out = outsideEnv(outside);
        if (out.error) throw { reason: out.error };
        if (got.locked) throw { reason: 'locked', lock: got.locked, outside: out };
        return openBox(got.inside, key).then(parse, function () { throw { reason: 'decrypt' }; }).then(function (inside) {
          var merged = mergeLetter(outside, inside);
          var env = validate(merged);
          if (env.error) throw { reason: env.error };
          var done = { raw: b64urlEncode(JSON.stringify(merged)), env: env, photo: null };
          if (!env.i) return done;
          return fetchPhoto(env.i, key).then(function (url) { done.photo = url; return done; });
        });
      });
    }, function (reason) { throw { reason: reason }; });
  }

  /* Seals an Open When letter (letterJson's object, `u` and all) to its
     link: a new key locks the outside and the inside, both go to the store
     with the unlock (seconds since the epoch, 0 for at once), and the key
     goes only into the link. Rejects when it cannot be stored. There is no
     long link to fall back on: a lock in a long link could be read past or
     edited away. */
  function sealLetter(obj, origin) {
    var parts = splitLetter(obj);
    var unlock = typeof obj.u === 'number' && obj.u > 0 ? Math.floor(obj.u) : 0;
    var key = crypto.getRandomValues(new Uint8Array(16));
    return Promise.all([lockJson(JSON.stringify(parts.outside), key), lockJson(JSON.stringify(parts.inside), key)])
      .then(function (boxes) {
        return withTimeout(fetch(LETTERS, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ outside: boxes[0], inside: boxes[1], unlock: unlock })
        }), 8000);
      }).then(function (r) {
        if (r.status !== 201) throw new Error('http_' + r.status);
        return r.json();
      }).then(function (j) {
        var frag = (j && j.id) + '.' + bytesB64url(key);
        if (!LETTER_RE.test(frag)) throw new Error('bad_reply');
        return origin + '/sealed/#' + frag;
      });
  }

  function withTimeout(promise, ms) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error('timeout')); }, ms);
      promise.then(function (v) { clearTimeout(t); resolve(v); }, function (e) { clearTimeout(t); reject(e); });
    });
  }

  /* A short fragment to {raw, env}: raw is the envelope as a long payload
     (what the app's dailies:// link takes). Rejects with a reason: missing
     (no such id), fetch (no answer) or decrypt (the key does not open it). */
  function fetchShort(fragment) {
    var dot = fragment.indexOf('.');
    var id = fragment.slice(0, dot), key = fragment.slice(dot + 1);
    if (!window.crypto || !crypto.subtle) return Promise.reject('decrypt');
    return withTimeout(fetch(STORE + '/' + id), 10000).then(function (r) {
      if (r.status === 404) throw 'missing';
      if (!r.ok) throw 'fetch';
      return r.json();
    }, function () { throw 'fetch'; }).then(function (j) {
      return openBox(j.box, key).catch(function () { throw 'decrypt'; });
    }).then(function (json) {
      var obj;
      try { obj = JSON.parse(json); } catch (e) { throw 'decode'; }
      var env = validate(obj);
      if (env.error) throw env.error;
      var done = { raw: b64urlEncode(json), env: env, photo: null };
      if (!env.i) return done;
      return fetchPhoto(env.i, key).then(function (url) { done.photo = url; return done; });
    });
  }

  /* The fragment (without the #) to an envelope, or {error: reason}. */
  function decode(fragment) {
    var s = (fragment || '').replace(/^#/, '').replace(/\s+/g, '').replace(/=+$/, '');
    if (!s) return { error: 'empty' };
    if (s.length > 8000) return { error: 'decode' };
    var json, obj;
    try { json = b64urlDecode(s); } catch (e) { return { error: 'decode' }; }
    try { obj = JSON.parse(json); } catch (e) { return { error: 'decode' }; }
    return validate(obj);
  }

  /* An envelope object to the payload string that follows the #. */
  function encode(env) {
    return b64urlEncode(JSON.stringify(env));
  }

  /* Quote size in px on a 402px-wide card; the card scales it with its
     width. The same steps the app's share card uses. */
  function textSize(len) {
    if (len <= 80) return 33;
    if (len <= 160) return 27;
    if (len <= 260) return 22;
    return 18;
  }

  function personalize(template, name) {
    return String(template).split('{name}').join(name);
  }

  /* 3 -> "third" (or "tercer"); past ten, "No. 14". */
  function ordinal(n, lang) {
    var S = STRINGS[lang] || STRINGS.en;
    if (n >= 1 && n <= 10) return S.ordinals[n - 1];
    return S.postmark.replace('{n}', String(n));
  }

  /* What the letter, the card and the stamp are printed with: the sender's
     photograph or gradient, else their flat color, else the house
     photograph. {src} for a picture, {gradient: [top, bottom]} for a
     gradient, {color} for a flat color. */
  function lookFor(env) {
    var b = env && env.b ? (RETIRED[env.b] || env.b) : null;
    if (b && BACKGROUNDS.indexOf(b) !== -1) {
      return { src: '/img/wallpapers/bg/' + b.replace(/_/g, '-') + '.jpg', color: null };
    }
    if (b && GRADIENTS[b]) return { src: null, color: null, gradient: GRADIENTS[b] };
    if (env && env.c && HEX.test(env.c)) return { src: null, color: env.c };
    return { src: HOUSE, color: null };
  }

  /* A gradient as Flutter paints LinearGradient(begin: Alignment(-0.5, -1),
     end: Alignment(0.5, 1)) on a box w wide and h tall: the colors run
     between those two points, at right angles to the line through them.
     CSS measures its gradient line differently, so the angle and the two
     stops are worked out from the box's shape. */
  function gradientCss(colors, w, h) {
    var dx = 0.5 * w, dy = h, d = Math.sqrt(dx * dx + dy * dy);
    var ang = Math.atan2(dx, -dy);
    var L = Math.abs(w * Math.sin(ang)) + Math.abs(h * Math.cos(ang));
    var half = 0.5 * d / L;
    return 'linear-gradient(' + (ang * 180 / Math.PI).toFixed(2) + 'deg, ' +
      colors[0] + ' ' + ((0.5 - half) * 100).toFixed(2) + '%, ' +
      colors[1] + ' ' + ((0.5 + half) * 100).toFixed(2) + '%)';
  }

  /* The text message a link sealed on this page travels in. split/join, not
     replace, so a name like "$&" stays a name. */
  function messageFor(to, link, lang) {
    var S = STRINGS[lang] || STRINGS.en;
    return S.message.split('{to}').join(to) + '\n' + link;
  }

  function platformGuess() {
    var ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/i.test(ua)) return 'android';
    return 'desktop';
  }

  /* ------------------------------------------ the Open When composer */
  /* What the web composer offers and sends, in the app's terms:
     lib/models/envelope.dart (OpenWhen.offered, the payload's keys),
     lib/widgets/open_when_letter.dart (LetterLook.sheet, LetterLook.mixed)
     and lib/screens/envelope_screen.dart (_spots, _addSticker). Keep in step
     with the app. */

  // The hand of envelopes, in its order; then no moment, then their own.
  var FAN_MOMENTS = ['push', 'smile', 'courage', 'corner', 'hug', 'miss'];
  // The sticker sheet, in its order.
  var STICKER_SHEET = ['muscle', 'glowing_star', 'trophy', 'rocket', 'target', 'mountain', 'seedling', 'fire',
    'raised_hands', 'clap', 'heart', 'confetti', 'hug', 'hugging', 'love_letter', 'sunflower', 'sun', 'rainbow',
    'clover', 'sparkles', 'butterfly', 'party', 'moon'];
  // Where a new sticker goes: the first spot with no sticker near it, as
  // shares of the letter's width.
  var STICKER_SPOTS = [[0.86, 0.1], [0.14, 0.62], [0.86, 0.98], [0.12, 0.1], [0.5, 1.02]];

  /* A paper of the writer's own: [hue] round the wheel at the app's strength
     (0.45), from LetterLook.mixed, as #rrggbb. Null hue is plain cream. */
  function paperHex(hue) {
    if (hue === null || hue === undefined) return null;
    var H = ((hue % 360) + 360) % 360, s = 0.25 + 0.6 * 0.45, l = 0.95 - 0.17 * 0.45;
    var a = s * Math.min(l, 1 - l);
    function f(n) {
      var k = (n + H / 30) % 12;
      var c = Math.round((l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255);
      return (c < 16 ? '0' : '') + c.toString(16);
    }
    return '#' + f(0) + f(8) + f(4);
  }

  /* A house line with no name in it yet: "{name}, you are early" reads
     "You are early", "You are not behind, {name}." reads "You are not
     behind." */
  function namelessLine(p) {
    return String(p)
      .replace(/^\{name\},\s*(\S)/, function (m, c) { return c.toLocaleUpperCase(); })
      .replace(/,\s*\{name\}(?=[.!?…]|$)/g, '')
      .split('{name}').join('')
      .replace(/ {2,}/g, ' ').trim();
  }

  /* The next whole five minutes after [ms] (the app's LockChooser._round5). */
  function nextFive(ms) {
    var d = new Date(ms);
    d.setSeconds(0, 0);
    d.setMinutes(d.getMinutes() + 5 - d.getMinutes() % 5);
    return d.getTime();
  }

  /* A sticker put on: the list after it, as the app's _addSticker. Each is
     [key, x, y], the center as shares of the letter's width. A fifth takes
     the first one's place. */
  function addSticker(list, key) {
    var spot = null;
    for (var i = 0; i < STICKER_SPOTS.length && !spot; i++) {
      var p = STICKER_SPOTS[i];
      var clear = list.every(function (o) { return Math.abs(o[1] - p[0]) + Math.abs(o[2] - p[1]) > 0.2; });
      if (clear) spot = p;
    }
    if (!spot) spot = STICKER_SPOTS[0];
    var out = list.slice();
    if (out.length >= MAX_STICKERS) { spot = [out[0][1], out[0][2]]; out.shift(); }
    out.push([key, spot[0], spot[1]]);
    return out;
  }

  /* The envelope a letter written on this page goes out as, in the app's
     field order, or null when it would not open. o is:
       to, from      the names as typed
       line          {id, p, t, a, own}: the line, with its {name}
                     template (p) or as it reads (t), its author, and own
                     when the writer wrote it themselves; id only when it
                     is a corpus id
       n, l          the thread's count and the page's language
       b             the background the line was picked on, by the app's id
       words         the writer's own words (x)
       paper         #rrggbb, or null for plain cream
       texture       cotton, linen, laid, handmade or null (tx)
       stickers      [[key, x, y]] with x and y as shares of the width (s)
       moment        one of FAN_MOMENTS (w), or null
       own           their own moment's words after "Open when" (m)
       lockAt        not before this, in ms since the epoch (u)
     Plain cream travels as g: "cream", which the app leaves out: a letter
     with nothing else on it would otherwise read on /sealed/ as an older
     envelope, and the app reads cream the same either way. */
  function letterJson(o) {
    var to = validName(o.to), from = validName(o.from), line = o.line;
    if (!to || !from || !line || !(line.p || line.t)) return null;
    var p = line.p && line.p.indexOf('{name}') !== -1 ? line.p : null;
    var obj = { v: 1, to: to, from: from, t: p ? personalize(p, to) : (line.t || line.p), a: line.a || null,
      q: line.id && UUID.test(line.id) ? line.id.toLowerCase() : null, o: !!line.own };
    if (p) obj.p = p;
    if (o.n) obj.n = o.n;
    if (o.moment && FAN_MOMENTS.indexOf(o.moment) !== -1) obj.w = o.moment;
    if (o.l === 'en' || o.l === 'es' || o.l === 'es-es') obj.l = o.l;
    if (o.b && BG_ID.test(o.b)) obj.b = o.b;
    if (!obj.w && o.own) {
      var m = cleanNote('Open when ' + o.own);
      if (m && m !== 'Open when') obj.m = m;
    }
    var x = cleanWords(o.words);
    if (x) obj.x = x;
    obj.g = o.paper && HEX.test(o.paper) ? o.paper.toLowerCase() : 'cream';
    if (o.texture && TEXTURES.indexOf(o.texture) !== -1) obj.tx = o.texture;
    var s = (o.stickers || []).slice(0, MAX_STICKERS).map(function (st) {
      return [st[0], Math.round(Math.max(0, Math.min(1, st[1])) * 100), Math.round(Math.max(0, Math.min(2, st[2])) * 100)];
    }).filter(placedSticker);
    if (s.length) obj.s = s;
    if (o.lockAt) {
      var u = Math.floor(o.lockAt / 1000);
      if (u >= LOCK_MIN && u <= LOCK_MAX) obj.u = u;
    }
    return validate(obj).error ? null : obj;
  }

  window.DailiesEnvelope = {
    paperHex: paperHex,
    namelessLine: namelessLine,
    nextFive: nextFive,
    addSticker: addSticker,
    letterJson: letterJson,
    FAN_MOMENTS: FAN_MOMENTS,
    STICKER_SHEET: STICKER_SHEET,
    sealLetter: sealLetter,
    validName: validName,
    cleanNote: cleanNote,
    PAPERS: PAPERS,
    HOUSE: HOUSE,
    decode: decode,
    encode: encode,
    validate: validate,
    textSize: textSize,
    personalize: personalize,
    ordinal: ordinal,
    readerLang: readerLang,
    pageLang: pageLang,
    lookFor: lookFor,
    isLetter: isLetter,
    paperColor: paperColor,
    ruleColor: ruleColor,
    stickerGlyph: stickerGlyph,
    stickerAngle: stickerAngle,
    lockMoment: lockMoment,
    lockZone: lockZone,
    countdown: countdown,
    gradientCss: gradientCss,
    GRADIENTS: GRADIENTS,
    messageFor: messageFor,
    openBox: openBox,
    openBytes: openBytes,
    sealBox: sealBox,
    lockJson: lockJson,
    splitLetter: splitLetter,
    mergeLetter: mergeLetter,
    outsideEnv: outsideEnv,
    fetchLetter: fetchLetter,
    fetchLetterLink: fetchLetterLink,
    SHORT_RE: SHORT_RE,
    LETTER_RE: LETTER_RE,
    OUTSIDE: OUTSIDE,
    BACKGROUNDS: BACKGROUNDS,
    LINES: LINES,
    STRINGS: STRINGS
  };

  /* ========================================================== the page */

  var root = document.getElementById('envelope-page');
  if (!root) return; // loaded by the test page: pure functions only

  // A letter or a short link is fetched and opened first; a long link
  // decodes at once.
  var HASH = location.hash.replace(/^#/, '');
  if (LETTER_RE.test(HASH)) {
    var letterId = HASH.split('.')[0];
    fetchLetterLink(HASH).then(function (r) { boot(HASH, r.raw, r.env, true, r.photo, { id: letterId }); },
      function (e) {
        e = e || {};
        // Locked: the envelope shows sealed from its outside, with no line
        // and no words in it (the server has not sent them).
        if (e.reason === 'locked' && e.outside) {
          boot(HASH, '', e.outside, true, null, { id: letterId, lock: e.lock });
        } else if (e.reason === 'fetch') {
          // No answer: a sealed envelope with nothing written on it yet.
          boot(HASH, '', { v: 1, to: '', from: '', t: '', a: null, q: null, o: false }, true, null,
            { id: letterId, offline: true, blank: true });
        } else boot(HASH, '', { error: e.reason || 'fetch' }, true, null, { id: letterId });
      });
  } else if (SHORT_RE.test(HASH)) {
    fetchShort(HASH).then(function (r) { boot(HASH, r.raw, r.env, true, r.photo, null); },
      function (reason) { boot(HASH, '', { error: typeof reason === 'string' ? reason : 'fetch' }, true, null, null); });
  } else {
    boot(HASH, HASH, decode(HASH), false, null, null);
  }

  /* The page itself, once the envelope is known. RAW is the envelope as a
     long payload (for the app's dailies:// link). KEYED is null for a long
     or short link, and for an Open When letter {id}, with lock (the
     server's {unlock, now}) while it holds the inside back, or offline (no
     answer; blank when not even the outside came). Not re-indented, to keep
     its history readable. */
  function boot(HASH, RAW, ENV, SHORT, PHOTO, KEYED) {

  var params = new URLSearchParams(location.search);
  var AUTO = params.get('auto'); // debug: 1 opens, compose opens the composer
  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PLATFORM = platformGuess();
  var LANG = pageLang(ENV && ENV.l, readerLang(navigator.language, location.pathname));
  var S = STRINGS[LANG];
  var shownAt = Date.now();

  document.documentElement.lang = LANG === 'es-es' ? 'es-ES' : LANG;
  // Only the letter composers make letter links.
  var LETTER = !!KEYED || isLetter(ENV);
  document.title = LETTER && S.titleWhen ? S.titleWhen : S.title;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  function text(el, s) { if (el) el.textContent = s; return el; }

  /* Writes a template into el, each {var} as its own dir="auto" span. */
  function fill(el, template, vars) {
    if (!el) return;
    el.textContent = '';
    var parts = template.split(/(\{[a-z]+\})/);
    parts.forEach(function (p) {
      var m = /^\{([a-z]+)\}$/.exec(p);
      if (m && vars[m[1]] !== undefined) {
        var span = document.createElement('span');
        span.className = 'nm';
        span.setAttribute('dir', 'auto');
        span.textContent = vars[m[1]];
        el.appendChild(span);
      } else if (p) {
        el.appendChild(document.createTextNode(p));
      }
    });
  }

  function track(kind, props) {
    try {
      if (window.dailiesAnalytics && window.dailiesAnalytics.envelope) window.dailiesAnalytics.envelope(kind, props);
    } catch (e) {}
  }

  function baseProps() {
    return {
      own: !!ENV.o,
      has_author: !!ENV.a,
      text_length: chars(ENV.t),
      quote_id: ENV.q || null,
      thread_n: ENV.n || null,
      open_when: ENV.w || null,
      short: SHORT,
      keyed: !!KEYED,
      // The sender's own photo: shown, or named but not fetched or opened.
      photo: ENV.i ? (PHOTO ? 'shown' : 'failed') : null,
      // The wax: the sender's initial, or the quote mark.
      seal: window.DailiesSeal && window.DailiesSeal.initialOf(ENV.from) ? 'initial' : 'mark'
    };
  }

  function cta(action, extra) {
    var p = { action: action, platform_guess: PLATFORM, short: SHORT, keyed: !!KEYED };
    if (extra) for (var k in extra) p[k] = extra[k];
    track('cta', p);
  }

  /* Lets consent.js show its banner. Not while the composer is open - the
     banner is a modal and would land on top of somebody mid-sentence - and
     never on a ?auto= debug view, which then loads nothing at all. */
  var consentReleased = false, consentWanted = false;
  function releaseConsent() {
    consentWanted = true;
    if (consentReleased || AUTO) return;
    if (sheetIsOpen()) return; // the composer's onClose calls back in
    consentReleased = true;
    document.dispatchEvent(new CustomEvent('dailies:consent-ready'));
  }
  function sheetIsOpen() {
    return !!(window.OpenWhenComposer && window.OpenWhenComposer.isOpen());
  }

  // Static chrome.
  $all('[data-s]').forEach(function (el) { text(el, S[el.getAttribute('data-s')]); });
  $all('[data-s-aria]').forEach(function (el) { el.setAttribute('aria-label', S[el.getAttribute('data-s-aria')]); });
  $all('[data-s-placeholder]').forEach(function (el) { el.setAttribute('placeholder', S[el.getAttribute('data-s-placeholder')]); });

  // A quiet "Get Dailies" link, so it never competes with Send one back. It
  // goes to the reader's own store: the App Store on an iPhone or iPad, Google
  // Play on Android. A computer goes to /get/, which offers both badges.
  function wireGetApp(a) {
    var store = PLATFORM === 'android' ? 'google_play' : PLATFORM === 'ios' ? 'app_store' : 'get_page';
    a.href = store === 'google_play' ? PLAY_URL : store === 'app_store' ? (LANG === 'es-es' ? APP_URL_ES_ES : APP_URL) : GET_URL;
    a.addEventListener('click', function () {
      cta('get_app', { store: store });
      $all('.get-note').forEach(function (n) { n.hidden = false; });
    });
  }
  $all('[data-get-app]').forEach(wireGetApp);

  /* ------------------------------------------------------------- invalid */

  if (ENV.error) {
    $('#invalid').hidden = false;
    root.setAttribute('data-state', 'invalid');
    track('invalid', { reason: ENV.error, short: SHORT, keyed: !!KEYED });
    setTimeout(releaseConsent, 1400);
    return;
  }

  /* ------------------------------------------------------------- the card */

  function buildCard(card, line, author, lang) {
    var q = $('.qc-text', card);
    var fs = textSize(chars(line));
    text(q, line);
    q.style.setProperty('--fs', fs);
    card.setAttribute('data-fs', String(fs));
    var by = $('.qc-by', card);
    if (author) { text(by, '- ' + author); by.hidden = false; }
    else { by.textContent = ''; by.hidden = true; }
  }

  /* ------------------------------------------------------ the envelope */

  /* The sender's background on a quote card: a photograph, or a flat color
     under the same scrim (the words are always white). */
  function paintLook(card, look) {
    var img = $('.qc-img', card);
    card.classList.toggle('flat', !!look.color);
    card.classList.toggle('grad', !!look.gradient);
    card.style.backgroundColor = look.color || '';
    card.style.backgroundImage = '';
    if (look.gradient) {
      // The card's own shape: 4:5, or 4:3 for the small one in the composer.
      var land = card.classList.contains('land');
      card.style.backgroundImage = gradientCss(look.gradient, 4, land ? 3 : 5);
    }
    if (look.src) img.src = look.src;
    else img.removeAttribute('src');
  }

  /* The postage stamp: a white perforated edge round the Dailies face.
     Built here because each needs its own mask id. */
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var STAMP_MARK = 'M0.1722 0.9272L0.0828 0.8609Q0.1192 0.8146 0.1589 0.7285Q0.1987 0.6424 0.2235 0.5381Q0.2483 0.4338 0.2351 0.3344Q0.2119 0.3444 0.1921 0.3493Q0.1722 0.3543 0.1523 0.3543Q0.0894 0.3543 0.0447 0.3079Q0.0000 0.2616 0.0000 0.1921Q0.0000 0.0993 0.0546 0.0497Q0.1093 0.0000 0.1821 0.0000Q0.2980 0.0000 0.3576 0.0877Q0.4172 0.1755 0.4172 0.3013Q0.4172 0.3841 0.3858 0.5033Q0.3543 0.6225 0.2997 0.7368Q0.2450 0.8510 0.1722 0.9272ZM0.7550 0.9272L0.6656 0.8609Q0.7020 0.8146 0.7417 0.7285Q0.7815 0.6424 0.8063 0.5381Q0.8311 0.4338 0.8179 0.3344Q0.7947 0.3444 0.7748 0.3493Q0.7550 0.3543 0.7351 0.3543Q0.6722 0.3543 0.6275 0.3079Q0.5828 0.2616 0.5828 0.1921Q0.5828 0.0993 0.6374 0.0497Q0.6921 0.0000 0.7649 0.0000Q0.8808 0.0000 0.9404 0.0877Q1.0000 0.1755 1.0000 0.3013Q1.0000 0.3841 0.9685 0.5033Q0.9371 0.6225 0.8825 0.7368Q0.8278 0.8510 0.7550 0.9272Z';
  var stamps = 0;
  function svgEl(name, attrs, parent) {
    var el = document.createElementNS(SVG_NS, name);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  }
  function paintStamp(box) {
    var W = 100, H = 122, R = 4.5, id = 'perf' + (++stamps);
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
    // The face is the same on every envelope, never the sender's
    // background: the lining's navy, a thin old-gold frame and the lining's
    // gold closing quote mark (Lora's outline, scaled to a width of 1). The
    // app's _StampFace draws the same.
    var ix = 10, iy = 10, iw = W - 20, ih = H - 20;
    svgEl('rect', { x: ix, y: iy, width: iw, height: ih, fill: '#1E2942' }, svg);
    var inset = iw * 0.07, sw = iw * 0.025;
    svgEl('rect', { x: ix + inset, y: iy + inset, width: iw - 2 * inset, height: ih - 2 * inset,
      fill: 'none', stroke: '#C4A062', 'stroke-opacity': 0.85, 'stroke-width': sw }, svg);
    var mw = iw * 0.46, mh = mw * 0.9272;
    svgEl('path', { d: STAMP_MARK, fill: '#C4A062',
      transform: 'translate(' + (ix + (iw - mw) / 2).toFixed(2) + ' ' + (iy + (ih - mh) / 2 - ih * 0.02).toFixed(2) + ') scale(' + mw.toFixed(3) + ')' }, svg);
    box.hidden = false;
  }

  /* "For Dana", in the hand, shrunk for a long name so it stays on the
     paper (and ellipsized past that). */
  function paintName(el, to, anyone) {
    if (anyone) text(el, S.forYou);
    else fill(el, S.forName, { to: to });
    var n = anyone ? chars(S.forYou) : chars(S.forName.replace('{to}', '').trim()) + 1 + chars(to);
    var size = Math.max(5.5, Math.min(11, 84 / (0.37 * n)));
    el.style.setProperty('--nfs', size.toFixed(2) + 'cqw');
  }

  /* "From Amit", where a return address goes, shrunk the same way for a
     long name. Hidden until there is a name to write. */
  function paintFrom(el, from) {
    if (!el) return;
    if (!from) { el.hidden = true; return; }
    fill(el, S.from, { from: from });
    var n = chars(S.from.replace('{from}', '').trim()) + 1 + chars(from);
    var size = Math.max(4.2, Math.min(7, 40 / (0.37 * n)));
    el.style.setProperty('--ffs', size.toFixed(2) + 'cqw');
    el.hidden = false;
  }

  /* The short line under the name, shrunk the same way. */
  function paintNote(el, note) {
    if (!note) { el.hidden = true; return; }
    text(el, note);
    var size = Math.max(3.6, Math.min(6, 84 / (0.37 * chars(note))));
    el.style.setProperty('--mfs', size.toFixed(2) + 'cqw');
    el.hidden = false;
  }

  function paintPostmark(pm, n) {
    if (n >= 2) {
      text($('.pm-n', pm), S.postmark.replace('{n}', String(n)));
      pm.hidden = false;
    } else pm.hidden = true;
  }

  /* ------------------------------------------------ the Open When letter */
  /* The app's OpenWhenLetter, drawn in cqw of the letter's width (the app's
     340-wide sheet, so 1 app unit at that width is 100/340 cqw): paper in
     its color and texture, the line pasted on as a white-bordered print,
     the sender's words in their hand on ruled lines (unsigned, like the
     app's: the name is on the envelope), and the stickers where they were put. */
  function buildLetter() {
    function el(tag, cls, parent) {
      var e = document.createElement(tag);
      if (cls) e.className = cls;
      if (parent) parent.appendChild(e);
      return e;
    }
    var wrap = el('div', 'ow');
    wrap.setAttribute('aria-hidden', 'true');
    var sheet = el('div', 'ow-sheet', wrap);
    var paper = paperColor(ENV);
    sheet.style.setProperty('--paper', paper);
    sheet.style.setProperty('--rule', ruleColor(paper));
    var bg = el('div', 'ow-paper', sheet);
    if (ENV.tx) {
      bg.classList.add('tx');
      bg.style.backgroundImage = 'url("/img/paper/' + ENV.tx + '.png")';
    }
    el('div', 'ow-rules', bg);

    var body = el('div', 'ow-body', sheet);
    var print = el('div', 'ow-print', body);
    var pic = el('div', 'ow-pic', print);
    // The app's stronger scrim for a background of the sender's own.
    if (PHOTO || LOOK.color) pic.classList.add('strong');
    if (LOOK.src) {
      var img = el('img', '', pic);
      img.alt = '';
      img.decoding = 'async';
      img.src = LOOK.src;
    } else if (LOOK.gradient) {
      pic.style.backgroundImage = gradientCss(LOOK.gradient, 79.5, 62.7);
    } else if (LOOK.color) {
      pic.style.backgroundColor = LOOK.color;
    }
    el('div', 'ow-scrim', pic);
    var say = el('div', 'ow-say', pic);
    var line = el('p', 'ow-line', say);
    line.setAttribute('dir', 'auto');
    line.textContent = ENV.t;
    // The app's steps, by the line's length: 21, 17, 14 or 12 on a 260-wide print.
    var n = ENV.t.length;
    line.style.setProperty('--qs', ((n <= 60 ? 21 : n <= 120 ? 17 : n <= 220 ? 14 : 12) * 84 / 260).toFixed(3) + 'cqw');
    if (ENV.a) {
      var by = el('p', 'ow-by', say);
      by.setAttribute('dir', 'auto');
      by.textContent = ENV.a;
    }
    if (ENV.x) {
      var words = el('p', 'ow-words', body);
      words.setAttribute('dir', 'auto');
      words.textContent = ENV.x;
    }

    // Stickers where they were put, their centers in % of the width.
    var need = 0;
    if (Array.isArray(ENV.s)) {
      ENV.s.forEach(function (p) {
        var st = el('span', 'ow-st', sheet);
        st.style.left = (p[1] - 9.5) + 'cqw';
        st.style.top = (p[2] - 9.5) + 'cqw';
        st.style.transform = 'rotate(' + stickerAngle(p[0]).toFixed(3) + 'rad)';
        el('span', '', st).textContent = stickerGlyph(p[0]);
        need = Math.max(need, p[2] + 12);
      });
    } else if (typeof ENV.s === 'string') {
      // One sticker from an earlier build, in the top corner.
      el('span', 'ow-st1', sheet).textContent = stickerGlyph(ENV.s);
    }
    // Tall enough for the lowest sticker.
    if (need) sheet.style.setProperty('--need', need + 'cqw');
    return wrap;
  }

  /* --------------------------------------------------------------- sealed */

  var env = $('#env');
  var sealed = $('#sealed');
  var opened = $('#opened');

  root.setAttribute('data-state', 'sealed');
  sealed.hidden = false;

  var LOOK = PHOTO ? { src: PHOTO, color: null } : lookFor(ENV);

  var BLANK = !!(KEYED && KEYED.blank);
  if (BLANK) text($('#sealedA11y'), said('letterOffline'));
  else fill($('#sealedA11y'), S.sealedA11y, { to: ENV.y ? S.youWord : ENV.to, from: ENV.from });
  $('#seal').setAttribute('aria-label', S.sealAria);

  if (BLANK) text($('.env-for', env), '');
  else paintName($('.env-for', env), ENV.to, ENV.y);
  paintFrom($('.env-from', env), ENV.from);
  // The sender's own line, or, on an older link, its "open when".
  // An Open When letter's moment comes first, then the sender's
  // own short line.
  // A letter's moment that this page's language does not have yet is
  // written in English rather than left off.
  var whenLine = ENV.w ? (S.when[ENV.w] || (LETTER ? STRINGS.en.when[ENV.w] : null)) : null;
  paintNote($('.env-note', env), whenLine || ENV.m || null);
  paintStamp($('.stamp', env));
  paintPostmark($('.postmark', env), ENV.n || 1);
  // The sender's initial pressed into the wax (the quote mark when their
  // name does not start with a letter). Nothing new travels in the link:
  // the initial comes from the name the envelope already carries.
  if (window.DailiesSeal) window.DailiesSeal.apply(env, ENV.from);

  buildCard($('#letterCard'), ENV.t, ENV.a);
  buildCard($('#card'), ENV.t, ENV.a);
  paintLook($('#letterCard'), LOOK);
  paintLook($('#card'), LOOK);

  // An Open When letter: the letter itself goes in the envelope
  // and comes out of it, in place of the card. "Open when" is on the
  // envelope only, never on the letter.
  var openedLetter = null;
  if (LETTER) {
    $('#letterCard').hidden = true;
    $('.letter', env).appendChild(buildLetter());
    openedLetter = buildLetter();
    openedLetter.id = 'letter';
    $('#card').hidden = true;
    $('.o-card', opened).appendChild(openedLetter);
    opened.classList.add('is-letter');
    fill($('#picked'), S.letterFrom || S.picked, { from: ENV.from });
  } else fill($('#picked'), S.picked, { from: ENV.from });
  if (ENV.n && ENV.n >= 2) {
    var th = $('#thread');
    if (ENV.n <= 10) fill(th, S.thread.replace('{ord}', ordinal(ENV.n, LANG)), { from: ENV.from });
    else fill(th, S.threadNo.replace('{n}', String(ENV.n)), { from: ENV.from });
    th.hidden = false;
  }
  fill($('#sendBackLabel'), S.sendBack, { from: ENV.from });

  (function () {
    var p = baseProps();
    // Still locked when shown: the server said so, or a long link's `u`
    // is ahead. How long it still has to wait, in whole hours.
    var until = KEYED && KEYED.lock ? (KEYED.lock.unlock - KEYED.lock.now) * 1000
      : ENV.u ? ENV.u * 1000 - Date.now() : 0;
    p.locked = until > 0;
    if (until > 0) p.hours_left = Math.ceil(until / 3600000);
    // The letter store did not answer, so nobody knows yet.
    if (KEYED && KEYED.offline) p.offline = true;
    track('viewed', p);
  })();

  /* ------------------------------------------------------------ the lock */
  /* An Open When letter can be locked until a moment: until then
     the wax holds and the envelope says when it opens, in the reader's own
     time, with the time left counting down. A letter link's lock is the
     server's: the moment and the clock are the ones it answered with, and
     the letter is not on this page until it hands the inside over, so moving
     this device's clock changes nothing. A long or short link's `u` is
     only checked here. */

  function said(key) { return S[key] || STRINGS.en[key]; }
  var lockLocale = (function () {
    var nav = String(navigator.language || '');
    var want = S.lockedUntil ? (LANG === 'en' ? 'en' : 'es') : 'en';
    return nav.toLowerCase().indexOf(want) === 0 ? nav : (want === 'en' ? 'en-US' : 'es');
  })();
  var lockTimer = 0;
  // Waiting for the server: locked (it said when), or offline (no answer).
  var waiting = !!(KEYED && (KEYED.lock || KEYED.offline));
  var offline = !!(KEYED && KEYED.offline);
  // The server's clock less this device's, as of its last answer.
  var clockOffset = 0;
  function serverSaid(lock) {
    ENV.u = lock.unlock;
    clockOffset = lock.now * 1000 - Date.now();
  }
  if (KEYED && KEYED.lock) serverSaid(KEYED.lock);
  function nowMs() { return Date.now() + clockOffset; }
  function isLocked() { return waiting || (!!ENV.u && nowMs() < ENV.u * 1000); }

  /* Asks the server for the letter again. Once it hands the inside over,
     the page starts over with the letter (a reload: the letter was never
     here to show), and the same when only now the outside came; still
     locked, the moment and the clock are its new answer. */
  var asking = false;
  function askForKey() {
    if (!KEYED || asking) return;
    asking = true;
    fetchLetter(KEYED.id).then(function (k) {
      asking = false;
      if (k.inside || KEYED.blank) { clearInterval(lockTimer); location.reload(); return; }
      serverSaid(k.locked);
      if (offline) { offline = false; paintLock(); }
    }, function (reason) {
      asking = false;
      if (reason === 'missing') { clearInterval(lockTimer); location.reload(); return; }
      if (!offline) { offline = true; paintOffline(); }
    });
  }

  /* No answer from the server: the envelope stays sealed and says so; a
     tap on the wax asks again. */
  function paintOffline() {
    clearInterval(lockTimer);
    var box = $('#lock');
    text($('#lockText'), said('letterOffline'));
    text($('#lockCount'), '');
    $('#seal').setAttribute('aria-label', said('letterOffline'));
    box.hidden = false;
    $('#openBtn').hidden = true;
    env.classList.add('is-locked');
  }

  function paintLock() {
    clearInterval(lockTimer);
    var box = $('#lock');
    var vars = { moment: lockMoment(ENV.u, lockLocale), zone: lockZone(ENV.u, lockLocale) };
    // The day and the zone each kept whole when the line wraps.
    var tag = $('#lockText');
    tag.textContent = '';
    said('lockedUntil').split(/(\{moment\}|\{zone\})/).forEach(function (part) {
      var m = /^\{(moment|zone)\}$/.exec(part);
      if (m) {
        var span = document.createElement('span');
        span.className = 'lock-nb';
        span.textContent = vars[m[1]];
        tag.appendChild(span);
      } else if (part) tag.appendChild(document.createTextNode(part));
    });
    $('#seal').setAttribute('aria-label', said('lockedAria').replace('{moment}', vars.moment).replace('{zone}', vars.zone));
    box.hidden = false;
    $('#openBtn').hidden = true;
    env.classList.add('is-locked');
    tickLock();
    lockTimer = setInterval(tickLock, 1000);
  }
  function tickLock() {
    var left = ENV.u * 1000 - nowMs();
    if (left <= 0) {
      if (waiting) { text($('#lockCount'), said('readyNow')); askForKey(); return; }
      unlock();
      return;
    }
    text($('#lockCount'), said('opensIn').replace('{t}', countdown(left, said('units'))));
  }
  /* The moment has come: the lock goes and the envelope opens as any
     other. */
  function unlock() {
    clearInterval(lockTimer);
    env.classList.remove('is-locked');
    $('#seal').setAttribute('aria-label', S.sealAria);
    $('#lock').hidden = true;
    var btn = $('#openBtn');
    btn.hidden = false;
    anim(btn, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
      { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    var sc = centerOf($('#seal'));
    sparkles.burst(sc.x, sc.y, { count: 18, speed: 160, size: 18, life: 1 });
  }
  /* A try at the wax while it is locked: it holds, with a little shake,
     and the day it opens shows itself. */
  var lockTried = false;
  function nudgeLock() {
    anim($('.seal-body', $('#seal')), [
      { transform: 'rotate(0)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(6deg)' },
      { transform: 'rotate(-4deg)' }, { transform: 'rotate(0)' }
    ], { duration: 420, easing: 'ease-in-out' });
    anim($('.lock-tag'), [{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }],
      { duration: 420, easing: 'ease-out' });
  }

  /* ---------------------------------------------------- hold on the seal */
  /* A tap anywhere on the envelope opens it. Holding the seal fills a ring
     over ~600ms and then cracks it, which is the same opening with a little
     ceremony first. A hold released early is somebody changing their mind,
     so it does nothing. */

  var HOLD_MS = 600;

  /* opts (all optional): ms, how long the hold takes; progress(p), called
     every frame of a hold with 0..1; release(p), a hold let go before the
     end, with how far it got. */
  function holdable(sealEl, onDone, onTap, opts) {
    opts = opts || {};
    var ms = opts.ms || HOLD_MS;
    var ring = $('.seal-ring', sealEl);
    var arc = ring && $('.ring-arc', ring);
    var raf = 0, start = 0, active = false, pid = null, last = 0;

    function paint(p) {
      last = p;
      if (arc) arc.style.strokeDashoffset = String(100 - p * 100);
      if (opts.progress) opts.progress(p);
    }
    function stop() {
      active = false;
      cancelAnimationFrame(raf);
      sealEl.classList.remove('holding');
      var got = last;
      paint(0);
      if (opts.release) opts.release(got);
    }
    function frame(now) {
      if (!active) return;
      var p = Math.min(1, (now - start) / ms);
      paint(p);
      if (p >= 1) {
        active = false;
        sealEl.classList.remove('holding');
        sealEl.classList.add('held');
        try { if (navigator.vibrate) navigator.vibrate(20); } catch (e) {}
        onDone('hold');
        return;
      }
      raf = requestAnimationFrame(frame);
    }
    sealEl.addEventListener('pointerdown', function (e) {
      if (sealEl.disabled || (e.button !== undefined && e.button > 0)) return;
      e.preventDefault();
      // Locked: no ring to fill, the wax just holds.
      if (opts.locked && opts.locked()) { if (onTap) onTap(); return; }
      // A name still being typed: let the keyboard go, so the envelope is
      // in full view while it closes.
      var ae = document.activeElement;
      if (ae && ae !== sealEl && ae.blur && /INPUT|TEXTAREA/.test(ae.tagName)) ae.blur();
      pid = e.pointerId;
      try { sealEl.setPointerCapture(pid); } catch (err) {}
      active = true;
      start = performance.now();
      sealEl.classList.add('holding');
      raf = requestAnimationFrame(frame);
    });
    function up(e) {
      if (!active) return;
      var took = performance.now() - start;
      stop();
      if (e.type === 'pointerup' && took < 220 && onTap) onTap();
    }
    sealEl.addEventListener('pointerup', up);
    sealEl.addEventListener('pointercancel', up);
    sealEl.addEventListener('lostpointercapture', function (e) { if (active) up({ type: 'cancel' }); });
    // The pointer handlers own the seal; a click reaching the envelope from
    // it would open a second time.
    sealEl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (e.detail === 0) onDone('key'); // keyboard
    });
    sealEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  /* ------------------------------------------------------------ sparkles */
  /* The app's star flare (img/envelope/sparkle.webp), thrown and drifted on
     a canvas over the page: a burst when the seal breaks, dust as the
     letter rises, a twinkle when it lands. The same motion as the app's
     widgets/sparkles.dart. Nothing at all under reduced motion. */
  var sparkles = (function () {
    var none = { burst: function () {}, dust: function () {} };
    if (!window.requestAnimationFrame || !document.createElement('canvas').getContext) return none;
    var img = new Image();
    img.src = '/img/envelope/sparkle.webp';
    var cv = null, ctx = null, dpr = 1, ps = [], running = false, last = 0, tints = {};
    function setup() {
      if (cv) return true;
      cv = document.createElement('canvas');
      cv.className = 'sparkles';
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

  function centerOf(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r };
  }

  /* --------------------------------------------------------- the opening */

  var isOpen = false;

  function anim(el, frames, opts) {
    if (!el || !el.animate) return Promise.resolve();
    var a = el.animate(frames, opts);
    return a.finished ? a.finished.catch(function () {}) : new Promise(function (r) { a.onfinish = r; });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function showOpenedInstant() {
    sealed.hidden = true;
    opened.classList.add('arrived');
    opened.hidden = false;
    root.setAttribute('data-state', 'opened');
  }

  function openEnvelope(how) {
    if (isOpen) return;
    if (isLocked()) {
      nudgeLock();
      if (!lockTried) {
        // The first try at a locked letter, once a page view.
        lockTried = true;
        var lp = baseProps();
        var left = ENV.u ? ENV.u * 1000 - nowMs() : 0;
        lp.hours_left = left > 0 ? Math.ceil(left / 3600000) : 0;
        lp.offline = offline;
        track('locked', lp);
      }
      if (waiting && (offline || ENV.u * 1000 <= nowMs())) askForKey();
      return;
    }
    isOpen = true;
    var ms = Date.now() - shownAt;
    var p = baseProps();
    p.ms_to_open = ms;
    track('opened', p);
    env.classList.remove('idle');

    if (reduceMotion || !env.animate) {
      showOpenedInstant();
      afterOpen();
      return;
    }

    var seal = $('#seal');
    var halves = $all('.seal-half', seal);
    var flap = $('.env-flap', env);
    var flapIn = $('.flap-in', env);
    var body = $all('.env-back, .env-pocket, .env-front', env);
    var letter = $('.letter', env);
    var inside = $('.env-inside', env);
    var chrome = $all('.sealed-copy', sealed);

    root.setAttribute('data-state', 'opening');
    seal.disabled = true;

    // Sealed-state copy steps back first.
    chrome.forEach(function (c) {
      anim(c, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(8px)' }],
        { duration: 260, easing: 'ease-in', fill: 'forwards' });
    });

    // 1. The seal cracks and falls away, in a flash of gold.
    var ease = 'cubic-bezier(.2,.7,.2,1)';
    var sc = centerOf(seal);
    sparkles.burst(sc.x, sc.y, { count: 44, speed: 300, size: 30, life: 1.3 });
    sparkles.burst(sc.x, sc.y, { count: 12, speed: 120, size: 14, life: 0.8, ember: true });
    anim(halves[0], [
      { transform: 'none', opacity: 1 },
      { transform: 'translate(-5%, 1%) rotate(-7deg)', opacity: 1, offset: 0.22 },
      { transform: 'translate(-38%, 160%) rotate(-38deg)', opacity: 0 }
    ], { duration: 620, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'forwards' });
    anim(halves[1], [
      { transform: 'none', opacity: 1 },
      { transform: 'translate(5%, 0) rotate(6deg)', opacity: 1, offset: 0.22 },
      { transform: 'translate(34%, 150%) rotate(32deg)', opacity: 0 }
    ], { duration: 620, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'forwards' });

    return wait(200).then(function () {
      // 2. The flap lifts. Its outside turns into its inside as it passes
      //    upright, then it drops behind the letter.
      anim(flapIn, [{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1, offset: 0.5 }, { opacity: 1 }],
        { duration: 420, fill: 'forwards' });
      // "From Amit" and the postmark are written on the flap but sit above
      // it, so they would stay floating over the open envelope: they go as
      // the flap starts to lift.
      $all('.env-from, .postmark', env).forEach(function (m) {
        anim(m, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-in', fill: 'forwards' });
      });
      return anim(flap, [
        { transform: 'perspective(900px) rotateX(0deg)' },
        { transform: 'perspective(900px) rotateX(180deg)' }
      ], { duration: 420, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' });
    }).then(function () {
      flap.style.zIndex = 2;
      // 3. The letter rises in light from inside, with dust coming up with
      //    it; the envelope drops away underneath it.
      var glow = $('.env-glow', env);
      if (glow) anim(glow, [{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: 1100, easing: 'ease-out' });
      var ec = centerOf(env);
      sparkles.dust(ec.x, ec.r.top + 6, { count: 26, jitter: ec.r.width * 0.32, jitterY: 6, dy: -90, size: 20, life: 1.7 });
      anim(letter, [{ transform: 'translateY(0)' }, { transform: 'translateY(-46%)' }],
        { duration: 560, easing: ease, fill: 'forwards' });
      return wait(140).then(function () {
        return Promise.all([
          anim(flap, [
            { transform: 'perspective(900px) rotateX(180deg)', opacity: 1 },
            { transform: 'perspective(900px) rotateX(180deg) translateY(-40px)', opacity: 0 }
          ], { duration: 480, easing: 'ease-in', fill: 'forwards' })
        ].concat(body.map(function (b) {
          return anim(b, [
            { transform: 'translateY(0)', opacity: 1 },
            { transform: 'translateY(90px)', opacity: 0 }
          ], { duration: 480, easing: 'ease-in', fill: 'forwards' });
        })));
      });
    }).then(function () {
      // 4. The letter becomes the card: measure both, swap, and glide.
      inside.style.clipPath = 'none';
      var from = letter.getBoundingClientRect();
      opened.hidden = false;
      opened.classList.add('arriving');
      var card = openedLetter || $('#card');
      var to = card.getBoundingClientRect();
      sealed.classList.add('gone');
      var dx = (from.left + from.width / 2) - (to.left + to.width / 2);
      var dy = (from.top + from.height / 2) - (to.top + to.height / 2);
      var s = from.width / to.width;
      return anim(card, [
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')' },
        { transform: 'none' }
      ], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }).then(function () {
      // 5. A twinkle as the card settles.
      var cr = (openedLetter || $('#card')).getBoundingClientRect();
      sparkles.dust(cr.left + cr.width / 2, cr.top + cr.height * 0.45,
        { count: 20, jitter: cr.width * 0.45, jitterY: cr.height * 0.45, size: 18, life: 1.4 });
      sealed.hidden = true;
      root.setAttribute('data-state', 'opened');
      opened.classList.remove('arriving');
      opened.classList.add('arrived');
      return wait(650);
    }).then(afterOpen);
  }

  function afterOpen() {
    // A beat to read the line before anything else asks for attention.
    setTimeout(releaseConsent, reduceMotion ? 1200 : 1600);
    if (AUTO === 'compose') openComposer('back');
  }

  // The whole envelope is a tap target for pointers; keyboard and screen
  // reader users have the Open it button and the seal, both real buttons.
  env.addEventListener('click', function () { openEnvelope('tap'); });
  $('#openBtn').addEventListener('click', function () { openEnvelope('button'); });
  holdable($('#seal'), function () { openEnvelope('hold'); }, function () { openEnvelope('tap'); }, { locked: isLocked });
  if (offline) paintOffline();
  else if (isLocked()) paintLock();

  /* ------------------------------------------------------ send one back */

  var PAYLOAD_RE = /^[A-Za-z0-9_-]+$/;

  /* On iPhone and iPad the app gets the first chance. dailies:// makes
     Safari ask "Open in Dailies?" when the app is installed, and show an
     "address is invalid" alert when it is not. Both leave the page visible
     behind them, so visibility alone cannot tell a prompt from a miss: while
     either is up the page loses focus, and that is what this watches.

       blur                    a prompt is up: hold the fallback
       pagehide / hidden       the app took over: stand down for good
       focus, still visible    Cancel, or the alert dismissed: after ~600ms
                               open the web composer
       nothing at all          the plain 1.2s timer opens it

     Only one attempt runs at a time, and none while the composer is open. */

  var handoff = null;

  function endHandoff() {
    if (!handoff) return;
    clearTimeout(handoff.timer);
    clearTimeout(handoff.refocus);
    window.removeEventListener('blur', onHandoffBlur);
    window.removeEventListener('focus', onHandoffFocus);
    window.removeEventListener('pagehide', onHandoffVisibility);
    document.removeEventListener('visibilitychange', onHandoffVisibility);
    handoff = null;
  }
  function handoffFallback() {
    if (!handoff || document.visibilityState !== 'visible') return;
    endHandoff();
    cta('handoff_web');
    openComposer('back');
  }
  function onHandoffBlur() {
    if (!handoff) return;
    handoff.blurred = true;
    clearTimeout(handoff.timer);
    clearTimeout(handoff.refocus);
  }
  function onHandoffFocus() {
    if (!handoff || !handoff.blurred) return;
    clearTimeout(handoff.refocus);
    handoff.refocus = setTimeout(handoffFallback, 600);
  }
  function onHandoffVisibility() {
    if (document.visibilityState !== 'hidden' || !handoff) return;
    // The app took over. Sent as the page hides, so a slow network can
    // lose a few of these: read handoff_web as the firmer number.
    cta('handoff_app');
    endHandoff();
  }

  $('#sendBack').addEventListener('click', function () {
    if (handoff || sheetIsOpen()) return;
    cta('send_back');
    if (PLATFORM === 'ios' && PAYLOAD_RE.test(RAW)) {
      // The app only opens: it puts the line on the Home Screen widget for
      // a day and shows nothing. If it is not there, the page's own
      // composer takes over.
      handoff = { blurred: false, refocus: 0, timer: setTimeout(handoffFallback, 1200) };
      window.addEventListener('blur', onHandoffBlur);
      window.addEventListener('focus', onHandoffFocus);
      window.addEventListener('pagehide', onHandoffVisibility);
      document.addEventListener('visibilitychange', onHandoffVisibility);
      location.href = 'dailies://envelope?v=1&e=' + RAW;
      return;
    }
    openComposer('back');
  });

  /* ============================================================ composer */
  /* Send one back: the Open When composer (open-when-composer.js, the one
     way to make an envelope on the site). It starts addressed back
     to the sender and signed with the reader's name, on a house line other
     than the one that just arrived; a reply keeps the thread's count while
     it goes back to the sender. */

  var CTA_ACTIONS = ['composer_opened', 'next', 'hold_released', 'web_sealed', 'edit', 'web_sent', 'composer_closed'];

  function openComposer(mode) {
    if (!window.OpenWhenComposer) return;
    var store = PLATFORM === 'android' ? 'google_play' : PLATFORM === 'ios' ? 'app_store' : 'get_page';
    window.OpenWhenComposer.open({
      mode: mode,
      lang: LANG,
      exclude: ENV.q,
      to: mode === 'back' ? ENV.from : '',
      // An envelope "For you" knows nothing to sign with.
      from: ENV.y ? '' : ENV.to,
      replyTo: ENV.from,
      thread: ENV.n || 1,
      S: S,
      getApp: {
        href: store === 'google_play' ? PLAY_URL : store === 'app_store' ? (LANG === 'es-es' ? APP_URL_ES_ES : APP_URL) : GET_URL,
        onClick: function () { cta('get_app', { store: store }); }
      },
      track: function (action, p) {
        if (CTA_ACTIONS.indexOf(action) === -1) return;
        var extra = {};
        for (var k in p) extra[k] = p[k];
        if (action === 'web_sealed' || action === 'web_sent') extra.mode = 'letter';
        if (action === 'composer_closed' && /^step_/.test(extra.step)) extra.step = 'compose';
        if (action === 'web_sealed') delete extra.thread_n;
        cta(action, extra);
      },
      onClose: function () { if (consentWanted) releaseConsent(); }
    });
  }

  /* ----------------------------------------------------------------- go */

  if (AUTO === 'opened' || AUTO === 'compose') {
    reduceMotion = true;
    openEnvelope('debug');
  } else if (AUTO === '1') {
    setTimeout(function () { openEnvelope('debug'); }, 400);
  } else {
    env.classList.add('idle');
  }
  } // boot
})();
