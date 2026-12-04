import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Save } from 'lucide-react';
import { useAuth } from '../../auth/AdminAuthContext';
import { loadAdminGlobalSection, saveAdminGlobalSection } from '../../services/siteAdminService';
import './galleryAdmin.css';

// Shopify Studio → Art Store (/shopify-studio/art-store): the demo e-com store built from the Gallery art.
// Every gallery piece that isn't hidden is a print (manage pictures in Gallery). Here: on/off and the
// price for each Wheels Auto size. Saved inside site_settings "global_gallery" (printShop), live on save.
const SITE = 'justindematteis';
const STORE_URL = 'https://www.justindematteis.com/shopify-studio/art-store';
// Wheels Auto "Custom Printed Posters or Panels": the material goes with the size.
// Wheels' price: 49.95, 59.95, 119.95, 189.95. Selling prices are placeholders until set here.
const SIZES = [
  { size: '22 × 28 in', material: 'Art Print (Artists Paper)', price: 129, wheels: 49.95 },
  { size: '24 × 36 in', material: 'Art Print (Artists Paper)', price: 159, wheels: 59.95 },
  { size: '32 × 48 in', material: 'Panel (1/4" Bubble X)', price: 299, wheels: 119.95 },
  { size: '48 × 96 in', material: 'Panel (1/4" Bubble X)', price: 479, wheels: 189.95 },
];

export default function ArtStoreAdmin() {
  const { accessToken } = useAuth();
  const [saved, setSaved] = useState(null);
  const [on, setOn] = useState(false);
  const [sizes, setSizes] = useState(SIZES);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!accessToken) return;
    loadAdminGlobalSection(accessToken, 'gallery', SITE).then(result => {
      const value = result?.value || {};
      const shop = value.printShop || {};
      const old = Array.isArray(shop.sizes) ? shop.sizes : [];
      setSaved(value);
      setOn(!!shop.on);
      setSizes(SIZES.map(row => ({ ...row, price: Number(old.find(r => r?.size === row.size)?.price) || row.price })));
    }).catch(err => setError(err.message || 'Unable to load the art store settings.'));
  }, [accessToken]);

  if (!saved) return <div className="site-admin-card">{error || 'Loading the art store…'}</div>;

  const toggle = () => {
    if (!on && !window.confirm('Turn on the art store? It stops showing as a demo store once you save. Only do this once the copyright and printing are sorted.')) return;
    setOn(!on);
  };

  async function save() {
    setBusy(true); setError(''); setMessage('');
    try {
      // Keep everything the Gallery page saved; only the art store part changes.
      const printShop = { ...(saved.printShop || {}), on, sizes: sizes.map(({ size, material, price }) => ({ size, material, price: Number(price) || 0 })) };
      const value = { ...saved, printShop };
      await saveAdminGlobalSection(accessToken, 'gallery', value, SITE);
      setSaved(value);
      setMessage(`Saved. The art store is ${on ? 'on' : 'off (demo store)'} and the prices are live (refresh the store).`);
    } catch (err) { setError(err.message || 'Unable to save.'); } finally { setBusy(false); }
  }

  return <>
    <div className="site-admin-page-head">
      <div>
        <p className="site-admin-eyebrow">Shopify Studio · Art Store</p>
        <h1>Art store</h1>
        <p>The demo e-com store built from your Gallery art. Every gallery piece that isn’t hidden is for sale here. Add, swap or hide pieces in Gallery.</p>
      </div>
      <div className="site-admin-actions">
        <a className="site-admin-btn secondary" href={STORE_URL} target="_blank" rel="noreferrer">View store <ExternalLink size={13}/></a>
        <button className="site-admin-btn" type="button" onClick={save} disabled={busy}><Save size={15}/> {busy ? 'Saving…' : 'Save'}</button>
      </div>
    </div>

    {error && <div className="site-admin-alert error">{error}</div>}
    {message && <div className="site-admin-alert success"><CheckCircle2 size={16}/>{message}</div>}

    <div className={`site-admin-card gallery-admin-text gallery-admin-prints${on ? ' is-on' : ''}`}>
      <div className="gallery-admin-group-head">
        <h2>Store status <small>{on ? 'On: for sale' : 'Off: shows as a demo store'}</small></h2>
        <button className={`site-admin-btn${on ? ' secondary' : ''}`} type="button" onClick={toggle}>{on ? 'Turn store off' : 'Turn store on'}</button>
      </div>
      <p className="gallery-admin-hint">Printed by Wheels Auto (Custom Printed Posters or Panels). Changes go live when you save.</p>
    </div>

    <div className="site-admin-card gallery-admin-text">
      <h2>Sizes &amp; prices</h2>
      <table className="gallery-admin-sizes">
        <thead><tr><th>Size</th><th>Material</th><th>Wheels cost</th><th>Your price $</th></tr></thead>
        <tbody>{sizes.map((row, i) => <tr key={row.size}>
          <td>{row.size}</td>
          <td>{row.material}</td>
          <td>${row.wheels.toFixed(2)}</td>
          <td><input type="number" min="0" value={row.price} onChange={e => setSizes(list => list.map((r, j) => (j === i ? { ...r, price: e.target.value } : r)))} aria-label={`Price, ${row.size}`}/></td>
        </tr>)}</tbody>
      </table>
    </div>
  </>;
}
