/* The search window: sections, projects, notes, jobs, skills, credentials and a few actions.
   setupSearch in index.js loads it when the visitor first reaches for it. What it can find is
   written by scripts/search-index.js, from the pages themselves. */
const ICONS = {
  page: 'M6 3h9l4 4v14H6zM14 3v5h5',
  project: 'M3 6h7l2 2.5h9V19H3z',
  note: 'M4 6h16M4 12h16M4 18h9',
  job: 'M3 8h18v11H3zM9 8V5h6v3M3 13h18',
  skill: 'M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z',
  cert: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM8.5 14 7 21l5-2.5 5 2.5-1.5-7',
  do: 'M13 3 5 13.5h6L10 21l8-10.5h-6z'
};

export default async function palette({ el, icon, fold, finder, number, closeFromBeside, root, list }) {
  const answer = await fetch(list);
  if (!answer.ok) throw new Error(`${list}: ${answer.status}`);
  const { text, entries } = await answer.json();

  const input = el('input', { type: 'text', class: 'find__input', role: 'combobox', autofocus: '', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'go',
    placeholder: text.label, 'aria-label': text.label, 'aria-controls': 'findList', 'aria-autocomplete': 'list' });
  const close = el('button', { type: 'button', class: 'dlg__close', 'aria-label': text.close }, icon('M6 6l12 12M18 6L6 18'));
  const view = el('div', { class: 'find__list', id: 'findList', role: 'listbox', 'aria-label': text.results });
  const status = el('p', { role: 'status' });
  const dialog = el('dialog', { class: 'dlg find', 'aria-label': text.label },
    el('div', { class: 'find__bar' }, icon('M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4'), input, close),
    view, el('div', { class: 'find__foot' }, status, el('p', { class: 'find__keys', 'aria-hidden': 'true' }, text.hint)));
  document.body.append(dialog);

  /* ---------- Finding ---------- */
  /** True for a text with a word that starts like this one. An Arabic word may have "ال" and the like before it. */
  const starts = (word) => new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:[وفبكل]?ال|لل|[وفبكل])?${word.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&')}`, 'u');
  entries.forEach((entry) => {
    entry.title = fold(entry.t);
    entry.has = finder(entry.t);
    entry.under = fold(entry.s || '');
    entry.rest = `${entry.under} ${fold(entry.w || '')}`;
  });
  /** Where a word stands in an entry: 0 is the best place, NaN means that it is not there. */
  function rate({ title, has, under, rest }, { word, start }) {
    if (title.startsWith(word)) return 0;
    if (start.test(title)) return 1;
    if (has(word)) return 2;
    if (start.test(rest)) return 4;
    return under.includes(word) ? 6 : NaN;
  }
  function find(words) {
    if (!words.length) return entries.filter((entry) => entry.n);
    const asked = words.map((word) => ({ word, start: starts(word) }));
    return entries.map((entry) => [entry, asked.reduce((sum, word) => sum + rate(entry, word), 0)])
      .filter(([, sum]) => !Number.isNaN(sum)).sort((a, b) => a[1] - b[1]).map(([entry]) => entry); // equal ones keep the order of the list
  }

  /* ---------- Showing ---------- */
  /** A title with the typed letters marked. Arabic letters join, so there the whole word is marked. */
  function marked(title, words) {
    const plain = fold(title), on = Array(title.length).fill(false);
    if (plain.length !== title.length) return [title]; // the places would not match
    words.forEach((word) => {
      let from = plain.indexOf(word), to = from + word.length;
      if (from < 0) return;
      if (/[\u0600-\u06ff]/.test(word)) {
        while (from && plain[from - 1] !== ' ') from--;
        while (to < plain.length && plain[to] !== ' ') to++;
      }
      on.fill(true, from, to);
    });
    const parts = [];
    on.forEach((lit, i) => { if (i && lit === on[i - 1]) parts[parts.length - 1].text += title[i]; else parts.push({ lit, text: title[i] }); });
    return parts.map((part) => (part.lit ? el('mark', {}, part.text) : part.text));
  }

  let rows = [], at = null;
  /** The row that Enter opens. The focus stays in the field. */
  function choose(row) {
    if (at) at.setAttribute('aria-selected', 'false');
    at = row;
    if (!at) { input.removeAttribute('aria-activedescendant'); return; }
    at.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', at.id);
  }
  function row(entry, words) {
    const theme = entry.u ? null : document.getElementById('navThemeToggle');
    const outside = /^https?:/.test(entry.u);
    const set = { class: 'find__row', role: 'option', id: `find${rows.length}`, 'aria-selected': 'false', tabindex: '-1' };
    if (theme) set.type = 'button';
    else if (entry.u === 'language') set.href = document.querySelector('.nav__lang-btn').href;
    else set.href = entry.u.startsWith(`${location.pathname}#`) ? entry.u.slice(location.pathname.length) : entry.u; // on this page: nothing to load
    if (outside) Object.assign(set, { target: '_blank', rel: 'noopener noreferrer' });
    if (entry.u.endsWith('.pdf')) set.download = '';
    if (outside && entry.k === 'cert') { // it opens in the window of the certificates (setupCredentials)
      Object.assign(set, { 'data-name': entry.t, 'data-by': entry.s });
      if (entry.l) set['data-links'] = JSON.stringify(entry.l);
    }
    const node = el(theme ? 'button' : 'a', set, icon(ICONS[entry.k]),
      el('span', {}, el('strong', {}, ...marked(theme ? theme.title : entry.t, words)), ...(entry.s ? [el('small', {}, el('bdi', {}, entry.s))] : [])));
    if (theme) node.addEventListener('click', () => theme.click());
    rows.push(node);
    return node;
  }
  function render() {
    const words = fold(input.value).split(/\s+/).filter(Boolean);
    const groups = new Map();
    rows = [];
    find(words).forEach((entry) => { groups.set(entry.k, [...(groups.get(entry.k) || []), entry]); });
    view.replaceChildren(...[...groups].map(([kind, found]) => el('div', { role: 'group', 'aria-label': text.kinds[kind] },
      el('p', { 'aria-hidden': 'true' }, text.kinds[kind]), ...found.map((entry) => row(entry, words)))));
    view.scrollTop = 0;
    view.hidden = !rows.length;
    input.setAttribute('aria-expanded', String(rows.length > 0));
    status.textContent = !words.length ? text.more : rows.length ? text.count.replace('{n}', number(rows.length)) : text.none.replace('{q}', () => input.value.trim());
    choose(rows[0] || null);
  }

  /* ---------- Using ---------- */
  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => {
    if (e.isComposing || !at) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) {
      e.preventDefault();
      choose(rows[(rows.indexOf(at) + step + rows.length) % rows.length]);
      (at === rows[0] ? view.firstChild : at).scrollIntoView({ block: 'nearest' }); // the first one with its heading
    } else if (e.key === 'Enter') {
      e.preventDefault();
      at.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey }));
    }
  });
  view.addEventListener('pointermove', (e) => { const over = e.target.closest('.find__row'); if (over && over !== at) choose(over); });
  view.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') e.preventDefault(); }); // the field keeps the focus
  view.addEventListener('click', (e) => {
    if (!e.target.closest('.find__row') || e.ctrlKey || e.metaKey || e.shiftKey) return; // those open a new tab beside this one
    dialog.close();
    free(); // now, not with the event: a link inside the page scrolls right after this
  });
  close.addEventListener('click', () => dialog.close());
  closeFromBeside(dialog);
  const free = () => root.classList.remove('menu-open');
  dialog.addEventListener('close', () => { if (!document.querySelector('dialog[open]')) free(); }); // a certificate may have opened after it

  // The keyboard of a phone covers the lower part of the screen: the window ends above it.
  const screen = window.visualViewport;
  const fit = () => dialog.style.setProperty('--room', `${Math.round(screen.height)}px`);
  if (screen) screen.addEventListener('resize', () => { if (dialog.open) fit(); });

  /** Opens the window, or closes it when it is open. */
  return () => {
    if (dialog.open) { dialog.close(); return; }
    if (document.querySelector('dialog[open]')) return;
    input.value = '';
    render();
    if (screen) fit();
    dialog.showModal();
    root.classList.add('menu-open');
  };
}
