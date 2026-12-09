/* ar.js — Arabic page overrides for JS-generated strings.
   Loaded deferred AFTER index.js; window.qtIndex.config is the live CONFIG
   object, so mutating it before DOMContentLoaded (defer runs before that)
   is safe and picked up by the role/typewriter and all dynamic builders. */
(function () {
  'use strict';

  window.__arBootAt = Math.round(performance.now());
  var C;

  /* The dynamic strings live inside index.js closures; override at the DOM
     level with a Mutation-free micro-patch: rebind textContent after builders
     run by hooking the same events index.js uses (DOMContentLoaded + load). */
  var STR = {
    'Open menu': 'فتح القائمة',
    'Close menu': 'إغلاق القائمة',
    'Back to top': 'العودة للأعلى',
    '\u2191 Top': '\u2191 للأعلى',
    'Show all 35 credentials': 'عرض جميع الاعتمادات (٣٥)',
    'Show all 34 credentials': 'عرض جميع الاعتمادات (٣٤)',
    'Show all 33 credentials': 'عرض جميع الاعتمادات (٣٣)',
    'Show all 32 credentials': 'عرض جميع الاعتمادات (٣٢)',
    'Show all 31 credentials': 'عرض جميع الاعتمادات (٣١)',
    'Show featured six only': 'عرض الست المميزة فقط',
    '+29': '+\u0662\u0669',
    '\u221229': '\u2212\u0662\u0669',
    '+28': '+\u0662\u0668',
    '\u221228': '\u2212\u0662\u0668',
    '+27': '+\u0662\u0667',
    '\u221227': '\u2212\u0662\u0667',
    '+26': '+\u0662\u0666',
    '−26': '−٢٦',
    '\u221225': '\u2212\u0662\u0665',
    'Copy Verification Link': 'نسخ رابط التوثيق',
    'Verify Official Credential \u2197': 'توثيق الاعتماد الرسمي \u2197',
    'Cisco Black Belt Academy \u00b7 Verified': 'أكاديمية Cisco Black Belt · موثّق',
    'Copied!': 'تم النسخ!'
  };

  function translate(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var t = n.nodeValue.trim();
        if (!t) return NodeFilter.FILTER_REJECT;
        return STR[t] ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (n) {
      n.nodeValue = STR[n.nodeValue.trim()];
    });
    // aria-labels + titles on dynamically created elements
    root.querySelectorAll('[aria-label], [title]').forEach(function (el) {
      var v = el.getAttribute('aria-label');
      if (v && STR[v]) el.setAttribute('aria-label', STR[v]);
      var t = el.getAttribute('title');
      if (t && STR[t]) el.setAttribute('title', STR[t]);
    });
  }

  function run() { translate(document.body); }
  function boot() {
    run();
    /* index.js's typed reveal can fire before this script mutates CONFIG
       (fonts.ready race / deferred order); replay with the Arabic text. */
    setTimeout(function () {
      try { if (window.qtIndex && window.qtIndex.replayRole) window.qtIndex.replayRole(); } catch (e) {}
    }, 80);
  }
  /* index.js may execute AFTER this file (defer order) — wait for it. */
  function startWhenReady() {
    if (window.qtIndex && window.qtIndex.config) {
      C = window.qtIndex.config;
      C.roleText = 'مهندس اتصالات وأمن سيبراني';
      boot();
    } else {
      setTimeout(startWhenReady, 25);
    }
  }
  startWhenReady();
  // modal builders run on click — re-translate after any click settles
  document.addEventListener('click', function () { setTimeout(run, 60); }, { passive: true });
})();
