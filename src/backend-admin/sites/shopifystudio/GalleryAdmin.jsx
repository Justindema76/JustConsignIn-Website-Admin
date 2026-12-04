import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, ExternalLink, Eye, EyeOff, Plus, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../../auth/AdminAuthContext';
import ImageField from '../../features/media/ImageField';
import { loadAdminGlobalSection, saveAdminGlobalSection } from '../../services/siteAdminService';
import { GALLERY_ART, GALLERY_COLLECTIONS } from './galleryArt';
import './galleryAdmin.css';

// Shopify Studio → Gallery (/shopify-studio/gallery): collections (categories) and the art in each —
// picture, title, order, hide. Every tile shows at the same size on the website. Saved in
// site_settings "global_gallery" on the justindematteis.com website, live on save.
const SITE = 'justindematteis';
const SITE_URL = 'https://www.justindematteis.com';
const DEFAULTS = {
  heading: 'Gallery',
  intro: 'Pop art by Justin, sorted into collections. Click any piece to see it full size.',
  ctaText: 'Art by Justin. Want a store that sells your art? That’s what Shopify Studio builds.',
  ctaLabel: 'See what Shopify Studio builds',
  ctaUrl: '/shopify-studio',
  collections: GALLERY_COLLECTIONS,
  items: GALLERY_ART,
};
const absolute = url => (url && url.startsWith('/') ? SITE_URL + url : url || '');
const slug = name => String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function GalleryAdmin() {
  const { accessToken } = useAuth();
  const [value, setValue] = useState(null);
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!accessToken) return;
    loadAdminGlobalSection(accessToken, 'gallery', SITE).then(result => {
      const saved = result?.value || {};
      const items = (Array.isArray(saved.items) ? saved.items : DEFAULTS.items).map(item => ({ title: '', collection: '', ...item, image: absolute(item.image) }));
      const collections = Array.isArray(saved.collections) ? saved.collections : DEFAULTS.collections;
      setValue({ ...DEFAULTS, ...saved, collections, items });
    }).catch(err => setError(err.message || 'Unable to load the gallery.'));
  }, [accessToken]);

  if (!value) return <div className="site-admin-card">{error || 'Loading the gallery…'}</div>;

  const set = (key, next) => setValue(current => ({ ...current, [key]: next }));
  const names = value.collections;
  // Pieces whose collection isn't in the list show under "No collection" (the website shows them under "More").
  const groups = [...names.map(name => ({ name, items: value.items.map((item, index) => ({ item, index })).filter(({ item }) => item.collection === name) }))];
  const loose = value.items.map((item, index) => ({ item, index })).filter(({ item }) => !names.includes(item.collection));
  if (loose.length) groups.push({ name: '', items: loose });

  const setItem = (index, patch) => set('items', value.items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  // Move a piece before/after its neighbour in the same collection.
  const move = (group, pos, by) => {
    const other = group.items[pos + by];
    if (!other) return;
    const items = [...value.items];
    const a = group.items[pos].index; const b = other.index;
    [items[a], items[b]] = [items[b], items[a]];
    set('items', items);
  };
  const remove = index => { if (window.confirm(`Remove “${value.items[index].title || 'this piece'}” from the gallery? (It stays in Media.)`)) set('items', value.items.filter((_, i) => i !== index)); };
  const add = collection => set('items', [...value.items, { image: '', title: '', collection }]);

  const addCollection = () => {
    const name = newName.trim();
    if (!name || names.includes(name)) return;
    set('collections', [...names, name]);
    setNewName('');
  };
  const renameCollection = (from, to) => {
    if (!to.trim() || names.includes(to)) return;
    setValue(current => ({
      ...current,
      collections: current.collections.map(name => (name === from ? to : name)),
      items: current.items.map(item => (item.collection === from ? { ...item, collection: to } : item)),
    }));
  };
  const moveCollection = (name, by) => {
    const list = [...names]; const at = list.indexOf(name); const to = at + by;
    if (to < 0 || to >= list.length) return;
    [list[at], list[to]] = [list[to], list[at]];
    set('collections', list);
  };
  const removeCollection = name => {
    const count = value.items.filter(item => item.collection === name).length;
    if (!window.confirm(`Delete the “${name}” collection?${count ? ` Its ${count} pieces move to “No collection” (they are not deleted).` : ''}`)) return;
    set('collections', names.filter(n => n !== name));
  };

  async function save() {
    setBusy(true); setError(''); setMessage('');
    try {
      const items = value.items.filter(item => (item.image || '').trim()).map(item => ({
        image: item.image.trim(), title: (item.title || '').trim(), collection: item.collection || '', ...(item.hidden ? { hidden: true } : {}),
      }));
      await saveAdminGlobalSection(accessToken, 'gallery', { ...value, items }, SITE);
      setValue(current => ({ ...current, items }));
      setMessage(`Saved. ${items.filter(item => !item.hidden).length} pieces in ${names.length} collections are live on the gallery (refresh the page).`);
    } catch (err) { setError(err.message || 'Unable to save.'); } finally { setBusy(false); }
  }

  const shown = value.items.filter(item => !item.hidden && item.image).length;

  return <>
    <div className="site-admin-page-head">
      <div>
        <p className="site-admin-eyebrow">Shopify Studio · Gallery</p>
        <h1>Art gallery</h1>
        <p>{shown} pieces in {names.length} collections, all shown at the same size. Add pieces to a collection, swap pictures from Media, move a piece to another collection, and set the order with the arrows.</p>
      </div>
      <div className="site-admin-actions">
        <a className="site-admin-btn secondary" href={`${SITE_URL}/shopify-studio/gallery`} target="_blank" rel="noreferrer">View gallery <ExternalLink size={13}/></a>
        <button className="site-admin-btn" type="button" onClick={save} disabled={busy}><Save size={15}/> {busy ? 'Saving…' : 'Save'}</button>
      </div>
    </div>

    {error && <div className="site-admin-alert error">{error}</div>}
    {message && <div className="site-admin-alert success"><CheckCircle2 size={16}/>{message}</div>}

    <div className="site-admin-card gallery-admin-text">
      <h2>Collections</h2>
      <p className="gallery-admin-hint">The tabs at the top of the gallery, in this order.</p>
      <div className="gallery-admin-cols">
        {names.map((name, i) => <div className="gallery-admin-col" key={name}>
          <input defaultValue={name} onBlur={e => { if (e.target.value.trim() !== name) renameCollection(name, e.target.value.trim()); }} aria-label="Collection name"/>
          <small>{value.items.filter(item => item.collection === name).length} pieces</small>
          <button className="site-admin-btn secondary small" type="button" onClick={() => moveCollection(name, -1)} disabled={i === 0} title="Move earlier"><ArrowUp size={13}/></button>
          <button className="site-admin-btn secondary small" type="button" onClick={() => moveCollection(name, 1)} disabled={i === names.length - 1} title="Move later"><ArrowDown size={13}/></button>
          <button className="site-admin-btn secondary small" type="button" onClick={() => removeCollection(name)} title="Delete collection"><Trash2 size={13}/></button>
        </div>)}
      </div>
      <div className="gallery-admin-newcol">
        <input value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCollection(); } }} placeholder="New collection name"/>
        <button className="site-admin-btn secondary" type="button" onClick={addCollection}><Plus size={14}/> Add collection</button>
      </div>
    </div>

    {groups.map(group => <section className="gallery-admin-group" key={group.name || '__none'}>
      <div className="gallery-admin-group-head">
        <h2>{group.name || 'No collection'} <small>{group.items.length} pieces</small></h2>
        {group.name ? <button className="site-admin-btn secondary" type="button" onClick={() => add(group.name)}><Plus size={14}/> Add a piece to {group.name}</button> : null}
      </div>
      <div className="gallery-admin-grid">
        {group.items.map(({ item, index }, pos) => <div className={`site-admin-card gallery-admin-item${item.hidden ? ' is-hidden' : ''}`} key={index}>
          <div className="gallery-admin-item-head">
            <b>{item.title || 'New piece'}{item.hidden ? ' · hidden' : ''}</b>
            <div className="site-admin-actions">
              <button className="site-admin-btn secondary small" type="button" onClick={() => move(group, pos, -1)} disabled={pos === 0} title="Move earlier"><ArrowUp size={13}/></button>
              <button className="site-admin-btn secondary small" type="button" onClick={() => move(group, pos, 1)} disabled={pos === group.items.length - 1} title="Move later"><ArrowDown size={13}/></button>
              <button className="site-admin-btn secondary small" type="button" onClick={() => setItem(index, { hidden: !item.hidden })} title={item.hidden ? 'Show on the website' : 'Hide from the website'}>{item.hidden ? <Eye size={13}/> : <EyeOff size={13}/>}</button>
              <button className="site-admin-btn secondary small" type="button" onClick={() => remove(index)} title="Remove from the gallery"><Trash2 size={13}/></button>
            </div>
          </div>
          <ImageField label="Picture" value={item.image} wide={false} onChange={url => setItem(index, { image: url })}/>
          <label>Title<input value={item.title} onChange={e => setItem(index, { title: e.target.value })} placeholder="Name of the piece"/></label>
          <label>Collection<select value={names.includes(item.collection) ? item.collection : ''} onChange={e => setItem(index, { collection: e.target.value })}>
            <option value="">No collection</option>
            {names.map(name => <option key={name} value={name}>{name}</option>)}
          </select></label>
        </div>)}
      </div>
    </section>)}

    <div className="site-admin-actions gallery-admin-foot">
      <button className="site-admin-btn" type="button" onClick={save} disabled={busy}><Save size={15}/> {busy ? 'Saving…' : 'Save'}</button>
    </div>

    <div className="site-admin-card gallery-admin-text">
      <h2>Page text</h2>
      <label>Heading<input value={value.heading} onChange={e => set('heading', e.target.value)}/></label>
      <label>Intro<textarea rows="2" value={value.intro} onChange={e => set('intro', e.target.value)}/></label>
      <label>Closing line<textarea rows="2" value={value.ctaText} onChange={e => set('ctaText', e.target.value)}/></label>
      <div className="gallery-admin-row">
        <label>Button text<input value={value.ctaLabel} onChange={e => set('ctaLabel', e.target.value)}/></label>
        <label>Button link<input value={value.ctaUrl} onChange={e => set('ctaUrl', e.target.value)}/></label>
      </div>
    </div>
  </>;
}
