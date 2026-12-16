// Gives the editor's preview pane the site's colours and fonts. Styles: /admin/preview.css.
// Loaded after sveltia-cms.js by /admin/index.html.
window.CMS?.registerPreviewStyle('/admin/preview.css');

// Edit mode on the site (src/scripts/edit.ts) opens the editor at an entry with ?field=, e.g.
// /admin/?field=intro.heading#/collections/pages/entries/home. Once that entry's form is on screen, this asks the
// editor to reveal the field: unfold its section, scroll to it and put the cursor in it. It uses the message the
// editor itself sends when you click its preview ("highlight-editor-field", Sveltia CMS 5.7), which isn't a
// documented API: if an update changes it, the right entry still opens, just without jumping to the field.
(() => {
  const keyPath = new URLSearchParams(location.search).get('field');
  if (!keyPath) return;
  history.replaceState(history.state, '', location.pathname + location.hash); // tidy the address bar
  const selector = `.field[data-key-path="${CSS.escape(keyPath)}"]`;
  const until = Date.now() + 5 * 60 * 1000; // long enough to sign in first
  let asked = 0;
  const check = () => {
    const pane = document.querySelector('.content-editor .pane[data-mode="edit"]');
    const field = pane?.querySelector(selector);
    if (field?.contains(document.activeElement)) return; // there
    if (Date.now() > until || asked >= 3) return;
    if (pane) {
      asked += 1;
      window.postMessage(
        { type: 'highlight-editor-field', payload: { locale: pane.dataset.locale || '_default', keyPath } },
        location.origin,
      );
      setTimeout(check, 1500);
    } else {
      setTimeout(check, 300);
    }
  };
  setTimeout(check, 300);
})();
