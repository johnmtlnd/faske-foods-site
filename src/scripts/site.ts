/* Faske Foods site behavior: header, menus, inquiry form, small delights, gallery viewer.
   Everything here is progressive enhancement: with JavaScript off, every link and form still works. */
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
  get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* private mode */ } },
  del: (k: string) => { try { sessionStorage.removeItem(k); } catch { /* private mode */ } },
};

/* ---------- Edit mode (for the site owner) ----------
   /?edit switches it on in this browser, /?edit=off (or its Done button) switches it off. The code lives in
   edit.ts and is only downloaded while it's on. */
{
  const url = new URL(location.href);
  const q = url.searchParams.get('edit');
  let on = false;
  try {
    if (q !== null) q === 'off' ? localStorage.removeItem('faske-edit') : localStorage.setItem('faske-edit', '1');
    // It only stays on in a browser that has signed in to the editor, so a shared ?edit link affects one page view
    on = (q !== null && q !== 'off') || (localStorage.getItem('faske-edit') === '1' && !!localStorage.getItem('sveltia-cms.user'));
  } catch { /* private mode */ }
  if (q !== null) { url.searchParams.delete('edit'); history.replaceState(history.state, '', url); }
  if (on) import('./edit');
}

/* ---------- Header ---------- */
const hdr = $('.site-header');
const hero = $('.hero');
// Surfaces marked data-dark (the green hero, the navy footer, photo banners): while one sits behind
// the header, the header switches to its light-on-dark colors (sand logo, muslin links, no backdrop).
const darks = $$('[data-dark]');
const onScroll = () => {
  if (!hdr) return;
  hdr.classList.toggle('scrolled', scrollY > 8);
  const r = hdr.getBoundingClientRect();
  const mid = r.top + r.height / 2;
  hdr.classList.toggle('on-dark', darks.some((d) => { const b = d.getBoundingClientRect(); return b.top <= mid && b.bottom >= mid; }));
};
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
onScroll();

/* Hero parallax: each layer drifts at its own rate while the hero is on screen */
const layers = hero ? $$('[data-speed]', hero) : [];
if (layers.length && !reduced) {
  let ticking = false;
  const drift = () => {
    ticking = false;
    const r = hero!.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const y = Math.max(0, -r.top);
    const scale = innerWidth < 800 ? 0.6 : 1;
    layers.forEach((el) => { el.style.translate = `0 ${(-y * Number(el.dataset.speed) * scale).toFixed(1)}px`; });
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(drift); } }, { passive: true });
  addEventListener('resize', drift);
  drift();
}

/* Gallery scatter: photos drift a little against the scroll */
const drifters = $$('.scatter [data-drift]');
if (drifters.length && !reduced) {
  let busy = false;
  const float = () => {
    busy = false;
    const vh = innerHeight, k = innerWidth < 800 ? 0.4 : 0.8;
    drifters.forEach((el) => {
      const r = el.parentElement!.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const c = r.top + r.height / 2 - vh / 2;
      el.style.translate = `0 ${(-c * Number(el.dataset.drift) * k).toFixed(1)}px`;
    });
  };
  addEventListener('scroll', () => { if (!busy) { busy = true; requestAnimationFrame(float); } }, { passive: true });
  addEventListener('resize', float);
  float();
}

/* ---------- Desktop services dropdown ---------- */
const ddBtn = $<HTMLButtonElement>('.dropdown button');
const ddMenu = $('#svc-menu');
const closeDd = (focus = false) => {
  if (!ddBtn || !ddMenu) return;
  ddBtn.setAttribute('aria-expanded', 'false');
  ddMenu.hidden = true;
  if (focus) ddBtn.focus();
};
if (ddBtn && ddMenu) {
  ddBtn.addEventListener('click', () => {
    const open = ddBtn.getAttribute('aria-expanded') === 'true';
    ddBtn.setAttribute('aria-expanded', String(!open));
    ddMenu.hidden = open;
  });
  document.addEventListener('click', (e) => { if (!(e.target as Element).closest('.dropdown')) closeDd(); });
  ddMenu.addEventListener('focusout', (e) => { if (!(e.relatedTarget as Element | null)?.closest('.dropdown')) closeDd(); });
  ddMenu.addEventListener('keydown', (e) => {
    const links = $$<HTMLAnchorElement>('a', ddMenu);
    const i = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); links[(i + 1) % links.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); links[(i - 1 + links.length) % links.length].focus(); }
  });
  ddBtn.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); ddBtn.setAttribute('aria-expanded', 'true'); ddMenu.hidden = false; $<HTMLAnchorElement>('a', ddMenu)?.focus(); }
  });
}

/* ---------- Mobile menu (modal: focus stays inside while open) ---------- */
const menuBtn = $<HTMLButtonElement>('.menu-btn[aria-controls="mobile-menu"]');
const menu = $('#mobile-menu');
const menuClose = $<HTMLButtonElement>('.menu-close');
const setMenu = (open: boolean, restore = true) => {
  if (!menu || !menuBtn) return;
  menu.hidden = !open;
  menu.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) menuClose?.focus();
  else if (restore) menuBtn.focus();
};
menuBtn?.addEventListener('click', () => setMenu(true));
menuClose?.addEventListener('click', () => setMenu(false));
if (menu) {
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false, false)));
  menu.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = $$<HTMLElement>('a, button', menu).filter((el) => el.offsetParent !== null);
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  matchMedia('(min-width: 901px)').addEventListener('change', (m) => { if (m.matches && !menu.hidden) setMenu(false, false); });
}
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (ddMenu && !ddMenu.hidden) closeDd(true);
  if (menu && !menu.hidden) setMenu(false);
});

/* ---------- Small delights ---------- */
// A greeting that knows what time it is in the visitor's kitchen
const greet = $('[data-greeting]');
if (greet) {
  const h = new Date().getHours();
  const day = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  greet.textContent =
    h < 5 ? 'Late-night snack thoughts?' :
    h < 11 ? `Good morning. Happy ${day}.` :
    h < 14 ? 'Hungry yet? It’s nearly lunch.' :
    h < 17 ? 'Good afternoon. What’s for dinner?' :
    h < 21 ? `Good evening. Happy ${day}.` : 'Dreaming about tomorrow’s dinner?';
}

// The signature writes itself in when it scrolls into view
const sig = $('[data-sign]');
if (sig && !reduced && 'IntersectionObserver' in window) {
  sig.classList.add('pending');
  new IntersectionObserver((entries, io) => {
    if (entries.some((e) => e.isIntersecting)) { sig.classList.replace('pending', 'signed'); io.disconnect(); }
  }, { threshold: 0.8 }).observe(sig);
}

/* ---------- Forms ---------- */
const post = (form: HTMLFormElement): Promise<void> =>
  document.body.dataset.preview ? new Promise((r) => setTimeout(r, 900)) :
  fetch('/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(new FormData(form) as unknown as Record<string, string>).toString(),
  }).then((r) => { if (!r.ok) throw new Error(String(r.status)); });

const OFFLINE_MSG = 'Your message wasn’t sent. Please check your connection and try again. If it keeps happening, this copy of the site may not be connected to the form inbox yet.';

// Remember where this visitor came from (first touch in this tab) so leads can be attributed.
const params = new URLSearchParams(location.search);
for (const k of ['utm_source', 'utm_medium', 'utm_campaign']) { const v = params.get(k); if (v && !store.get(k)) store.set(k, v.slice(0, 100)); }
if (!store.get('landing_page')) store.set('landing_page', location.pathname);
if (!store.get('referrer') && document.referrer && !document.referrer.startsWith(location.origin)) store.set('referrer', new URL(document.referrer).hostname);

/* Inquiry form */
const form = $<HTMLFormElement>('form[name="inquiry"]');
if (form) {
  const boxes = $$<HTMLInputElement>('input[name="services[]"]', form);
  const conds = $$('.cond', form);
  const status = $('.form-status', form)!;
  const submit = $<HTMLButtonElement>('button[type="submit"]', form)!;
  const set = $('#services-set', form)!;
  const summary = $('.error-summary', form)!;
  const guests = $<HTMLInputElement>('#f-guests', form);
  const DRAFT = 'inquiry-draft';

  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'landing_page', 'referrer']) {
    const el = form.elements.namedItem(k) as HTMLInputElement | null;
    if (el) el.value = store.get(k) ?? '';
  }

  const today = new Date();
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const date = $<HTMLInputElement>('#f-date', form);
  if (date) date.min = iso;

  // Show only the fields for the chosen services; hidden ones are disabled so they aren't sent
  const sync = () => {
    const on = new Set(boxes.filter((b) => b.checked).map((b) => b.dataset.service));
    conds.forEach((c) => {
      const show = on.has(c.dataset.show);
      c.hidden = !show;
      $$<HTMLInputElement>('input, select, textarea', c).forEach((i) => { i.disabled = !show; });
    });
  };
  boxes.forEach((b) => b.addEventListener('change', () => { sync(); setInvalid(set, false); }));

  // "A table for 8": the guest hint reacts as the number changes
  if (guests) {
    const hint = $('#f-guests-hint', form)!;
    const min = Number(guests.dataset.min || 6);
    guests.addEventListener('input', () => {
      const n = Number(guests.value);
      hint.textContent = !guests.value ? hint.dataset.default! :
        n < min ? `Dinner parties start at ${min} guests.` :
        n <= 10 ? `A table for ${n}. Lovely.` :
        n <= 24 ? `${n} guests. Now that’s a party.` : `${n} guests! Let’s plan something big.`;
    });
  }

  const pick = (svc: string, scroll: boolean) => {
    const b = boxes.find((x) => x.dataset.service === svc);
    if (b) { b.checked = true; sync(); setInvalid(set, false); }
    if (scroll) $('#inquire')!.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  };
  $$<HTMLAnchorElement>('a[data-service]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    pick(a.dataset.service!, true);
    history.replaceState(null, '', `#inquire-${a.dataset.service}`);
    setTimeout(() => $<HTMLInputElement>('#f-name')!.focus({ preventScroll: true }), reduced ? 0 : 500);
  }));
  const fromHash = () => {
    const m = location.hash.match(/^#inquire-([\w-]+)$/);
    if (m) pick(m[1], true);
  };

  // Drafts: a long message survives a wander to the gallery and back (this tab only, cleared on send)
  const saveDraft = () => {
    const d: Record<string, unknown> = {};
    for (const el of $$<HTMLInputElement>('input:not([type=hidden]):not([name=bot-field]), textarea, select', form)) {
      if (el.type === 'checkbox') { if (el.checked) (d[el.name] ??= [] as string[]) && (d[el.name] as string[]).push(el.value); }
      else if (el.value) d[el.name] = el.value;
    }
    store.set(DRAFT, JSON.stringify(d));
  };
  const restoreDraft = () => {
    let d: Record<string, string | string[]>;
    try { d = JSON.parse(store.get(DRAFT) || '{}'); } catch { return; }
    for (const el of $$<HTMLInputElement>('input:not([type=hidden]), textarea, select', form)) {
      const v = d[el.name];
      if (v == null) continue;
      if (el.type === 'checkbox') el.checked = ([] as string[]).concat(v).includes(el.value);
      else el.value = String(v);
    }
  };
  restoreDraft();
  fromHash();
  addEventListener('hashchange', fromHash);
  sync();
  let saveT = 0;
  form.addEventListener('input', () => { clearTimeout(saveT); saveT = window.setTimeout(saveDraft, 300); });
  form.addEventListener('change', saveDraft);

  function setInvalid(wrap: Element, bad: boolean) {
    wrap.classList.toggle('invalid', bad);
    const input = wrap.matches('fieldset') ? null : $<HTMLInputElement>('input, textarea', wrap);
    if (input) input.toggleAttribute('aria-invalid', bad);
    if (wrap.matches('fieldset')) wrap.toggleAttribute('aria-invalid', bad);
  }

  const validate = () => {
    const errors: { id: string; msg: string }[] = [];
    const any = boxes.some((b) => b.checked);
    setInvalid(set, !any);
    if (!any) errors.push({ id: boxes[0]?.id || 'services-set', msg: 'Pick at least one service.' });
    for (const id of ['f-name', 'f-email']) {
      const i = $<HTMLInputElement>('#' + id, form)!;
      i.value = i.value.trim();
      const bad = !i.value || !i.checkValidity();
      setInvalid(i.closest('.field')!, bad);
      if (bad) errors.push({ id, msg: $('#' + id + '-err', form)!.textContent! });
    }
    if (guests && !guests.disabled) {
      const bad = guests.value !== '' && Number(guests.value) < Number(guests.dataset.min || 6);
      setInvalid(guests.closest('.field')!, bad);
      if (bad) errors.push({ id: 'f-guests', msg: $('#f-guests-err', form)!.textContent! });
    }
    return errors;
  };
  form.addEventListener('input', (e) => {
    const f = (e.target as Element).closest('.field.invalid');
    if (f) setInvalid(f, false);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errors = validate();
    if (errors.length) {
      // Error summary at the top of the form, each item links to its field (WCAG 3.3.1 / 3.3.3)
      $('ul', summary)!.innerHTML = '';
      for (const { id, msg } of errors) {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = `#${id}`; a.textContent = msg;
        a.addEventListener('click', (ev) => { ev.preventDefault(); document.getElementById(id)?.focus(); });
        li.append(a); $('ul', summary)!.append(li);
      }
      summary.hidden = false;
      summary.focus();
      return;
    }
    summary.hidden = true;
    submit.disabled = true;
    const label = $('.label', submit)!;
    label.textContent = 'Sending';
    submit.insertAdjacentHTML('beforeend', '<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>');
    status.hidden = true;
    try {
      await post(form);
      const first = ($<HTMLInputElement>('#f-name', form)!.value.split(/\s+/)[0] || '').slice(0, 40);
      store.del(DRAFT);
      const tpl = $<HTMLTemplateElement>('#inquiry-success')!;
      const node = tpl.content.firstElementChild!.cloneNode(true) as HTMLElement;
      $('[data-heading]', node)!.textContent = first ? `Thanks, ${first}. ${form.dataset.successHeading}.` : `${form.dataset.successHeading}.`;
      $('[data-body]', node)!.textContent = form.dataset.successBody!;
      form.replaceWith(node);
      node.focus();
    } catch {
      status.className = 'form-status warn';
      status.textContent = OFFLINE_MSG;
      status.hidden = false;
      submit.disabled = false;
      label.textContent = 'Send an inquiry';
      $('.dots', submit)?.remove();
    }
  });
}

/* ---------- Gallery viewer ---------- */
const lb = $<HTMLDialogElement>('.lightbox');
if (lb) {
  const btns = $$<HTMLButtonElement>('.scatter button');
  const img = $<HTMLImageElement>('img', lb)!;
  const count = $('.count', lb)!;
  let i = 0;
  const show = (n: number) => {
    i = (n + btns.length) % btns.length;
    const b = btns[i];
    const alt = $<HTMLImageElement>('img', b)!.alt;
    img.src = b.dataset.full!;
    img.alt = alt;
    // No visible caption (the photo speaks for itself); screen readers still hear its description.
    count.innerHTML = '';
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = `: ${alt}`;
    count.append(`${i + 1} of ${btns.length}`, sr);
    // Warm the next photo so arrowing through feels instant
    const nx = new Image(); nx.src = btns[(i + 1) % btns.length].dataset.full!;
  };
  btns.forEach((b, n) => b.addEventListener('click', () => { show(n); lb.showModal(); }));
  $('.close', lb)!.addEventListener('click', () => lb.close());
  $('.prev', lb)!.addEventListener('click', () => show(i - 1));
  $('.next', lb)!.addEventListener('click', () => show(i + 1));
  lb.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(i - 1);
    if (e.key === 'ArrowRight') show(i + 1);
  });
  lb.addEventListener('click', (e) => { const t = e.target as Element; if (t === lb || t.classList.contains('stage')) lb.close(); });
  lb.addEventListener('close', () => btns[i]?.focus());
  // Swipe between photos on touch screens
  let x0: number | null = null;
  lb.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(dx < 0 ? i + 1 : i - 1);
    x0 = null;
  });
}
