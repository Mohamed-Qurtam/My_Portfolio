/* Behaviour for index.html and ar.html. The pages work without this file:
   every certificate, badge and project is a plain link. */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isArabic = root.lang === 'ar';

  const TEXT = isArabic ? {
    light: 'فاتح', dark: 'داكن', toLight: 'التبديل إلى الوضع الفاتح', toDark: 'التبديل إلى الوضع الداكن',
    openMenu: 'فتح القائمة', closeMenu: 'إغلاق القائمة', top: 'العودة للأعلى',
    pause: 'إيقاف الحركة', play: 'تشغيل الحركة', featured: 'عرض الست المميزة فقط',
    close: 'إغلاق', open: 'فتح في تبويب جديد', copy: 'نسخ الرابط', copied: 'تم نسخ الرابط',
    copyFailed: 'تعذّر النسخ. افتح الرابط وانسخه من شريط العنوان.',
    loading: 'جارٍ تحميل المستند. إن لم يظهر، افتحه في تبويب جديد.',
    external: 'تُعرض هذه الشهادة على موقع الجهة المانحة. افتحها في تبويب جديد للتحقق منها.',
    links: { 'Verify Credential': 'التحقق من الشهادة', 'Certificate on Drive': 'الشهادة على Drive', 'Certificate 1': 'الشهادة ١', 'Certificate 2': 'الشهادة ٢' }
  } : {
    light: 'Light', dark: 'Dark', toLight: 'Switch to light mode', toDark: 'Switch to dark mode',
    openMenu: 'Open menu', closeMenu: 'Close menu', top: 'Back to top',
    pause: 'Pause motion', play: 'Play motion', featured: 'Show featured six only',
    close: 'Close', open: 'Open in new tab', copy: 'Copy link', copied: 'Link copied',
    copyFailed: 'Could not copy. Open the link and copy it from the address bar.',
    loading: 'Loading the document. If it does not appear, open it in a new tab.',
    external: 'This credential is shown on the issuer’s own site. Open it in a new tab to verify it.',
    links: {}
  };

  const ZONES = isArabic ? {
    wan: ['محيط الشبكة الواسعة / الإنترنت', 'وصلة IP عامة تنتهي عند الواجهة الخارجية غير الموثوقة لجدار Palo Alto.'],
    firewall: ['جدار Palo Alto من الجيل التالي', 'أجهزة توجيه افتراضية، ومعالجة بمرور واحد (SP3)، وتتبّع ديناميكي لحالة الجلسات.'],
    trust: ['منطقة Trust (الشبكة الداخلية)', 'شبكة الشركة المحمية بجهاز توجيه افتراضي مخصص (Trust-VR)، وفحص عميق عبر App-ID وUser-ID، وتجزئة تمنع الحركة الجانبية.'],
    dmz: ['منطقة DMZ (الخدمات العامة)', 'شبكة معزولة تستضيف الخدمات العامة، بقواعد NAT ثنائية الاتجاه وعزل يمنع العبور إلى منطقة Trust.'],
    untrust: ['منطقة Untrust (الشبكة الخارجية)', 'حركة الإنترنت الواردة، بترشيح صارم وتمرير عبر Threat Prevention ‏(IPS ومكافحة التجسس).'],
    policies: ['طبقة السياسات الأمنية', 'NAT للمصدر والوجهة، وقواعد App-ID، وحجز النطاق عبر QoS، وحدود الحماية من DoS.'],
    nat: ['ترجمة عناوين الشبكة (NAT)', 'NAT للمصدر للخروج إلى الإنترنت، وNAT للوجهة لخدمات DMZ العامة.'],
    appid: ['قواعد App-ID', 'التعرّف على التطبيقات بغض النظر عن المنفذ أو تشفير SSL، للتحكم الدقيق في كل تطبيق.'],
    qos: ['سياسات جودة الخدمة (QoS)', 'حجز زمن استجابة ونطاق مضمونين لقنوات VoIP والإدارة المهمة.'],
    dos: ['الحماية من DoS', 'صدّ إغراق SYN وUDP وICMP بتحديد ديناميكي للمعدل وفق حدود معيّنة.']
  } : {
    wan: ['WAN / Internet perimeter', 'Public IP uplink that terminates on the untrusted external interface of the Palo Alto firewall.'],
    firewall: ['Palo Alto next-generation firewall', 'Virtual routers, Single-Pass Architecture (SP3) and dynamic session state tracking.'],
    trust: ['Trust zone (internal network)', 'Protected corporate LAN with a dedicated virtual router (Trust-VR), App-ID and User-ID inspection, and lateral segmentation.'],
    dmz: ['DMZ zone (public-facing services)', 'Isolated network for public services, with bidirectional NAT rules and isolation that prevents DMZ-to-Trust traversal.'],
    untrust: ['Untrust zone (external network)', 'Inbound internet traffic, strictly filtered and routed through Threat Prevention (IPS and Anti-Spyware).'],
    policies: ['Security policies layer', 'Source and destination NAT, App-ID rules, QoS bandwidth reservation and DoS threshold protection.'],
    nat: ['Network address translation (NAT)', 'Source NAT for outbound internet access and destination NAT for public DMZ services.'],
    appid: ['App-ID rules', 'Identifies applications regardless of port or SSL encryption, for granular application control.'],
    qos: ['Quality of service (QoS)', 'Guaranteed latency and bandwidth for mission-critical VoIP and administrative channels.'],
    dos: ['DoS protection profiles', 'SYN, UDP and ICMP flood mitigation with dynamic, threshold-based rate limiting.']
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
    const label = $('#navThemeLabel');
    const meta = $('meta[name="theme-color"]');

    function sync() {
      const light = root.dataset.theme === 'light';
      label.textContent = light ? TEXT.dark : TEXT.light;
      button.setAttribute('aria-label', light ? TEXT.toDark : TEXT.toLight);
      if (meta) meta.content = light ? '#f7f9fc' : '#0e1012';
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
    function update() {
      queued = false;
      const line = innerHeight * 0.4;
      const atEnd = innerHeight + scrollY >= root.scrollHeight - 4;
      const current = atEnd ? sections.at(-1) : sections.findLast((s) => s.getBoundingClientRect().top <= line);
      links.forEach((a, id) => {
        if (current && current.id === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
      toTop.classList.toggle('is-on', scrollY > innerHeight);
    }
    addEventListener('scroll', () => {
      if (!queued) { queued = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ---------- Hero ---------- */
  function setupBadge() {
    const badge = $('#heroBadge');
    const card = $('.badge__card', badge);
    if (still) return;

    const replay = (node) => { node.style.animation = 'none'; void node.offsetWidth; node.style.animation = ''; };
    badge.addEventListener('click', () => replay(badge));
    const role = $('#heroRole');
    role.addEventListener('click', () => replay(role.firstElementChild));

    if (!mouse) return;
    badge.addEventListener('pointermove', (e) => {
      const r = badge.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `rotateY(${(x * 12).toFixed(1)}deg) rotateX(${(-y * 9).toFixed(1)}deg)`;
    });
    badge.addEventListener('pointerleave', () => { card.style.transform = ''; });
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
  function setupMarquees() {
    if (still) return;
    $$('[data-marquee]').forEach((marquee) => {
      const group = marquee.firstElementChild;
      const track = el('div', { class: 'marquee__track' });
      marquee.append(track);
      track.append(group);
      marquee.classList.add('is-moving');
      // Cloning a lazy image downloads it at once, so make the copy only when the strip is near.
      new IntersectionObserver(([entry], observer) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const copy = group.cloneNode(true);
        copy.inert = true;
        copy.setAttribute('aria-hidden', 'true');
        track.append(copy);
      }, { rootMargin: '600px' }).observe(marquee);
      // Tabbing to a badge scrolls the strip to it; undo that when focus leaves.
      marquee.addEventListener('focusout', (e) => { if (!marquee.contains(e.relatedTarget)) marquee.scrollLeft = 0; });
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
    const items = $$('.section__title, .timeline-item, .skill-card, .repo-card, .feature, .edu, .what__item, .glance, .knob')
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
        const target = Number(node.dataset.count);
        if (target > 1000) return; // a year is not a quantity
        const start = performance.now();
        (function step(now) {
          const t = Math.min(Math.max(now - start, 0) / 900, 1);
          node.textContent = t < 1 ? final.replace(/\d+/, Math.round(target * (1 - (1 - t) ** 3))) : final;
          if (t < 1) requestAnimationFrame(step);
        })(start);
      });
    }, { threshold: 0.4 }).observe(list);
  }

  function setupSpotlight() {
    if (!mouse || still) return;
    $('.skills-grid').addEventListener('pointermove', (e) => {
      const card = e.target.closest('.skill-card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  }

  /* ---------- Project diagram ---------- */
  function setupTopology() {
    const [title, body] = $('#zoneConsole').children;
    const zones = $$('.zone');
    function select(zone) {
      if (zone.getAttribute('aria-pressed') === 'true') return;
      zones.forEach((z) => z.setAttribute('aria-pressed', String(z === zone)));
      [title.textContent, body.textContent] = ZONES[zone.dataset.zone];
    }
    select($('.zone--firewall')); // start with the heart of the design, not an empty box
    zones.forEach((zone) => {
      zone.addEventListener('click', () => select(zone));
      if (mouse) zone.addEventListener('pointerenter', () => select(zone));
      zone.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(zone); }
      });
    });
  }

  /** Glowing packets that travel along the diagram's connections. */
  function setupPackets() {
    if (still) return;
    const flow = $('.flow');
    $$('path', flow).forEach((path, i) => {
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('class', 'packet');
      dot.setAttribute('r', '4');
      dot.style.offsetPath = `path("${path.getAttribute('d')}")`;
      dot.style.animationDelay = `${i * 0.45}s`;
      flow.append(dot);
    });
  }

  /* ---------- Certificates: filters and "show all" ---------- */
  function setupCertificates() {
    const list = $('#certsList');
    const more = $('#certsMore');
    const buttons = $$('#certFilters button');
    const showAll = more.textContent.trim();
    let filter = 'all';
    let expanded = false;

    function render() {
      const short = filter === 'all' && !expanded;
      const before = new Set($$('.cert', list).filter((c) => c.offsetParent));
      list.classList.toggle('is-short', short);
      $$('.cert', list).forEach((card) => {
        card.hidden = filter !== 'all' && card.dataset.category !== filter;
        card.classList.toggle('is-new', !card.hidden && !before.has(card) && !(short && !('featured' in card.dataset)));
      });
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
      more.parentElement.hidden = filter !== 'all';
      more.setAttribute('aria-expanded', String(expanded));
      more.textContent = expanded ? TEXT.featured : showAll;
    }
    buttons.forEach((b) => b.addEventListener('click', () => { filter = b.dataset.filter; render(); }));
    more.addEventListener('click', () => {
      expanded = !expanded;
      render();
      if (!expanded) $('#certFilters').scrollIntoView({ block: 'center' });
    });
    list.classList.add('is-short');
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
    document.body.append(dialog);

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
        view.replaceChildren(el('p', {}, TEXT.external));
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
        image: image && image.src
      });
    });
  }

  /* ---------- Start: one failing feature must not stop the others ---------- */
  let refreshNetwork = () => {};
  [
    setupTheme, setupMenu, setupCertificates, setupCredentials, setupTopology, setupPackets,
    () => { refreshNetwork = setupNetwork(); },
    setupMarquees, () => setupMotionToggle(refreshNetwork),
    setupBadge, setupReveal, setupCounters, setupSpotlight, setupScrollSpy
  ].forEach((setup) => {
    try { setup(); } catch (error) { console.error('[portfolio]', error); }
  });
})();
