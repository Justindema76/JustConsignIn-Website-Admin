import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { useAuth } from '../../auth/AdminAuthContext';
import { adminFetch, parseJsonResponse } from '../../services/apiClient';
import { Bars, Kpi, TrafficChart } from '../../features/analytics/SunwingsAnalytics';
import '../../features/analytics/analytics.css';

// Jill and the Beanstalk — the client store, seen from the Shopify Studio admin:
// which of the redesign's features people use (feature clicks from the theme), whether those people
// buy more, sales from the site, visits sent from justindematteis.com, and the Shopify weekly trend.

const PERIODS = [[7, '7 days'], [30, '30 days'], [90, '90 days'], [365, '12 months']];
const SHOP = 'https://jillandthebeanstalk.ca/';
const SHOPIFY_REPORTS = 'https://admin.shopify.com/store/jill-and-the-beanstalk/analytics/reports';
const GREEN = '#22a05a';
const AMBER = '#f59e0b';
const number = value => Math.round(Number(value || 0)).toLocaleString('en-CA');
const money = value => `$${Math.round(Number(value || 0)).toLocaleString('en-CA')}`;
const percent = value => `${(Number(value || 0) * 100).toFixed(1)}%`;

// Feature names as the theme sends them → what Justin calls them.
const FEATURE_NAMES = {
  shop_by_age: 'Shop by age circles', department_shelves: 'Department shelves', shelf_cards: 'Shop the shelves cards',
  brand_logos: 'Brand logos', jills_picks_rows: "Jill's picks rows", toy_grid: 'Toy grid', perks_bar: 'Store perks bar',
  why_shop_cards: '"Why shop with us" cards', welcome_banner: 'Seasonal welcome banner', photo_cards: 'Photo cards',
  steps: 'How-it-works steps', gazette: 'The Gazette (blog)', visit_map: 'Visit us map', visit_us: 'Visit us',
  newsletter: 'Newsletter', newsletter_signup: 'Newsletter sign-ups', faq: 'FAQ', cart_notes: 'Cart notes (rules)',
  product_tabs: 'Product tabs', jills_pick_note: "Jill's pick note", deal_label: 'Sale badge', product_perks: 'Product perks',
  product_brand_link: 'Brand link on product', more_like_this: 'More like this', product_info_folds: 'Shipping & pickup info',
  product_photos: 'Product photos', department_banner: 'Department banner', department_page: 'Department page',
  collection_page: 'Collection page', open_today: '"Open today" link', header_note: 'Header note', mega_menu: 'Mega menu "Shop all"',
  back_to_top: 'Back-to-top arrow', search: 'Search', studio_credit: 'Your "Website by" link', footer: 'Footer links',
};
const featureName = key => FEATURE_NAMES[key] || key.replace(/_/g, ' ');

function WeeklyOrders({ weeks }) {
  const daily = (weeks || []).map(w => ({ date: w.week, visitors: w.orders, sales: w.sales }));
  return <TrafficChart daily={daily} barKey="sales" barLabel="in sales" lineLabel="orders" barFormat={money} showPageViews={false} lineColor={GREEN} barColor={AMBER}/>;
}

export default function JillAnalytics() {
  const { accessToken } = useAuth();
  const [data, setData] = useState(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    try {
      setData(await adminFetch(`/api/admin/jill-analytics?days=${days}`, {}, accessToken).then(r => parseJsonResponse(r, 'Unable to load Jill’s analytics.')));
    } catch (error) {
      setData({ connected: false, reason: error.message });
    }
    setLoading(false);
  }, [accessToken, days]);
  useEffect(() => { refresh(); }, [refresh]);

  const connected = Boolean(data?.connected);
  const cur = data?.current || {};
  const prev = connected ? data.previous || {} : {};
  const ga4 = value => loading ? '—' : connected ? value : '—';
  const waiting = 'Shows once the tracker is live on Jill’s site.';
  const base = data?.baseline;
  const lw = base?.lastWeek;
  const used = data?.featureUsers?.used || {};
  const notUsed = data?.featureUsers?.notUsed || {};
  const lift = notUsed.conversion ? used.conversion / notUsed.conversion : 0;

  return <div className="an">
    <div className="an-head">
      <div>
        <h1>Jill and the Beanstalk</h1>
        <p>Client store · which new features people use, whether they buy more, and visits you send her</p>
        {!loading && <div className={`an-status ${connected ? '' : 'off'}`}>{connected ? 'Live from Jill’s site' : 'Feature tracking not connected yet'}</div>}
      </div>
      <div className="an-tools">
        <div className="an-periods" role="tablist" aria-label="Period">
          {PERIODS.map(([value, label]) => <button key={value} type="button" className={days === value ? 'on' : ''} onClick={() => setDays(value)}>{label}</button>)}
        </div>
        <button className="site-admin-btn secondary" type="button" onClick={refresh} disabled={loading}><RefreshCw size={15}/> {loading ? 'Loading…' : 'Refresh'}</button>
        <a className="site-admin-btn secondary" href={SHOPIFY_REPORTS} target="_blank" rel="noreferrer"><ExternalLink size={15}/> Shopify reports</a>
        <a className="site-admin-btn secondary" href={SHOP} target="_blank" rel="noreferrer"><ExternalLink size={15}/> Jill’s site</a>
      </div>
    </div>

    {!loading && data && !connected && <div className="site-admin-note" style={{ marginBottom: 14 }}>
      Feature numbers appear once the tracker is live on Jill’s site{data.missing?.length ? ` (missing setting: ${data.missing.join(', ')})` : data.reason ? ` (${data.reason})` : ''}. The Shopify numbers below are already in.
    </div>}

    {lw && <section className="an-card" style={{ marginBottom: 16 }}>
      <h2>Last week on Shopify</h2>
      <p className="an-sub">Nov 22–28, Online Store · compared with the week before and the same week last year (both include Black Friday’s week)</p>
      <div className="an-kpis">
        <Kpi lead label="Online orders" value={number(lw.onlineOrders.now)} now={lw.onlineOrders.now} before={lw.onlineOrders.before} note={`${number(lw.onlineOrders.lastYear)} same week last year`}/>
        <Kpi label="Online sales" value={money(lw.onlineSales.now)} now={lw.onlineSales.now} before={lw.onlineSales.before} note={`${money(lw.onlineSales.lastYear)} last year`}/>
        <Kpi label="Conversion" value={percent(lw.conversion.now)} now={lw.conversion.now} before={lw.conversion.before} note="visits that bought"/>
        <Kpi label="Added to cart" value={number(lw.addedToCart.now)} now={lw.addedToCart.now} before={lw.addedToCart.before} note="visits"/>
      </div>
    </section>}

    <div className="an-kpis">
      <Kpi label="Visitors" value={ga4(number(cur.visitors))} now={cur.visitors} before={prev.visitors} note={connected ? `${number(cur.sessions)} visits` : ''}/>
      <Kpi lead label="Used a new feature" value={ga4(number(cur.featureUsers))} now={cur.featureUsers} before={prev.featureUsers} note={connected && cur.visitors ? `${percent(cur.featureUsers / cur.visitors)} of visitors` : ''}/>
      <Kpi label="Feature clicks" value={ga4(number(cur.featureClicks))} now={cur.featureClicks} before={prev.featureClicks} note="taps on the new features"/>
      <Kpi label="Added to cart" value={ga4(number(cur.addToCart))} now={cur.addToCart} before={prev.addToCart} note="times"/>
      <Kpi label="Orders" value={ga4(number(cur.purchases))} now={cur.purchases} before={prev.purchases} note="online"/>
      <Kpi label="Sent from your site" value={ga4(number(data?.fromStudio?.sessions))} note="visits from justindematteis.com"/>
    </div>

    <div className="an-grid-2">
      <section className="an-card">
        <h2>Which new features people use</h2>
        <p className="an-sub">Clicks on each feature · people who used it</p>
        <Bars items={data?.features} label={item => `${featureName(item.feature)} · ${number(item.users)} people`} value={item => item.clicks} empty={connected ? (data.featureNote ? `Feature reports are still setting up (${data.featureNote}).` : 'No feature clicks yet.') : waiting}/>
      </section>
      <section className="an-card">
        <h2>Do feature users buy more?</h2>
        <p className="an-sub">Visitors who used a new feature vs visitors who didn’t</p>
        {!connected || !(used.visitors || notUsed.visitors) ? <p className="an-empty">{connected ? 'Needs a few days of visits.' : waiting}</p> :
          <table className="an-table"><thead><tr><th></th><th>Visitors</th><th>Orders</th><th>Bought</th><th>Sales</th></tr></thead><tbody>
            <tr><td><b>Used a feature</b></td><td>{number(used.visitors)}</td><td>{number(used.orders)}</td><td><b>{percent(used.conversion)}</b></td><td>{money(used.revenue)}</td></tr>
            <tr><td>Didn’t</td><td>{number(notUsed.visitors)}</td><td>{number(notUsed.orders)}</td><td>{percent(notUsed.conversion)}</td><td>{money(notUsed.revenue)}</td></tr>
          </tbody></table>}
        {connected && lift > 0 && <p className="an-sub" style={{ marginTop: 10 }}>Feature users are <b>{lift.toFixed(1)}×</b> as likely to buy.</p>}
      </section>
    </div>

    <section className="an-card an-chart-card">
      <h2>Online orders per week (Shopify)</h2>
      <div className="an-legend"><span><i style={{ background: GREEN }}/>Orders</span><span><i style={{ background: AMBER }}/>Sales</span></div>
      {base ? <WeeklyOrders weeks={base.weeks}/> : <p className="an-empty">Loading…</p>}
      {base && <p className="an-sub">{base.source}, snapshot {base.takenAt}. The last week is partial.</p>}
    </section>

    <div className="an-grid-2">
      <section className="an-card">
        <h2>Most-clicked features in detail</h2>
        <p className="an-sub">Which button or link inside each feature</p>
        <Bars items={data?.topClicks} label={item => `${featureName(item.feature)}: ${item.detail || '—'}`} value={item => item.clicks} empty={connected ? 'No feature clicks yet.' : waiting}/>
      </section>
      <section className="an-card">
        <h2>Where Jill’s visitors come from</h2>
        <p className="an-sub">Source / medium</p>
        <Bars items={data?.sources} label={item => item.name} value={item => item.sessions} empty={connected ? 'No visits yet.' : waiting}/>
      </section>
    </div>
  </div>;
}
