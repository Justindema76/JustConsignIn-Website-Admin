import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { useAuth } from '../../auth/AdminAuthContext';
import { adminFetch, parseJsonResponse } from '../../services/apiClient';
import { loadServiceRequests } from '../../features/service-requests/serviceRequests.service';
import { Bars, Kpi, Split, TrafficChart } from '../../features/analytics/SunwingsAnalytics';
import '../../features/analytics/analytics.css';

// JustinDeMatteis.com Analytics: every page except /shopify-studio, which has its own Analytics page.
// Visits come from Google Analytics, project requests from the admin's own records.

const PERIODS = [[7, '7 days'], [30, '30 days'], [90, '90 days'], [365, '12 months']];
const BLUE = '#2f6bff';
const AMBER = '#f59e0b';
const DAY = 86400000;
const number = value => Math.round(Number(value || 0)).toLocaleString('en-CA');
const percent = value => `${(Number(value || 0) * 100).toFixed(1)}%`;
const duration = seconds => { const s = Math.round(Number(seconds || 0)); return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`; };
const dayKey = value => new Date(value).toLocaleDateString('en-CA');

export default function SiteAnalytics() {
  const { accessToken } = useAuth();
  const [ga, setGa] = useState(null);
  const [requests, setRequests] = useState([]);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true); setError('');
    const [reqs, google] = await Promise.allSettled([
      loadServiceRequests(accessToken, 'main'),
      adminFetch(`/api/admin/studio-analytics?area=main&days=${days}`, {}, accessToken).then(r => parseJsonResponse(r, 'Unable to load Google Analytics.')),
    ]);
    if (reqs.status === 'fulfilled') setRequests(reqs.value); else setError(reqs.reason?.message || 'Unable to load requests.');
    setGa(google.status === 'fulfilled' ? google.value : { connected: false, reason: google.reason?.message });
    setLoading(false);
  }, [accessToken, days]);
  useEffect(() => { refresh(); }, [refresh]);

  const connected = Boolean(ga?.connected);
  const cur = ga?.current || {};
  const prev = connected ? ga.previous || {} : {};
  const show = value => !loading && connected ? value : '—';
  const empty = text => loading ? 'Loading…' : connected ? text : 'Shows once Google Analytics is connected.';

  const received = useMemo(() => {
    const end = Date.now();
    const between = (from, to) => requests.filter(r => { const t = new Date(r.created_at).getTime(); return t >= from && t < to; });
    return { now: between(end - days * DAY, end + DAY), before: between(end - 2 * days * DAY, end - days * DAY) };
  }, [requests, days]);
  const daily = useMemo(() => {
    const byDay = {};
    received.now.forEach(r => { const key = dayKey(r.created_at); byDay[key] = (byDay[key] || 0) + 1; });
    return (ga?.daily || []).map(row => ({ ...row, leads: byDay[row.date] || 0 }));
  }, [ga, received]);

  return <div className="an">
    <div className="an-head">
      <div>
        <h1>Analytics</h1>
        <p>JustinDeMatteis.com, without the Shopify Studio pages. <Link to="/admin/go?site=shopifystudio&to=/admin/studio-analytics">Open Shopify Studio Analytics</Link></p>
        {!loading && <div className={`an-status ${connected ? '' : 'off'}`}>{connected ? 'Live from Google Analytics' : 'Google Analytics not connected yet'}</div>}
      </div>
      <div className="an-tools">
        <div className="an-periods" role="tablist" aria-label="Period">
          {PERIODS.map(([value, label]) => <button key={value} type="button" className={days === value ? 'on' : ''} onClick={() => setDays(value)}>{label}</button>)}
        </div>
        <button className="site-admin-btn secondary" type="button" onClick={refresh} disabled={loading}><RefreshCw size={15}/> {loading ? 'Loading…' : 'Refresh'}</button>
        <a className="site-admin-btn secondary" href="https://analytics.google.com/analytics/web/" target="_blank" rel="noreferrer"><ExternalLink size={15}/> Google Analytics</a>
      </div>
    </div>

    {error && <div className="site-admin-alert error">{error}</div>}
    {!loading && ga && !connected && <div className="site-admin-note" style={{ marginBottom: 14 }}>
      Google Analytics didn’t load{ga.missing?.length ? ` (missing setting: ${ga.missing.join(', ')})` : ga.reason ? ` (${ga.reason})` : ''}.
    </div>}

    <div className="an-kpis">
      <Kpi label="Visitors" value={show(number(cur.visitors))} now={cur.visitors} before={prev.visitors} note={connected ? `${number(cur.newVisitors)} new` : ''}/>
      <Kpi label="Page views" value={show(number(cur.pageViews))} now={cur.pageViews} before={prev.pageViews} note={connected && cur.visitors ? `${(cur.pageViews / cur.visitors).toFixed(1)} per visitor` : ''}/>
      <Kpi lead label="Project requests" value={loading ? '—' : number(received.now.length)} now={received.now.length} before={received.before.length} note="received"/>
      <Kpi label="Time on site" value={show(duration(cur.avgSessionSeconds))} now={cur.avgSessionSeconds} before={prev.avgSessionSeconds} note={connected ? `${percent(cur.engagementRate)} engaged` : ''}/>
    </div>

    <section className="an-card an-chart-card">
      <h2>Visitors and requests per day</h2>
      <div className="an-legend"><span><i style={{ background: BLUE }}/>Visitors</span><span><i style={{ background: AMBER }}/>Project requests</span></div>
      {connected ? <TrafficChart daily={daily} barKey="leads" barLabel="requests" lineColor={BLUE} barColor={AMBER}/> : <p className="an-empty">{empty('')}</p>}
    </section>

    <div className="an-grid-2">
      <section className="an-card">
        <h2>Top pages</h2>
        <p className="an-sub">Page views</p>
        <Bars items={ga?.topPages} label={item => item.path === '/' ? 'Home' : item.path} value={item => item.views} empty={empty('No page views yet.')}/>
      </section>
      <section className="an-card">
        <h2>Websites and searches sending visitors</h2>
        <p className="an-sub">Source / medium</p>
        <Bars items={ga?.sources} label={item => item.name} value={item => item.sessions} empty={empty('No visits yet.')}/>
      </section>
    </div>

    <div className="an-grid-3">
      <section className="an-card">
        <h2>How people find the site</h2>
        <p className="an-sub">Visits by where they came from</p>
        <Bars items={ga?.channels} label={item => item.name} value={item => item.sessions} empty={empty('No visits yet.')}/>
      </section>
      <section className="an-card">
        <h2>Phone or computer</h2>
        <p className="an-sub">Visitors by device</p>
        <Split items={ga?.devices} empty={empty('No visitors yet.')}/>
      </section>
      <section className="an-card">
        <h2>Top cities</h2>
        <p className="an-sub">Where visitors are</p>
        <Bars items={ga?.cities} label={item => item.name === '(not set)' ? 'Unknown' : item.name} value={item => item.visitors} empty={empty('No visitors yet.')}/>
      </section>
    </div>
  </div>;
}
