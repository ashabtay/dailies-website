/* "Write an Open When letter": the composer, opened straight from any page.

   A link marked data-write opens the site's Open When composer
   (/open-when-composer.js, through play.js openLetter) in place, so the
   home page and the posts need no envelope page in between. The envelope
   page's lines and play.js load on the first click only.

     <a href="/open-when-letters/" data-write>                   a house line
     <a href="..." data-write data-q="e616fae0" data-w="push">   that line, at
                                                                  that moment

   data-q is a line of play-lines.js (its short id); data-w is one of the
   app's moments (play.js WHEN). Should anything fail to load, or the line
   not be there, the link is followed as an ordinary link: its href is the
   Open When letters page (or, in a language without one, the envelope
   page), which opens on the same line. */
(function () {
  'use strict';
  var loading = null;
  function load(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  function ready() {
    if (window.DailiesPlay) return Promise.resolve();
    if (loading) return loading;
    loading = (window.DailiesLines ? Promise.resolve() : load('/play-lines.js'))
      .then(function () { return window.DailiesPlay ? null : load('/play.js'); })
      .then(function () { if (!window.DailiesPlay) throw new Error('play'); });
    loading.catch(function () { loading = null; });
    return loading;
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-write]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    var href = a.href;
    var q = a.getAttribute('data-q') || '';
    ready().then(function () {
      var P = window.DailiesPlay;
      var line = q ? P.letterLine(q) : null;
      if (q && !line) throw new Error('line');
      return P.openLetter({ line: line, moment: a.getAttribute('data-w') || '', mode: q ? 'blog' : 'page' });
    }).catch(function () { location.href = href; });
  });
})();
