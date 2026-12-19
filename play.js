/* ============================================================================
   Envelopes: the shared part, for /words-of-encouragement/ (every language),
   /motivational-wallpapers/ and /e/

   A visitor picks a line, types a friend's name (and, if they like, their
   own), and seals it. The friend gets a link to /e/, where an envelope with
   their name on it opens to the line. From there they can send one back,
   pass it on, make it a wallpaper, or read more lines like it, and every one
   of those ends on the App Store badge (campaign token web-envelope, with
   -es, -pt, -fr, -de, -ja, -it, -ko, -zh-hant, -nl, -sv, -ar, -es-es, -no, -pl), so App Store Connect shows what envelopes send.

   The lines live in play-lines.js (window.DailiesLines), written by
   tools/play_pages.py from the app's own quotes.db. This file needs it.

   ---------------------------------------------------------------------------
   The envelope link
   ---------------------------------------------------------------------------
   https://mydailies.app/e/#<base64url(JSON)>, padding stripped. Everything is
   in the fragment, and a browser never sends the fragment to a server, so no
   server, ours included, ever sees the names. The fields:

     v   2
     q   the line's short id, a key of DailiesLines.lines, for one of the
         site's own lines; or
     t   the sender's own words, 1-200 characters, when they wrote their own.
         /e/ shows these as the sender's ("Amit wrote this for you"), never as
         a line of the app's, on a noindex page
     p   the page it was sealed on (a key of DailiesLines.sets), so Send one
         back and the More link lead back to the same kind of lines
     to  the friend's name, 0-40 characters (needed for a line with {name})
     f   the sender's name, 0-40 characters
     l   the language it was sealed in: en es pt fr de ja it ko zh-hant nl sv ar es-es no pl
     k   which background the card wears (an index into DailiesLines.bg)

   ---------------------------------------------------------------------------
   Rules this file keeps
   ---------------------------------------------------------------------------
   - Names go into the page with textContent, never innerHTML, on elements
     with dir="auto", so a Hebrew or Arabic name reads the right way round.
   - No event is named here. Measurement goes through
     window.dailiesAnalytics.play(), which lives in analytics.js with the rest
     of the site's events and never accepts a name.
   - Every sheet that shows a name carries `ph-no-capture`.
   - Nothing is stored. The Cookie Policy says the consent answer is the only
     thing this site keeps, and that stays true.
   ========================================================================= */
(function () {
  'use strict';

  var D = window.DailiesLines;
  if (!D) return;
  var LANGS = ['en', 'es', 'pt', 'fr', 'de', 'ja', 'it', 'ko', 'zh-hant', 'nl', 'sv', 'ar', 'es-es', 'no', 'pl'];
  /* Spain Spanish shows the Mexican lines (quotes.db's Spanish), the Spanish
     Google Play badge, Apple's Spain badge and the Mexican words wherever
     Spain's are the same. */
  var SAME_AS = { 'es-es': 'es' };
  /* A language listed here shows the English badges until Apple's and
     Google's artwork in it is added (tools/play_pages.py does the same). */
  var BADGE_ART = {};
  var MAX_NAME = 40;

  function bgUrl(k) { return '/img/wallpapers/bg/' + D.bg[k]; }

  /* -------------------------------------------------------------- strings */
  /* {to} and {from} are names. fill() splits the string around them and drops
     each name into its own dir="auto" span; they are never parsed as HTML. */

  var STRINGS = {
    en: {
      getApp: 'Get Dailies',
      holdToSeal: 'Hold to seal', sealHint: 'Press and hold the wax to seal it.',
      msgRead: '{to}, I thought of you when I read this.', msgReadNone: 'I thought of you when I read this.', msgOwn: '{to}, I wrote something for you.', msgOwnNone: 'I wrote something for you.', subject: 'I thought of you',
      message: 'Message', wrote: '{from} wrote this for you.', wroteNoName: 'Someone wrote this for you.',
      makeWall: 'Make it a wallpaper',
      close: 'Close',
      sealTitle: 'Seal it for someone',
      sealed: 'Sealed. Now send it.', share: 'Send',
      email: 'Email',
      bridgeSent: 'Want a line like this for yourself every morning? Dailies puts one on your Lock Screen.',
      eTitle: 'A letter for you', forName: 'For {to}', forYou: 'For you',
      // Open When letters.
      eTitleWhen: 'An Open When letter for you',
      tapToWrite: 'Tap to write', tapHint: 'Tap the wax to write your letter.',
      when: { push: 'Open when you need a little push', courage: 'Open when you need some courage',
        corner: 'Open when you need someone in your corner', hug: 'Open when you need a hug',
        smile: 'Open when you need a smile', big: 'Open before something big', fresh: 'Open when you start something new',
        miss: 'Open when you miss me', friend: 'Open when you need a friend', hard: 'Open when it\u2019s a hard day',
        night: 'Open when you can\u2019t sleep', win: 'Open when something goes right', doubt: 'Open when you doubt yourself' },

      fromName: 'from {from}', openIt: 'Open it', openNote: 'No app needed.',
      picked: '{from} picked this line for you.', pickedNoName: 'Someone picked this line for you.',
      sendBack: 'Send one back to {from}', sendBackNoName: 'Send one back',
      readMore: 'More words of encouragement',
      bridgeTitle: 'A line like this, every morning',
      bridgeBody: 'Dailies puts a new one on your Lock Screen each day, chosen for what you care about.',
      badTitle: 'This letter didn’t make it.',
      badBody: 'The link looks incomplete. Ask whoever sent it to send it again.',
      goHome: 'Go to mydailies.app',
      badgeAlt: 'Download on the App Store', privacy: 'Privacy', cookies: 'Cookie settings'
    },
    es: {
      tapToWrite: "Toca para escribir", tapHint: "Toca la cera para escribir tu carta.",
      getApp: 'Descarga Dailies',
      holdToSeal: 'Mantén presionado para sellar', sealHint: 'Mantén presionada la cera para sellarlo.',
      msgRead: '{to}, pensé en ti cuando leí esto.', msgReadNone: 'Pensé en ti cuando leí esto.', msgOwn: '{to}, escribí algo para ti.', msgOwnNone: 'Escribí algo para ti.', subject: 'Pensé en ti',
      message: 'Mensaje', wrote: '{from} escribió esto para ti.', wroteNoName: 'Alguien escribió esto para ti.',
      makeWall: 'Hazla fondo de pantalla',
      close: 'Cerrar',
      sealTitle: 'Séllala para alguien',
      sealed: 'Está sellado. Ahora envíalo.', share: 'Enviar',
      email: 'Correo',
      bridgeSent: '¿Quieres una frase así para ti cada mañana? Dailies la pone en tu pantalla de bloqueo.',
      eTitle: 'Una carta para ti', forName: 'Para {to}', forYou: 'Para ti',
      fromName: 'de {from}', openIt: 'Ábrela', openNote: 'No necesitas la app.',
      picked: '{from} eligió esta frase para ti.', pickedNoName: 'Alguien eligió esta frase para ti.',
      sendBack: 'Mándale una a {from}', sendBackNoName: 'Manda una de vuelta',
      readMore: 'Más palabras de aliento',
      bridgeTitle: 'Una frase así, cada mañana',
      bridgeBody: 'Dailies pone una nueva en tu pantalla de bloqueo cada día, elegida según lo que te importa.',
      badTitle: 'Esta carta no llegó completa.',
      badBody: 'Al enlace le falta algo. Pídele a quien te lo mandó que lo envíe de nuevo.',
      goHome: 'Ir a mydailies.app',
      badgeAlt: 'Descárgalo en el App Store', privacy: 'Privacidad', cookies: 'Configuración de cookies'
    },
    pt: {
      tapToWrite: "Toque para escrever", tapHint: "Toque na cera para escrever sua carta.",
      getApp: 'Baixe o Dailies',
      holdToSeal: 'Segure para selar', sealHint: 'Segure a cera para selar.',
      msgRead: '{to}, pensei em você quando li isto.', msgReadNone: 'Pensei em você quando li isto.', msgOwn: '{to}, escrevi uma coisa para você.', msgOwnNone: 'Escrevi uma coisa para você.', subject: 'Pensei em você',
      message: 'Mensagem', wrote: '{from} escreveu isto para você.', wroteNoName: 'Alguém escreveu isto para você.',
      makeWall: 'Transformar em papel de parede',
      close: 'Fechar',
      sealTitle: 'Sele para alguém',
      sealed: 'Carta selada. Agora é só enviar.', share: 'Enviar',
      email: 'E-mail',
      bridgeSent: 'Quer uma frase assim para você toda manhã? O Dailies coloca uma na sua Tela Bloqueada.',
      eTitle: 'Uma carta para você', forName: 'Para {to}', forYou: 'Para você',
      fromName: 'de {from}', openIt: 'Abrir', openNote: 'Não precisa de app.',
      picked: '{from} escolheu esta frase para você.', pickedNoName: 'Alguém escolheu esta frase para você.',
      sendBack: 'Mande uma de volta para {from}', sendBackNoName: 'Mande uma de volta',
      readMore: 'Mais palavras de incentivo',
      bridgeTitle: 'Uma frase assim, toda manhã',
      bridgeBody: 'O Dailies coloca uma nova na sua Tela Bloqueada todo dia, escolhida pelo que importa para você.',
      badTitle: 'Esta carta não chegou inteira.',
      badBody: 'Falta alguma coisa no link. Peça para quem enviou mandar de novo.',
      goHome: 'Ir para mydailies.app',
      badgeAlt: 'Baixar na App Store', privacy: 'Privacidade', cookies: 'Configurações de cookies'
    },
    fr: {
      tapToWrite: "Touche pour écrire", tapHint: "Touche la cire pour écrire ta lettre.",
      getApp: 'Télécharger Dailies',
      holdToSeal: 'Maintiens pour sceller', sealHint: 'Maintiens la cire pour sceller.',
      msgRead: '{to}, j’ai pensé à toi en lisant ceci.', msgReadNone: 'J’ai pensé à toi en lisant ceci.', msgOwn: '{to}, j’ai écrit quelque chose pour toi.', msgOwnNone: 'J’ai écrit quelque chose pour toi.', subject: 'J’ai pensé à toi',
      message: 'Message', wrote: '{from} a écrit ceci pour toi.', wroteNoName: 'Quelqu’un a écrit ceci pour toi.',
      makeWall: 'En faire un fond d’écran',
      close: 'Fermer',
      sealTitle: 'Scelle-la pour quelqu’un',
      sealed: 'C’est scellé. Il ne reste qu’à l’envoyer.', share: 'Envoyer',
      email: 'E-mail',
      bridgeSent: 'Envie d’une citation comme celle-ci chaque matin ? Dailies en met une sur ton écran verrouillé.',
      eTitle: 'Une lettre pour toi', forName: 'Pour {to}', forYou: 'Pour toi',
      fromName: 'de la part de {from}', openIt: 'L’ouvrir', openNote: 'Pas besoin d’app.',
      picked: '{from} a choisi cette citation pour toi.', pickedNoName: 'Quelqu’un a choisi cette citation pour toi.',
      sendBack: 'En renvoyer une à {from}', sendBackNoName: 'En renvoyer une',
      readMore: 'D’autres mots d’encouragement',
      bridgeTitle: 'Une citation comme celle-ci, chaque matin',
      bridgeBody: 'Dailies en met une nouvelle sur ton écran verrouillé chaque jour, choisie selon ce qui compte pour toi.',
      badTitle: 'Cette lettre n’est pas arrivée entière.',
      badBody: 'Il manque quelque chose au lien. Demande à la personne qui l’a envoyée de recommencer.',
      goHome: 'Aller sur mydailies.app',
      badgeAlt: 'Télécharger dans l’App Store', privacy: 'Confidentialité', cookies: 'Paramètres des cookies'
    },
    de: {
      tapToWrite: "Zum Schreiben tippen", tapHint: "Tippe auf das Wachs, um deinen Brief zu schreiben.",
      getApp: 'Dailies laden',
      holdToSeal: 'Zum Versiegeln gedrückt halten', sealHint: 'Halte das Wachs gedrückt, um zu versiegeln.',
      msgRead: '{to}, ich musste an dich denken, als ich das gelesen habe.', msgReadNone: 'Ich musste an dich denken, als ich das gelesen habe.', msgOwn: '{to}, ich habe dir etwas geschrieben.', msgOwnNone: 'Ich habe dir etwas geschrieben.', subject: 'Ich habe an dich gedacht',
      message: 'Nachricht', wrote: '{from} hat das für dich geschrieben.', wroteNoName: 'Jemand hat das für dich geschrieben.',
      makeWall: 'Als Hintergrundbild',
      close: 'Schließen',
      sealTitle: 'Für jemanden versiegeln',
      sealed: 'Versiegelt. Jetzt nur noch verschicken.', share: 'Senden',
      email: 'E-Mail',
      bridgeSent: 'Lust auf so ein Zitat, jeden Morgen? Dailies zeigt es dir auf dem Sperrbildschirm.',
      eTitle: 'Ein Brief für dich', forName: 'Für {to}', forYou: 'Für dich',
      fromName: 'von {from}', openIt: 'Öffnen', openNote: 'Keine App nötig.',
      picked: '{from} hat dieses Zitat für dich ausgesucht.', pickedNoName: 'Jemand hat dieses Zitat für dich ausgesucht.',
      sendBack: '{from} einen zurückschicken', sendBackNoName: 'Einen zurückschicken',
      readMore: 'Mehr aufmunternde Worte',
      bridgeTitle: 'So ein Zitat, jeden Morgen',
      bridgeBody: 'Dailies zeigt dir jeden Tag ein neues auf dem Sperrbildschirm, ausgewählt nach dem, was dir wichtig ist.',
      badTitle: 'Dieser Brief ist nicht ganz angekommen.',
      badBody: 'Dem Link fehlt etwas. Bitte die Person, die ihn geschickt hat, ihn noch einmal zu senden.',
      goHome: 'Zu mydailies.app',
      badgeAlt: 'Laden im App Store', privacy: 'Datenschutz', cookies: 'Cookie-Einstellungen'
    },
    ja: {
      tapToWrite: "タップして書く", tapHint: "封蝋をタップして、手紙を書きましょう。",
      getApp: 'Dailies を入手',
      holdToSeal: '長押しで封をする', sealHint: '封蝋を長押しして封をしましょう。',
      msgRead: '{to}さん、これを読んで、あなたのことを思い出しました。', msgReadNone: 'これを読んで、あなたのことを思い出しました。', msgOwn: '{to}さん、あなたに書いたものがあります。', msgOwnNone: 'あなたに書いたものがあります。', subject: 'あなたのことを思い出して',
      message: 'メッセージ', wrote: '{from}さんが、あなたのために書きました。', wroteNoName: '誰かが、あなたのために書きました。',
      makeWall: '壁紙にする',
      close: '閉じる',
      sealTitle: '誰かのために封をする',
      sealed: '封をしました。あとは送るだけです。', share: '送る',
      email: 'メール',
      bridgeSent: 'こんな言葉を毎朝、自分にも。Dailies がロック画面に届けます。',
      eTitle: '手紙が届いています', forName: '{to}さんへ', forYou: 'あなたへ',
      fromName: '{from}さんより', openIt: '開ける', openNote: 'アプリは要りません。',
      picked: '{from}さんがこの言葉を選びました。', pickedNoName: '誰かがこの言葉を選びました。',
      sendBack: '{from}さんに送り返す', sendBackNoName: '送り返す',
      readMore: 'ほかの励ましの言葉',
      bridgeTitle: 'こんな言葉を、毎朝',
      bridgeBody: 'Dailies は、大切にしていることに合わせて選んだ新しい言葉を、毎日ロック画面に届けます。',
      badTitle: 'この手紙はうまく届きませんでした。',
      badBody: 'リンクの一部が欠けています。送ってくれた人に、もう一度送ってもらってください。',
      goHome: 'mydailies.app へ',
      badgeAlt: 'App Store からダウンロード', privacy: 'プライバシーポリシー', cookies: 'Cookie 設定'
    },
    it: {
      tapToWrite: "Tocca per scrivere", tapHint: "Tocca la ceralacca per scrivere la tua lettera.",
      getApp: 'Scarica Dailies',
      holdToSeal: 'Tieni premuto per sigillare', sealHint: 'Tieni premuta la ceralacca per sigillare.',
      msgRead: '{to}, ho pensato a te leggendo questa frase.', msgReadNone: 'Ho pensato a te leggendo questa frase.', msgOwn: '{to}, ho scritto una cosa per te.', msgOwnNone: 'Ho scritto una cosa per te.', subject: 'Ho pensato a te',
      message: 'Messaggio', wrote: '{from} ha scritto questo per te.', wroteNoName: 'Qualcuno ha scritto questo per te.',
      makeWall: 'Trasformala in uno sfondo',
      close: 'Chiudi',
      sealTitle: 'Sigillala per qualcuno',
      sealed: 'Sigillata. Ora inviala.', share: 'Invia',
      email: 'Email',
      bridgeSent: 'Vuoi una frase così per te ogni mattina? Dailies la mette sulla tua schermata di blocco.',
      eTitle: 'Una lettera per te', forName: 'Per {to}', forYou: 'Per te',
      fromName: 'da {from}', openIt: 'Aprila', openNote: 'Non serve l\'app.',
      picked: '{from} ha scelto questa frase per te.', pickedNoName: 'Qualcuno ha scelto questa frase per te.',
      sendBack: 'Mandane una a {from}', sendBackNoName: 'Mandane una in risposta',
      readMore: 'Altre parole di incoraggiamento',
      bridgeTitle: 'Una frase così, ogni mattina',
      bridgeBody: 'Dailies ne mette una nuova sulla tua schermata di blocco ogni giorno, scelta in base a ciò che ti sta a cuore.',
      badTitle: 'Questa lettera non è arrivata intera.',
      badBody: 'Al link manca qualcosa. Chiedi a chi te l\'ha mandato di inviarlo di nuovo.',
      goHome: 'Vai su mydailies.app',
      badgeAlt: 'Scarica su App Store', privacy: 'Privacy', cookies: 'Impostazioni cookie'
    },
    ko: {
      tapToWrite: "탭해서 쓰기", tapHint: "밀랍을 탭해서 편지를 써 보세요.",
      getApp: 'Dailies 받기',
      holdToSeal: '길게 눌러 봉하기', sealHint: '밀랍을 길게 눌러 봉하세요.',
      msgRead: '{to}님, 이 글을 읽다가 생각이 났어요.', msgReadNone: '이 글을 읽다가 당신 생각이 났어요.', msgOwn: '{to}님께 쓴 글이 있어요.', msgOwnNone: '당신에게 쓴 글이 있어요.', subject: '생각이 나서요',
      message: '메시지', wrote: '{from}님이 직접 쓴 글이에요.', wroteNoName: '누군가 직접 쓴 글이에요.',
      makeWall: '배경화면으로 만들기',
      close: '닫기',
      sealTitle: '누군가를 위해 봉하기',
      sealed: '봉했어요. 이제 보내세요.', share: '보내기',
      email: '이메일',
      bridgeSent: '이런 글귀를 매일 아침 나에게도 보내고 싶다면? Dailies가 잠금 화면에 보여 줘요.',
      eTitle: '편지가 도착했어요', forName: '{to}님께', forYou: '당신에게',
      fromName: '보낸 사람: {from}님', openIt: '열기', openNote: '앱은 필요 없어요.',
      picked: '{from}님이 이 글귀를 골랐어요.', pickedNoName: '누군가 이 글귀를 골랐어요.',
      sendBack: '{from}님께 답장 보내기', sendBackNoName: '답장 보내기',
      readMore: '격려의 말 더 보기',
      bridgeTitle: '이런 글귀를 매일 아침',
      bridgeBody: 'Dailies는 소중히 여기는 것에 맞춰 고른 새로운 글귀를 매일 잠금 화면에 보여 줘요.',
      badTitle: '이 편지가 제대로 도착하지 않았어요.',
      badBody: '링크 일부가 빠져 있어요. 보낸 사람에게 다시 보내 달라고 해 주세요.',
      goHome: 'mydailies.app으로 가기',
      badgeAlt: 'App Store에서 다운로드하기', privacy: '개인정보 처리방침', cookies: '쿠키 설정'
    },
    'zh-hant': {
      tapToWrite: "點一下開始寫", tapHint: "點一下火漆，開始寫信。",
      getApp: '下載 Dailies',
      holdToSeal: '按住封口', sealHint: '按住火漆封口。',
      msgRead: '{to}，讀到這句話時我想到了你。', msgReadNone: '讀到這句話時我想到了你。', msgOwn: '{to}，我寫了點東西給你。', msgOwnNone: '我寫了點東西給你。', subject: '我想到了你',
      message: '訊息', wrote: '這是{from}為你寫的。', wroteNoName: '這是有人為你寫的。',
      makeWall: '做成背景圖片',
      close: '關閉',
      sealTitle: '為某人封好',
      sealed: '封好了。現在寄出吧。', share: '寄出',
      email: '電子郵件',
      bridgeSent: '想每天早上也給自己一句這樣的話嗎？Dailies 會放在你的鎖定畫面上。',
      eTitle: '有一封給你的信', forName: '給{to}', forYou: '給你',
      fromName: '來自{from}', openIt: '打開', openNote: '不需要 App。',
      picked: '{from}為你選了這一句。', pickedNoName: '有人為你選了這一句。',
      sendBack: '回寄一封給{from}', sendBackNoName: '回寄一封',
      readMore: '更多鼓勵的話',
      bridgeTitle: '這樣的一句話，每天早上',
      bridgeBody: 'Dailies 會依照你在乎的事，每天在鎖定畫面放上新的一句。',
      badTitle: '這封信沒有完整送達。',
      badBody: '連結好像不完整。請寄給你的人再寄一次。',
      goHome: '前往 mydailies.app',
      badgeAlt: '在 App Store 下載', privacy: '隱私權政策', cookies: 'Cookie 設定'
    },
    nl: {
      tapToWrite: "Tik om te schrijven", tapHint: "Tik op het lakzegel om je brief te schrijven.",
      getApp: 'Download Dailies',
      holdToSeal: 'Vasthouden om te verzegelen', sealHint: 'Houd je vinger op het lakzegel om te verzegelen.',
      msgRead: '{to}, ik dacht aan je toen ik dit las.', msgReadNone: 'Ik dacht aan je toen ik dit las.', msgOwn: '{to}, ik heb iets voor je geschreven.', msgOwnNone: 'Ik heb iets voor je geschreven.', subject: 'Ik dacht aan je',
      message: 'Bericht', wrote: '{from} heeft dit voor je geschreven.', wroteNoName: 'Iemand heeft dit voor je geschreven.',
      makeWall: 'Maak er een achtergrond van',
      close: 'Sluit',
      sealTitle: 'Verzegel hem voor iemand',
      sealed: 'Verzegeld. Nu nog versturen.', share: 'Verstuur',
      email: 'E-mail',
      bridgeSent: 'Zelf ook elke ochtend zo’n zin? Dailies zet er een op je toegangsscherm.',
      eTitle: 'Een brief voor jou', forName: 'Voor {to}', forYou: 'Voor jou',
      fromName: 'van {from}', openIt: 'Open hem', openNote: 'Geen app nodig.',
      picked: '{from} heeft deze zin voor je uitgekozen.', pickedNoName: 'Iemand heeft deze zin voor je uitgekozen.',
      sendBack: 'Stuur {from} er een terug', sendBackNoName: 'Stuur er een terug',
      readMore: 'Meer bemoedigende woorden',
      bridgeTitle: 'Zo’n zin, elke ochtend',
      bridgeBody: 'Dailies zet er elke dag een nieuwe op je toegangsscherm, gekozen op basis van wat jij belangrijk vindt.',
      badTitle: 'Deze brief is niet helemaal aangekomen.',
      badBody: 'Er ontbreekt iets aan de link. Vraag degene die hem stuurde om hem opnieuw te versturen.',
      goHome: 'Naar mydailies.app',
      badgeAlt: 'Download in de App Store', privacy: 'Privacy', cookies: 'Cookie-instellingen'
    },
    sv: {
      tapToWrite: "Tryck för att skriva", tapHint: "Tryck på vaxet för att skriva ditt brev.",
      getApp: 'Hämta Dailies',
      holdToSeal: 'Håll för att försegla', sealHint: 'Håll fingret på vaxet för att försegla.',
      msgRead: '{to}, jag tänkte på dig när jag läste det här.', msgReadNone: 'Jag tänkte på dig när jag läste det här.', msgOwn: '{to}, jag skrev något till dig.', msgOwnNone: 'Jag skrev något till dig.', subject: 'Jag tänkte på dig',
      message: 'Meddelande', wrote: '{from} skrev det här till dig.', wroteNoName: 'Någon skrev det här till dig.',
      makeWall: 'Gör den till bakgrundsbild',
      close: 'Stäng',
      sealTitle: 'Försegla den till någon',
      sealed: 'Förseglat. Skicka det nu.', share: 'Skicka',
      email: 'E-post',
      bridgeSent: 'Vill du ha en sådan rad till dig själv varje morgon? Dailies lägger en på din låsskärm.',
      eTitle: 'Ett brev till dig', forName: 'Till {to}', forYou: 'Till dig',
      fromName: 'från {from}', openIt: 'Öppna det', openNote: 'Ingen app behövs.',
      picked: '{from} valde den här raden åt dig.', pickedNoName: 'Någon valde den här raden åt dig.',
      sendBack: 'Skicka ett tillbaka till {from}', sendBackNoName: 'Skicka ett tillbaka',
      readMore: 'Fler uppmuntrande ord',
      bridgeTitle: 'En sådan rad, varje morgon',
      bridgeBody: 'Dailies lägger en ny på din låsskärm varje dag, vald efter det som är viktigt för dig.',
      badTitle: 'Det här brevet kom inte fram helt.',
      badBody: 'Länken verkar ofullständig. Be den som skickade den att skicka den igen.',
      goHome: 'Till mydailies.app',
      badgeAlt: 'Hämta i App Store', privacy: 'Integritet', cookies: 'Cookieinställningar'
    },
    /* Norwegian Bokmål (/no/, <html lang="no">). */
    no: {
      tapToWrite: "Trykk for å skrive", tapHint: "Trykk på voksen for å skrive brevet ditt.",
      getApp: 'Last ned Dailies',
      holdToSeal: 'Hold for å forsegle', sealHint: 'Trykk og hold på voksen for å forsegle.',
      msgRead: '{to}, jeg tenkte på deg da jeg leste dette.', msgReadNone: 'Jeg tenkte på deg da jeg leste dette.', msgOwn: '{to}, jeg skrev noe til deg.', msgOwnNone: 'Jeg skrev noe til deg.', subject: 'Jeg tenkte på deg',
      message: 'Melding', wrote: '{from} skrev dette til deg.', wroteNoName: 'Noen skrev dette til deg.',
      makeWall: 'Gjør det til bakgrunnsbilde',
      close: 'Lukk',
      sealTitle: 'Forsegl den til noen',
      sealed: 'Forseglet. Send det nå.', share: 'Send',
      email: 'E-post',
      bridgeSent: 'Vil du ha en sånn linje til deg selv hver morgen? Dailies legger en på låst skjerm.',
      eTitle: 'Et brev til deg', forName: 'Til {to}', forYou: 'Til deg',
      fromName: 'fra {from}', openIt: 'Åpne det', openNote: 'Ingen app trengs.',
      picked: '{from} valgte denne linjen til deg.', pickedNoName: 'Noen valgte denne linjen til deg.',
      sendBack: 'Send et tilbake til {from}', sendBackNoName: 'Send et tilbake',
      readMore: 'Flere oppmuntrende ord',
      bridgeTitle: 'En sånn linje, hver morgen',
      bridgeBody: 'Dailies legger en ny på låst skjerm hver dag, valgt etter det som betyr noe for deg.',
      badTitle: 'Dette brevet kom ikke helt fram.',
      badBody: 'Lenken ser ufullstendig ut. Be den som sendte den, om å sende den på nytt.',
      goHome: 'Til mydailies.app',
      badgeAlt: 'Download on the App Store', privacy: 'Personvern', cookies: 'Cookieinnstillinger'
    },
    /* Polish (/pl/). Like Arabic, it never decides anyone's gender, the
       reader's or the sender's: no past tense for either, the present for
       what {from} does, and names stay in the nominative (after a colon,
       never after a preposition that would decline them). The envelope's
       words are the app's own (strings_pl.dart). */
    pl: {
      tapToWrite: "Stuknij, aby napisać", tapHint: "Stuknij w wosk, aby napisać list.",
      getApp: 'Pobierz Dailies',
      holdToSeal: 'Przytrzymaj, aby zapieczętować', sealHint: 'Dotknij i przytrzymaj wosk, aby zapieczętować.',
      msgRead: '{to}, to od razu skojarzyło mi się z tobą.', msgReadNone: 'To od razu skojarzyło mi się z tobą.', msgOwn: '{to}, mam dla ciebie kilka słów od siebie.', msgOwnNone: 'Mam dla ciebie kilka słów od siebie.', subject: 'Myślę o tobie',
      message: 'Wiadomość', wrote: '{from} pisze do ciebie.', wroteNoName: 'Ktoś pisze do ciebie.',
      makeWall: 'Zrób z tego tapetę',
      close: 'Zamknij',
      sealTitle: 'Zapieczętuj dla kogoś',
      sealed: 'Zapieczętowane. Teraz wyślij.', share: 'Wyślij',
      email: 'E-mail',
      bridgeSent: 'Chcesz takich słów dla siebie co rano? Dailies pokazuje je na ekranie blokady.',
      eTitle: 'List dla ciebie', forName: 'Dla: {to}', forYou: 'Dla ciebie',
      fromName: 'Od: {from}', openIt: 'Otwórz', openNote: 'Aplikacja nie jest potrzebna.',
      picked: '{from} przesyła ci te słowa.', pickedNoName: 'Ktoś przesyła ci te słowa.',
      sendBack: 'Odeślij list: {from}', sendBackNoName: 'Odeślij list',
      readMore: 'Więcej słów otuchy',
      bridgeTitle: 'Takie słowa każdego ranka',
      bridgeBody: 'Dailies codziennie pokazuje nowe na ekranie blokady, dobrane do tego, co jest dla ciebie ważne.',
      badTitle: 'Ten list nie dotarł w całości.',
      badBody: 'Link wygląda na niepełny. Poproś o wysłanie go jeszcze raz.',
      goHome: 'Przejdź do mydailies.app',
      badgeAlt: 'Download on the App Store', privacy: 'Prywatność', cookies: 'Ustawienia plików cookie'
    },
    /* Arabic never decides anyone's gender, the reader's or the sender's:
       verbal nouns for the buttons, nominal or passive sentences for what
       {from} did, and the neutral ـك for "you". */
    ar: {
      tapToWrite: "لمسة للكتابة", tapHint: "لمسة على الشمع لكتابة رسالتك.",
      getApp: 'تنزيل Dailies',
      holdToSeal: 'لمسة مطوّلة للختم', sealHint: 'لمسة مطوّلة على الشمع لختمه.',
      msgRead: '{to}، تذكّرتك حين قرأت هذا.', msgReadNone: 'تذكّرتك حين قرأت هذا.', msgOwn: '{to}، كتبت لك شيئًا.', msgOwnNone: 'كتبت لك شيئًا.', subject: 'تذكّرتك',
      message: 'رسالة', wrote: 'كلمات من {from} إليك.', wroteNoName: 'كلمات كُتبت لك.',
      makeWall: 'تحويلها إلى خلفية',
      close: 'إغلاق',
      sealTitle: 'ختم السطر لشخص عزيز',
      sealed: 'خُتمت الرسالة. حان وقت إرسالها.', share: 'إرسال',
      email: 'البريد الإلكتروني',
      bridgeSent: 'ما رأيك في سطر كهذا لك كل صباح؟ يضع Dailies واحدًا على شاشة القفل.',
      eTitle: 'رسالة لك', forName: 'إلى {to}', forYou: 'إليك',
      fromName: 'من {from}', openIt: 'فتح الرسالة', openNote: 'دون الحاجة إلى أي تطبيق.',
      picked: 'هذا السطر اختيار {from} لك.', pickedNoName: 'هذا السطر اختير لك.',
      sendBack: 'إرسال رسالة ردًّا إلى {from}', sendBackNoName: 'إرسال رسالة ردًّا',
      readMore: 'المزيد من كلمات التشجيع',
      bridgeTitle: 'سطر كهذا، كل صباح',
      bridgeBody: 'يضع Dailies سطرًا جديدًا على شاشة القفل كل يوم، يُختار وفق ما يهمك.',
      badTitle: 'لم تصل هذه الرسالة كاملة.',
      badBody: 'يبدو الرابط ناقصًا. يمكن طلب إرساله مرة أخرى ممن أرسله.',
      goHome: 'الانتقال إلى mydailies.app',
      badgeAlt: 'تنزيل من App Store', privacy: 'الخصوصية', cookies: 'إعدادات ملفات تعريف الارتباط'
    }
  };
  /* Spain: the Mexican words with Spain's (Mantén pulsado, the present
     perfect for what has just happened, as the app's StringsEsEs). */
  STRINGS['es-es'] = Object.assign({}, STRINGS.es, {
    badgeAlt: 'Consíguelo en el App Store',
    holdToSeal: 'Mantén pulsado para sellar', sealHint: 'Mantén pulsada la cera para sellarlo.',
    msgRead: '{to}, he pensado en ti al leer esto.', msgReadNone: 'He pensado en ti al leer esto.', msgOwn: '{to}, he escrito algo para ti.', msgOwnNone: 'He escrito algo para ti.', subject: 'He pensado en ti',
    wrote: '{from} ha escrito esto para ti.', wroteNoName: 'Alguien ha escrito esto para ti.',
    picked: '{from} ha elegido esta frase para ti.', pickedNoName: 'Alguien ha elegido esta frase para ti.',
    badTitle: 'Esta carta no ha llegado completa.',
    badBody: 'Al enlace le falta algo. Pídele a quien te lo ha mandado que lo envíe de nuevo.'
  });
  var lang = pickLang(document.documentElement.getAttribute('lang'));
  /* A language tag (zh-Hant-TW, it-IT, ko) to one of LANGS. Chinese is
     Traditional only when the tag says so (Hant, or Taiwan, Hong Kong or
     Macau): the site has no Simplified pages, so Simplified falls to English.
     Spanish is Spain's only when the tag says Spain (es-ES), and Mexico's
     for every other Spanish, as the app does. Norwegian is no on its pages,
     and nb or nn may come from elsewhere: all three are the site's no. */
  function pickLang(tag) {
    var t = String(tag || '').toLowerCase(), c = t.slice(0, 2);
    if (c === 'zh') return /hant|-tw|-hk|-mo/.test(t) ? 'zh-hant' : 'en';
    if (t.indexOf('es-es') === 0) return 'es-es';
    if (c === 'nb' || c === 'nn') return 'no';
    return LANGS.indexOf(c) === -1 ? 'en' : c;
  }
  function S() { return STRINGS[lang] || STRINGS.en; }

  /* --------------------------------------------------------------- lines */

  /* ---------------------------------------------------------- blog lines */
  /* A quote on a blog post or an author page opens the maker or the composer
     as #q=b-<id>, and an envelope sealed on one carries q: "b-<id>". Those
     lines are not in play-lines.js: each language's are in
     /lines/blog-<lang>.json, written by tools/blog_actions.py from the app's
     quotes.db, word for word, and fetched only when an address names one.
     ready() runs a page's script once they are in, or straight away. */
  var BLOG_ID = /^b-[0-9a-f]{8}$/;
  function blogLang() {
    var raw = location.hash.slice(1);
    if (!raw) return null;
    if (/(?:^|&)q=b-[0-9a-f]{8}(?:&|$)/.test(raw)) return lang;
    if (raw.indexOf('=') !== -1) return null;
    try {
      var o = JSON.parse(fromB64Url(raw));
      if (o && typeof o.q === 'string' && BLOG_ID.test(o.q)) return LANGS.indexOf(o.l) === -1 ? 'en' : o.l;
    } catch (e) {}
    return null;
  }
  function ready(cb) {
    var l = blogLang();
    if (!l || !window.fetch) { cb(); return; }
    var done = false;
    function go() { if (!done) { done = true; cb(); } }
    fetch('/lines/blog-' + l + '.json').then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) {
      Object.keys(j || {}).forEach(function (id) {
        var v = j[id];
        if (!/^[0-9a-f]{8}$/.test(id) || !v || typeof v[0] !== 'string') return;
        var o = { t: {}, a: null };
        o.t[l] = v[0];
        if (typeof v[1] === 'string' && v[1]) { o.a = {}; o.a[l] = v[1]; }
        D.lines['b-' + id] = o;
      });
    }).catch(function () {}).then(go);
    // A slow network still gets the page, on its own lines.
    setTimeout(go, 5000);
  }
  function isBlog(q) { return BLOG_ID.test(String(q || '')); }

  function line(q) { return D.lines[q] || null; }
  function isNamed(q) { var o = line(q); return !!(o && o.n); }

  /* The line in a language, with a name written into a {name} line. */
  function lineText(q, l, name) {
    var o = line(q);
    if (!o) return '';
    var t = o.t[l] || o.t[SAME_AS[l]] || o.t.en || o.t[Object.keys(o.t)[0]] || '';
    return o.n ? t.replace('{name}', name || '') : t;
  }
  function lineAuthor(q, l) {
    var o = line(q);
    return o && o.a ? (o.a[l] || o.a[SAME_AS[l]] || o.a.en || o.a[Object.keys(o.a)[0]] || '') : '';
  }

  /* ------------------------------------------------------------- helpers */

  function ev(name, props) {
    try {
      if (window.dailiesAnalytics && window.dailiesAnalytics.play) window.dailiesAnalytics.play(name, props || {});
    } catch (e) {}
  }

  function h(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function nameSpan(name) {
    var s = h('span', 'pl-name', name);
    s.setAttribute('dir', 'auto');
    return s;
  }

  function fill(el, str, names) {
    el.textContent = '';
    str.split(/(\{to\}|\{from\})/).forEach(function (p) {
      if (p === '{to}') el.appendChild(nameSpan(names.to || ''));
      else if (p === '{from}') el.appendChild(nameSpan(names.from || ''));
      else if (p) el.appendChild(document.createTextNode(p));
    });
    return el;
  }

  function fillText(str, names) {
    return str.replace('{to}', names.to || '').replace('{from}', names.from || '');
  }

  function ct(base) { return lang === 'en' ? base : base + '-' + lang; }

  /* The App Store storefront: Spain's pages open Spain's store and the
     Japanese pages Japan's, the Norwegian Norway's, the Polish Poland's,
     every other language the US one
     (tools/play_pages.py STOREFRONT). */
  var STOREFRONT = { 'es-es': 'es', ja: 'jp', no: 'no', pl: 'pl' };
  function storeUrl(base) {
    return 'https://apps.apple.com/' + (STOREFRONT[lang] || 'us') +
      '/app/dailies-motivational-quotes/id6804210416?pt=129347926&ct=' +
      ct(base) + '&mt=8';
  }

  /* The Google Play listing, with the campaign in Play's install referrer:
     one URL-encoded value that Play Console's acquisition reports read
     utm_* out of. The campaign is the same token the App Store link carries.
     hl= asks Play's web page for the page's language (play_pages.py PLAY_HL). */
  var PLAY_HL = {
    en: 'en', es: 'es-419', 'es-es': 'es', pt: 'pt-BR', fr: 'fr', de: 'de', ja: 'ja',
    it: 'it', ko: 'ko', 'zh-hant': 'zh-TW', nl: 'nl', sv: 'sv', ar: 'ar', no: 'no', pl: 'pl'
  };
  function playUrl(base) {
    return 'https://play.google.com/store/apps/details?id=com.ashabtay.dailies' +
      (PLAY_HL[lang] ? '&hl=' + PLAY_HL[lang] : '') + '&referrer=' +
      encodeURIComponent('utm_source=mydailies.app&utm_medium=web&utm_campaign=' + ct(base));
  }

  var PLAY_ALT = {
    en: 'Get it on Google Play', es: 'Disponible en Google Play', pt: 'Disponível no Google Play',
    fr: 'Disponible sur Google Play', de: 'Jetzt bei Google Play', ja: 'Google Play で手に入れよう',
    it: 'Disponibile su Google Play', ko: 'Google Play에서 다운로드', 'zh-hant': 'Google Play 立即下載',
    nl: 'Ontdek het op Google Play', sv: 'Ladda ned på Google Play', ar: 'احصل عليه من Google Play',
    'es-es': 'Disponible en Google Play', no: 'Get it on Google Play', pl: 'Get it on Google Play'
  };

  /* Both stores' badges in the page's language, the same artwork and sizes
     the pages' own badges use; doc.css shows a phone only its own store's
     (html.is-ios / is-android, set in <head>). `where` becomes data-download,
     which analytics.js reports as download_clicked. */
  function badge(base, where) {
    var wrap = h('span', 'store-badges');
    var art = BADGE_ART[lang] || SAME_AS[lang] || lang, sfx = art === 'en' ? '' : '-' + art;
    var appleSfx = lang === 'es-es' ? '-es-es' : sfx;
    [['apple-badge', storeUrl(base), '/img/app-store-badge' + appleSfx + '.svg', S().badgeAlt,
       { fr: 164, ja: 142, ko: 169, 'zh-hant': 142 }[art] || 156],
     ['play-badge', playUrl(base), '/img/google-play-badge' + sfx + '.png', PLAY_ALT[lang] || PLAY_ALT.en, 175]
    ].forEach(function (b) {
      var a = h('a', 'store-badge ' + b[0]);
      a.href = b[1];
      a.setAttribute('data-download', where);
      var img = document.createElement('img');
      img.src = b[2];
      img.width = b[4];
      img.height = 52;
      img.alt = b[3];
      a.appendChild(img);
      wrap.appendChild(a);
    });
    return wrap;
  }

  var CLOSE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  /* -------------------------------------------------------------- the link */

  function toB64Url(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromB64Url(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }

  function clean(s, max) {
    return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
  }

  var MAX_OWN = 200;
  /* An Open When letter: the moment it is for, written on the
     envelope's front, and the sender's own words under the line. Both
     optional; a page that does not know them shows the rest. `w` is the same
     key the app's /sealed/ links carry. */
  var MAX_WORDS = 300;
  var WHEN = ['push', 'smile', 'courage', 'corner', 'hug', 'miss', 'big', 'fresh', 'friend', 'hard', 'night', 'win', 'doubt'];

  function words(s) {
    return String(s == null ? '' : s).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ')
      .replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_WORDS);
  }

  function encode(env) {
    var o = { v: 2, to: env.to || '', f: env.f || '', l: env.l, k: env.k, p: env.p || 'encouragement' };
    if (env.t) o.t = clean(env.t, MAX_OWN); else o.q = env.q;
    if (env.w && WHEN.indexOf(env.w) !== -1) o.w = env.w;
    if (env.x && words(env.x)) o.x = words(env.x);
    return toB64Url(JSON.stringify(o));
  }

  /* Returns { env } or { reason }. Anything malformed is refused whole rather
     than half-shown, and a line the site does not have is refused too. */
  function decode(hash) {
    var raw = String(hash || '').replace(/^#/, '');
    if (!raw) return { reason: 'empty' };
    var o;
    try { o = JSON.parse(fromB64Url(raw)); } catch (e) { return { reason: 'decode' }; }
    if (!o || o.v !== 2) return { reason: 'field' };
    var own = typeof o.t === 'string' ? clean(o.t, MAX_OWN) : '';
    var q = typeof o.q === 'string' && line(o.q) ? o.q : '';
    if (!own && !q) return { reason: 'field' };
    var to = clean(o.to, MAX_NAME);
    if (q && isNamed(q) && !to) return { reason: 'field' };
    var k = (typeof o.k === 'number' && o.k >= 0 && o.k < D.bg.length) ? Math.floor(o.k) : 0;
    return {
      env: { q: own ? '' : q, t: own, to: to, f: clean(o.f, MAX_NAME), l: LANGS.indexOf(o.l) === -1 ? 'en' : o.l, k: k,
        p: typeof o.p === 'string' && D.sets[o.p] && D.sets[o.p].kind === 'enc' ? o.p : 'encouragement',
        w: typeof o.w === 'string' && WHEN.indexOf(o.w) !== -1 ? o.w : '',
        x: typeof o.x === 'string' ? words(o.x) : '' }
    };
  }

  function linkFor(env) { return location.origin + '/e/#' + encode(env); }

  /* What goes with the link: a person's words, not the feature's name.
     "I thought of you when I read this" for a line, "I wrote something for
     you" for their own words, with the friend's name in front when there is
     one. The link goes on its own line so every app makes it tappable. */
  function message(env) {
    var s = S();
    var key = (env.t ? 'msgOwn' : 'msgRead') + (env.to ? '' : 'None');
    return fillText(s[key], { to: env.to });
  }

  /* The page an envelope came from, in a language, and what its link is
     called. */
  function moreLink(env, l) {
    var set = D.sets[env.p] || D.sets.encouragement;
    return { href: set.url[l] || set.url.en, label: set.more[l] || set.more.en };
  }

  /* What an envelope says: the sender's own words, or the line. */
  function envText(env, l) { return env.t || lineText(env.q, l, env.to); }
  function envAuthor(env, l) { return env.t ? '' : lineAuthor(env.q, l); }

  /* The wallpaper maker in a language, opened on an envelope's words. A
     {name} line takes the friend's name with it. */
  function wallLink(env, l) {
    var u = D.wallUrl[l] || D.wallUrl.en;
    var f = env.t ? 't=' + encodeURIComponent(env.t) : 'q=' + encodeURIComponent(env.q);
    f += '&k=' + env.k;
    if (!env.t && isNamed(env.q) && env.to) f += '&n=' + encodeURIComponent(env.to);
    return u + '#' + f;
  }

  /* The encouragement page, ready to answer: the names swapped round. */
  function replyLink(env, l) {
    var set = D.sets[env.p] || D.sets.encouragement;
    var u = set.url[l] || set.url.en;
    var f = [];
    if (env.f) f.push('to=' + encodeURIComponent(env.f));
    if (env.to) f.push('from=' + encodeURIComponent(env.to));
    return u + (f.length ? '#' + f.join('&') : '');
  }

  var ua = navigator.userAgent;
  var IOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var ANDROID = /Android/.test(ua);

  /* --------------------------------------------------------------- sheets */
  /* One sheet at a time, over a scrim. Escape, the close button or a tap on
     the scrim closes it, and focus goes back to the button that opened it. */

  var open = null;

  function sheet(titleText, cls, onClose) {
    closeSheet();
    var scrim = h('div', 'pl-scrim');
    var box = h('div', 'pl-sheet ph-no-capture' + (cls ? ' ' + cls : ''));
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    var head = h('div', 'pl-head');
    var title = h('h2', 'pl-title', titleText);
    title.id = 'pl-title-' + Date.now();
    box.setAttribute('aria-labelledby', title.id);
    var x = h('button', 'pl-x');
    x.type = 'button';
    x.setAttribute('aria-label', S().close);
    x.innerHTML = CLOSE;
    x.addEventListener('click', closeSheet);
    head.appendChild(title);
    head.appendChild(x);
    box.appendChild(head);
    var body = h('div', 'pl-body');
    box.appendChild(body);
    scrim.appendChild(box);
    scrim.addEventListener('click', function (e) { if (e.target === scrim) closeSheet(); });
    document.body.appendChild(scrim);
    document.documentElement.classList.add('pl-locked');
    open = { scrim: scrim, box: box, body: body, title: title, back: document.activeElement, onClose: onClose };
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(function () { scrim.classList.add('is-in'); });
    setTimeout(function () { x.focus(); }, 30);
    return open;
  }

  function onKey(e) {
    if (!open) return;
    if (e.key === 'Escape') { closeSheet(); return; }
    if (e.key !== 'Tab') return;
    var f = open.box.querySelectorAll('button, a[href], input, [tabindex]:not([tabindex="-1"])');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function closeSheet() {
    if (!open) return;
    var o = open;
    open = null;
    document.removeEventListener('keydown', onKey);
    document.documentElement.classList.remove('pl-locked');
    o.scrim.remove();
    if (o.back && o.back.focus) o.back.focus();
    if (o.onClose) o.onClose();
  }

  /* ----------------------------------------------------------- the card */
  /* The line on one of the app's backgrounds: the composer's preview, and
     the card a friend sees once the envelope is open. */

  function card(text, author, k) {
    var c = h('figure', 'pl-card');
    var img = document.createElement('img');
    img.src = bgUrl(k);
    img.alt = '';
    img.width = 1080;
    img.height = 1920;
    c.appendChild(img);
    var q = h('blockquote', 'pl-card-q');
    var p = h('p', null, text);
    p.setAttribute('dir', 'auto');
    q.appendChild(p);
    if (author) q.appendChild(h('cite', null, author));
    c.appendChild(q);
    sizeText(p, text.length);
    return c;
  }

  function sizeText(el, n) {
    el.classList.remove('is-long', 'is-longer');
    if (n > 150) el.classList.add('is-longer');
    else if (n > 80) el.classList.add('is-long');
  }

  /* After sealing: the ways to send it, then the one line about the app.
     `o` is an open sheet; with none, one is opened. The phone's own share
     sheet first where there is one, then Message (phones only), WhatsApp and
     email. onClose, if given, runs when the sheet closes (the composer
     opens its envelope again). */
  function sent(o, env, mode, onClose) {
    var s = S();
    if (!o) o = sheet(s.sealTitle, 'pl-compose', onClose);
    var url = linkFor(env);
    var msg = message(env);
    var body = msg + '\n' + url;
    o.title.textContent = s.sealed;
    o.body.textContent = '';
    var c = card(envText(env, lang), envAuthor(env, lang), env.k);
    c.classList.add('pl-card-small');
    o.body.appendChild(c);

    var row = h('div', 'pl-send');
    var first = true;
    function cls() { var c = first ? 'pl-primary' : 'pl-btn'; first = false; return c; }
    if (navigator.share) {
      var share = h('button', cls(), s.share);
      share.type = 'button';
      share.addEventListener('click', function () {
        navigator.share({ text: msg, url: url }).then(function () {
          ev('envelope_shared', { method: 'share', mode: mode });
        }).catch(function () {});
      });
      row.appendChild(share);
    }
    if (IOS || ANDROID) {
      var sms = h('a', cls(), s.message);
      // iOS reads the body after "&", Android after "?".
      sms.href = 'sms:' + (IOS ? '&' : '?') + 'body=' + encodeURIComponent(body);
      sms.addEventListener('click', function () { ev('envelope_shared', { method: 'message', mode: mode }); });
      row.appendChild(sms);
    }
    var wa = h('a', cls(), 'WhatsApp');
    wa.href = 'https://wa.me/?text=' + encodeURIComponent(body);
    wa.target = '_blank';
    wa.rel = 'noopener';
    wa.addEventListener('click', function () { ev('envelope_shared', { method: 'whatsapp', mode: mode }); });
    row.appendChild(wa);
    var mail = h('a', cls(), s.email);
    mail.href = 'mailto:?subject=' + encodeURIComponent(s.subject) + '&body=' + encodeURIComponent(msg + '\n\n' + url);
    mail.addEventListener('click', function () { ev('envelope_shared', { method: 'email', mode: mode }); });
    row.appendChild(mail);
    o.body.appendChild(row);

    var bridge = h('div', 'pl-bridge');
    bridge.appendChild(h('p', null, s.bridgeSent));
    // A plain button, as in the site's header, not the App Store badge:
    // the same App Store link and campaign token.
    var get = h('a', 'btn btn-primary pl-get', s.getApp);
    get.href = storeUrl('web-envelope');
    get.setAttribute('data-download', 'envelope-sent');
    bridge.appendChild(get);
    o.body.appendChild(bridge);
  }

  /* ------------------------------------------------ the Open When composer */
  /* Every envelope made on the site is an Open When letter: the
     app's three-step composer (/open-when-composer.js), which seals it to
     open on /sealed/. It needs /sealed.js (the letter's pure functions) and
     its own styles; they load the first time it is opened, so no page has to
     list them. The composer has its words in every language the site
     speaks; this page lends it the message the link goes in. */

  var composerLoading = null;
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  function loadComposer() {
    if (window.OpenWhenComposer) return Promise.resolve();
    if (composerLoading) return composerLoading;
    if (!document.querySelector('link[href^="/open-when-composer.css"]')) {
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = '/open-when-composer.css';
      document.head.appendChild(l);
    }
    composerLoading = (window.DailiesEnvelope ? Promise.resolve() : loadScript('/sealed.js'))
      .then(function () { return window.OpenWhenComposer ? null : loadScript('/open-when-composer.js'); })
      .then(function () { if (!window.OpenWhenComposer) throw new Error('composer'); });
    composerLoading.catch(function () { composerLoading = null; });
    return composerLoading;
  }

  /* The app's ids for the site's backgrounds: night-milky-way.jpg is
     night_milky_way. */
  function bgId(k) {
    var f = D.bg[k];
    return f ? String(f).replace(/\.[a-z]+$/, '').replace(/-/g, '_') : null;
  }

  /* A page line as the composer takes it: as it reads in this language, and
     as its {name} template when it takes a name. */
  function letterLine(q) {
    if (!line(q)) return null;
    return { id: q, t: lineText(q, lang, ''), p: isNamed(q) ? lineText(q, lang, '{name}') : null, a: lineAuthor(q, lang) || null };
  }

  /* o: line ({id, p, t, a, own}, or null for a house line), k (the page's
     background), to, from, words, moment (the app's), own (an "Open when"
     of their own), back + replyTo + thread (a reply), mode (for events:
     page, own, blog, back), onClose. */
  function openLetter(o) {
    o = o || {};
    var s = S();
    var mode = o.mode || 'page';
    // The composer has its own words in every language; these are the
    // ones this page already says its way.
    var mine = lang === 'en' || lang === 'es' || lang === 'es-es' ? {} : {
      holdToSeal: s.holdToSeal, sealHint: s.sealHint, sealedTitle: s.sealed, share: s.share,
      messages: s.message, close: s.close, getApp: s.getApp, forName: s.forName
    };
    return loadComposer().then(function () {
      // A moment of this page's that the app's hand of envelopes does not
      // have goes on as their own, when it is an "Open when" one.
      var moment = o.moment || '', ownMoment = o.own || '';
      if (moment && window.DailiesEnvelope.FAN_MOMENTS.indexOf(moment) === -1) {
        var w = s.when && s.when[moment];
        if (!ownMoment && w && /^Open when /.test(w)) ownMoment = w.slice(10);
        moment = '';
      }
      window.OpenWhenComposer.open({
        mode: o.back ? 'back' : 'new',
        line: o.line || null,
        lines: o.lines || null,
        lang: lang,
        to: o.to || '', from: o.from || '',
        replyTo: o.replyTo || '', thread: o.thread || 1,
        b: typeof o.k === 'number' ? bgId(o.k) : null,
        words: o.words || '', moment: moment, own: ownMoment,
        S: mine,
        // own: whether the letter ended up with their own line.
        message: function (to, link, own) {
          var key = (own ? 'msgOwn' : 'msgRead') + (to ? '' : 'None');
          return fillText(s[key], { to: to }) + '\n' + link;
        },
        getApp: { href: ANDROID ? playUrl('web-envelope') : storeUrl('web-envelope') },
        track: function (action, p) {
          p = p || {};
          if (action === 'composer_opened') ev('envelope_composer_opened', { mode: mode });
          // A step done: line, letter or moment (with the moment picked).
          if (action === 'next') ev('envelope_step', { step: p.step, mode: mode, open_when: p.open_when || null });
          // Both names are in before anything seals.
          if (action === 'web_sealed') {
            ev('envelope_sealed', { mode: mode, has_to: true, has_from: true, open_when: p.open_when || null, locked: !!p.locked });
          }
          if (action === 'web_sent') {
            ev('envelope_shared', { method: p.destination === 'messages' ? 'message' : p.destination, mode: mode });
          }
          if (action === 'composer_closed') {
            var at = /^step_(\d)$/.exec(p.step || '');
            ev('envelope_composer_closed', { step: at ? (['line', 'letter', 'moment', 'seal'][+at[1]] || 'seal') : p.step, mode: mode });
          }
        },
        onClose: o.onClose
      });
    });
  }

  /* ---------------------------------------------------------------- public */

  window.DailiesPlay = {
    lang: lang,
    strings: S,
    setLang: function (l) { lang = pickLang(l); },
    pickLang: pickLang,
    fill: fill, h: h, badge: badge, card: card, sizeText: sizeText, ev: ev, clean: clean,
    MAX_NAME: MAX_NAME,
    sheet: sheet, closeSheet: closeSheet,
    sent: sent, IOS: IOS, ANDROID: ANDROID, MAX_OWN: MAX_OWN, MAX_WORDS: MAX_WORDS, WHEN: WHEN, words: words,
    decode: decode, encode: encode, wallLink: wallLink, replyLink: replyLink,
    envText: envText, envAuthor: envAuthor, moreLink: moreLink,
    ready: ready, isBlog: isBlog, openLetter: openLetter, letterLine: letterLine,
    line: line, isNamed: isNamed, lineText: lineText, lineAuthor: lineAuthor, bgUrl: bgUrl,
    data: D
  };
})();
