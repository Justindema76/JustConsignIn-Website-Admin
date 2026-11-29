import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Save } from 'lucide-react';
import { useAuth } from '../../auth/AdminAuthContext';
import SeoPanel from '../../features/seo/SeoPanel';
import ImageField from '../../features/media/ImageField';
import DemoColorsEditor from '../../features/shopify-studio/DemoColorsEditor';
import { loadAdminGlobalSection, saveAdminGlobalSection } from '../../services/siteAdminService';
import { STUDIO_SETTINGS_SITE, STUDIO_SITE_URL, studioPage } from './studioPages';
import '../sunwings/sunwingsPages.css';
import '../../features/work-posts/workPosts.css';
import '../../features/shopify-studio/pricingEditor.css';

// One Shopify Studio page, everything for it in one place (same layout as the Sunwings post editor):
//   Banner — heading, text, and (decade pages) the desktop + phone pictures and photo position
//   Demo store — (decade pages) this decade's demo store banner picture and colours
//   SEO — Google title, description and share picture
// Saved into "global_shopify-studio" (merged, so other Studio settings are kept).

const POSITIONS = [['', 'Centre (default)'], ['top', 'Top'], ['bottom', 'Bottom'], ['left', 'Left'], ['right', 'Right'], ['top left', 'Top left'], ['top right', 'Top right'], ['bottom left', 'Bottom left'], ['bottom right', 'Bottom right']];
const HERO_BUILT_IN = {
  '50s': { desktop: 'bag-50s.webp', phone: 'hero-phone-50s.webp' },
  '60s': { desktop: 'bag-60s-v1.webp', phone: 'hero-phone-60s.webp' },
  '70s': { desktop: 'bag-70s-v1.webp', phone: 'hero-phone-70s.webp' },
  '80s': { desktop: 'bag-80s-v1.webp', phone: 'hero-phone-80s.webp' },
  '80s-memphis': { desktop: 'bag-80s-memphis-v1.webp', phone: 'hero-phone-80s-memphis.webp' },
  '90s': { desktop: 'bag-90s-v1.webp', phone: 'hero-phone-90s.webp' },
  '2000s': { desktop: 'bag-2000s-v1.webp', phone: 'hero-phone-2000s.webp' },
  '2010s': { desktop: 'bag-2010s-v1.webp', phone: '' },
};
const builtIn = (era, kind) => (HERO_BUILT_IN[era]?.[kind] ? `${STUDIO_SITE_URL}/shopify-studio/img/${HERO_BUILT_IN[era][kind]}` : '');

export default function StudioPageEditor() {
  const { pageId } = useParams();
  const page = studioPage(pageId);
  const { accessToken } = useAuth();
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState({ heading: '', lead: '', bannerPosition: '' });
  const [seo, setSeo] = useState({ title: '', description: '', image: '' });
  const [hero, setHero] = useState({ desktop: '', phone: '' });
  const [demoBanner, setDemoBanner] = useState('');
  const [demoColors, setDemoColors] = useState({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!accessToken || !page) return;
    setLoaded(false);
    loadAdminGlobalSection(accessToken, 'shopify-studio', STUDIO_SETTINGS_SITE).then(result => {
      const value = result?.value || {};
      setText({ heading: '', lead: '', bannerPosition: '', ...(value.pages?.[page.path] || {}) });
      setSeo({ title: '', description: '', image: '', ...(value.seo?.pages?.[page.path] || {}) });
      if (page.era) {
        setHero({ desktop: '', phone: '', ...(value.heroImages?.[page.era] || {}) });
        setDemoBanner(value.demoImages?.hero?.[page.era] || '');
        setDemoColors(value.demoColors || {});
      }
      setLoaded(true);
    }).catch(err => setError(err.message || 'Unable to load the page settings.'));
  }, [accessToken, page]);

  if (!page) return <Navigate to="/admin/studio-pages" replace />;

  async function save(event) {
    event?.preventDefault();
    if (!loaded) return;
    setBusy(true); setError(''); setMessage('');
    try {
      // Re-read first so a save here never undoes changes made on another Studio admin screen.
      const latest = (await loadAdminGlobalSection(accessToken, 'shopify-studio', STUDIO_SETTINGS_SITE))?.value || {};
      const clean = obj => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, String(v || '').trim()]).filter(([, v]) => v));
      const next = {
        ...latest,
        pages: { ...(latest.pages || {}), [page.path]: clean(text) },
        seo: { ...(latest.seo || {}), pages: { ...(latest.seo?.pages || {}), [page.path]: clean(seo) } },
      };
      if (page.era) {
        next.heroImages = { ...(latest.heroImages || {}), [page.era]: { desktop: hero.desktop.trim(), phone: hero.phone.trim() } };
        next.demoImages = { ...(latest.demoImages || {}), hero: { ...(latest.demoImages?.hero || {}), [page.era]: demoBanner.trim() } };
        const colors = { ...(latest.demoColors || {}) };
        if (demoColors[page.era]) colors[page.era] = demoColors[page.era]; else delete colors[page.era];
        next.demoColors = colors;
      }
      const result = await saveAdminGlobalSection(accessToken, 'shopify-studio', next, STUDIO_SETTINGS_SITE);
      setMessage(result?.rebuild?.triggered
        ? 'Saved. Pictures and banner text are live now (refresh the page); Google’s title and description update in about 2 minutes.'
        : 'Saved. Pictures and banner text are live now (refresh the page).');
    } catch (err) { setError(err.message || 'Unable to save.'); } finally { setBusy(false); }
  }

  const liveUrl = `${STUDIO_SITE_URL}${page.path}`;
  const demoUrl = page.era ? `${STUDIO_SITE_URL}/shopify-studio/store.html?theme=${page.era}` : '';

  return <>
    <div className="site-admin-page-head">
      <div>
        <p className="site-admin-eyebrow">Shopify Studio · Page</p>
        <h1>Edit {page.title}</h1>
        <p>Everything for this page in one place. Leave a field blank to keep what the page shows now.</p>
      </div>
      <div className="site-admin-actions">
        <Link className="site-admin-btn secondary" to="/admin/studio-pages">← Pages</Link>
        <a className="site-admin-btn secondary" href={liveUrl} target="_blank" rel="noreferrer">View page <ExternalLink size={13}/></a>
        {demoUrl && <a className="site-admin-btn secondary" href={demoUrl} target="_blank" rel="noreferrer">View demo store <ExternalLink size={13}/></a>}
        <button className="site-admin-btn" type="button" onClick={save} disabled={busy || !loaded}><Save size={15}/> {busy ? 'Saving…' : 'Save'}</button>
      </div>
    </div>

    {error && <div className="site-admin-alert error">{error}</div>}
    {message && <div className="site-admin-alert success"><CheckCircle2 size={16}/>{message}</div>}

    <form className="work-post-editor-grid" onSubmit={save}>
      <section className="work-post-editor-main">
        <div className="site-admin-card work-post-panel">
          <div className="work-post-panel-head"><div><span>1</span><div><h2>Page banner</h2><p>{page.era ? `The banner at the top of ${liveUrl.replace('https://www.', '')}.` : 'The heading and text at the top of this page.'}</p></div></div></div>
          <label>H1 / banner heading<textarea rows="2" value={text.heading} onChange={event => setText(current => ({ ...current, heading: event.target.value }))} placeholder={page.heading}/>
            <small>A new line here becomes a line break on the page.</small></label>
          <label>Banner text<textarea rows="4" value={text.lead} onChange={event => setText(current => ({ ...current, lead: event.target.value }))} placeholder={page.lead}/></label>
          {page.era && <>
            <ImageField label="Banner picture · computer" hint="The big picture behind the banner on computers." value={hero.desktop} builtIn={builtIn(page.era, 'desktop')} onChange={url => setHero(current => ({ ...current, desktop: url }))}/>
            <label>Computer picture position<select value={text.bannerPosition || ''} onChange={event => setText(current => ({ ...current, bannerPosition: event.target.value }))}>
              {POSITIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select><small>Which part of the picture stays in view.</small></label>
            <ImageField label="Banner picture · phone (3×4)" hint="The picture shown in the banner on phones." value={hero.phone} builtIn={builtIn(page.era, 'phone')} wide={false} onChange={url => setHero(current => ({ ...current, phone: url }))}/>
          </>}
        </div>

        {page.era && <div className="site-admin-card work-post-panel">
          <div className="work-post-panel-head"><div><span>2</span><div><h2>Demo store · {page.title.replace(' design', '')}</h2><p>The clickable demo store in this decade’s look (the “Demo store” button on the page). Not the page banner above.</p></div></div></div>
          <ImageField label="Demo store banner picture" hint="The big picture at the top of the demo store." value={demoBanner} onChange={setDemoBanner}/>
          <h3 style={{ margin: '18px 0 6px' }}>Demo store colours</h3>
          <DemoColorsEditor era={page.era} value={demoColors} onChange={setDemoColors}/>
        </div>}
      </section>

      <aside className="work-post-editor-side">
        <div className="site-admin-card site-admin-side-card">
          <h2>Publishing</h2>
          <p>Live page. Saving updates the website.</p>
          <button className="site-admin-btn work-post-side-save" type="button" onClick={save} disabled={busy || !loaded}><Save size={14}/> {busy ? 'Saving…' : 'Save'}</button>
        </div>
        <SeoPanel
          value={seo}
          onChange={(key, value) => setSeo(current => ({ ...current, [key]: value }))}
          url={`justindematteis.com${page.path}`}
          fallbackTitle={page.seoTitle}
          fallbackDescription={page.seoDescription}
          imagePlaceholder="Uses the default share picture"
        >
          <ImageField label="Pick the share picture" value={seo.image} wide={false} onChange={url => setSeo(current => ({ ...current, image: url }))}/>
        </SeoPanel>
      </aside>
    </form>
  </>;
}
