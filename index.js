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

  const TEXT = isArabic ? {
    toLight: 'التبديل إلى الوضع الفاتح', toDark: 'التبديل إلى الوضع الداكن',
    openMenu: 'فتح القائمة', closeMenu: 'إغلاق القائمة', top: 'العودة للأعلى',
    pause: 'إيقاف الحركة', play: 'تشغيل الحركة', featured: 'عرض الست المميزة فقط',
    close: 'إغلاق', open: 'فتح في تبويب جديد', copy: 'نسخ الرابط', copied: 'تم نسخ الرابط',
    copyFailed: 'تعذّر النسخ. افتح الرابط وانسخه من شريط العنوان.',
    loading: 'جارٍ تحميل المستند. إن لم يظهر، افتحه في تبويب جديد.',
    external: 'تُعرض هذه الشهادة على موقع الجهة المانحة. افتحها في تبويب جديد للتحقق منها.',
    count: (n) => `${n.toLocaleString('ar-EG')} من ${(35).toLocaleString('ar-EG')}`,
    none: (q) => `لا يوجد اعتماد يطابق «${q}». `, clear: 'امسح البحث',
    links: { 'Verify Credential': 'التحقق من الشهادة', 'Certificate on Drive': 'الشهادة على Drive', 'Certificate 1': 'الشهادة ١', 'Certificate 2': 'الشهادة ٢', 'Check at Fortinet': 'التحقق لدى Fortinet', 'Check at Credly': 'التحقق على Credly' },
    number: 'افتح صفحة التحقق لدى Fortinet، واكتب رقم التحقق المطبوع على الشهادة.',
    from: (name) => `رسالة من ${name}`
  } : {
    toLight: 'Switch to light mode', toDark: 'Switch to dark mode',
    openMenu: 'Open menu', closeMenu: 'Close menu', top: 'Back to top',
    pause: 'Pause motion', play: 'Play motion', featured: 'Show featured six only',
    close: 'Close', open: 'Open in new tab', copy: 'Copy link', copied: 'Link copied',
    copyFailed: 'Could not copy. Open the link and copy it from the address bar.',
    loading: 'Loading the document. If it does not appear, open it in a new tab.',
    external: 'This credential is shown on the issuer’s own site. Open it in a new tab to verify it.',
    count: (n) => `${n} of 35`, none: (q) => `No credential matches “${q}”. `, clear: 'Clear the search',
    links: {},
    number: 'Open Fortinet’s verification page and enter the validation number printed on the certificate.',
    from: (name) => `Message from ${name}`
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
    web: 'القاعدة ١ تسمح به. يحوّل NAT العنوان العام إلى خادم الويب داخل منطقة DMZ، ولا يظهر أي شيء آخر للإنترنت.',
    scan: 'لا توجد قاعدة تسمح به، فتمنعه القاعدة الأخيرة. كل ما لم يُسمح به صراحةً ممنوع.',
    lateral: 'القاعدة ٢ توقفه. خوادم DMZ لا تستطيع بدء اتصال بشبكة المكتب، فيبقى الاختراق محصورًا في خادم واحد.',
    torrent: 'القاعدة ٤ توقفه. المنفذ يوحي بأنه تصفح ويب، لكن App-ID يتعرّف على التطبيق نفسه ويكتشف BitTorrent.',
    call: 'القاعدة ٣ تسمح به، ويحجز QoS نطاقًا مضمونًا للصوت فتبقى المكالمة واضحة حتى مع ازدحام الخط.',
    flood: 'الحماية من DoS تُسقطه قبل فحص القواعد أصلًا. ما يتجاوز الحد المسموح من حزم SYN يُهمل، ويبقى الموقع متاحًا للزوار.'
  } : {
    allowed: 'Allowed', denied: 'Blocked',
    web: 'Rule 1 allows it. NAT sends the public address to the web server in the DMZ, and nothing else is exposed to the internet.',
    scan: 'No rule allows it, so the last rule blocks it. Anything not explicitly allowed is denied.',
    lateral: 'Rule 2 stops it. Servers in the DMZ can’t start connections to the office network, so one hacked server stays one hacked server.',
    torrent: 'Rule 4 stops it. The port says web, but App-ID identifies the application itself and sees BitTorrent.',
    call: 'Rule 3 allows it, and QoS reserves bandwidth for voice, so the call stays clear when the line is busy.',
    flood: 'DoS protection drops it before any rule is checked. SYN packets over the threshold are discarded, and the site stays up for real visitors.'
  };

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

  /* ---------- Theme ---------- */
  function setupTheme() {
    const button = $('#navThemeToggle');
    const meta = $('meta[name="theme-color"]');

    function sync() {
      const light = root.dataset.theme === 'light';
      button.title = light ? TEXT.toDark : TEXT.toLight;
      button.setAttribute('aria-label', button.title);
      if (meta) meta.content = light ? '#f5f9f7' : '#091512';
    }
    function flip() {
      root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      store.set('qt-theme', root.dataset.theme);
      sync();
    }
    button.addEventListener('click', () => {
      if (!document.startViewTransition || still) { flip(); return; }
      // A second quick click skips the first animation, which rejects its promise.
      document.startViewTransition(flip).ready.catch(() => {});
    });
    sync();
  }

  /* ---------- Navigation ---------- */
  function setupMenu() {
    const toggle = $('#navToggle');
    const menu = $('#navLinks');
    const outside = $$('main, footer');

    function setOpen(open) {
      menu.classList.toggle('is-open', open);
      root.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? TEXT.closeMenu : TEXT.openMenu);
      outside.forEach((node) => { node.inert = open; });
    }
    const isOpen = () => menu.classList.contains('is-open');

    toggle.addEventListener('click', () => setOpen(!isOpen()));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    $('.nav__wordmark').addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen()) { setOpen(false); toggle.focus(); }
    });
    matchMedia('(min-width: 1081px)').addEventListener('change', () => setOpen(false));
  }

  function setupScrollSpy() {
    const links = new Map($$('.nav__link').map((a) => [a.hash.slice(1), a]));
    const sections = [...links.keys()].map((id) => document.getElementById(id));
    const toTop = el('a', { class: 'to-top', href: '#top', 'aria-label': TEXT.top }, icon('M12 19V5M5 12l7-7 7 7'));
    document.body.append(toTop);

    let queued = false;
    let last = scrollY;
    function update() {
      queued = false;
      const line = innerHeight * 0.4;
      const atEnd = innerHeight + scrollY >= root.scrollHeight - 4;
      const current = atEnd ? sections.at(-1) : sections.findLast((s) => s.getBoundingClientRect().top <= line);
      links.forEach((a, id) => {
        if (current && current.id === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      // Only while heading back up (or at the very end), so it never covers what is being read.
      if (Math.abs(scrollY - last) > 6 || atEnd) {
        toTop.classList.toggle('is-on', scrollY > innerHeight && (scrollY < last || atEnd));
        last = scrollY;
      }
    }
    addEventListener('scroll', () => {
      if (!queued) { queued = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ---------- Hero ---------- */
  function setupBadge() {
    if (still) return;
    const role = $('#heroRole').firstElementChild;
    role.parentElement.addEventListener('click', () => {
      role.style.animation = 'none'; void role.offsetWidth; role.style.animation = '';
    });

    // The badge is a pendulum hanging from its cord: drag it and let go, or tap it for a nudge.
    const badge = $('#heroBadge');
    badge.classList.add('can-swing');
    let angle = 0, speed = 0, frame = 0, held = null, before = 0;
    const length = () => badge.offsetHeight / 2 + parseFloat(getComputedStyle(badge).transformOrigin.split(' ')[1]) * -1;
    function show() { badge.style.rotate = `${angle.toFixed(2)}deg`; }
    function swing(now) {
      // Fixed 60 Hz steps, so it swings the same on a 120 Hz screen.
      for (before = Math.max(before, now - 100); before + 16 < now; before += 16) {
        speed = (speed - angle * 0.018) * 0.955;
        angle += speed;
      }
      if (Math.abs(angle) < 0.03 && Math.abs(speed) < 0.03) { angle = speed = 0; badge.style.rotate = ''; return; }
      show();
      frame = requestAnimationFrame(swing);
    }
    badge.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      cancelAnimationFrame(frame);
      badge.style.animation = 'none';
      held = { x: e.clientX, from: angle, reach: length(), moved: false };
      badge.setPointerCapture(e.pointerId);
      badge.classList.add('is-held');
    });
    badge.addEventListener('pointermove', (e) => {
      if (!held) return;
      const next = Math.max(-28, Math.min(28, held.from - Math.atan2(e.clientX - held.x, held.reach) * 180 / Math.PI));
      if (Math.abs(e.clientX - held.x) > 4) held.moved = true;
      speed = Math.max(-2, Math.min(2, next - angle));
      angle = next;
      show();
    });
    function release() {
      if (!held) return;
      if (!held.moved) speed = 1;
      held = null;
      before = performance.now();
      badge.classList.remove('is-held');
      frame = requestAnimationFrame(swing);
    }
    badge.addEventListener('pointerup', release);
    badge.addEventListener('pointercancel', release);
  }

  /** Slow node-and-link network behind the badge. Returns a function that re-checks whether to run. */
  function setupNetwork() {
    const canvas = $('#heroCanvas');
    const ctx = canvas.getContext('2d');
    if (!ctx || still) return () => {};
    const LINK = 130;
    let width = 0, height = 0, nodes = [], frame = 0, visible = true, color = '', packets = [];
    const pointer = { x: -999, y: -999 };

    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      width = canvas.clientWidth; height = canvas.clientHeight;
      canvas.width = width * dpr; canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(70, Math.round((width * height) / 18000));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width, y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35
      }));
      packets = [];
      draw();
    }
    function readColor() { color = getComputedStyle(root).getPropertyValue('--accent').trim(); }
    function draw() {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = ctx.fillStyle = color;
      nodes.forEach((a, i) => {
        for (let j = i + 1; j < nodes.length; j++) {
          const d = Math.hypot(a.x - nodes[j].x, a.y - nodes[j].y);
          if (d > LINK) continue;
          ctx.globalAlpha = (1 - d / LINK) * 0.4;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(nodes[j].x, nodes[j].y); ctx.stroke();
        }
        const reach = Math.hypot(a.x - pointer.x, a.y - pointer.y);
        if (reach < 190) {
          ctx.globalAlpha = (1 - reach / 190) * 0.8;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(pointer.x, pointer.y); ctx.stroke();
        }
        ctx.globalAlpha = 0.65;
        ctx.beginPath(); ctx.arc(a.x, a.y, 1.8, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
      packets.forEach(({ from, to, t }) => {
        ctx.beginPath(); ctx.arc(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, 2.6, 0, Math.PI * 2); ctx.fill();
      });
    }
    function tick() {
      nodes.forEach((n) => {
        n.x += n.vx; n.y += n.vy;
        if (n.x < 0 || n.x > width) n.vx *= -1;
        if (n.y < 0 || n.y > height) n.vy *= -1;
      });
      // Now and then a packet leaves a node for one of its linked neighbours.
      packets = packets.filter((p) => (p.t += 0.018) < 1);
      if (nodes.length && packets.length < 5 && Math.random() < 0.04) {
        const from = nodes[Math.floor(Math.random() * nodes.length)];
        const to = nodes.find((n) => n !== from && Math.hypot(n.x - from.x, n.y - from.y) < LINK);
        if (to) packets.push({ from, to, t: 0 });
      }
      draw();
      frame = requestAnimationFrame(tick);
    }
    function refresh() {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden && !root.classList.contains('motion-off')) frame = requestAnimationFrame(tick);
    }

    readColor();
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refresh(); }).observe(canvas);
    new MutationObserver(() => { readColor(); draw(); }).observe(root, { attributeFilter: ['data-theme'] });
    document.addEventListener('visibilitychange', refresh);
    if (mouse) {
      const hero = $('#hero');
      hero.addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top;
      });
      hero.addEventListener('pointerleave', () => { pointer.x = pointer.y = -999; });
    }
    return refresh;
  }

  /* ---------- Moving strips and the pause button ---------- */
  /* Mouse: one long row slides past (CSS animation) and stops under the pointer.
     Touch or narrow screens: a row you can swipe, which moves on by one item when left
     alone. A phone cannot keep the long sliding row in graphics memory, so parts of it
     went blank; a scrolling row only draws what is on screen. */
  function setupMarquees() {
    if (still) return;
    const swipe = matchMedia('(any-pointer: coarse), (max-width: 900px)');
    $$('[data-marquee]').forEach((marquee) => {
      const group = marquee.firstElementChild;
      const track = el('div', { class: 'marquee__track' });
      const copy = group.cloneNode(true);
      marquee.append(track);
      track.append(group, copy);

      // The copy closes the loop. It can be tapped, but keyboards and screen readers skip it.
      copy.setAttribute('aria-hidden', 'true');
      $$('a', copy).forEach((a) => { a.tabIndex = -1; });
      copy.addEventListener('mousedown', (e) => e.preventDefault()); // a click must not move focus into hidden content

      function setMode() {
        marquee.scrollLeft = 0;
        marquee.classList.toggle('is-moving', !swipe.matches);
        marquee.classList.toggle('is-swipe', swipe.matches);
      }
      swipe.addEventListener('change', setMode);
      setMode();

      // Fetch every image before the strip is reached, so none arrives late.
      new IntersectionObserver(([entry], observer) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        $$('img', marquee).forEach((img) => { img.loading = 'eager'; });
      }, { rootMargin: '1500px' }).observe(marquee);

      let visible = false, touched = false, timer = 0;
      const items = [...group.children, ...copy.children];
      const rtl = getComputedStyle(marquee).direction === 'rtl';
      /** Distance from the start edge of the strip to the start edge of an item. */
      const offset = (item) => {
        const a = item.getBoundingClientRect(), b = marquee.getBoundingClientRect();
        return (rtl ? b.right - a.right : a.left - b.left) - parseFloat(getComputedStyle(marquee).paddingInlineStart);
      };
      const busy = () => !visible || touched || document.hidden || !swipe.matches
        || root.classList.contains('motion-off') || root.classList.contains('menu-open')
        || (mouse && marquee.matches(':hover')) || marquee.querySelector(':focus-visible');
      function step() {
        rest();
        if (busy()) return;
        const loop = offset(copy) - offset(group);
        if (Math.abs(marquee.scrollLeft) >= loop - 1) { // showing the copy: the same view exists one loop back
          marquee.scrollLeft += rtl ? loop : -loop;
          return;
        }
        const next = items.find((item) => offset(item) > 4);
        if (next) marquee.scrollBy({ left: offset(next) * (rtl ? -1 : 1), behavior: 'smooth' });
      }
      function rest() { clearTimeout(timer); if (visible) timer = setTimeout(step, 2200); }

      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; rest(); }).observe(marquee);
      marquee.addEventListener('scroll', rest, { passive: true }); // count from when the strip stops
      marquee.addEventListener('touchstart', () => { touched = true; }, { passive: true });
      ['touchend', 'touchcancel'].forEach((type) => marquee.addEventListener(type, () => { touched = false; rest(); }, { passive: true }));
      // Tabbing to a badge brings it to the middle of the sliding row; undo that when focus leaves.
      marquee.addEventListener('focusin', (e) => {
        if (!swipe.matches && e.target.matches(':focus-visible')) e.target.scrollIntoView({ block: 'nearest', inline: 'center' });
      });
      marquee.addEventListener('focusout', (e) => {
        if (!swipe.matches && !marquee.contains(e.relatedTarget)) marquee.scrollLeft = 0;
      });
    });
  }

  function setupMotionToggle(refreshNetwork) {
    const button = $('#motionToggle');
    if (still) return;
    function apply(off) {
      root.classList.toggle('motion-off', off);
      const label = off ? TEXT.play : TEXT.pause;
      button.setAttribute('aria-label', label);
      button.title = label;
      refreshNetwork();
    }
    button.removeAttribute('aria-pressed');
    button.hidden = false;
    button.addEventListener('click', () => {
      const off = !root.classList.contains('motion-off');
      store.set('qt-motion', off ? 'off' : 'on');
      apply(off);
    });
    apply(store.get('qt-motion') === 'off');
  }

  /* ---------- Scroll effects ---------- */
  function setupReveal() {
    if (still) return;
    const items = $$('.glance, .feature, .lab, .knob')
      .filter((node) => node.getBoundingClientRect().top > innerHeight);
    const observer = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting || e.boundingClientRect.top < 0).forEach(({ target }) => {
        observer.unobserve(target);
        target.classList.add('is-in');
        setTimeout(() => { target.classList.remove('will-rise', 'is-in'); target.style.removeProperty('--d'); }, 1200);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach((node) => {
      const order = [...node.parentElement.children].indexOf(node);
      node.style.setProperty('--d', `${Math.min(order, 4) * 70}ms`);
      node.classList.add('will-rise');
      observer.observe(node);
    });
  }

  function setupCounters() {
    const list = $('.glance__list');
    if (still || list.getBoundingClientRect().top < innerHeight) return;
    new IntersectionObserver(([entry], observer) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      $$('[data-count]', list).forEach((node) => {
        const final = node.textContent;
        const digits = (n) => n.toLocaleString(isArabic ? 'ar-EG' : 'en', { useGrouping: false });
        const target = Number(node.dataset.count);
        if (target > 1000) return; // a year is not a quantity
        const start = performance.now();
        (function step(now) {
          const t = Math.min(Math.max(now - start, 0) / 900, 1);
          node.textContent = t < 1 ? final.replace(/[\d٠-٩]+/, digits(Math.round(target * (1 - (1 - t) ** 3)))) : final;
          if (t < 1) requestAnimationFrame(step);
        })(start);
      });
    }, { threshold: 0.4 }).observe(list);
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
      if (still || root.classList.contains('motion-off')) { finish(name); return; }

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
        at = points.at(-1);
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
    }));
    if (still) { play('web'); return; }
    new IntersectionObserver(([entry], observer) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (!run) play('web');
    }, { threshold: 0.35 }).observe($('.sim__stage', sim));
  }

  /* ---------- Certificates: search, filters and "show all" ---------- */
  function setupCertificates() {
    const list = $('#certsList');
    const more = $('#certsMore');
    const search = $('#certSearch');
    const count = $('#certCount');
    const buttons = $$('#certFilters button');
    const cards = $$('.cert', list).map((node) => ({ node, text: node.textContent.toLowerCase() }));
    const showAll = more.textContent.trim();
    const emptyText = document.createTextNode('');
    const clear = el('button', { type: 'button' }, TEXT.clear);
    const empty = el('p', { class: 'certs-empty', hidden: '' }, emptyText, clear);
    let filter = 'all';
    let expanded = false;
    list.after(empty);

    function render() {
      const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      const browsing = filter === 'all' && !words.length;
      let shown = 0;
      cards.forEach(({ node, text }) => {
        const match = (filter === 'all' || node.dataset.category === filter) && words.every((w) => text.includes(w));
        node.hidden = !match;
        if (match) shown++;
      });
      list.classList.toggle('is-short', browsing && !expanded);
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
      count.textContent = browsing ? '' : TEXT.count(shown);
      empty.hidden = shown > 0;
      emptyText.textContent = TEXT.none(search.value.trim());
      more.parentElement.hidden = !browsing;
      more.setAttribute('aria-expanded', String(expanded));
      more.textContent = expanded ? TEXT.featured : showAll;
    }
    buttons.forEach((b) => b.addEventListener('click', () => { filter = b.dataset.filter; render(); }));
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
    render();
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
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => { view.replaceChildren(); root.classList.remove('menu-open'); });
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(open.href); status.textContent = TEXT.copied; }
      catch { status.textContent = TEXT.copyFailed; }
    });

    // One listener for every credential. Modified clicks keep the browser's own behaviour.
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[aria-haspopup="dialog"]');
      if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const card = a.closest('.cert, .edu');
      const image = $('img', a);
      present({
        name: a.textContent.trim(),
        by: card ? $('.cert__by, .edu__uni', card).textContent.trim() : '',
        links: a.dataset.links ? JSON.parse(a.dataset.links) : [{ url: a.href }],
        image: image && image.src.replace(/\.webp$/, '.png')
      });
    });
  }

  /* ---------- Contact form: writes the message in the visitor's own email app or WhatsApp ---------- */
  function setupContactForm() {
    const form = $('#contactForm');
    form.hidden = false; // without JavaScript the links below it do the job
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = form.elements.name.value.trim();
      const message = form.elements.message.value.trim();
      if (e.submitter && e.submitter.value === 'whatsapp') {
        window.open(`https://wa.me/201015220163?text=${encodeURIComponent(`${message}\n\n${name}`)}`, '_blank', 'noopener');
      } else {
        location.href = `mailto:moqurtam@gmail.com?subject=${encodeURIComponent(TEXT.from(name))}&body=${encodeURIComponent(`${message}\n\n${name}`)}`;
      }
    });
  }

  /* ---------- Visitor counter: Vercel Web Analytics, no cookies ----------
     Turn it on in the Vercel dashboard first (project, Analytics, Enable), then set this to true. */
  const COUNT_VISITS = false;
  function setupVisitorCounter() {
    if (COUNT_VISITS) document.head.append(el('script', { src: '/_vercel/insights/script.js', defer: '' }));
  }

  /* ---------- Start: one failing feature must not stop the others ---------- */
  let refreshNetwork = () => {};
  const everywhere = [setupTheme, setupVisitorCounter];
  const homeOnly = [
    setupMenu, setupContactForm, setupCertificates, setupCredentials, setupFirewall,
    () => { refreshNetwork = setupNetwork(); },
    setupMarquees, () => setupMotionToggle(refreshNetwork),
    setupBadge, setupReveal, setupCounters, setupScrollSpy
  ];
  [...everywhere, ...($('#hero') ? homeOnly : [])].forEach((setup) => {
    try { setup(); } catch (error) { console.error('[portfolio]', error); }
  });
})();
