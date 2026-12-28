// Keeps an unsent email or note in this browser until it is sent, so a refresh never loses it.
const keyFor = id => `jci-demo-draft:${id}`;

export function loadDraft(id, store = globalThis.localStorage) {
  try {
    const saved = JSON.parse(store.getItem(keyFor(id))) || {};
    return { edited: saved.edited?.message?.trim() ? saved.edited : null, copies: saved.copies || null, note: saved.note || '' };
  } catch {
    return { edited: null, copies: null, note: '' };
  }
}

export function saveDraft(id, { edited, copies, note }, store = globalThis.localStorage) {
  try {
    const email = edited?.message?.trim() ? edited : null;
    if (email || copies?.cc || copies?.bcc || note?.trim()) store.setItem(keyFor(id), JSON.stringify({ edited: email, copies, note }));
    else store.removeItem(keyFor(id));
  } catch { /* The browser blocks storage: the form still works, it just isn't kept. */ }
}
