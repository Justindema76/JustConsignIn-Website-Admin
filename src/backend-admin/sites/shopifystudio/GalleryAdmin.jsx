import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, ExternalLink, Eye, EyeOff, Plus, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../../auth/AdminAuthContext';
import ImageField from '../../features/media/ImageField';
import { loadAdminGlobalSection, saveAdminGlobalSection } from '../../services/siteAdminService';
import './galleryAdmin.css';

// Shopify Studio → Gallery (/shopify-studio/gallery): the art pieces (picture, title, note), their order,
// and the page heading and closing line. Saved in site_settings "global_gallery" and live on save.
const SITE = 'justindematteis'; // Studio settings live on the justindematteis.com website
const SITE_URL = 'https://www.justindematteis.com';
const art = (file, title) => ({ image: `${SITE_URL}/shopify-studio/gallery/${file}.webp`, title, caption: '' });
const DEFAULTS = {
  heading: 'Gallery',
  intro: 'Pop art by Justin. Click any piece to see it full size.',
  ctaText: 'Art by Justin. Want a store that sells your art? That’s what Shopify Studio builds.',
  ctaLabel: 'See what Shopify Studio builds',
  ctaUrl: '/shopify-studio',
  items: [
    art('art-51', 'Happy Hour Wink'), art('art-57', 'Kiss Me Diner'), art('art-53', 'Jukebox Diner'),
    art('art-56', 'I Will Love You Forever'), art('art-52', 'Happy Hour'), art('art-54', 'Bam!'),
    art('art-58', 'Kiss Me'), art('art-55', 'Pop! Boom!'), art('art-45', 'Pow Bam Wow'),
    art('art-48', 'Pin-Up Pop'), art('art-50', 'Pink Glow'),
  ],
};
const absolute = url => (url && url.startsWith('/') ? SITE_URL + url : url || '');

export default function GalleryAdmin() {
  const { accessToken } = useAuth();
  const [value, setValue] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!accessToken) return;
    loadAdminGlobalSection(accessToken, 'gallery', SITE).then(result => {
      const saved = result?.value || {};
      const items = Array.isArray(saved.items) ? saved.items : DEFAULTS.items;
      setValue({ ...DEFAULTS, ...saved, items: items.map(item => ({ caption: '', ...item, image: absolute(item.image) })) });
    }).catch(err => setError(err.message || 'Unable to load the gallery.'));
  }, [accessToken]);

  if (!value) return <div className="site-admin-card">{error || 'Loading the gallery…'}</div>;

  const set = (key, next) => setValue(current => ({ ...current, [key]: next }));
  const setItem = (index, patch) => set('items', value.items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  const move = (index, by) => {
    const to = index + by;
    if (to < 0 || to >= value.items.length) return;
    const items = [...value.items];
    [items[index], items[to]] = [items[to], items[index]];
    set('items', items);
  };
  const remove = index => { if (window.confirm(`Remove “${value.items[index].title || 'this piece'}” from the gallery?`)) set('items', value.items.filter((_, i) => i !== index)); };
  const add = () => set('items', [{ image: '', title: '', caption: '' }, ...value.items]);

  async function save() {
    setBusy(true); setError(''); setMessage('');
    try {
      const items = value.items.filter(item => item.image.trim()).map(item => ({
        image: item.image.trim(), title: (item.title || '').trim(), caption: (item.caption || '').trim(), ...(item.hidden ? { hidden: true } : {}),
      }));
      await saveAdminGlobalSection(accessToken, 'gallery', { ...value, items }, SITE);
      setValue(current => ({ ...current, items }));
      setMessage(`Saved. ${items.filter(item => !item.hidden).length} pieces are live on the Shopify Studio gallery (refresh the page).`);
    } catch (err) { setError(err.message || 'Unable to save.'); } finally { setBusy(false); }
  }

  const shown = value.items.filter(item => !item.hidden && item.image).length;

  return <>
    <div className="site-admin-page-head">
      <div>
        <p className="site-admin-eyebrow">Shopify Studio · Gallery</p>
        <h1>Art gallery</h1>
        <p>{shown} pieces showing, all at the same size. Swap a picture with Choose from Media or Upload new, add more with Add a piece, and use the arrows to set the order. Display only: no buy or print buttons.</p>
      </div>
      <div className="site-admin-actions">
        <a className="site-admin-btn secondary" href={`${SITE_URL}/shopify-studio/gallery`} target="_blank" rel="noreferrer">View gallery <ExternalLink size={13}/></a>
        <button className="site-admin-btn secondary" type="button" onClick={add}><Plus size={15}/> Add a piece</button>
        <button className="site-admin-btn" type="button" onClick={save} disabled={busy}><Save size={15}/> {busy ? 'Saving…' : 'Save'}</button>
      </div>
    </div>

    {error && <div className="site-admin-alert error">{error}</div>}
    {message && <div className="site-admin-alert success"><CheckCircle2 size={16}/>{message}</div>}

    <div className="site-admin-card gallery-admin-text">
      <h2>Page text</h2>
      <div className="gallery-admin-row">
        <label>Heading<input value={value.heading} onChange={e => set('heading', e.target.value)}/></label>
      </div>
      <label>Intro<textarea rows="2" value={value.intro} onChange={e => set('intro', e.target.value)}/></label>
      <label>Closing line<textarea rows="2" value={value.ctaText} onChange={e => set('ctaText', e.target.value)}/></label>
      <div className="gallery-admin-row">
        <label>Button text<input value={value.ctaLabel} onChange={e => set('ctaLabel', e.target.value)}/></label>
        <label>Button link<input value={value.ctaUrl} onChange={e => set('ctaUrl', e.target.value)}/></label>
      </div>
    </div>

    <div className="gallery-admin-grid">
      {value.items.map((item, index) => <div className={`site-admin-card gallery-admin-item${item.hidden ? ' is-hidden' : ''}`} key={index}>
        <div className="gallery-admin-item-head">
          <b>#{index + 1}{item.hidden ? ' · hidden' : ''}</b>
          <div className="site-admin-actions">
            <button className="site-admin-btn secondary small" type="button" onClick={() => move(index, -1)} disabled={index === 0} title="Move earlier"><ArrowUp size={13}/></button>
            <button className="site-admin-btn secondary small" type="button" onClick={() => move(index, 1)} disabled={index === value.items.length - 1} title="Move later"><ArrowDown size={13}/></button>
            <button className="site-admin-btn secondary small" type="button" onClick={() => setItem(index, { hidden: !item.hidden })} title={item.hidden ? 'Show on the website' : 'Hide from the website'}>{item.hidden ? <Eye size={13}/> : <EyeOff size={13}/>}</button>
            <button className="site-admin-btn secondary small" type="button" onClick={() => remove(index)} title="Remove"><Trash2 size={13}/></button>
          </div>
        </div>
        <ImageField label="Picture" value={item.image} wide={false} onChange={url => setItem(index, { image: url })}/>
        <label>Title<input value={item.title} onChange={e => setItem(index, { title: e.target.value })} placeholder="Name of the piece"/></label>
      </div>)}
    </div>
  </>;
}
