// Jill and the Beanstalk: a Shopify Analytics snapshot (Online Store orders and sales per week, plus last
// week vs the week before and last year), so the Jill page shows the trend from before the Studio tracking.
// It's the client's private sales data, so it lives in the JILL_BASELINE_JSON environment variable, not in git.
// Shape: { source, takenAt, weeks: [{ week, orders, sales }], lastWeek: { onlineOrders, onlineSales, conversion, addedToCart } }
function load() {
  try {
    const value = JSON.parse(process.env.JILL_BASELINE_JSON || 'null');
    return value && Array.isArray(value.weeks) ? value : null;
  } catch {
    return null;
  }
}

export const JILL_BASELINE = load();
