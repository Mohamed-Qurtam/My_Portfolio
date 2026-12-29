/* Behaviour for every page. The pages work without this file: every certificate,
   badge and project is a plain link. */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isArabic = root.lang === 'ar';
  const home = !!$('#hero');
  root.classList.add('is-live'); // theme.js looks for it when the page has loaded

  const TEXT = isArabic ? {
    toLight: 'التبديل إلى الوضع الفاتح', toDark: 'التبديل إلى الوضع الداكن',
    openMenu: 'فتح القائمة', closeMenu: 'إغلاق القائمة', top: 'العودة إلى الأعلى',
    featured: 'عرض أبرز ٦ فقط',
    close: 'إغلاق', open: 'فتح في تبويب جديد', copy: 'نسخ الرابط', copied: 'تم نسخ الرابط',
    copyFailed: 'تعذّر النسخ. افتح الرابط وانسخه من شريط العنوان.',
    loading: 'جارٍ تحميل المستند. إذا لم يظهر، فافتحه في تبويب جديد.',
    external: 'تُعرض هذه الشهادة على موقع الجهة المانحة. افتحها في تبويب جديد للتحقق منها.',
    count: (n, all) => `${number(n)} من ${number(all)}`,
    none: (q) => `لا توجد نتائج مطابقة لعبارة «${q}». `, clear: 'مسح البحث',
    links: { 'Verify Credential': 'التحقق من الشهادة', 'Certificate on Drive': 'الشهادة على Drive', 'Certificate 1': 'الشهادة ١', 'Certificate 2': 'الشهادة ٢', 'Check at Fortinet': 'التحقق على موقع Fortinet', 'Check at Credly': 'التحقق على موقع Credly' },
    number: 'افتح صفحة التحقق على موقع Fortinet، ثم أدخل رقم التحقق المطبوع على الشهادة.',
    from: (name) => `رسالة من ${name}`, copiedCode: 'تم النسخ',
    noSearch: 'تعذّر تحميل البحث. تحقّق من الاتصال، ثم حاول مرة أخرى.',
    time: (now) => `، الساعة الآن ${now}`,
    chart: mouse ? 'مرّر المؤشر فوق أي عمود لعرض تفاصيله، أو اختر هجومًا.' : 'المس أي عمود لعرض تفاصيله، أو اختر هجومًا.', attacks: 'الهجمات في السجل',
    noApp: 'إذا لم يُفتح تطبيق البريد، فأرسل رسالتك إلى moqurtam@gmail.com.'
  } : {
    toLight: 'Switch to light mode', toDark: 'Switch to dark mode',
    openMenu: 'Open menu', closeMenu: 'Close menu', top: 'Back to top',
    featured: 'Show featured six only',
    close: 'Close', open: 'Open in new tab', copy: 'Copy link', copied: 'Link copied',
    copyFailed: 'Could not copy. Open the link and copy it from the address bar.',
    loading: 'Loading the document. If it does not appear, open it in a new tab.',
    external: 'This credential is shown on the issuer’s own site. Open it in a new tab to verify it.',
    count: (n, all) => `${n} of ${all}`, none: (q) => `No credential matches “${q}”. `, clear: 'Clear the search',
    links: {},
    number: 'Open Fortinet’s verification page and enter the validation number printed on the certificate.',
    from: (name) => `Message from ${name}`, copiedCode: 'Copied',
    noSearch: 'The search could not load. Check the connection and try again.',
    time: (now) => `, ${now} right now`,
    chart: mouse ? 'Point at a bar to read it, or pick an attack.' : 'Tap a bar to read it, or pick an attack.', attacks: 'Attacks in the log',
    noApp: 'If your email app did not open, send your message to moqurtam@gmail.com.'
  };

  /** Connections for the firewall demo. `rule` is the rule that decides; 0 means DoS protection drops it first. */
  const CASES = {
    web: { from: 'untrust', to: 'dmz', app: 'ssl', rule: 1, session: '198.51.100.24 → 203.0.113.10:443  ssl' },
    scan: { from: 'untrust', to: 'dmz', app: 'ms-rdp', rule: 6, session: '198.51.100.77 → 203.0.113.10:3389  ms-rdp' },
    lateral: { from: 'dmz', to: 'trust', app: 'smb', rule: 2, session: '10.0.20.10 → 10.0.10.25:445  smb' },
    torrent: { from: 'trust', to: 'untrust', app: 'bittorrent', rule: 4, session: '10.0.10.31 → 198.51.100.9:443  bittorrent' },
    call: { from: 'trust', to: 'untrust', app: 'sip', rule: 3, session: '10.0.10.40 → 198.51.100.60:5060  sip' },
    flood: { from: 'untrust', to: 'dmz', app: 'syn', rule: 0, session: '198.51.100.0/24 → 203.0.113.10:443  syn flood' }
  };
  const VERDICT = isArabic ? {
    allowed: 'مسموح', denied: 'محظور',
    web: 'تسمح به القاعدة ١. يوجّه NAT العنوان العام إلى خادم الويب في منطقة DMZ، ولا يظهر أي شيء آخر على الإنترنت.',
    scan: 'لا توجد قاعدة تسمح به، فتمنعه القاعدة الأخيرة. وكل ما لا يُسمح به صراحةً فهو ممنوع.',
    lateral: 'تمنعه القاعدة ٢. لا يمكن لخوادم DMZ بدء اتصال بشبكة المكتب، فيبقى الاختراق محصورًا في خادم واحد.',
    torrent: 'تمنعه القاعدة ٤. يوحي رقم المنفذ بأنه تصفّح ويب، لكن App-ID يحدّد التطبيق نفسه ويكشف أنه BitTorrent.',
    call: 'تسمح به القاعدة ٣، ويحجز QoS جزءًا من الـBandwidth للصوت، فتبقى المكالمة واضحة حتى مع ازدحام الخط.',
    flood: 'توقفه الحماية من DoS قبل فحص أي قاعدة. تُهمَل حزم SYN التي تتجاوز الحد المسموح، ويبقى الموقع متاحًا للزوار الحقيقيين.'
  } : {
    allowed: 'Allowed', denied: 'Blocked',
    web: 'Rule 1 allows it. NAT sends the public address to the web server in the DMZ, and nothing else is exposed to the internet.',
    scan: 'No rule allows it, so the last rule blocks it. Anything not explicitly allowed is denied.',
    lateral: 'Rule 2 stops it. Servers in the DMZ can’t start connections to the office network, so one hacked server stays one hacked server.',
    torrent: 'Rule 4 stops it. The port says web, but App-ID identifies the application itself and sees BitTorrent.',
    call: 'Rule 3 allows it, and QoS reserves bandwidth for voice, so the call stays clear when the line is busy.',
    flood: 'DoS protection drops it before any rule is checked. SYN packets over the threshold are discarded, and the site stays up for real visitors.'
  };

  /** A number in the digits of the page. */
  const number = (n) => (isArabic ? String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n));

  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* storage blocked */ } }
  };

  /** Small DOM builder: el('a', { class: 'x', href: '…' }, child, 'text') */
  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    node.append(...children);
    return node;
  }

  function icon(path) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: 20, height: 20, 'aria-hidden': 'true' })) svg.setAttribute(k, v);
    shape.setAttribute('d', path);
    svg.append(shape);
    return svg;
  }

  /** Calls `act` when `node` comes into view or leaves it. A busy browser may report two changes at
      once: only the last one is true now. */
  function watch(node, act, options) {
    new IntersectionObserver((entries, observer) => act(entries.at(-1), observer), options).observe(node);
  }
  /** Calls `act` once, when `node` comes into view. */
  function whenSeen(node, act, options) {
    watch(node, (entry, observer) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      act();
    }, options);
  }

  /** Text as people type it: no capitals, no tashkeel, one form for أ إ آ ا, for ة ه and for ى ي,
      and Latin digits. "nse4" and "دوره" find what "NSE 4" and "دورة" say. */
  const fold = (text) => text.toLowerCase().normalize('NFKD')
    .replace(/[\u0300-\u036f\u0610-\u061a\u0640\u064b-\u065f\u0670]/g, '')
    .replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  /** Finds words in a folded text. A word with a digit, or a long one, may be written without its spaces. */
  function finder(text) {
    const words = fold(text), tight = words.replace(/[\s-]+/g, '');
    return (word) => words.includes(word) || ((word.length > 5 || /\d/.test(word)) && tight.includes(word));
  }

  /** A press that starts and ends beside a window closes it. One on its empty glass does not, and
      neither does letting go of a selection outside. */
  function closeFromBeside(dialog) {
    let started = false;
    const beside = (e) => {
      const box = dialog.getBoundingClientRect();
      return e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom;
    };
    dialog.addEventListener('pointerdown', (e) => { started = beside(e); });
    dialog.addEventListener('click', (e) => {
      if (started && beside(e)) dialog.close();
      started = false;
    });
  }

  /** A short message at the foot of the screen, also read out. */
  let note = null, noteTimer = 0;
  function say(text) {
    note = note || document.body.appendChild(el('p', { class: 'toast', role: 'status' }));
    clearTimeout(noteTimer);
    setTimeout(() => { note.textContent = text; }, 50); // screen readers only tell a change of what is already there
    noteTimer = setTimeout(() => { note.textContent = ''; }, 6000);
  }

  /** While a new page comes in, or the other theme spreads, browsers give every press to the page as a
      whole. Such a press ends the change and is passed on to what stands under it, so none is lost. */
  let spreading = null; // the change of theme that is running
  function setupPresses() {
    let change = null; // what was running when the press began
    document.addEventListener('pointerdown', () => { change = document.activeViewTransition || spreading; }, true);
    document.addEventListener('click', (e) => {
      if (e.target !== root || !change) return;
      e.stopImmediatePropagation(); // a press on the page as a whole also closes the menu (setupMenu)
      change.skipTransition();
      const under = document.elementFromPoint(e.clientX, e.clientY);
      if (under && under !== root) under.dispatchEvent(new MouseEvent('click', e)); // with Ctrl, Shift and the rest as they were
    });
  }

  /* ---------- Theme ---------- */
  function setupTheme() {
    const button = $('#navThemeToggle');
    const color = $('meta[name="theme-color"]');
    const scheme = $('meta[name="color-scheme"]');

    function sync() {
      const light = root.dataset.theme === 'light';
      button.title = light ? TEXT.toDark : TEXT.toLight;
      button.setAttribute('aria-label', button.title);
      if (color) color.content = light ? '#f6faf8' : '#06110e';
      if (scheme) scheme.content = light ? 'only light' : 'dark';
    }
    function flip() {
      root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      store.set('qt-theme', root.dataset.theme);
      sync();
    }
    button.addEventListener('click', () => {
      if (!document.startViewTransition || still) { flip(); return; }
      // The other theme spreads from the button like a drop of ink.
      const box = button.getBoundingClientRect();
      const x = box.left + box.width / 2, y = box.top + box.height / 2;
      const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.classList.add('flips');
      const change = document.startViewTransition(flip);
      change.ready.then(() => {
        root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
          { duration: 550, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' });
      }, () => {}); // a second quick click skips the first animation, which rejects its promise
      spreading = change;
      change.finished.finally(() => {
        if (spreading !== change) return; // a newer one is running
        spreading = null;
        root.classList.remove('flips');
      });
    });
    // Back brings this page as it was left; the theme may have changed on another page since.
    addEventListener('pageshow', (e) => {
      const saved = store.get('qt-theme');
      if (e.persisted && saved && saved !== root.dataset.theme) { root.dataset.theme = saved; sync(); }
    });
    // Another tab of the site changed it.
    addEventListener('storage', (e) => {
      if (e.key === 'qt-theme' && e.newValue) { root.dataset.theme = e.newValue === 'light' ? 'light' : 'dark'; sync(); }
    });
    sync();
  }

  /* ---------- Navigation ---------- */
  let closeMenu = () => {}; // for the search, which opens over the menu of phones
  function setupMenu() {
    const toggle = $('#navToggle');
    const menu = $('#navLinks');

    function setOpen(open) {
      menu.classList.toggle('is-open', open);
      root.classList.toggle('menu-open', open);
      root.classList.toggle('dims', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? TEXT.closeMenu : TEXT.openMenu);
      $$('main, footer').forEach((node) => { node.inert = open; }); // everything under the menu
    }
    const isOpen = () => menu.classList.contains('is-open');
    closeMenu = () => { if (isOpen()) { setOpen(false); toggle.focus(); } };

    toggle.addEventListener('click', () => setOpen(!isOpen()));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    $('.nav__wordmark').addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });
    // The sheet does not fill the screen: a press beside it closes it.
    document.addEventListener('click', (e) => { if (isOpen() && !e.target.closest('.nav')) setOpen(false); });
    matchMedia('(min-width: 60.01em)').addEventListener('change', () => setOpen(false));
  }

  /* ---------- Search: one window for everything on the site (palette.js) ----------
     The module and its list are fetched when somebody reaches for the search, so nobody else waits
     for them. Their addresses stand on the button, where the build keeps them up to date. */
  function setupSearch() {
    const button = $('#navSearch');
    const { module, list } = button.dataset;
    const mac = /mac|iphone|ipad/i.test(navigator.platform);
    let toggle = null, coming = null, tries = 0, waiting = false;
    if (mac) $('kbd', button).textContent = '⌘ K';

    function load() {
      coming = coming || import(tries++ ? `${module}&again=${tries}` : module) // a browser remembers that an address failed
        .then(({ default: palette }) => palette({ el, icon, fold, finder, number, closeFromBeside, root, list }))
        .then((ready) => {
          toggle = ready;
          if (!home) setupCredentials(); // certificates open from every page now
        });
      coming.catch(() => { coming = null; });
      return coming;
    }
    async function open() {
      closeMenu();
      if (toggle) { toggle(); return; } // at once: a phone shows its keyboard only within the tap
      if (waiting) return;
      waiting = true;
      try { await load(); toggle(); } catch { say(TEXT.noSearch); } finally { waiting = false; }
    }
    const early = () => { load().catch(() => {}); };
    $$('[data-search]').forEach((node) => {
      node.addEventListener('click', open);
      ['pointerenter', 'pointerdown', 'focus'].forEach((type) => node.addEventListener(type, early, { once: true }));
    });
    if (home) $('#navToggle').addEventListener('click', early, { once: true }); // on phones the search stands in the menu
    document.addEventListener('keydown', (e) => {
      // By the place of the key when the keyboard has other letters: on an Arabic one it types "ن".
      const key = /^[a-z]$/i.test(e.key) ? e.key : (e.code || '').slice(-1);
      if (key.toLowerCase() !== 'k' || e.altKey || e.shiftKey || e.repeat || (mac ? !e.metaKey || e.ctrlKey : !e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      open();
    });
  }

  /** Calls `look` when the page scrolls or changes its size. `look` only reads the page and returns
      a function that changes it: first all features read, then all of them write, so the browser
      works out the layout once. It runs in the scroll event itself: that comes once per frame and
      before the moving strips take their next step, when the layout of the last frame is still true.
      In requestAnimationFrame every read would make the browser work out the page again. */
  const looks = [];
  const lookAround = () => looks.map((look) => look()).forEach((change) => { if (change) change(); });
  function onScroll(look) {
    if (!looks.length) {
      addEventListener('scroll', lookAround, { passive: true });
      addEventListener('resize', lookAround);
      new ResizeObserver(lookAround).observe(document.body); // it also runs once at the start
    }
    looks.push(look);
  }

  function setupScrollSpy() {
    const links = new Map($$('.nav__link').map((a) => [a.hash.slice(1), a]));
    const sections = [...links.keys()].map((id) => document.getElementById(id));
    const language = $('.nav__lang-btn');
    let known;
    onScroll(() => {
      const line = innerHeight * 0.4;
      const atEnd = innerHeight + scrollY >= root.scrollHeight - 4;
      const current = atEnd ? sections[sections.length - 1] : sections.filter((s) => s.getBoundingClientRect().top <= line).pop();
      if (current === known) return null;
      known = current;
      return () => {
        links.forEach((a, id) => {
          if (current && current.id === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
        language.hash = current ? current.id : ''; // the other language opens at the same section
      };
    });
  }

  /** How far the page is read: the line under the bar, the ring of the "Back to top" button,
      and the lines beside the jobs. Not done with CSS scroll timelines: Safari on the iPhone
      left the line under the bar standing near its start. */
  function setupProgress() {
    const line = $('.nav__progress');
    const rails = $$('.timeline');
    const ring = icon('');
    ring.setAttribute('viewBox', '0 0 48 48');
    ring.setAttribute('class', 'to-top__ring');
    const [track, level] = ['track', 'level'].map((name) => {
      const circle = document.createElementNS(ring.namespaceURI, 'circle');
      for (const [k, v] of Object.entries({ class: `to-top__${name}`, cx: 24, cy: 24, r: 22.5, pathLength: 100 })) circle.setAttribute(k, v);
      return circle;
    });
    ring.replaceChildren(track, level);
    const toTop = el('a', { class: 'to-top', href: '#top', 'aria-label': TEXT.top }, ring, icon('M12 19V5M5 12l7-7 7 7'));
    $('.footer').append(toTop);

    const part = (value) => Math.min(Math.max(value, 0), 1) || 0;
    const known = [];
    onScroll(() => {
      const end = root.scrollHeight - innerHeight;
      const read = scrollY >= end - 4 ? 1 : part(scrollY / end);
      const later = scrollY > innerHeight / 2;
      const reading = innerHeight * 0.6; // the lines beside the jobs grow down to this height of the screen
      const grown = rails.map((rail) => {
        const { top, height } = rail.getBoundingClientRect();
        return part((reading - top) / height).toFixed(4);
      });
      return () => {
        line.style.transform = `scaleX(${read.toFixed(4)})`;
        level.style.strokeDashoffset = (100 - read * 100).toFixed(2);
        toTop.classList.toggle('is-on', later);
        // The value goes down to every word of a job, so it is only set when it is new.
        rails.forEach((rail, i) => { if (grown[i] !== known[i]) rail.style.setProperty('--read', known[i] = grown[i]); });
      };
    });
  }

  /* ---------- The drop: one lens of glass for a group of choices ----------
     It lies behind the chosen one and flows to the next. In the bar it also comes to the link under
     the mouse and goes home afterwards. In lists it is only a quiet plate under the mouse. The CSS
     (.drop) lets the edge in front leave first, so the drop stretches on the way. */
  function setupDrops() {
    const GROUPS = [
      { group: '.nav__menu, .nav__pages', item: '.nav__link', chosen: '[aria-current]', follows: true },
      { group: '.filters', item: '.filters__btn', chosen: '[aria-pressed="true"]' },
      { group: '.sim__list', item: '.sim__case', chosen: '[aria-pressed="true"]' },
      { group: '.certs', item: '.cert', follows: true },
      { group: '.hero__socials, .repo-notes', item: 'a', follows: true },
      { group: '.footer__links', item: 'a', follows: true }
    ];
    function pour(group, { item, chosen, follows }) {
      const drop = el(group.matches('ul') ? 'li' : 'span', { class: `drop${chosen ? '' : ' drop--plate'}`, 'aria-hidden': 'true' });
      let at = null, under = null;
      group.append(drop);
      group.classList.add('has-drop');

      function flow(calm) {
        const to = under || (chosen && $(item + chosen, group));
        drop.classList.toggle('is-on', !!to);
        if (!to) { at = null; return; }
        const next = { l: to.offsetLeft, t: to.offsetTop, w: to.offsetWidth, h: to.offsetHeight };
        if (!next.w) return; // not on the screen
        const put = calm === true || !at || getComputedStyle(group).visibility === 'hidden'; // a closed menu needs no show
        if (at && at.l === next.l && at.t === next.t && at.w === next.w && at.h === next.h && !calm) return;
        drop.classList.toggle('is-put', put);
        drop.classList.toggle('is-back', !put && next.l < at.l);
        drop.classList.toggle('is-up', !put && next.t < at.t);
        const edges = { l: next.l, r: group.clientWidth - next.l - next.w, t: next.t, b: group.clientHeight - next.t - next.h };
        for (const [edge, value] of Object.entries(edges)) drop.style.setProperty(`--${edge}`, `${value}px`);
        if (!put && chosen && !still && drop.animate) drop.animate({ scale: ['1 1', '1 .8', '1.03 1.07', '.99 .98', '1 1'], offset: [0, 0.35, 0.72, 0.88, 1] }, { duration: 720, easing: 'ease-in-out' });
        at = next;
      }
      if (chosen) new MutationObserver(flow).observe(group, { subtree: true, attributeFilter: ['aria-current', 'aria-pressed'] });
      new ResizeObserver(() => flow(true)).observe(group);
      if (!follows) return;
      const come = (node) => { if (node !== under) { under = node; flow(); } };
      group.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && e.target.closest(item)) come(e.target.closest(item)); });
      group.addEventListener('pointerleave', () => come(null));
      group.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) come(e.target.closest(item)); });
      group.addEventListener('focusout', () => come(null));
    }
    GROUPS.forEach((kind) => {
      if (!kind.chosen && !mouse) return;
      $$(kind.group).forEach((group) => pour(group, kind));
    });
  }

  /** Buttons and blocks answer the pointer: the CSS gets the place of the light (--x, --y) and,
      for buttons, how far to lean towards the pointer (--mx, --my). One listener for the page. */
  function setupFeel() {
    const LEAN = '.btn, .nav__search, .nav__cv, .nav__lang-btn, .nav__theme-btn, .nav__toggle, .to-top, .dlg__close';
    const LIT = `${LEAN}, .filters__btn, .sim__case, .chart__pick, .guard__send, .glance__list div, .vendor, .lab, .next a`;
    let node = null, box = null, leans = false, x = 0, y = 0, queued = false;

    function leave() {
      if (node && leans) ['--mx', '--my'].forEach((name) => node.style.removeProperty(name)); // the spring takes it back
      node = null;
    }
    function shine() {
      queued = false;
      if (!node) return;
      const px = x - box.left, py = y - box.top;
      node.style.setProperty('--x', `${px.toFixed(1)}px`);
      node.style.setProperty('--y', `${py.toFixed(1)}px`);
      if (!leans) return;
      node.style.setProperty('--mx', `${((px / box.width - 0.5) * 12).toFixed(1)}px`);
      node.style.setProperty('--my', `${((py / box.height - 0.5) * 9).toFixed(1)}px`);
    }
    function point(e) {
      const next = e.target instanceof Element ? e.target.closest(LIT) : null;
      if (next !== node || !box) {
        if (next !== node) leave();
        node = next;
        if (!node) return;
        box = node.getBoundingClientRect(); // before it moves, so it never runs after itself
        leans = !still && e.pointerType === 'mouse' && node.matches(LEAN);
      }
      x = e.clientX; y = e.clientY;
      if (!queued) { queued = true; requestAnimationFrame(shine); }
    }
    document.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') point(e); }, { passive: true });
    document.addEventListener('pointerdown', point, { passive: true }); // a finger: the light starts under it
    root.addEventListener('pointerleave', leave);
    addEventListener('scroll', () => { leave(); box = null; }, { passive: true });
  }

  /* ---------- Hero: the portrait inside its perimeter ----------
     A ring of ports stands around the photo. Packets fly in from outside: the ring lets some
     through to the disc and stops the others in red. A click or a tap in the hero sends one
     from that place; the button does the same for the keyboard. */
  function setupPerimeter() {
    const hero = $('#hero');
    const canvas = $('#heroCanvas');
    const guard = $('#heroGuard');
    const log = $('#guardLog');
    const disc = $('.guard__disc', guard);
    const photo = $('.guard__photo', guard);
    const ctx = canvas.getContext('2d');
    if (!ctx) { $('.guard__panel', guard).hidden = true; return; }
    const spoken = el('span', { class: 'sr-only', role: 'status' });
    guard.append(spoken);

    // What flies in, in this order: 1 is let through, 0 is stopped. Names of up to 10 characters
    // (bittorrent) fit the answer under the photo; a longer one makes it change its width.
    const TRAFFIC = [
      ['ssl', 1], ['ms-rdp', 0], ['dns', 1], ['telnet', 0], ['smb', 0], ['sip', 1],
      ['bittorrent', 0], ['ntp', 1], ['ssh', 0], ['http', 1], ['ftp', 0], ['snmp', 0],
      ['smtp', 1], ['mysql', 0], ['ipsec', 1], ['vnc', 0], ['ping', 1], ['tftp', 0]
    ];
    const PORTS = 120, TURN = Math.PI * 2, OUT = 1.1; // OUT: seconds a stopped packet stays in view
    let width = 0, height = 0, cx = 0, cy = 0, ring = 0, inner = 0, tick = 8, side = 1, stacked = false, widths = {};
    // The paint stands here and not only in the CSS: a browser may run this file before the
    // stylesheet is ready, then the CSS gives empty colours and the canvas draws in black.
    // `npm test` compares these values with the tokens in index.css.
    const PAINT = {
      dark: { port: '#587469', ok: '#3fd89a', okInk: '#03150d', deny: '#ff5257', denyFill: '#dc1f31', denyInk: '#ffffff', text: '#f1f8f4', bg: '#06110e' },
      light: { port: '#748c83', ok: '#00704a', okInk: '#ffffff', deny: '#c8102e', denyFill: '#c8102e', denyInk: '#ffffff', text: '#0b211a', bg: '#f6faf8' }
    };
    let packets = [], waves = [], sent = 0, turn = 0, last = 0, age = 0, wait = 700, visible = false, moved = false;
    const pointer = { x: -999, y: -999, tx: 0, ty: 0, px: 0, py: 0 };

    const paint = () => PAINT[root.dataset.theme] || PAINT.dark;
    function measure() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const box = canvas.getBoundingClientRect(), g = guard.getBoundingClientRect();
      width = box.width; height = box.height;
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      letter();
      cx = g.left - box.left + g.width / 2; cy = g.top - box.top + g.height / 2;
      tick = Math.max(6, g.width * 0.018);
      ring = g.width / 2 - tick; inner = g.width * 0.37;
      side = cx > width / 2 ? 1 : -1;
      stacked = Math.abs(cx - width / 2) < 20;
      draw();
    }
    /** The type of the packets. A new size of the canvas forgets it. It is not set for every frame:
        each time the browser would have to look up the styles of the page. */
    function letter() {
      ctx.font = "600 12px 'Martian Mono', monospace";
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'ltr'; ctx.lineCap = 'round';
      widths = {};
    }

    function send(x, y) {
      let angle, start;
      if (x === undefined) {
        // From the free side of the photo, never across the text and not through the panel under it.
        do angle = Math.random() * TURN; while ((!stacked && Math.cos(angle) * side < -0.3) || Math.sin(angle) > 0.75);
        start = ring + (stacked ? 110 : 200);
      } else {
        angle = Math.atan2(y - cy, x - cx);
        start = Math.max(Math.hypot(x - cx, y - cy), ring + 60); // a click inside the ring still comes from outside
      }
      const [app, allowed] = TRAFFIC[sent++ % TRAFFIC.length];
      packets.push({ app, allowed: !!allowed, angle, at: start, state: 'in', life: 0, asked: false });
      if (packets.length > 12) packets.shift();
      return packets[packets.length - 1];
    }
    function decide(p) {
      waves.push({ port: ((p.angle / TURN) * PORTS + PORTS) % PORTS, t: 0, ok: p.allowed });
      const word = el('strong', p.allowed ? {} : { class: 'is-deny' }, p.allowed ? VERDICT.allowed : VERDICT.denied);
      log.replaceChildren(word, ' ', el('bdi', {}, p.app));
      if (p.asked) spoken.textContent = `${word.textContent}: ${p.app}`;
    }
    function ask(x, y) {
      const p = send(x, y);
      p.asked = true;
      wait = 2600;
      if (!still) return;
      waves = []; packets = []; // reduced motion: the answer at once, nothing travels
      decide(p);
      draw();
    }

    function drawPorts() {
      const colors = paint();
      const open = still ? 1 : Math.min(age / 1100, 1); // the ring closes around the photo once, on load
      const lines = { port: [], ok: [], deny: [] }; // all ports of one colour are one stroke
      for (let i = 0; i < PORTS; i++) {
        if ((i + PORTS / 4) % PORTS / PORTS > open) continue; // starts at the top
        let heat = 0, ok = true;
        for (const w of waves) {
          const apart = Math.min(Math.abs(i - w.port), PORTS - Math.abs(i - w.port));
          const h = Math.exp(-((apart - w.t * 16) ** 2) / 7) * (1 - w.t);
          if (h > heat) { heat = h; ok = w.ok; }
        }
        const angle = i / PORTS * TURN, cos = Math.cos(angle), sin = Math.sin(angle);
        const near = Math.max(0, 1 - Math.hypot(cx + cos * ring - pointer.x, cy + sin * ring - pointer.y) / 110);
        const long = tick * (i % 10 ? 0.55 : 1) + tick * Math.max(heat * 1.7, near * 1.1);
        lines[heat > 0.06 ? (ok ? 'ok' : 'deny') : near > 0.25 ? 'ok' : 'port'].push([cos, sin, long / 2]);
      }
      for (const [name, ports] of Object.entries(lines)) {
        if (!ports.length) continue;
        ctx.strokeStyle = colors[name];
        ctx.lineWidth = name === 'deny' ? 3 : 2;
        ctx.beginPath();
        for (const [cos, sin, half] of ports) {
          ctx.moveTo(cx + cos * (ring - half), cy + sin * (ring - half));
          ctx.lineTo(cx + cos * (ring + half), cy + sin * (ring + half));
        }
        ctx.stroke();
      }
    }
    /** The wall that stops a packet: a red arc on the ring where it hit. */
    function drawWall(p) {
      const fade = Math.max(1 - p.life / OUT, 0);
      ctx.globalAlpha = fade;
      ctx.strokeStyle = paint().deny;
      ctx.lineWidth = 2 + 3 * fade;
      ctx.beginPath();
      ctx.arc(cx, cy, ring + tick * 1.4, p.angle - 0.24 - 0.12 * (1 - fade), p.angle + 0.24 + 0.12 * (1 - fade));
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    function drawPacket(p) {
      const colors = paint();
      if (p.state === 'out') drawWall(p);
      const [fill, ink] = p.state === 'in' ? [colors.text, colors.bg] : p.allowed ? [colors.ok, colors.okInk] : [colors.denyFill, colors.denyInk];
      ctx.globalAlpha = p.state === 'in' ? Math.min(p.life / 0.25, 1) : p.state === 'out' ? Math.min((OUT - p.life) / 0.35, 1) : 1;
      const w = widths[p.app] = widths[p.app] || ctx.measureText(p.app).width + 20;
      // Beside the ring of a phone there is less room than a packet is wide: it stays inside the screen.
      const x = Math.max(w / 2 + 4, Math.min(width - w / 2 - 4, cx + Math.cos(p.angle) * p.at));
      const y = Math.max(17, cy + Math.sin(p.angle) * p.at);
      ctx.fillStyle = fill;
      ctx.beginPath(); ctx[ctx.roundRect ? 'roundRect' : 'rect'](x - w / 2, y - 13, w, 26, 7); ctx.fill(); // Safari 15 has no roundRect
      ctx.fillStyle = ink;
      ctx.fillText(p.app, x, y + 0.5);
      ctx.globalAlpha = 1;
    }
    function draw() {
      ctx.clearRect(0, 0, width, height);
      drawPorts();
      packets.forEach(drawPacket);
    }

    function step(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now; age += dt * 1000; wait -= dt * 1000;
      if (wait < 0) { if (packets.length < 3) send(); wait = sent < 3 ? 1000 : 2100; }
      packets = packets.filter((p) => {
        p.life += dt;
        if (p.state === 'in') {
          p.at -= dt * (150 + Math.max(p.at - ring, 0) * 0.9);
          if (p.at <= ring + 6) { p.state = p.allowed ? 'through' : 'out'; p.life = 0; decide(p); }
        } else if (p.state === 'through') p.at -= dt * 190;
        else p.at += dt * 70 * Math.max(1 - p.life, 0); // thrown back, and gone
        // An allowed packet ends behind the disc, which stands in front of the canvas.
        return p.state === 'out' ? p.life < OUT : p.at > inner - 40;
      });
      waves = waves.filter((w) => (w.t += dt * 0.95) < 1);
      // The photo and its disc stand at different depths and follow the mouse a little.
      const { tx, ty, px, py } = pointer;
      const busy = packets.length || waves.length || age < 1200 || moved; // or the last picture is still true
      moved = false;
      if (Math.abs(tx - px) + Math.abs(ty - py) > 0.002) {
        pointer.px += (tx - px) * 0.08; pointer.py += (ty - py) * 0.08;
        photo.style.translate = `${(pointer.px * 9).toFixed(2)}px ${(pointer.py * 6).toFixed(2)}px`;
        disc.style.translate = `${(pointer.px * -5).toFixed(2)}px ${(pointer.py * -5).toFixed(2)}px`;
      }
      if (busy) draw();
      turn = requestAnimationFrame(step);
    }
    function refresh() {
      cancelAnimationFrame(turn);
      if (still || !visible || document.hidden) return;
      last = performance.now();
      moved = true;
      turn = requestAnimationFrame(step);
    }

    document.fonts.load("600 12px 'Martian Mono'").then(() => { letter(); draw(); }, () => {});
    const sizes = new ResizeObserver(measure);
    [canvas, guard].forEach((node) => sizes.observe(node));
    watch(canvas, (entry) => { visible = entry.isIntersecting; refresh(); });
    new MutationObserver(draw).observe(root, { attributeFilter: ['data-theme'] });
    document.addEventListener('visibilitychange', refresh);
    $('#guardSend').addEventListener('click', () => ask());
    hero.addEventListener('click', (e) => {
      if (e.target.closest('a, button, #heroRole') || String(getSelection())) return;
      const box = canvas.getBoundingClientRect();
      ask(e.clientX - box.left, e.clientY - box.top);
    });
    if (!mouse) return;
    hero.addEventListener('pointermove', (e) => {
      const box = canvas.getBoundingClientRect();
      pointer.x = e.clientX - box.left; pointer.y = e.clientY - box.top; moved = true;
      if (still) return;
      pointer.tx = Math.max(-1, Math.min(1, (pointer.x - cx) / (width / 2)));
      pointer.ty = Math.max(-1, Math.min(1, (pointer.y - cy) / (height / 2)));
    });
    hero.addEventListener('pointerleave', () => { pointer.x = pointer.y = -999; pointer.tx = pointer.ty = 0; moved = true; });
  }

  /** The job title types itself again when it is pressed. */
  function setupRole() {
    if (still) return;
    const role = $('#heroRole');
    role.addEventListener('click', () => {
      role.classList.add('is-reset'); void role.offsetWidth; role.classList.remove('is-reset');
    });
  }

  /** Time in Egypt. Not a fixed UTC offset: Egypt is at UTC+2 in winter and UTC+3 in summer. */
  function setupLocalTime() {
    const now = el('span');
    $('#localTime').append(now);
    const clock = new Intl.DateTimeFormat(isArabic ? 'ar-EG' : 'en', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' });
    let timer = 0;
    function show() {
      clearTimeout(timer);
      now.textContent = TEXT.time(clock.format(new Date()));
      timer = setTimeout(show, 60000 - Date.now() % 60000 + 50);
    }
    show();
    addEventListener('pageshow', (e) => { if (e.persisted) show(); }); // Back: the page kept the old time
  }

  /* ---------- Moving strips ---------- */
  /* The strips never stop by themselves, on any device. Every item travels on its own, and
     comes back at the end when it has left at the start. One long sliding row would be too
     large for the graphics memory of a phone, which then shows blank badges.
     A mouse over the strip, a finger on it or the keyboard focus holds it; a finger can also
     push it. With reduced motion the items stand in a grid instead. */
  function setupStrips() {
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const SPEED = 2.4; // rem per second
    const wrap = (value, size) => ((value % size) + size) % size;

    // A strip is measured, and its pictures are fetched, shortly before the visitor reaches it.
    const near = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      near.unobserve(target);
      $$('img', target).forEach((img) => { img.loading = 'eager'; });
      start(target);
    }), { rootMargin: '1500px' });
    $$('[data-marquee]').forEach((strip) => near.observe(strip));

    function start(strip) {
      const items = [...strip.firstElementChild.children];
      const forward = getComputedStyle(strip).direction === 'rtl' ? -1 : 1;
      let moves = [], widths = [], starts = [], known = '';
      let loop = 0, first = 0, pace = 0; // px, px, px per ms
      let visible = false, hovered = false, focused = false, grab = null, glide = 0, dropped = -1000, pressed = false;

      /** How far the strip has moved, from 0 to one loop. */
      const travelled = () => (moves.length ? wrap(moves[0].currentTime * pace - starts[0], loop) : 0);
      function seek(distance) {
        moves.forEach((move, i) => { move.currentTime = wrap(starts[i] + distance, loop) / pace; });
      }
      function update() {
        const run = visible && !hovered && !focused && !grab && !glide;
        moves.forEach((move) => { if (run) move.play(); else move.pause(); });
      }

      /** Measures the items and gives each one its path. Runs again when a size changes. */
      function layout() {
        root.classList.toggle('moves', !calm.matches);
        strip.classList.toggle('is-moving', !calm.matches);
        widths = items.map((item) => item.getBoundingClientRect().width);
        const state = [calm.matches, strip.clientWidth, ...widths].join();
        if (state === known) return;
        known = state;
        const done = loop ? travelled() / loop : 0;
        moves.forEach((move) => move.cancel());
        moves = [];
        if (calm.matches) return;

        const widest = Math.max(...widths);
        const total = widths.reduce((sum, width) => sum + width, 0);
        loop = Math.max(total, strip.clientWidth + widest); // on a very wide screen the items stand further apart
        first = loop - widest;
        pace = SPEED * parseFloat(getComputedStyle(root).fontSize) / 1000;
        let place = 0;
        starts = widths.map((width) => {
          const start = first - place;
          place += width + (loop - total) / items.length;
          return start;
        });
        moves = items.map((item) => item.animate(
          { transform: [`translateX(${forward * first}px)`, `translateX(${-forward * widest}px)`] },
          { duration: loop / pace, iterations: Infinity }));
        seek(done * loop);
        update();
      }

      layout();
      calm.addEventListener('change', layout);
      const sizes = new ResizeObserver(layout);
      [strip, ...items].forEach((node) => sizes.observe(node));
      watch(strip, (entry) => { visible = entry.isIntersecting; update(); }, { rootMargin: '100px' });

      // Mouse: stop under the pointer, so a badge can be read and clicked. A tap must not count as hover.
      strip.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hovered = true; update(); } });
      strip.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { hovered = false; update(); } });

      // Keyboard: stop, and bring the focused badge to the middle. A badge opened by mouse or
      // finger gets the focus back when its window closes; that must not stop the strip.
      document.addEventListener('keydown', (e) => { if (e.key === 'Tab') pressed = false; });
      strip.addEventListener('focusin', (e) => {
        if (!moves.length || pressed || !e.target.matches(':focus-visible')) return;
        const i = items.findIndex((item) => item.contains(e.target));
        focused = true;
        update();
        seek(first - starts[i] - (strip.clientWidth - widths[i]) / 2);
      });
      strip.addEventListener('focusout', (e) => {
        if (!strip.contains(e.relatedTarget)) { focused = false; update(); }
      });

      // Finger: hold it, push it, let it go. Up and down still scrolls the page (touch-action).
      strip.addEventListener('pointerdown', (e) => {
        pressed = true;
        if (e.pointerType === 'mouse' || !moves.length) return;
        cancelAnimationFrame(glide);
        glide = 0;
        grab = { x: e.clientX, from: travelled(), last: e.clientX, at: e.timeStamp, speed: 0, moved: false };
        update();
      });
      strip.addEventListener('pointermove', (e) => {
        if (!grab) return;
        const pushed = (grab.x - e.clientX) * forward;
        if (Math.abs(pushed) > 8) grab.moved = true;
        if (!grab.moved) return;
        grab.speed = (grab.last - e.clientX) * forward / Math.max(e.timeStamp - grab.at, 1);
        grab.last = e.clientX;
        grab.at = e.timeStamp;
        seek(grab.from + pushed);
      });
      function release(e) {
        if (!grab) return;
        let speed = e.timeStamp - grab.at > 80 ? pace : Math.max(-3, Math.min(3, grab.speed));
        if (grab.moved) dropped = e.timeStamp;
        const pushed = grab.moved;
        grab = null;
        if (pushed) {
          let before = performance.now();
          glide = requestAnimationFrame(function step(now) { // slows down to the usual pace
            const ms = Math.max(now - before, 0);
            before = now;
            speed += (pace - speed) * (1 - Math.exp(-ms / 320));
            seek(travelled() + speed * ms);
            glide = Math.abs(speed - pace) > 0.01 ? requestAnimationFrame(step) : 0;
            if (!glide) update();
          });
        }
        update();
      }
      ['pointerup', 'pointercancel'].forEach((type) => strip.addEventListener(type, release));
      // The end of a push is not a tap on the badge under the finger.
      strip.addEventListener('click', (e) => {
        if (e.detail && e.timeStamp - dropped < 400) { e.preventDefault(); e.stopPropagation(); }
      }, true);
    }
  }

  /* ---------- Scroll effects ---------- */
  /** Blocks that stand under the first screen rise when they come into view. The observer tells
      where each one is, at the start too, so nothing has to be measured on load. */
  function setupReveal() {
    if (still) return;
    const waiting = new Set();
    const observer = new IntersectionObserver((entries) => {
      const screen = innerHeight; // once: on phones every reading of it works out the page again
      entries.forEach(({ target, isIntersecting, boundingClientRect: box }) => {
        if (!waiting.has(target) && !isIntersecting && box.top > screen) {
          const order = [...target.parentElement.children].indexOf(target);
          target.style.setProperty('--d', `${Math.min(order, 4) * 70}ms`);
          target.classList.add('will-rise');
          waiting.add(target);
          return;
        }
        if (waiting.has(target) && !isIntersecting && box.top >= 0) return;
        observer.unobserve(target);
        if (!waiting.delete(target)) return; // on the first screen: it is already there
        target.classList.add('is-in');
        setTimeout(() => { target.classList.remove('will-rise', 'is-in'); target.style.removeProperty('--d'); }, 1200);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    $$('.glance__list div, .feature, .lab, .knob').forEach((node) => observer.observe(node));
  }

  function setupCounters() {
    if (still) return;
    const list = $('.glance__list');
    let early = true;
    watch(list, (entry, observer) => {
      const there = early && entry.boundingClientRect.top < entry.rootBounds.bottom; // on the first screen the numbers stand still
      early = false;
      if (!there && !entry.isIntersecting) return;
      observer.disconnect();
      if (there) return;
      $$('[data-count]', list).forEach((box) => {
        // The letters change, not the node: a new node makes the browser check every :has() of the page.
        const node = box.firstChild;
        const final = node.data;
        const target = Number(box.dataset.count);
        if (target > 1000) return; // a year is not a quantity
        const start = performance.now();
        (function step(now) {
          const t = Math.min(Math.max(now - start, 0) / 900, 1);
          node.data = t < 1 ? final.replace(/[\d٠-٩]+/, number(Math.round(target * (1 - (1 - t) ** 3)))) : final;
          if (t < 1) requestAnimationFrame(step);
        })(start);
      });
    }, { threshold: 0.4 });
  }

  /* ---------- Firewall demo ---------- */
  function setupFirewall() {
    const sim = $('#firewallDemo');
    const net = $('.net', sim);
    const verdict = $('#simVerdict');
    const [result, why, session] = verdict.children;
    const list = $('.rules', sim);
    const rules = [...list.children];
    const stages = $$('[data-stage]', net);
    const buttons = $$('.sim__case', sim);
    const node = (name) => $(`[data-node="${name}"]`, net);
    let run = 0; // a newer run cancels the older one

    function reset() {
      net.classList.remove('is-denied');
      $$('.is-source, .is-reached, .is-ok, .is-stop, .is-now, .is-hit', sim).forEach((n) => n.classList.remove('is-source', 'is-reached', 'is-ok', 'is-stop', 'is-now', 'is-hit'));
      list.classList.remove('is-checking');
      $$('.net__packet', net).forEach((n) => n.remove());
    }
    function finish(name) {
      const c = CASES[name];
      const allowed = c.rule > 0 && rules[c.rule - 1].classList.contains('rule--allow');
      node(c.from).classList.add('is-source');
      const last = c.rule ? (allowed ? 'qos' : 'rules') : 'dos';
      const end = stages.findIndex((s) => s.dataset.stage === last);
      stages.forEach((s, i) => { s.classList.toggle('is-ok', i < end || (i === end && allowed)); s.classList.toggle('is-stop', i === end && !allowed); });
      rules.forEach((r, i) => { r.classList.remove('is-now'); r.classList.toggle('is-hit', i === c.rule - 1); });
      list.classList.remove('is-checking');
      net.classList.toggle('is-denied', !allowed);
      if (allowed) node(c.to).classList.add('is-reached');
      verdict.classList.remove('is-waiting');
      verdict.classList.toggle('is-denied', !allowed);
      result.textContent = allowed ? VERDICT.allowed : VERDICT.denied;
      why.textContent = VERDICT[name];
      session.textContent = c.session;
    }

    async function play(name) {
      const id = ++run;
      const c = CASES[name];
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.case === name)));
      reset();
      if (still) { finish(name); return; }

      const box = net.getBoundingClientRect();
      const fw = $('.net__fw', net).getBoundingClientRect();
      const center = (n) => { const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top, top: r.top - box.top, bottom: r.bottom - box.top }; };
      const from = center(node(c.from)), to = center(node(c.to));
      const ports = stages.map((s) => ({ x: center(s).x, y: s.getBoundingClientRect().top - box.top + 9 }));
      const gate = (p) => ({ x: p.x, y: p.y < fw.top - box.top ? fw.top - box.top : fw.bottom - box.top });
      const place = (p) => `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)`;
      const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
      const alive = () => id === run;
      const packet = el('span', { class: 'net__packet', 'aria-hidden': 'true' }, c.app);
      let at = from;
      async function move(points, ms, dot = packet) {
        const anim = dot.animate([at, ...points].map((p) => ({ transform: place(p) })), { duration: ms, easing: 'cubic-bezier(.45, 0, .3, 1)', fill: 'forwards' });
        at = points[points.length - 1];
        await anim.finished.catch(() => {});
      }

      verdict.classList.add('is-waiting');
      list.classList.add('is-checking');
      node(c.from).classList.add('is-source');
      packet.style.transform = place(from);
      net.append(packet);
      if (!c.rule) { // a flood is many packets at once
        for (let i = 1; i < 6; i++) {
          const extra = packet.cloneNode(true);
          net.append(extra);
          extra.animate([from, gate(from), ports[0]].map((p) => ({ transform: place(p) })), { duration: 650, delay: i * 110, easing: 'ease-in', fill: 'both' })
            .finished.then(() => extra.remove(), () => {});
        }
      }
      await move([gate(from), ports[0]], 800);
      for (let i = 0; i < stages.length; i++) {
        if (!alive()) return;
        if (i) { await move([ports[i]], 260); if (!alive()) return; }
        const stage = stages[i].dataset.stage;
        if (stage === 'dos' && !c.rule) await wait(500);
        if (stage === 'rules') {
          for (let r = 0; r < c.rule; r++) {
            rules.forEach((rule, k) => rule.classList.toggle('is-now', k === r));
            await wait(230);
            if (!alive()) return;
          }
        }
        const stop = (stage === 'dos' && !c.rule) || (stage === 'rules' && rules[c.rule - 1].classList.contains('rule--deny'));
        if (stop) {
          packet.classList.add('is-stop');
          stages[i].classList.add('is-stop');
          await wait(420);
          break;
        }
        stages[i].classList.add('is-ok');
        if (stage === 'rules') packet.classList.add('is-ok');
      }
      if (!alive()) return;
      if (!packet.classList.contains('is-stop')) await move([gate(to), to], 700);
      if (!alive()) return;
      finish(name);
      const fade = packet.animate({ opacity: [1, 0] }, { duration: 250, fill: 'forwards' });
      fade.finished.then(() => packet.remove(), () => {});
    }

    buttons.forEach((b) => b.addEventListener('click', () => {
      verdict.setAttribute('aria-live', 'polite'); // announce results the visitor asked for, not the first automatic one
      play(b.dataset.case);
      $('.sim__stage', sim).scrollIntoView({ block: 'nearest' }); // on a phone the network is below the buttons
    }));
    if (still) { play('web'); return; }
    whenSeen($('.sim__stage', sim), () => { if (!run) play('web'); }, { threshold: 0.35 });
  }

  /* ---------- Log chart: point at a bar, or press an attack, to read it ---------- */
  function setupCharts() {
    $$('svg.chart').forEach((chart) => {
      const bars = $$('rect', chart).map((node) => {
        const title = $('title', node);
        const text = title.textContent;
        title.remove(); // the line under the chart says it, so no second box over the bar
        return { node, text, x: node.x.baseVal.value + node.width.baseVal.value / 2 };
      });
      const names = [...new Set($$('.chart__alert', chart).map((node) => node.textContent))].sort();
      const read = el('p', { class: 'chart__read' }, TEXT.chart);
      const picks = el('div', { class: 'chart__picks', role: 'group', 'aria-label': TEXT.attacks });
      const buttons = names.map((name) => el('button', { type: 'button', class: 'chart__pick', 'aria-pressed': 'false' }, name));
      picks.append(...buttons);
      chart.after(el('div', { class: 'chart__tools' }, read, picks));
      chart.classList.add('chart--live');

      let chosen = null; // { bar, name } of the pressed button; the mouse only looks
      function show(bar, name) {
        chart.classList.toggle('is-picking', !!bar);
        bars.forEach((b) => b.node.classList.toggle('is-picked', b === bar));
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === name)));
        read.textContent = bar ? bar.text : TEXT.chart;
      }
      const rest = () => (chosen ? show(chosen.bar, chosen.name) : show(null));
      function look(e) {
        read.setAttribute('aria-live', 'off');
        const box = chart.getBoundingClientRect();
        const x = (e.clientX - box.left) / box.width * chart.viewBox.baseVal.width;
        show(bars.reduce((best, b) => (Math.abs(b.x - x) < Math.abs(best.x - x) ? b : best)), null);
      }
      chart.addEventListener('pointermove', look);
      chart.addEventListener('pointerdown', (e) => { chosen = null; look(e); });
      chart.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') rest(); });
      buttons.forEach((button) => button.addEventListener('click', () => {
        const name = button.textContent;
        read.setAttribute('aria-live', 'polite');
        chosen = chosen && chosen.name === name ? null : { name, bar: bars.find((b) => b.text.includes(`${name}: `)) };
        rest();
      }));
    });
  }

  /* ---------- Certificates: search, filters and "show all" ---------- */
  function setupCertificates() {
    const list = $('#certsList');
    const more = $('#certsMore');
    const search = $('#certSearch');
    const count = $('#certCount');
    const buttons = $$('#certFilters button');
    const cards = $$('.cert', list).map((node) => ({ node, has: finder(node.textContent) }));
    const showAll = more.textContent.trim();
    const emptyText = document.createTextNode('');
    const clear = el('button', { type: 'button' }, TEXT.clear);
    const empty = el('p', { class: 'certs-empty', hidden: '' }, emptyText, clear);
    let filter = 'all';
    let expanded = false;
    list.after(empty);

    function render() {
      const words = fold(search.value).split(/\s+/).filter(Boolean);
      const browsing = filter === 'all' && !words.length;
      let shown = 0;
      cards.forEach(({ node, has }) => {
        const match = (filter === 'all' || node.dataset.category === filter) && words.every(has);
        node.hidden = !match;
        if (match) shown++;
      });
      list.classList.toggle('is-open', !browsing || expanded); // closed from the first paint (index.css)
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
      count.textContent = browsing ? '' : TEXT.count(shown, cards.length);
      empty.hidden = shown > 0;
      emptyText.textContent = TEXT.none(search.value.trim());
      more.parentElement.hidden = !browsing;
      more.setAttribute('aria-expanded', String(expanded));
      more.textContent = expanded ? TEXT.featured : showAll;
    }
    buttons.forEach((b) => b.addEventListener('click', () => {
      filter = b.dataset.filter;
      render();
      b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: still ? 'auto' : 'smooth' }); // the bar slides on phones
    }));
    search.addEventListener('input', render);
    clear.addEventListener('click', () => { search.value = ''; filter = 'all'; render(); search.focus(); });
    more.addEventListener('click', () => {
      expanded = !expanded;
      render();
      if (!expanded) $('#certFilters').scrollIntoView({ block: 'center' });
    });
    // "Backed by" links in Skills open the list already searched.
    $$('a[data-find]').forEach((a) => a.addEventListener('click', () => {
      search.value = a.dataset.find;
      filter = 'all';
      render();
      requestAnimationFrame(() => {
        $('#certFinder').scrollIntoView();
        count.focus({ preventScroll: true });
      });
    }));
    // The address of one credential (index.css shows it in the short list too): a filter must not hide it.
    addEventListener('hashchange', () => {
      const card = cards.find(({ node }) => `#${node.id}` === location.hash);
      if (!card || !card.node.hidden) return;
      search.value = '';
      filter = 'all';
      render();
      card.node.scrollIntoView();
    });
    render();
  }

  /** The address of an earlier job: the fold around it opens. Some browsers do this themselves. */
  function setupFolds() {
    const visit = () => {
      const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
      const fold = target && target.closest('details:not([open])');
      if (!fold) return;
      fold.open = true;
      target.scrollIntoView();
    };
    addEventListener('hashchange', visit);
    visit();
  }

  /* ---------- Project pages: copy a search, and the audit tool ---------- */
  function setupCopies() {
    $$('.code__copy').forEach((button) => {
      const code = $('pre', button.closest('.code-box'));
      const usual = button.textContent;
      const spoken = el('span', { class: 'sr-only', role: 'status' });
      let timer = 0;
      button.after(spoken);
      button.addEventListener('click', async () => {
        clearTimeout(timer);
        try {
          await navigator.clipboard.writeText(code.textContent);
          button.textContent = spoken.textContent = TEXT.copiedCode;
          timer = setTimeout(() => { button.textContent = usual; spoken.textContent = ''; }, 2000);
        } catch { getSelection().selectAllChildren(code); } // not allowed to copy: the text is ready for Ctrl+C
      });
    });
  }

  /** The audit tool runs on its own page (audit-page.js). When it cannot load, the picture of its
      output takes its place, as without JavaScript (index.css). */
  function setupBench() {
    const place = $('#bench');
    if (!place) return;
    whenSeen(place, () => {
      import(place.dataset.module).then(({ default: bench }) => bench($('.bench', place), { el, number, isArabic, still }))
        .catch((error) => { console.error('[portfolio]', error); $('.bench', place).remove(); });
    }, { rootMargin: '800px' });
  }

  /* ---------- Credential dialog (native <dialog>: focus is trapped and restored) ---------- */
  function setupCredentials() {
    const title = el('h2', { class: 'dlg__title', id: 'dlgTitle' });
    const subtitle = el('p', { class: 'dlg__sub' });
    const close = el('button', { type: 'button', class: 'dlg__close', 'aria-label': TEXT.close }, icon('M6 6l12 12M18 6L6 18'));
    const tabs = el('div', { class: 'filters' });
    const view = el('div', { class: 'dlg__view' });
    const open = el('a', { class: 'btn btn--primary', target: '_blank', rel: 'noopener noreferrer' }, TEXT.open);
    const copy = el('button', { type: 'button', class: 'btn btn--ghost' }, TEXT.copy);
    const status = el('p', { class: 'dlg__sub', role: 'status' });
    const dialog = el('dialog', { class: 'dlg', 'aria-labelledby': 'dlgTitle' },
      el('div', { class: 'dlg__head' }, el('div', { class: 'dlg__info' }, title, subtitle), close),
      tabs, view, el('div', { class: 'dlg__foot' }, open, copy, status));

    function show(link, image) {
      open.href = link.url;
      status.textContent = '';
      const drive = link.url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
      if (image) {
        view.replaceChildren(el('img', { src: image, alt: '' }));
      } else if (drive) {
        view.replaceChildren(el('p', {}, TEXT.loading),
          el('iframe', { src: `https://drive.google.com/file/d/${drive[1]}/preview`, title: title.textContent }));
      } else {
        // Issuer sites refuse to be framed, so say so instead of showing an empty box.
        view.replaceChildren(el('p', {}, TEXT[link.note] || TEXT.external));
      }
    }
    function present({ name, by, links, image }) {
      title.textContent = name;
      subtitle.textContent = by;
      tabs.replaceChildren(...(links.length > 1 ? links.map((link, i) => {
        const tab = el('button', { type: 'button', class: 'filters__btn', 'aria-pressed': String(i === 0) }, TEXT.links[link.label] || link.label);
        tab.addEventListener('click', () => {
          [...tabs.children].forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
          show(link);
        });
        return tab;
      }) : []));
      tabs.hidden = links.length < 2;
      show(links[0], image);
      if (!dialog.isConnected) document.body.append(dialog); // added on first use, when its link has an address
      dialog.showModal();
      root.classList.add('menu-open');
    }

    close.addEventListener('click', () => dialog.close());
    closeFromBeside(dialog);
    dialog.addEventListener('close', () => { view.replaceChildren(); root.classList.remove('menu-open'); });
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(open.href); status.textContent = TEXT.copied; }
      catch { status.textContent = TEXT.copyFailed; }
    });

    // One listener for every credential. Modified clicks keep the browser's own behaviour.
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[aria-haspopup="dialog"], a[data-by]'); // the second kind is a result of the search
      if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const card = a.closest('.cert, .edu');
      const image = $('img', a);
      present({
        name: a.dataset.name || a.textContent.trim(),
        by: a.dataset.by || (card ? $('.cert__by, .edu__uni', card).textContent.trim() : ''),
        links: a.dataset.links ? JSON.parse(a.dataset.links) : [{ url: a.href }],
        image: image && image.src.replace(/\.webp$/, '.png')
      });
    });
  }

  /* ---------- Contact form: writes the message in the visitor's own email app or WhatsApp ---------- */
  function setupContactForm() {
    const form = $('#contactForm');
    const after = el('p', { class: 'ask__note', role: 'status' });
    form.append(after);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = form.elements.name.value.trim();
      const message = form.elements.message.value.trim();
      if (!name || !message) { // only spaces: empty the field, so the browser asks for it
        if (!name) form.elements.name.value = '';
        if (!message) form.elements.message.value = '';
        form.reportValidity();
        return;
      }
      if (e.submitter && e.submitter.value === 'whatsapp') {
        window.open(`https://wa.me/201015220163?text=${encodeURIComponent(`${message}\n\n${name}`)}`, '_blank', 'noopener');
      } else {
        location.href = `mailto:moqurtam@gmail.com?subject=${encodeURIComponent(TEXT.from(name))}&body=${encodeURIComponent(`${message}\n\n${name}`)}`;
        after.textContent = TEXT.noApp;
      }
    });
  }

  /* ---------- Glass that bends what is behind it ----------
     A picture of the slope of the edge (red: left or right, green: up or down) tells an SVG filter
     how far to move each point. Tested in Chromium only, so Safari and Firefox keep the blur of
     the CSS. `done` runs when the filter fits the size of the sheet. */
  const bends = () => navigator.userAgentData && !matchMedia('(prefers-reduced-transparency: reduce)').matches;
  function setupLens(id, sheet, deep, pull, done) {
    const shape = (name, set) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', name);
      for (const [k, v] of Object.entries(set)) node.setAttribute(k, v);
      return node;
    };
    const map = shape('feImage', { x: 0, y: 0, preserveAspectRatio: 'none', result: 'slope' });
    const lens = shape('filter', { id, x: 0, y: 0, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
    const box = shape('svg', { class: 'sprite', 'aria-hidden': 'true' });
    lens.append(map, shape('feDisplacementMap', { in: 'SourceGraphic', in2: 'slope', scale: pull, xChannelSelector: 'R', yChannelSelector: 'G' }));
    box.append(lens);
    document.body.append(box);
    const canvas = document.createElement('canvas');

    function grind() {
      const full = [sheet.offsetWidth, sheet.offsetHeight];
      // A phone works out a picture of half the size and stretches it: the slope is smooth, so it looks the same.
      const part = mouse ? 1 : 2, [width, height] = full.map((side) => Math.ceil(side / part)), edge = deep / part;
      if (!full[0] || !full[1] || (canvas.width === width && canvas.height === height)) return;
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d');
      const picture = ctx.createImageData(width, height);
      const radius = Math.min(parseFloat(getComputedStyle(sheet).borderTopLeftRadius) / part, width / 2, height / 2);
      new Uint32Array(picture.data.buffer).fill(0xff808080); // flat glass moves nothing: only the rim is worked out
      const rim = Math.ceil(Math.max(radius, edge));
      for (let y = 0; y < height; y++) {
        const beside = y >= rim && y < height - rim;
        for (let x = 0; x < width; x++) {
          if (beside && x === edge) x = Math.max(x, width - edge);
          const i = (y * width + x) * 4;
          // The way from the middle to this point, and how deep inside the edge it lies.
          const px = x + 0.5 - width / 2, py = y + 0.5 - height / 2;
          const qx = Math.abs(px) - width / 2 + radius, qy = Math.abs(py) - height / 2 + radius;
          const corner = qx > 0 && qy > 0;
          const far = corner ? Math.hypot(qx, qy) : Math.max(qx, qy);
          const bend = Math.min(Math.max(1 - (radius - far) / edge, 0), 1) ** 2;
          const nx = corner ? qx / far : qx > qy ? 1 : 0, ny = corner ? qy / far : qx > qy ? 0 : 1;
          picture.data[i] = 128 - Math.sign(px) * nx * bend * 127;
          picture.data[i + 1] = 128 - Math.sign(py) * ny * bend * 127;
        }
      }
      ctx.putImageData(picture, 0, 0);
      [lens, map].forEach((node) => { node.setAttribute('width', full[0]); node.setAttribute('height', full[1]); });
      map.setAttribute('href', canvas.toDataURL());
      done();
    }
    new ResizeObserver(grind).observe(sheet);
  }

  /** The bar bends the page that passes behind it. It is always whole on the screen, so the filter
      can work as a backdrop-filter here. With a mouse only: a phone needs its power for scrolling. */
  function setupBarGlass() {
    if (!mouse || !bends()) return;
    setupLens('barLens', $('.nav__inner'), 20, 34, () => $('.nav').classList.add('has-lens'));
  }

  /** Contact: the sheet of glass around the form. The ring behind it turns while the page scrolls,
      and the edge of the sheet bends it. The filter works on a copy of the ring inside the sheet, not
      as a backdrop-filter: Chrome draws that one wrong as soon as a part of the sheet is outside the
      screen. */
  function setupGlass() {
    const sheet = $('#contactForm');
    const stage = $('.stage');
    const lensed = bends();
    // On a phone the lens would be worked out again for every step of the ring, which slows the scrolling.
    if (!still && (mouse || !lensed)) onScroll(() => {
      const { top, bottom } = stage.getBoundingClientRect();
      if (bottom < -200 || top > innerHeight + 200) return null;
      return () => stage.style.setProperty('--turn', `${(top / 9).toFixed(2)}deg`);
    });

    if (!lensed) return;
    // The lens takes some work, so it is ground when the visitor comes near and not on load.
    whenSeen(stage, () => {
      const scene = el('div', { class: 'ask__scene' }, $('.stage__ring').cloneNode(true));
      sheet.prepend(el('div', { class: 'ask__lens', 'aria-hidden': 'true' }, scene));
      sheet.classList.add('has-lens');
      setupLens('glassLens', sheet, 26, 44, () => { scene.style.filter = 'blur(2.5px) url(#glassLens)'; });
    }, { rootMargin: '1500px' });
  }

  /* ---------- Visitor counter: Vercel Web Analytics, no cookies ----------
     Vercel serves this file once Analytics is enabled for the project and the site is deployed again. */
  function setupVisitorCounter() {
    document.head.append(el('script', { src: '/_vercel/insights/script.js', defer: '' }));
  }

  /** A page opened at one of its sections stands there in its first picture. Safari goes there later:
      it shows the top before, and moves on when the fonts come and the text above gets shorter.
      Back and forward stay with the browser, which knows the old place. */
  function setupArrival() {
    const [visit] = performance.getEntriesByType('navigation');
    const goal = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (!goal || !visit || visit.type !== 'navigate') return;
    let place = scrollY;
    const hold = new ResizeObserver(() => { // before the first picture, and whenever the page changes its height
      if (Math.abs(scrollY - place) > 1) { hold.disconnect(); return; } // the browser or the visitor went on
      goal.scrollIntoView({ behavior: 'instant' });
      place = scrollY;
    });
    hold.observe(document.body);
    addEventListener('load', () => setTimeout(() => hold.disconnect(), 1000), { once: true });
  }

  /* ---------- Start: one failing feature must not stop the others ---------- */
  const run = (setup) => { try { setup(); } catch (error) { console.error('[portfolio]', error); } };
  // The bar and the first screen.
  [setupPresses, setupArrival, setupTheme, ...(home ? [setupMenu, setupScrollSpy, setupPerimeter, setupRole, setupStrips] : []), setupSearch, setupCharts, setupProgress, setupDrops, setupFeel, setupBarGlass].forEach(run);
  // What stands further down follows in steps of its own, so the browser can paint and answer in between.
  [...(home ? [setupCertificates, setupCredentials, setupFolds, setupContactForm, setupGlass, setupFirewall, setupReveal, setupCounters] : [setupCopies, setupBench]), setupVisitorCounter].forEach((setup) => setTimeout(run, 0, setup));
  // The clock needs the time zones of the world, which takes the browser a moment.
  if (home) (window.requestIdleCallback || setTimeout)(() => run(setupLocalTime));
})();
