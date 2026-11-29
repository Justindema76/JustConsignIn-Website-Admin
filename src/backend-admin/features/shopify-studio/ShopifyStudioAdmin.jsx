import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Save } from 'lucide-react';
import { useAuth } from '../../auth/AdminAuthContext';
import { loadAdminGlobalSection, saveAdminGlobalSection } from '../../services/siteAdminService';
import '../settings/settings.css';
import PricingEditor from './PricingEditor';
import BusinessSeoEditor from './BusinessSeoEditor';
import './pricingEditor.css';

// Settings for justindematteis.com/shopify-studio (the era-themed Shopify landing page and the
// Jill & The Beanstalk case study). Saved as site_settings key "global_shopify-studio"; the site
// falls back to these defaults until something is saved. Free store review requests from the
// page land in Service Requests as "Shopify / Ecommerce".

const SITE = 'https://www.justindematteis.com';
// The Studio pages are part of justindematteis.com, so their settings are stored on that website.
const STORE_SITE = 'justindematteis';

const ERAS = [
  ['50s', '1950s'],
  ['60s', '1960s'],
  ['70s', '1970s'],
  ['80s', '1980s Neon'],
  ['80s-memphis', '1980s Memphis'],
  ['90s', '1990s'],
  ['2000s', '2000s / Y2K'],
  ['2010s', '2010s'],
];

const DEFAULTS = {
  defaultEra: '50s',
  enabledEras: ERAS.map(([key]) => key),
  showEraSwitcher: true,
  switcherLabel: 'Try another decade',
  spotsLeft: '',
  priceTuneUp: '',
  priceRedesign: '',
  priceCustomApp: '',
  heroImages: {},
  demoImages: { hero: {}, products: {} },
  demoText: {},
  demoDepts: [],
  demoProducts: [],
};

// Demo store (justindematteis.com/shopify-studio/demo-store): wording, departments and products.
// Blank = the built-in Starlite Home & Gift text/picture.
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
const builtIn = (era, kind) => (HERO_BUILT_IN[era]?.[kind] ? `${SITE}/shopify-studio/img/${HERO_BUILT_IN[era][kind]}` : '');

const TABS = [['decades', 'Decades'], ['pricing', 'Pricing'], ['business', 'Business, emails & footer']];

export default function ShopifyStudioAdmin() {
  const { accessToken } = useAuth();
  const [values, setValues] = useState(DEFAULTS);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).get('tab') || 'decades');

  useEffect(() => {
    if (!accessToken) return;
    loadAdminGlobalSection(accessToken, 'shopify-studio', STORE_SITE)
      .then(({ value }) => setValues({ ...DEFAULTS, ...(value || {}) }))
      .catch(err => setError(err.message))
      .finally(() => setBusy(false));
  }, [accessToken]);

  const set = (key, value) => setValues(current => ({ ...current, [key]: value }));
  const toggleEra = key => setValues(current => {
    const enabled = new Set(current.enabledEras || []);
    if (enabled.has(key)) enabled.delete(key); else enabled.add(key);
    return { ...current, enabledEras: ERAS.map(([k]) => k).filter(k => enabled.has(k)) };
  });

  async function save(event) {
    event.preventDefault();
    setError(''); setMessage('');
    if (!values.enabledEras?.length) { setError('Turn on at least one era.'); return; }
    if (!values.enabledEras.includes(values.defaultEra)) { setError('The default era has to be one of the eras that are turned on.'); return; }
    setBusy(true);
    try {
      // Page banners, pictures and SEO are edited in Pages; keep whatever is saved there now.
      const latest = (await loadAdminGlobalSection(accessToken, 'shopify-studio', STORE_SITE))?.value || {};
      await saveAdminGlobalSection(accessToken, 'shopify-studio', {
        ...values,
        pages: latest.pages || values.pages,
        seo: { ...(values.seo || {}), pages: latest.seo?.pages || values.seo?.pages || {} },
        heroImages: latest.heroImages || values.heroImages,
        demoImages: { ...(values.demoImages || {}), hero: latest.demoImages?.hero || values.demoImages?.hero || {} },
        demoColors: latest.demoColors || values.demoColors,
      }, STORE_SITE);
      setMessage('Saved. The website picks this up on the next page load.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={save}>
    <div className="site-admin-page-head">
      <div>
        <p className="site-admin-eyebrow">Website</p>
        <h1>Pricing, Designs &amp; Business</h1>
        <p>Studio-wide settings. Each page’s banner, pictures, demo store look and SEO are in <Link to="/admin/studio-pages">Pages</Link>. Requests arrive in <Link to="/admin/service-requests">Free Reviews &amp; Quotes</Link>.</p>
      </div>
      <button className="site-admin-btn" type="submit" disabled={busy}><Save size={15} /> {busy ? 'Saving…' : 'Save'}</button>
    </div>
    {error && <div className="site-admin-alert error">{error}</div>}
    {message && <div className="site-admin-alert success"><CheckCircle2 size={16} />{message}</div>}

    <div className="studio-tabs" role="tablist">
      {TABS.map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={tab === key} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>{label}</button>)}
    </div>

    <div className="email-settings-layout">
      <div className="site-admin-card email-settings-form">
        {tab === 'decades' && <>
        <div className="email-settings-section-head compact"><div><h2>Eras</h2><p>Which decades visitors can see, and which one opens at justindematteis.com/shopify-studio.</p></div></div>
        <div className="email-settings-fields">
          <label className="wide">Default era
            <select value={values.defaultEra} onChange={e => set('defaultEra', e.target.value)}>
              {ERAS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          {ERAS.map(([key, label]) => <label key={key} className="email-settings-checkbox-field">
            <span className="email-settings-checkbox-row">
              <input type="checkbox" checked={(values.enabledEras || []).includes(key)} onChange={() => toggleEra(key)} /> {label}
            </span>
          </label>)}
          <label className="wide email-settings-checkbox-field">
            <span className="email-settings-checkbox-row">
              <input type="checkbox" checked={!!values.showEraSwitcher} onChange={e => set('showEraSwitcher', e.target.checked)} /> Show the “try another decade” button on the page
            </span>
          </label>
          <label className="wide">Button text
            <input value={values.switcherLabel || ''} placeholder="Try another decade" onChange={e => set('switcherLabel', e.target.value)} />
          </label>
        </div>

        <div className="email-settings-divider" />
        <div className="email-settings-section-head compact"><div><h2>Each decade’s page</h2><p>Open a decade for its banner pictures and text, its demo store banner and colours, and its SEO.</p></div></div>
        <div className="studio-decade-cards">
          {ERAS.map(([era, label]) => <Link key={era} to={`/admin/studio-pages/${era}`} className="studio-decade-card">
            <img src={values.heroImages?.[era]?.desktop || builtIn(era, 'desktop')} alt=""/>
            <span><b>{label}</b><small>{(values.enabledEras || []).includes(era) ? 'Shown on the site' : 'Hidden'} · Edit page →</small></span>
          </Link>)}
        </div>
        </>}

        {tab === 'business' && <BusinessSeoEditor values={values} set={set} eras={ERAS} site={SITE} />}

        {tab === 'pricing' && <>
        <div className="email-settings-section-head compact"><div><h2>Pricing</h2><p>Every service, package, price, table and condition on the pricing page.</p></div></div>
        <PricingEditor value={values.pricing} onChange={next => set('pricing', next)} />
        <div className="email-settings-fields" style={{ marginTop: 14 }}>
          <label>Spots left this month<input value={values.spotsLeft || ''} placeholder="blank = hide" onChange={e => set('spotsLeft', e.target.value)} /></label>
        </div>

        </>}

      </div>

      <aside className="email-settings-side">
        <div className="site-admin-card email-settings-status-card">
          <h3>Preview each era</h3>
          <p>Opens the live page in a new tab.</p>
          <div className="email-settings-status-list">
            {ERAS.map(([key, label]) => <span key={key}>
              <a href={`${SITE}/shopify-studio/${key}`} target="_blank" rel="noreferrer">{label} page <ExternalLink size={12} /></a>
              {' · '}
              <a href={`${SITE}/shopify-studio/jill-and-the-beanstalk/${key}`} target="_blank" rel="noreferrer">case study <ExternalLink size={12} /></a>
            </span>)}
          </div>
        </div>
      </aside>
    </div>
  </form>;
}
