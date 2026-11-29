import { requireSiteAccess } from '../_lib/websiteAdmin.js';
import { batch, byRange, config, eventFilter, googleAccessToken, isoDate, rows } from '../_lib/ga4.js';
import { JILL_BASELINE as baseline } from '../_lib/jillBaseline.js';

// Jill and the Beanstalk (client store) analytics for the Shopify Studio admin.
// Source: the "Jill and the Beanstalk – Studio" GA4 property (JILL_GA4_PROPERTY_ID), fed by the
// theme's snippets/jr-track.liquid (page views + feature_click) and the "Studio analytics" custom pixel
// (add_to_cart, begin_checkout, purchase). Same keyless Google sign-in as the Studio page.
// Custom dimensions registered in that property: feature, detail (event) and used_jr_feature (user).

const SHOP_EVENTS = ['feature_click', 'add_to_cart', 'begin_checkout', 'purchase'];
const FEATURE_CLICKS = eventFilter(['feature_click']);

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const user = await requireSiteAccess(req, res, 'shopifystudio');
  if (!user) return;

  const { values: cfg, missing } = config('JILL_GA4_PROPERTY_ID');
  if (missing.length) return res.status(200).json({ connected: false, reason: 'Jill’s tracking isn’t connected yet.', missing, baseline });

  const days = [7, 30, 90, 365].includes(Number(req.query?.days)) ? Number(req.query.days) : 30;
  const current = { startDate: `${days - 1}daysAgo`, endDate: 'today', name: 'current' };
  const previous = { startDate: `${days * 2 - 1}daysAgo`, endDate: `${days}daysAgo`, name: 'previous' };
  const both = [current, previous];
  const now = [current];

  try {
    const token = await googleAccessToken(req, cfg);
    const [totals, events, daily, sources, studioVisits] = await batch(cfg.propertyId, token, [
      { dateRanges: both, metrics: ['activeUsers', 'sessions', 'screenPageViews', 'engagementRate'].map(name => ({ name })) },
      { dateRanges: both, dimensions: [{ name: 'eventName' }], metrics: [{ name: 'eventCount' }, { name: 'totalUsers' }], dimensionFilter: eventFilter(SHOP_EVENTS) },
      { dateRanges: now, dimensions: [{ name: 'date' }], metrics: [{ name: 'activeUsers' }, { name: 'ecommercePurchases' }, { name: 'purchaseRevenue' }], orderBys: [{ dimension: { dimensionName: 'date' } }], limit: 400 },
      { dateRanges: now, dimensions: [{ name: 'sessionSourceMedium' }], metrics: [{ name: 'sessions' }], orderBys: [{ metric: { metricName: 'sessions' } , desc: true }], limit: 8 },
      { dateRanges: now, dimensions: [{ name: 'sessionSource' }], metrics: [{ name: 'sessions' }, { name: 'ecommercePurchases' }], dimensionFilter: { filter: { fieldName: 'sessionSource', stringFilter: { matchType: 'CONTAINS', value: 'justindematteis' } } } },
    ]);

    // Feature reports use the custom dimensions; if they aren't registered yet the rest still loads.
    let features = [], details = [], users = [], featureNote = '';
    try {
      [features, details, users] = (await batch(cfg.propertyId, token, [
        { dateRanges: now, dimensions: [{ name: 'customEvent:feature' }], metrics: [{ name: 'eventCount' }, { name: 'totalUsers' }], dimensionFilter: FEATURE_CLICKS, orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 40 },
        { dateRanges: now, dimensions: [{ name: 'customEvent:feature' }, { name: 'customEvent:detail' }], metrics: [{ name: 'eventCount' }], dimensionFilter: FEATURE_CLICKS, orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 15 },
        { dateRanges: now, dimensions: [{ name: 'customUser:used_jr_feature' }], metrics: [{ name: 'activeUsers' }, { name: 'ecommercePurchases' }, { name: 'purchaseRevenue' }] },
      ])).map(rows);
    } catch (error) {
      featureNote = error.message || 'Feature reports unavailable.';
    }

    const t = byRange(totals);
    const pick = list => ({
      visitors: list[0]?.values[0] || 0, sessions: list[0]?.values[1] || 0,
      pageViews: list[0]?.values[2] || 0, engagementRate: list[0]?.values[3] || 0,
    });
    const ev = byRange(events);
    const eventsFor = list => Object.fromEntries(list.map(row => [row.dims[0], { count: row.values[0], users: row.values[1] }]));
    const withEvents = (base, e) => ({
      ...base,
      featureClicks: e.feature_click?.count || 0, featureUsers: e.feature_click?.users || 0,
      addToCart: e.add_to_cart?.count || 0, checkouts: e.begin_checkout?.count || 0, purchases: e.purchase?.count || 0,
    });
    const segment = value => {
      const row = users.find(r => r.dims[0] === value);
      const visitors = row?.values[0] || 0, orders = row?.values[1] || 0;
      return { visitors, orders, revenue: row?.values[2] || 0, conversion: visitors ? orders / visitors : 0 };
    };
    const used = segment('yes');
    const all = users.reduce((sum, r) => ({ visitors: sum.visitors + r.values[0], orders: sum.orders + r.values[1], revenue: sum.revenue + r.values[2] }), { visitors: 0, orders: 0, revenue: 0 });
    const notUsed = { visitors: all.visitors - used.visitors, orders: all.orders - used.orders, revenue: all.revenue - used.revenue };
    notUsed.conversion = notUsed.visitors ? notUsed.orders / notUsed.visitors : 0;
    const studio = rows(studioVisits).reduce((sum, r) => ({ sessions: sum.sessions + r.values[0], orders: sum.orders + r.values[1] }), { sessions: 0, orders: 0 });

    return res.status(200).json({
      connected: true,
      days,
      baseline,
      current: withEvents(pick(t.current || []), eventsFor(ev.current || [])),
      previous: withEvents(pick(t.previous || []), eventsFor(ev.previous || [])),
      daily: rows(daily).map(row => ({ date: isoDate(row.dims[0]), visitors: row.values[0], orders: row.values[1], revenue: row.values[2] })),
      features: features.filter(r => r.dims[0] && r.dims[0] !== '(not set)').map(r => ({ feature: r.dims[0], clicks: r.values[0], users: r.values[1] })),
      topClicks: details.filter(r => r.dims[0] && r.dims[0] !== '(not set)').map(r => ({ feature: r.dims[0], detail: r.dims[1], clicks: r.values[0] })),
      featureUsers: { used, notUsed },
      featureNote,
      sources: rows(sources).map(row => ({ name: row.dims[0], sessions: row.values[0] })),
      fromStudio: studio,
    });
  } catch (error) {
    console.error('[shopifystudio] jill analytics failed', error);
    return res.status(200).json({ connected: false, reason: error.message || 'Unable to reach Google Analytics.', baseline });
  }
}
