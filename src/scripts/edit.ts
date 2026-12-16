/* Edit mode for the site owner: faskefoods.com/?edit outlines everything that can be changed in the editor,
   and clicking (or tapping) one opens the editor at that exact field. It stays on in this browser until Done.
   Elements opt in with data-edit="collection/entry:field.path", matching public/admin/config.yml (the build
   checks this: scripts/postbuild.mjs). The editor side, which focuses the field, is public/admin/preview.js.
   Loaded by site.ts only while edit mode is on, so visitors never download it. */
const KEY = 'faske-edit';

// Field names as the editor labels them, so the tooltip matches what he'll see there
const NAMES: Record<string, string> = {
  heading: 'Heading', body: 'Text', image: 'Photo', bio: 'Story', button: 'Button text', text: 'Text',
  title: 'Service name', short: 'One-line summary', card: 'Description', detail: 'Punchy tagline',
  photo: 'Card photo', illustration: 'Illustration', quote: 'Quote', name: 'Name', context: 'Context',
  question: 'Question', faqHeading: 'Questions heading', email: 'Public email', instagram: 'Instagram link',
  substack: 'Substack link', partiful: 'Join the Table link',
};
const WHERE: Record<string, string> = {
  services: 'Services', faq: 'Questions', testimonials: 'Kind words', _singletons: 'Settings',
};

const parse = (spec: string) => {
  const [entryPath, field] = spec.split(':');
  const [collection, entry] = entryPath.split('/');
  return { collection, entry, field };
};

const label = (spec: string) => {
  const { collection, field } = parse(spec);
  const last = field.split('.').filter((s) => !/^\d+$/.test(s));
  const name = NAMES[last[last.length - 1]] ?? last[last.length - 1];
  const where = WHERE[collection];
  return where ? `${name} · ${where}` : name;
};

// The editor gets one tab of its own, named 'faske-editor', so the site stays open where he was.
// If that tab is already open, it's asked over a BroadcastChannel to switch entries in place (public/admin/preview.js):
// reloading it would drop anything typed there but not saved yet. With unsaved work it says so instead.
const TAB = 'faske-editor';
const channel = 'BroadcastChannel' in window ? new BroadcastChannel('faske-edit') : null;
let notice: (text: string) => void = () => {};

const openEditor = (spec: string) => {
  const { collection, entry, field } = parse(spec);
  const hash = `/collections/${collection}/entries/${entry}`;
  // No editor tab yet: open one; preview.js reads ?field= once the entry has loaded (t= keeps each URL fresh)
  const fresh = () => {
    const url = `/admin/?field=${encodeURIComponent(field)}&t=${Date.now()}#${hash}`;
    if (!window.open(url, TAB)) location.href = url; // tabs blocked: open it here instead
  };
  if (!channel) return fresh();
  const id = `${Date.now()}-${Math.random()}`;
  const answer = ({ data }: MessageEvent) => {
    if (data?.id !== id) return;
    clearTimeout(timer);
    channel.removeEventListener('message', answer);
    window.open('', TAB); // bring the editor tab forward (an empty address leaves its page alone)
    if (data.type === 'busy') notice('You have unsaved changes in the editor. Save them there first, then click again.');
  };
  const timer = setTimeout(() => { channel.removeEventListener('message', answer); fresh(); }, 400);
  channel.addEventListener('message', answer);
  channel.postMessage({ type: 'open', id, hash, field });
};

const root = document.documentElement;
root.classList.add('editing');

// The FAQ answers are folded away: open them all, so every answer can be clicked
document.querySelectorAll<HTMLDetailsElement>('details[name]').forEach((d) => { d.removeAttribute('name'); d.open = true; });

const touch = matchMedia('(hover: none)').matches;
const bar = document.createElement('div');
bar.className = 'edit-bar';
bar.setAttribute('role', 'status');
bar.innerHTML = `<p><strong>Edit mode</strong> ${touch ? 'Tap' : 'Click'} anything outlined to change it in the editor.
  Changes show here once you press Publish.</p><button type="button">Done</button>`;
const message = bar.querySelector('p')!;
const usual = message.innerHTML;
let reset = 0;
notice = (text) => {
  message.textContent = text;
  clearTimeout(reset);
  reset = window.setTimeout(() => { message.innerHTML = usual; }, 8000);
};
bar.querySelector('button')!.addEventListener('click', () => {
  try { localStorage.removeItem(KEY); } catch { /* private mode */ }
  location.reload();
});
document.body.append(bar);

const tip = document.createElement('div');
tip.className = 'edit-tip';
tip.setAttribute('aria-hidden', 'true');
tip.hidden = true;
document.body.append(tip);

let current: HTMLElement | null = null;
const place = () => {
  if (!current) return;
  const r = current.getBoundingClientRect();
  const h = tip.offsetHeight;
  // Above the element, else below it; for something taller than the screen, just inside its top (or the screen's)
  let top = r.top > 40 ? r.top - h - 6 : r.bottom + 6;
  if (top > innerHeight - h - 90) top = Math.max(8, r.top + 6);
  tip.style.left = `${Math.max(8, Math.min(r.left, innerWidth - tip.offsetWidth - 8))}px`;
  tip.style.top = `${top}px`;
};
document.addEventListener('pointerover', (e) => {
  const el = (e.target as Element).closest<HTMLElement>('[data-edit]');
  if (el === current) return;
  current = el;
  tip.hidden = !el;
  if (!el) return;
  tip.textContent = `✎ ${label(el.dataset.edit!)}`;
  place();
});
addEventListener('scroll', place, { passive: true });
addEventListener('resize', place);

// Capture phase, so outlined links, buttons and photos open the editor instead of doing their usual thing.
// Anything not outlined (menus, page links) keeps working, so he can move around the site in edit mode.
document.addEventListener('click', (e) => {
  const target = e.target as Element;
  // A keyboard Enter lands on the link or button itself, so look inside it (gallery photos, service overview cards)
  const el = target.closest<HTMLElement>('[data-edit]')
    ?? (e.detail === 0 ? target.closest('a, button')?.querySelector<HTMLElement>('[data-edit]') : null);
  if (!el) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  openEditor(el.dataset.edit!);
}, true);

export {}; // a module: loaded on demand by site.ts
