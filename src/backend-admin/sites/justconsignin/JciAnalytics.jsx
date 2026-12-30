import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, LogIn, RefreshCw } from 'lucide-react';
import { useAuth } from '../../auth/AdminAuthContext';
import { adminFetch, parseJsonResponse } from '../../services/apiClient';
import { Bars, Kpi, Split, TrafficChart } from '../../features/analytics/SunwingsAnalytics';
import '../../features/analytics/analytics.css';

// JustConsignIn Analytics, all on one page:
// website visitors (Google Analytics), Google search (Search Console), YouTube (JustConsignIn playlist only), Facebook Page, Instagram and TikTok.

const PERIODS = [[7, '7 days'], [28, '28 days'], [90, '3 months'], [365, '12 months']];
const GREEN = '#22a05a';
const BLUE = '#1f67b2';
const AMBER = '#f59e0b';
const number = value => Math.round(Number(value || 0)).toLocaleString('en-CA');
const percent = value => `${(Number(value || 0) * 100).toFixed(1)}%`;
const rank = value => (value ? Number(value).toFixed(1) : '—');
const pagePath = url => { try { const u = new URL(url); return u.pathname === '/' ? 'Home page' : u.pathname; } catch { return url === '/' ? 'Home page' : url; } };
const COUNTRIES = { can: 'Canada', usa: 'United States', gbr: 'United Kingdom', aus: 'Australia', ind: 'India', fra: 'France', deu: 'Germany', phl: 'Philippines' };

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
  const [meta, setMeta] = useState(null);
  const [tik, setTik] = useState(null);
  const [days, setDays] = useState(28);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    const load = (url, label) => adminFetch(url, {}, accessToken).then(r => parseJsonResponse(r, `Unable to load ${label}.`)).catch(error => ({ connected: false, reason: error.message }));
    const q = `site=${encodeURIComponent(siteKey)}&days=${days}`;
    const [g, m, t] = await Promise.all([load(`/api/admin/jci-analytics?${q}`, 'Google'), load(`/api/admin/jci-meta?${q}`, 'Facebook'), load(`/api/admin/jci-tiktok?${q}`, 'TikTok')]);
    setTik(t.tiktok ? t : { tiktok: t });
    setGoogle(g.web || g.search ? g : { web: g, search: g });
    setMeta(m.facebook ? m : { facebook: m, instagram: m });
    setLoading(false);
  }, [accessToken, siteKey, days]);
  useEffect(() => { refresh(); }, [refresh]);

  // Result of "Connect Google". Google sends the owner back with ?google=finish&code=…&state=…, and the page
  // finishes the connection with the owner's own login. Kept in sessionStorage so a re-render can't lose it.
  const [notice, setNotice] = useState(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get('google') === 'finish' && q.get('code')) sessionStorage.setItem('jci-google-finish', JSON.stringify({ code: q.get('code'), state: q.get('state') }));
    if (q.get('meta') === 'finish' && q.get('code')) sessionStorage.setItem('jci-meta-finish', JSON.stringify({ code: q.get('code'), state: q.get('state') }));
    if (q.get('google') === 'error') return { ok: false, text: q.get('message') || 'Google connection failed.' };
    if (q.get('tiktok') === 'finish' && q.get('code')) sessionStorage.setItem('jci-tiktok-finish', JSON.stringify({ code: q.get('code'), state: q.get('state') }));
    if (q.get('tiktok') === 'error') return { ok: false, text: q.get('message') || 'TikTok connection failed.' };
    if (sessionStorage.getItem('jci-tiktok-finish')) return { ok: true, text: 'Finishing the TikTok connection…' };
    if (q.get('meta') === 'error') return { ok: false, text: q.get('message') || 'Facebook connection failed.' };
    if (sessionStorage.getItem('jci-meta-finish')) return { ok: true, text: 'Finishing the Facebook connection…' };
    return sessionStorage.getItem('jci-google-finish') ? { ok: true, text: 'Finishing the Google connection…' } : null;
  });
  useEffect(() => { if (window.location.search) window.history.replaceState(null, '', window.location.pathname); }, []);
  useEffect(() => {
    const pending = sessionStorage.getItem('jci-google-finish');
    if (!pending || !accessToken) return;
    sessionStorage.removeItem('jci-google-finish');
    adminFetch(`/api/admin/jci-analytics?site=${siteKey}&connect=finish`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: pending }, accessToken)
      .then(r => parseJsonResponse(r, 'Google connection failed.'))
      .then(data => {
        if (!data.connected) throw new Error(data.error || 'Google connection failed.');
        setNotice({ ok: true, text: `Google is connected (${data.account}).` });
        refresh();
      })
      .catch(error => setNotice({ ok: false, text: error.message }));
  }, [accessToken, siteKey, refresh]);
  useEffect(() => {
    const pending = sessionStorage.getItem('jci-meta-finish');
    if (!pending || !accessToken) return;
    sessionStorage.removeItem('jci-meta-finish');
    adminFetch(`/api/admin/jci-meta?site=${siteKey}&connect=finish`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: pending }, accessToken)
      .then(r => parseJsonResponse(r, 'Facebook connection failed.'))
      .then(data => {
        if (!data.connected) throw new Error(data.error || 'Facebook connection failed.');
        setNotice({ ok: true, text: `Facebook is connected (${data.account}).` });
        refresh();
      })
      .catch(error => setNotice({ ok: false, text: error.message }));
  }, [accessToken, siteKey, refresh]);
  useEffect(() => {
    const pending = sessionStorage.getItem('jci-tiktok-finish');
    if (!pending || !accessToken) return;
    sessionStorage.removeItem('jci-tiktok-finish');
    adminFetch(`/api/admin/jci-tiktok?site=${siteKey}&connect=finish`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: pending }, accessToken)
      .then(r => parseJsonResponse(r, 'TikTok connection failed.'))
      .then(data => {
        if (!data.connected) throw new Error(data.error || 'TikTok connection failed.');
        setNotice({ ok: true, text: `TikTok is connected (${data.account}).` });
        refresh();
      })
      .catch(error => setNotice({ ok: false, text: error.message }));
  }, [accessToken, siteKey, refresh]);
  const connectTik = async () => {
    try {
      const data = await adminFetch(`/api/admin/jci-tiktok?site=${siteKey}&connect=1`, {}, accessToken).then(r => parseJsonResponse(r, 'Unable to start TikTok sign-in.'));
      if (!data.authUrl) throw new Error(data.error || 'Unable to start TikTok sign-in.');
      window.location.assign(data.authUrl);
    } catch (error) {
      setNotice({ ok: false, text: error.message });
    }
  };
  const connectMeta = async () => {
    try {
      const data = await adminFetch(`/api/admin/jci-meta?site=${siteKey}&connect=1`, {}, accessToken).then(r => parseJsonResponse(r, 'Unable to start Facebook sign-in.'));
      if (!data.authUrl) throw new Error(data.error || 'Unable to start Facebook sign-in.');
      window.location.assign(data.authUrl);
    } catch (error) {
      setNotice({ ok: false, text: error.message });
    }
  };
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
  const tube = google?.youtube || {};
  const fb = meta?.facebook || {};
  const tt = tik?.tiktok || {};
  const ig = meta?.instagram || {};
  const fNow = fb.current || {};
  const fPrev = fb.previous || {};
  const iNow = ig.current || {};
  const iPrev = ig.previous || {};
  const opt = v => (v == null ? '—' : number(v));
  const tNow = tube.current || {};
  const tPrev = tube.previous || {};
  const show = (part, value) => (loading || !part.connected ? '—' : value);
  const off = part => (loading ? 'Loading…' : part.connected ? 'Nothing in this period yet.' : 'Shows once connected.');

  return <div className="an">
    <div className="an-head">
      <div>
        <h1>Analytics</h1>
        <p>{site.name} · who visits and how they find you</p>
      </div>
      {!needsGoogle && <div className="an-tools">
        <div className="an-periods" role="tablist" aria-label="Period">
          {PERIODS.map(([value, label]) => <button key={value} type="button" className={days === value ? 'on' : ''} onClick={() => setDays(value)}>{label}</button>)}
        </div>
        <button className="site-admin-btn secondary" type="button" onClick={refresh} disabled={loading}><RefreshCw size={15}/> {loading ? 'Loading…' : 'Refresh'}</button>
      </div>}
    </div>

    {notice && <div className="site-admin-note" style={{ margin: '0 0 12px', borderColor: notice.ok ? GREEN : '#d72c0d' }}>{notice.text}</div>}

    {needsGoogle ? <section className="jci-connect">
      <h2>Google isn’t connected yet</h2>
      <p>That’s why there are no numbers. Sign in once with the Google account that owns justconsignin.com, and your visitors and Google searches show here. The admin can only read them.</p>
      <button className="site-admin-btn" type="button" onClick={connectGoogle} disabled={connecting}><LogIn size={18}/> {connecting ? 'Opening Google…' : 'Connect Google'}</button>
    </section> : <>
    <div className="an-kpis">
      <Kpi lead label="Website visitors" value={show(web, number(wNow.visitors))} now={wNow.visitors} before={wPrev.visitors} note={web.connected ? `${number(wNow.newVisitors)} new` : 'Google Analytics'}/>
      <Kpi label="Page views" value={show(web, number(wNow.pageViews))} now={wNow.pageViews} before={wPrev.pageViews} note="all pages"/>
      <Kpi label="Clicks from Google" value={show(search, number(sNow.clicks))} now={sNow.clicks} before={sPrev.clicks} note="from Google search"/>
      <Kpi label="Shown on Google" value={show(search, number(sNow.impressions))} now={sNow.impressions} before={sPrev.impressions} note="times in results"/>
      <Kpi label="Average Google position" value={show(search, rank(sNow.position))} now={sNow.position ? sPrev.position : undefined} before={sNow.position || undefined} note="lower is better · ▲ moved up"/>
      <Kpi label="Click rate" value={show(search, percent(sNow.ctr))} now={sNow.ctr} before={sPrev.ctr} note="clicks ÷ times shown"/>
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

    <SectionHead title="YouTube" sub={tube.connected ? `JustConsignIn videos on ${tube.channel?.title || 'your channel'} · ${number(tube.videoCount)} videos` : 'Your JustConsignIn videos'} live={loading ? undefined : Boolean(tube.connected)} link={tube.channel?.url || 'https://studio.youtube.com/'} linkLabel="YouTube"/>
    {!loading && !tube.connected && <div className="site-admin-note" style={{ margin: '0 0 12px' }}>
      {tube.reason || 'Shows once connected.'}
      {tube.needsReconnect && <div style={{ marginTop: 10 }}><button className="site-admin-btn" type="button" onClick={connectGoogle} disabled={connecting}><LogIn size={16}/> {connecting ? 'Opening Google…' : 'Connect Google again'}</button></div>}
    </div>}
    {tube.connected && <>
    <div className="an-kpis">
      <Kpi lead label="Video views" value={number(tNow.views)} now={tNow.views} before={tPrev.views} note="JustConsignIn videos"/>
      <Kpi label="Minutes watched" value={number(tNow.minutesWatched)} now={tNow.minutesWatched} before={tPrev.minutesWatched} note="total watch time"/>
      <Kpi label="Likes" value={number(tNow.likes)} now={tNow.likes} before={tPrev.likes} note={`${number(tNow.comments)} comments`}/>
      <Kpi label="New subscribers" value={number(tNow.subscribers)} now={tNow.subscribers} before={tPrev.subscribers} note="from these videos"/>
      <Kpi label="Shares" value={number(tNow.shares)} now={tNow.shares} before={tPrev.shares} note="shared by viewers"/>
      <Kpi label="All-time views" value={number(tube.totalViews)} note={`${number(tube.channel?.subscribers)} channel subscribers`}/>
    </div>
    <section className="an-card an-chart-card">
      <h2>Video views per day</h2>
      <div className="an-legend"><span><i style={{ background: GREEN }}/>Views</span></div>
      {tube.daily?.length ? <TrafficChart daily={tube.daily} barKey="none" barLabel="" lineLabel="views" lineColor={GREEN} barColor={AMBER} showPageViews={false}/> : <p className="an-empty">No views in this period yet.</p>}
    </section>
    <section className="an-card"><h2>Top videos</h2><p className="an-sub">Views in this period</p><Bars items={tube.top} label={i => i.title} value={i => i.views} empty="No views in this period yet."/></section>
    </>}

    <SectionHead title="Facebook" sub={fb.connected ? `${fb.page?.name} Page` : 'Your JustConsignIn Facebook Page'} live={loading ? undefined : Boolean(fb.connected)} link={fb.page?.url || 'https://business.facebook.com/latest/insights'} linkLabel="Facebook"/>
    {!loading && !fb.connected && <div className="site-admin-note" style={{ margin: '0 0 12px' }}>
      {fb.reason || 'Facebook isn’t connected yet.'}
      {meta?.canConnect && !meta?.metaConnected && <div style={{ marginTop: 10 }}><button className="site-admin-btn" type="button" onClick={connectMeta}><LogIn size={16}/> Connect Facebook</button></div>}
    </div>}
    {fb.connected && <>
    <div className="an-kpis">
      <Kpi lead label="Views" value={opt(fNow.page_media_view)} now={fNow.page_media_view} before={fPrev.page_media_view} note="times your Page and posts were seen"/>
      <Kpi label="Engagement" value={opt(fNow.page_post_engagements)} now={fNow.page_post_engagements} before={fPrev.page_post_engagements} note="reactions, comments, shares, clicks"/>
      <Kpi label="New followers" value={opt(fNow.page_daily_follows_unique)} now={fNow.page_daily_follows_unique} before={fPrev.page_daily_follows_unique} note="in this period"/>
      <Kpi label="Followers" value={number(fb.page?.followers)} note="total now"/>
    </div>
    <section className="an-card an-chart-card">
      <h2>Facebook views per day</h2>
      {fb.daily?.length ? <TrafficChart daily={fb.daily} barKey="none" barLabel="" lineLabel="views" lineColor={BLUE} barColor={AMBER} showPageViews={false}/> : <p className="an-empty">No views in this period yet.</p>}
    </section>
    <section className="an-card"><h2>Latest Facebook posts</h2><p className="an-sub">Reactions + comments + shares</p><Bars items={fb.posts} label={i => i.text} value={i => i.reactions + i.comments + i.shares} empty="No posts yet."/></section>
    </>}

    <SectionHead title="Instagram" sub={ig.connected ? `@${ig.account?.username}${ig.days < days ? ` · last ${ig.days} days (Instagram’s limit)` : ''}` : 'Your JustConsignIn Instagram'} live={loading ? undefined : Boolean(ig.connected)} link={ig.account?.url || 'https://www.instagram.com/'} linkLabel="Instagram"/>
    {!loading && !ig.connected && <div className="site-admin-note" style={{ margin: '0 0 12px' }}>{ig.reason || 'Instagram isn’t connected yet.'}</div>}
    {ig.connected && <>
    <div className="an-kpis">
      <Kpi lead label="Accounts reached" value={opt(iNow.reach)} now={iNow.reach} before={iPrev.reach} note="people who saw your posts"/>
      <Kpi label="Views" value={opt(iNow.views)} now={iNow.views} before={iPrev.views} note="times your posts were seen"/>
      <Kpi label="Interactions" value={opt(iNow.total_interactions)} now={iNow.total_interactions} before={iPrev.total_interactions} note="likes, comments, saves, shares"/>
      <Kpi label="Profile visits" value={opt(iNow.profile_views)} now={iNow.profile_views} before={iPrev.profile_views} note="people who opened your profile"/>
      <Kpi label="Followers" value={number(ig.account?.followers)} note={`${number(ig.account?.posts)} posts`}/>
    </div>
    <section className="an-card"><h2>Latest Instagram posts</h2><p className="an-sub">Likes + comments</p><Bars items={ig.posts} label={i => i.text} value={i => i.likes + i.comments} empty="No posts yet."/></section>
    </>}

    <SectionHead title="TikTok" sub={tt.connected ? `${tt.account?.name} · ${number(tt.account?.videos)} videos` : 'Your JustConsignIn TikTok'} live={loading ? undefined : Boolean(tt.connected)} link={tt.account?.url || 'https://www.tiktok.com/'} linkLabel="TikTok"/>
    {!loading && !tt.connected && <div className="site-admin-note" style={{ margin: '0 0 12px' }}>
      {tt.reason || 'TikTok isn’t connected yet.'}
      {tik?.canConnect && <div style={{ marginTop: 10 }}><button className="site-admin-btn" type="button" onClick={connectTik}><LogIn size={16}/> Connect TikTok</button></div>}
    </div>}
    {tt.connected && <>
    <div className="an-kpis">
      <Kpi lead label="Views on new videos" value={number(tt.period?.views)} note={`${number(tt.period?.videos)} videos posted in this period`}/>
      <Kpi label="Likes on new videos" value={number(tt.period?.likes)} note={`${number(tt.period?.comments)} comments · ${number(tt.period?.shares)} shares`}/>
      <Kpi label="Followers" value={number(tt.account?.followers)} note="total now"/>
      <Kpi label="All-time likes" value={number(tt.account?.likes)} note="on every video"/>
      <Kpi label="Views, last 20 videos" value={number(tt.recentViews)} note="TikTok gives totals, not daily numbers"/>
    </div>
    <section className="an-card"><h2>Latest TikTok videos</h2><p className="an-sub">Views</p><Bars items={tt.videos} label={i => i.title} value={i => i.views} empty="No videos yet."/></section>
    </>}
    </>}
  </div>;
}
