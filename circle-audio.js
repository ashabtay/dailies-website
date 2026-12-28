/* ============================================================================
   The sound half of /locket/: which format to record in, and what is sent.

   A recording has to play on the phone of the person who asked for it, and
   Apple's players open far fewer formats than browsers record. Measured on
   27 Dec 2026 with real MediaRecorder output (Chrome 159, WebKit):

     AAC in MP4     opens everywhere it is needed: sent as it is
     Opus in WebM   does not open on Apple at all: repacked as CAF here
     Opus in MP4    opens in some players and not in others: never recorded

   So AAC is asked for first. A browser without it (Firefox, some Android
   phones) records Opus in WebM, and webmToCaf() moves the same Opus packets
   into the file Apple opens. Nothing is encoded a second time.

   One voice, one channel, 48 kbit/s for AAC and 32 for Opus, which needs
   less: about 200 KB for the longest take, 30 seconds. The same sound
   uncompressed is 2.9 MB.
   ========================================================================= */
(function () {
  'use strict';

  var AAC = 'audio/mp4;codecs=mp4a.40.2';
  var OPUS = 'audio/webm;codecs=opus';
  var AAC_BITS = 48000;
  var OPUS_BITS = 32000;

  /* What this browser should record in, or null when it can do neither. */
  function pick(supported) {
    if (supported(AAC)) return { mime: AAC, bits: AAC_BITS };
    if (supported(OPUS)) return { mime: OPUS, bits: OPUS_BITS };
    // Safari before it answered for codecs: its MP4 is always AAC.
    if (supported('audio/mp4')) return { mime: 'audio/mp4', bits: AAC_BITS };
    return null;
  }

  /* The Opus packets in a WebM file, in order. Walks the elements: the
     containers that hold sound are stepped into (a live recording leaves
     their size unknown), everything else is stepped over. */
  function webmPackets(bytes) {
    var STEP_IN = { 0x18538067: 1, 0x1F43B675: 1, 0xA0: 1 };   // Segment, Cluster, BlockGroup
    var BLOCK = { 0xA3: 1, 0xA1: 1 };                          // SimpleBlock, Block
    var at = 0, out = [];
    function vint(keepMarker) {
      var first = bytes[at];
      if (!first) throw new Error('webm');
      var len = 1;
      while (!(first & (0x80 >> (len - 1)))) len++;
      if (at + len > bytes.length) throw new Error('webm');
      var v = keepMarker ? first : first & (0xFF >> len);
      var unknown = !keepMarker && v === (0xFF >> len);
      for (var i = 1; i < len; i++) {
        if (bytes[at + i] !== 0xFF) unknown = false;
        v = v * 256 + bytes[at + i];
      }
      at += len;
      return unknown ? -1 : v;
    }
    while (at < bytes.length) {
      var id = vint(true), size = vint(false);
      if (STEP_IN[id]) continue;
      if (size < 0 || at + size > bytes.length) break;         // cut short: keep what is whole
      if (BLOCK[id]) {
        var end = at + size;
        vint(false);                                           // the track
        if (bytes[at + 2] & 0x06) throw new Error('laced');    // several packets in one block: never made here
        out.push(bytes.subarray(at + 3, end));                 // past the time and the flags
        at = end;
      } else at += size;
    }
    return out;
  }

  /* How many samples (at 48 kHz) an Opus packet holds: its first byte says. */
  function opusFrames(packet) {
    var toc = packet[0], config = toc >> 3, one;
    if (config < 12) one = [480, 960, 1920, 2880][config & 3];
    else if (config < 16) one = [480, 960][config & 1];
    else one = [120, 240, 480, 960][config & 3];
    var code = toc & 3;
    return one * (code === 0 ? 1 : code === 3 ? packet[1] & 63 : 2);
  }

  /* The same packets in Apple's own container (Core Audio Format). */
  function webmToCaf(bytes) {
    var packets = webmPackets(bytes).filter(function (p) { return p.length > 0; });
    if (!packets.length) throw new Error('empty');
    var per = opusFrames(packets[0]);
    packets.forEach(function (p) { if (opusFrames(p) !== per) throw new Error('uneven'); });

    var sizes = [], data = 0;
    packets.forEach(function (p) {
      var n = p.length, seven = [n & 127];
      while ((n = n >> 7)) seven.unshift((n & 127) | 128);
      sizes.push.apply(sizes, seven);
      data += p.length;
    });
    var PRIMING = 312;                                         // Opus's own run-in, at 48 kHz
    var total = 8 + (12 + 32) + (12 + 24 + sizes.length) + (12 + 4 + data);
    var out = new Uint8Array(total), v = new DataView(out.buffer), at = 0;
    function text(s) { for (var i = 0; i < 4; i++) out[at++] = s.charCodeAt(i); }
    function u32(n) { v.setUint32(at, n); at += 4; }
    function i64(n) { v.setUint32(at, Math.floor(n / 4294967296)); v.setUint32(at + 4, n >>> 0); at += 8; }

    text('caff'); v.setUint16(at, 1); at += 4;
    text('desc'); i64(32); v.setFloat64(at, 48000); at += 8;
    text('opus'); u32(0); u32(0); u32(per); u32(1); u32(0);
    text('pakt'); i64(24 + sizes.length);
    i64(packets.length); i64(packets.length * per - PRIMING); u32(PRIMING); u32(0);
    out.set(sizes, at); at += sizes.length;
    text('data'); i64(4 + data); u32(0);
    packets.forEach(function (p) { out.set(p, at); at += p.length; });
    return out;
  }

  /* What is sent for a finished take: the bytes, and the kind of file they
     are ('m4a' or 'caf'), which is the name the app gives it. */
  function finish(bytes, mime) {
    if (/webm/.test(mime)) return { kind: 'caf', bytes: webmToCaf(bytes) };
    return { kind: 'm4a', bytes: bytes };
  }

  /* Whether nothing was heard: a microphone switched off somewhere else gives
     perfect silence, which packs down to almost nothing (0.7 KB a second of
     AAC, 0.2 of Opus) where a voice, or just a room, takes 3 or more. */
  function silent(made, ms) { return made.bytes.length / (ms / 1000) < 1000; }

  window.CircleAudio = { silent: silent, pick: pick, finish: finish, webmPackets: webmPackets, opusFrames: opusFrames, webmToCaf: webmToCaf };
})();
