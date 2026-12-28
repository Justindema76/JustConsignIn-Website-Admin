import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, LogIn, RefreshCw } from 'lucide-react';
import { useAuth } from '../../auth/AdminAuthContext';
import { adminFetch, parseJsonResponse } from '../../services/apiClient';
import { Bars, Kpi, Split, TrafficChart } from '../../features/analytics/SunwingsAnalytics';
import '../../features/analytics/analytics.css';

// JustConsignIn Analytics, all on one page:
// website visitors (Google Analytics), Google search (Search Console) and social media (the site's
// own Metricool connection, the one Social Automation posts through).

const PERIODS = [[7, '7 days'], [28, '28 days'], [90, '3 months'], [365, '12 months']];
const GREEN = '#22a05a';
const BLUE = '#1f67b2';
const AMBER = '#f59e0b';
const number = value => Math.round(Number(value || 0)).toLocaleString('en-CA');
const percent = value => `${(Number(value || 0) * 100).toFixed(1)}%`;
const rank = value => (value ? Number(value).toFixed(1) : '—');
const pagePath = url => { try { const u = new URL(url); return u.pathname === '/' ? 'Home page' : u.pathname; } catch { return url === '/' ? 'Home page' : url; } };
const COUNTRIES = { can: 'Canada', usa: 'United States', gbr: 'United Kingdom', aus: 'Australia', ind: 'India', fra: 'France', deu: 'Germany', phl: 'Philippines' };
const NETWORK_NAMES = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube' };
const metricLabel = key => key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').replace(/^\w/, c => c.toUpperCase());

function Off({ part, account, domain }) {
  if (!part || part.connected) return null;
  return <div className="site-admin-note" style={{ margin: '0 0 12px' }}>
    {part.reason}{part.missing?.length ? ` (missing setting: ${part.missing.join(', ')})` : ''}
    {account && /reader account/.test(part.reason || '') ? <> In Search Console, open {domain} → Settings → Users and permissions → Add user, and add <b>{account}</b> with “Restricted” access.</> : null}
  </div>;
}

function SectionHead({ title, sub, live, link, linkLabel }) {
  return <div className="an-head" style={{ marginTop: 28, marginBottom: 12 }}>
    <div>
      <h2 style={{ fontSize: 20, margin: 0 }}>{title}</h2>
      <p style={{ margin: '4px 0 0' }}>{sub}</p>
      {live !== undefined && <div className={`an-status ${live ? '' : 'off'}`}>{live ? 'Live' : 'Not connected yet'}</div>}
    </div>
    {link && <div className="an-tools"><a className="site-admin-btn secondary" href={link} target="_blank" rel="noreferrer"><ExternalLink size={15}/> {linkLabel}</a></div>}
  </div>;
}

export default function JciAnalytics() {
  const { accessToken } = useAuth();
  const siteKey = 'justconsignin';
  const site = { name: 'JustConsignIn', domain: 'justconsignin.com' };
  const [google, setGoogle] = useState(null);
  const [social, setSocial] = useState(null);
  const [days, setDays] = useState(28);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    const load = (url, label) => adminFetch(url, {}, accessToken).then(r => parseJsonResponse(r, `Unable to load ${label}.`)).catch(error => ({ connected: false, reason: error.message }));
    const q = `site=${encodeURIComponent(siteKey)}&days=${days}`;
    const [g, s] = await Promise.all([load(`/api/admin/jci-analytics?${q}`, 'Google'), load(`/api/admin/jci-social-analytics?${q}`, 'social media')]);
    setGoogle(g.web || g.search ? g : { web: g, search: g });
    setSocial(s);
    setLoading(false);
  }, [accessToken, siteKey, days]);
  useEffect(() => { refresh(); }, [refresh]);

  // Result of "Connect Google" (Google sends the owner back with ?google=connected or ?google=error).
  const [notice, setNotice] = useState(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get('google') === 'connected') return { ok: true, text: 'Google is connected.' };
    if (q.get('google') === 'error') return { ok: false, text: q.get('message') || 'Google connection failed.' };
    return null;
  });
  useEffect(() => { if (notice) window.history.replaceState(null, '', window.location.pathname); }, [notice]);
  const [connecting, setConnecting] = useState(false);
  const connectGoogle = async () => {
    setConnecting(true);
    try {
      const data = await adminFetch(`/api/admin/jci-analytics?site=${siteKey}&connect=1`, {}, accessToken).then(r => parseJsonResponse(r, 'Unable to start Google sign-in.'));
      if (!data.authUrl) throw new Error(data.error || 'Unable to start Google sign-in.');
      window.location.assign(data.authUrl);
    } catch (error) {
      setNotice({ ok: false, text: error.message });
      setConnecting(false);
    }
  };
  const needsGoogle = !loading && google?.canConnect && !google?.googleConnected;

  const web = google?.web || {};
  const search = google?.search || {};
  const wNow = web.current || {};
  const wPrev = web.previous || {};
  const sNow = search.current || {};
  const sPrev = search.previous || {};
  const show = (part, value) => (loading || !part.connected ? '—' : value);
  const off = part => (loading ? 'Loading…' : part.connected ? 'Nothing in this period yet.' : 'Shows once connected.');
  const networks = (social?.networks || []).filter(n => n.connected && Object.keys(n.totals || {}).length);

  return <div className="an">
    <div className="an-head">
      <div>
        <h1>Analytics</h1>
        <p>{site.name} · visitors, Google search and social media in one place</p>
      </div>
      <div className="an-tools">
        <div className="an-periods" role="tablist" aria-label="Period">
          {PERIODS.map(([value, label]) => <button key={value} type="button" className={days === value ? 'on' : ''} onClick={() => setDays(value)}>{label}</button>)}
        </div>
        {needsGoogle && <button className="site-admin-btn" type="button" onClick={connectGoogle} disabled={connecting}><LogIn size={15}/> {connecting ? 'Opening Google…' : 'Connect Google'}</button>}
        <button className="site-admin-btn secondary" type="button" onClick={refresh} disabled={loading}><RefreshCw size={15}/> {loading ? 'Loading…' : 'Refresh'}</button>
      </div>
    </div>

    {notice && <div className="site-admin-note" style={{ margin: '0 0 12px', borderColor: notice.ok ? GREEN : '#d72c0d' }}>{notice.text}</div>}
    {needsGoogle && <div className="site-admin-note" style={{ margin: '0 0 12px' }}>Click <b>Connect Google</b> and sign in with the Google account that owns justconsignin.com’s Analytics and Search Console. It only gets read access.</div>}

    <div className="an-kpis">
      <Kpi lead label="Website visitors" value={show(web, number(wNow.visitors))} now={wNow.visitors} before={wPrev.visitors} note={web.connected ? `${number(wNow.newVisitors)} new` : 'Google Analytics'}/>
      <Kpi label="Page views" value={show(web, number(wNow.pageViews))} now={wNow.pageViews} before={wPrev.pageViews} note="all pages"/>
      <Kpi label="Clicks from Google" value={show(search, number(sNow.clicks))} now={sNow.clicks} before={sPrev.clicks} note="from Google search"/>
      <Kpi label="Shown on Google" value={show(search, number(sNow.impressions))} now={sNow.impressions} before={sPrev.impressions} note="times in results"/>
      <Kpi label="Average Google position" value={show(search, rank(sNow.position))} now={sNow.position ? sPrev.position : undefined} before={sNow.position || undefined} note="lower is better · ▲ moved up"/>
      <Kpi label="Social posts" value={loading ? '—' : number(social?.posts?.total)} note={social?.posts ? Object.entries(social.posts.byStatus || {}).map(([k, v]) => `${v} ${k}`).join(' · ') : ''}/>
    </div>

    <SectionHead title="Website visitors" sub={`Who visits ${google?.domain || site.domain}`} live={loading ? undefined : Boolean(web.connected)} link="https://analytics.google.com/analytics/web/" linkLabel="Google Analytics"/>
    <Off part={loading ? null : web}/>
    <section className="an-card an-chart-card">
      <h2>Visitors per day</h2>
      <div className="an-legend"><span><i style={{ background: GREEN }}/>Visitors</span><span><i style={{ background: AMBER }}/>Page views</span></div>
      {web.connected ? <TrafficChart daily={web.daily} barKey="pageViews" barLabel="page views" lineColor={GREEN} barColor={AMBER} showPageViews={false}/> : <p className="an-empty">{off(web)}</p>}
    </section>
    <div className="an-grid-3">
      <section className="an-card"><h2>Top pages</h2><p className="an-sub">Page views</p><Bars items={web.pages} label={i => pagePath(i.name)} value={i => i.value} empty={off(web)}/></section>
      <section className="an-card"><h2>How people arrive</h2><p className="an-sub">Visits by where they came from</p><Bars items={web.channels} label={i => i.name} value={i => i.value} empty={off(web)}/></section>
      <section className="an-card"><h2>Phone or computer</h2><p className="an-sub">Visitors by device</p><Split items={web.devices} empty={off(web)}/></section>
    </div>
    <div className="an-grid-2">
      <section className="an-card"><h2>Top sources</h2><p className="an-sub">Sites and apps that sent visitors</p><Bars items={web.sources} label={i => i.name} value={i => i.value} empty={off(web)}/></section>
      <section className="an-card"><h2>Top cities</h2><p className="an-sub">Where visitors are</p><Bars items={web.cities} label={i => (i.name === '(not set)' ? 'Unknown' : i.name)} value={i => i.value} empty={off(web)}/></section>
    </div>

    <SectionHead title="Google search (SEO)" sub="What people search on Google to find you" live={loading ? undefined : Boolean(search.connected)} link="https://search.google.com/search-console" linkLabel="Search Console"/>
    <Off part={loading ? null : search} account={google?.account} domain={google?.domain}/>
    <div className="an-kpis">
      <Kpi label="Click rate" value={show(search, percent(sNow.ctr))} now={sNow.ctr} before={sPrev.ctr} note="clicks ÷ times shown"/>
    </div>
    <section className="an-card an-chart-card">
      <h2>Clicks and times shown per day</h2>
      <div className="an-legend"><span><i style={{ background: GREEN }}/>Clicks</span><span><i style={{ background: BLUE }}/>Times shown</span></div>
      {search.connected ? <TrafficChart daily={search.daily} barKey="impressions" barLabel="times shown" lineLabel="clicks" lineColor={GREEN} barColor={BLUE} showPageViews={false}/> : <p className="an-empty">{off(search)}</p>}
    </section>
    <div className="an-grid-2">
      <section className="an-card">
        <h2>Top Google searches</h2>
        <p className="an-sub">What people typed before they found you</p>
        {search.connected && search.queries?.length ? <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse' }}>
          <thead><tr style={{ textAlign: 'left', color: '#667085' }}><th style={{ padding: '6px 4px' }}>Search</th><th>Clicks</th><th>Shown</th><th>Position</th></tr></thead>
          <tbody>{search.queries.map(row => <tr key={row.name} style={{ borderTop: '1px solid #eef1f5' }}>
            <td style={{ padding: '6px 4px' }}>{row.name}</td><td>{number(row.clicks)}</td><td>{number(row.impressions)}</td><td>{rank(row.position)}</td>
          </tr>)}</tbody>
        </table> : <p className="an-empty">{off(search)}</p>}
      </section>
      <section className="an-card"><h2>Top pages on Google</h2><p className="an-sub">Clicks from Google search</p><Bars items={search.pages} label={i => pagePath(i.name)} value={i => i.clicks || i.impressions} empty={off(search)}/></section>
    </div>
    <div className="an-grid-2">
      <section className="an-card"><h2>Google clicks by device</h2><p className="an-sub">Phone or computer</p><Split items={search.devices} empty={off(search)}/></section>
      <section className="an-card"><h2>Google clicks by country</h2><p className="an-sub">Where the clicks come from</p><Bars items={search.countries} label={i => COUNTRIES[i.name] || i.name.toUpperCase()} value={i => i.clicks || i.impressions} empty={off(search)}/></section>
    </div>

    <SectionHead title="Social media" sub="Instagram, Facebook, TikTok and YouTube" live={loading ? undefined : Boolean(social?.connected)}/>
    <Off part={loading ? null : social}/>
    {social?.connected && !networks.length && !loading ? <p className="an-empty">No social numbers came back for this period yet.</p> : null}
    <div className="an-grid-2">
      {networks.map(n => <section className="an-card" key={n.network}>
        <h2>{NETWORK_NAMES[n.network] || n.network}</h2>
        <p className="an-sub">The last {PERIODS.find(([v]) => v === days)?.[1]}</p>
        <div className="an-bars">{Object.entries(n.totals).slice(0, 10).map(([key, value]) => <div className="an-bar-top" key={key} style={{ padding: '6px 0', borderTop: '1px solid #eef1f5' }}>
          <span>{metricLabel(key)}</span><b>{number(value)}</b>
        </div>)}</div>
      </section>)}
    </div>
  </div>;
}
