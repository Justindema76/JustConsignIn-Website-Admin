import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Library, Save, Upload } from 'lucide-react';
import { useAuth } from '../../auth/AdminAuthContext';
import MediaPickerModal from '../../features/social-automation/components/MediaPickerModal';
import SeoPanel from '../../features/seo/SeoPanel';
import { loadAdminGlobalSection, loadAdminMedia, saveAdminGlobalSection, uploadSiteImage } from '../../services/siteAdminService';
import { STUDIO_SETTINGS_SITE, STUDIO_SITE_URL, studioPage } from './studioPages';
import '../sunwings/sunwingsPages.css';
import '../../features/work-posts/workPosts.css';

// One Shopify Studio page: banner heading and text, banner pictures (decade pages) and SEO.
// Same layout and SEO card as the Sunwings Service Post editor. Everything is merged into the
// "global_shopify-studio" setting, so the other Studio settings (pricing, business details…) are kept.

const POSITIONS = [['', 'Centre (default)'], ['top', 'Top'], ['bottom', 'Bottom'], ['left', 'Left'], ['right', 'Right'], ['top left', 'Top left'], ['top right', 'Top right'], ['bottom left', 'Bottom left'], ['bottom right', 'Bottom right']];

export default function StudioPageEditor() {
  const { pageId } = useParams();
  const page = studioPage(pageId);
  const { accessToken } = useAuth();
  const [settings, setSettings] = useState(null);
  const [text, setText] = useState({ heading: '', lead: '', bannerPosition: '' });
  const [seo, setSeo] = useState({ title: '', description: '', image: '' });
  const [hero, setHero] = useState({ desktop: '', phone: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [media, setMedia] = useState([]);
  const [picking, setPicking] = useState(''); // 'desktop' | 'phone' | 'image'
  const [uploading, setUploading] = useState('');
  const fileRef = useRef(null);
  const uploadTarget = useRef('');

  useEffect(() => {
    if (!accessToken || !page) return;
    loadAdminGlobalSection(accessToken, 'shopify-studio', STUDIO_SETTINGS_SITE).then(result => {
      const value = result?.value || {};
      setSettings(value);
      setText({ heading: '', lead: '', bannerPosition: '', ...(value.pages?.[page.path] || {}) });
      setSeo({ title: '', description: '', image: '', ...(value.seo?.pages?.[page.path] || {}) });
      if (page.era) setHero({ desktop: '', phone: '', ...(value.heroImages?.[page.era] || {}) });
    }).catch(err => setError(err.message || 'Unable to load the page settings.'));
  }, [accessToken, page]);

  if (!page) return <Navigate to="/admin/studio-pages" replace />;

  const setPicture = (target, url) => {
    if (target === 'image') setSeo(current => ({ ...current, image: url }));
    else setHero(current => ({ ...current, [target]: url }));
  };

  async function openMedia(target) {
    setPicking(target);
    if (media.length) return;
    try {
      const items = await loadAdminMedia(accessToken);
      setMedia(items.filter(item => (item.mediaType || 'image') === 'image'));
    } catch (err) { setError(err.message || 'Unable to load media.'); }
  }

  function startUpload(target) {
    uploadTarget.current = target;
    fileRef.current?.click();
  }

  async function upload(event) {
    const file = event.target.files?.[0];
    const target = uploadTarget.current;
    event.target.value = '';
    if (!file || !target) return;
    setUploading(target); setError('');
    try {
      setPicture(target, await uploadSiteImage(accessToken, file));
      setMessage('Picture uploaded. Click Save to put it on the website.');
    } catch (err) { setError(err.message); } finally { setUploading(''); }
  }

  async function save(event) {
    event?.preventDefault();
    if (!settings) return;
    setBusy(true); setError(''); setMessage('');
    try {
      // Re-read first so a save here never undoes changes made on another Studio admin screen.
      const latest = (await loadAdminGlobalSection(accessToken, 'shopify-studio', STUDIO_SETTINGS_SITE))?.value || settings;
      const clean = obj => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, String(v || '').trim()]).filter(([, v]) => v));
      const next = {
        ...latest,
        pages: { ...(latest.pages || {}), [page.path]: clean(text) },
        seo: { ...(latest.seo || {}), pages: { ...(latest.seo?.pages || {}), [page.path]: clean(seo) } },
      };
      if (page.era) next.heroImages = { ...(latest.heroImages || {}), [page.era]: { ...(latest.heroImages?.[page.era] || {}), ...clean(hero) } };
      const result = await saveAdminGlobalSection(accessToken, 'shopify-studio', next, STUDIO_SETTINGS_SITE);
      setSettings(result?.value || next);
      setMessage(result?.rebuild?.triggered
        ? 'Saved. The banner changes are live now; Google’s title and description update after the site rebuilds (about 2 minutes).'
        : 'Saved. The banner changes are live now.');
    } catch (err) { setError(err.message || 'Unable to save.'); } finally { setBusy(false); }
  }

  const picture = (target, label, url, hint) => <div className="studio-page-picture">
    <label>{label}<input value={url} onChange={event => setPicture(target, event.target.value)} placeholder="Uses the built-in picture"/>{hint ? <small>{hint}</small> : null}</label>
    {url ? <div className="work-post-hero-image-preview" style={{ maxWidth: 420, margin: '6px 0 10px' }}><img src={url} alt=""/></div> : null}
    <div className="site-admin-actions">
      <button className="site-admin-btn secondary small" type="button" onClick={() => openMedia(target)}><Library size={13}/> Choose Media</button>
      <button className="site-admin-btn secondary small" type="button" onClick={() => startUpload(target)} disabled={uploading === target}><Upload size={13}/>{uploading === target ? 'Uploading…' : 'Upload'}</button>
    </div>
  </div>;

  const liveUrl = `${STUDIO_SITE_URL}${page.path}`;

  return <>
    {picking && <MediaPickerModal items={media} onClose={() => setPicking('')} onSelect={item => {
      if (item?.url) { setPicture(picking, item.url); setMessage('Picture selected. Click Save to put it on the website.'); }
      setPicking('');
    }}/>}
    <input ref={fileRef} hidden type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={upload}/>

    <div className="site-admin-page-head">
      <div>
        <p className="site-admin-eyebrow">Shopify Studio · Page</p>
        <h1>Edit {page.title}</h1>
        <p>Change this page’s banner and what Google shows. Leave a field blank to keep what the page shows now.</p>
      </div>
      <div className="site-admin-actions">
        <Link className="site-admin-btn secondary" to="/admin/studio-pages">← Pages</Link>
        <a className="site-admin-btn secondary" href={liveUrl} target="_blank" rel="noreferrer">View <ExternalLink size={13}/></a>
        <button className="site-admin-btn" type="button" onClick={save} disabled={busy || !settings}><Save size={15}/> {busy ? 'Saving…' : 'Save'}</button>
      </div>
    </div>

    {error && <div className="site-admin-alert error">{error}</div>}
    {message && <div className="site-admin-alert success"><CheckCircle2 size={16}/>{message}</div>}

    <form className="work-post-editor-grid" onSubmit={save}>
      <section className="work-post-editor-main">
        <div className="site-admin-card work-post-panel">
          <div className="work-post-panel-head"><div><span>1</span><div><h2>Page information</h2><p>{page.kind} · {page.source}</p></div></div></div>
          <div className="site-admin-form work-post-fields">
            <label className="wide">Page<input value={page.title} readOnly/></label>
            <label className="wide">Address<input value={liveUrl} readOnly/></label>
          </div>
        </div>

        <div className="site-admin-card work-post-panel">
          <div className="work-post-panel-head"><div><span>2</span><div><h2>Banner</h2><p>{page.era ? 'The banner at the top of this decade’s page.' : 'The heading and text at the top of this page.'}</p></div></div></div>
          <label>H1 / banner heading<textarea rows="2" value={text.heading} onChange={event => setText(current => ({ ...current, heading: event.target.value }))} placeholder={page.heading}/>
            <small>A new line here becomes a line break on the page.</small></label>
          <label>Banner text<textarea rows="4" value={text.lead} onChange={event => setText(current => ({ ...current, lead: event.target.value }))} placeholder={page.lead}/></label>
          {page.era && <>
            {picture('desktop', 'Banner picture · desktop', hero.desktop, 'The wide picture behind the banner on computers.')}
            {picture('phone', 'Banner picture · phone (3×4)', hero.phone, 'The picture shown in the banner on phones.')}
            <label>Desktop photo position<select value={text.bannerPosition || ''} onChange={event => setText(current => ({ ...current, bannerPosition: event.target.value }))}>
              {POSITIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select><small>Which part of the desktop picture stays in view.</small></label>
          </>}
        </div>
      </section>

      <aside className="work-post-editor-side">
        <div className="site-admin-card site-admin-side-card">
          <h2>Publishing</h2>
          <p>Live page. Saving updates the website.</p>
          <button className="site-admin-btn work-post-side-save" type="button" onClick={save} disabled={busy || !settings}><Save size={14}/> {busy ? 'Saving…' : 'Save'}</button>
        </div>
        <SeoPanel
          value={seo}
          onChange={(key, value) => setSeo(current => ({ ...current, [key]: value }))}
          url={`justindematteis.com${page.path}`}
          fallbackTitle={page.seoTitle}
          fallbackDescription={page.seoDescription}
          imagePlaceholder="Uses the default share picture"
        >
          <div className="site-admin-actions" style={{ marginBottom: 12 }}>
            <button className="site-admin-btn secondary small" type="button" onClick={() => openMedia('image')}><Library size={13}/> Choose Media</button>
            <button className="site-admin-btn secondary small" type="button" onClick={() => startUpload('image')} disabled={uploading === 'image'}><Upload size={13}/>{uploading === 'image' ? 'Uploading…' : 'Upload'}</button>
          </div>
        </SeoPanel>
      </aside>
    </form>
  </>;
}
