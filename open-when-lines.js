/* The lines of the retired /open-when-letters/ page, by moment.

   /e/ still loads this, so a letter sealed there before the page was taken
   off reads as it did; its More link now goes to the encouragement page.

   Built from sets play-lines.js already has, so every line is still word for
   word from the app's corpus. Each moment is also the "open when" key the
   letter carries (play.js WHEN), so the chip a sender picks is what the
   envelope says on its front.

   Before this ships it belongs in tools/play/lines.json and play_pages.py,
   like the other envelope pages, with every language. */
(function () {
  'use strict';
  var D = window.DailiesLines;
  if (!D || !D.sets) return;
  var s = D.sets;
  D.sets.openwhen = {
    kind: 'enc',
    // The app's hand of envelopes, in its order.
    groups: {
      push: s.friend.groups.keepgoing,
      smile: s.friend.groups.proud,
      courage: s.inspirational.groups.courage,
      corner: s.friend.groups.believe,
      hug: s.morning.groups.gentle,
      miss: s.love.groups.missing
    },
    url: s.encouragement.url,
    more: s.encouragement.more
  };
})();
