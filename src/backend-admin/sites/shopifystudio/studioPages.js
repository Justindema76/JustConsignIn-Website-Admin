// The Shopify Studio pages on justindematteis.com, for the Pages list and the page editor.
// Each page's own fields are saved in the "global_shopify-studio" setting the website already reads:
//   pages[path]      → { heading, lead, bannerPosition }  (banner heading and text, photo position)
//   seo.pages[path]  → { title, description, image }      (Google title, description, share image)
//   heroImages[era]  → { desktop, phone }                 (era banner pictures)
// The defaults below are what each page shows when nothing is saved (copied from the website).

export const STUDIO_SITE_URL = 'https://www.justindematteis.com';
export const STUDIO_SETTINGS_SITE = 'justindematteis';

const ERA_DESIGNS = [
  ['50s', '1950s', '1950s atomic-diner', 'diners, candy, vintage and gift shops'],
  ['60s', '1960s', '1960s flower-power', 'kids, toy, craft and lifestyle shops'],
  ['70s', '1970s', 'Warm, earthy 1970s', 'home goods, plant, coffee and maker brands'],
  ['80s', '1980s neon', '1980s neon', 'streetwear, gaming and music brands'],
  ['80s-memphis', '1980s Memphis', '1980s Memphis', 'stationery, design and gift shops'],
  ['90s', '1990s', '1990s paint-and-attitude', 'skate, sneaker and comic shops'],
  ['2000s', '2000s Y2K', 'Y2K 2000s', 'beauty, accessory and pop-culture stores'],
  ['2010s', '2010s', 'Clean, modern 2010s', 'boutiques, wellness and premium retail'],
];

const ERA_PAGES = ERA_DESIGNS.map(([key, name, look, fit]) => ({
  id: key,
  era: key,
  title: `${name} design`,
  path: `/shopify-studio/${key}`,
  kind: 'Decade design',
  source: 'Same page in every decade; only the look changes',
  heading: 'Shopify\nStores', // the small script word "Custom" above it stays
  lead: "Better-looking stores, smarter features and custom apps you won't find off the shelf. Built by one developer who knows Shopify inside and out.",
  seoTitle: `${name} Shopify Store Design | Custom Shopify Developer in Ontario`,
  seoDescription: `${look} Shopify design for ${fit}. Fully custom stores, built in Hamilton, Ontario for Canadian retailers.`,
}));

export const STUDIO_PAGES = [
  {
    id: 'home', title: 'Home', path: '/shopify-studio', kind: 'Main page', source: 'Shopify Studio home',
    heading: 'One store. Eight decades of style.',
    lead: "I build Shopify stores for independent retailers: better-looking themes, smarter features and custom apps you won't find off the shelf.",
    seoTitle: 'Custom Shopify Website Design & Development in Canada | Shopify Studio',
    seoDescription: 'Canadian-owned, Ontario-based Shopify developer. Fully customized Shopify stores, redesigns, backend cleanup and custom apps for Canadian retailers. Free store review.',
  },
  ...ERA_PAGES,
  {
    id: 'case-study', title: 'Case study: Jill & The Beanstalk', path: '/shopify-studio/case-study', kind: 'Case study', source: 'Shown in every decade',
    heading: 'Jill & The\nBeanstalk', // the small "Case study" word above it stays
    lead: "How a Toronto kids' shop went from a free theme to a store that feels like walking into the shop, and nearly doubled its online sales.",
    seoTitle: 'Jill & The Beanstalk Shopify Case Study: +90% Online Revenue | Shopify Studio',
    seoDescription: "How a Toronto kids' shop went from a free theme to a custom Shopify store, reached the first page of Google and grew online revenue 90% with no ad spend.",
  },
  {
    id: 'pricing', title: 'Pricing', path: '/shopify-studio/pricing', kind: 'Pricing', source: 'Prices come from Pricing & SEO',
    heading: 'Build. Improve. Grow.',
    lead: 'Shopify services for every stage of your business. Pick a service to see its packages.',
    seoTitle: 'Shopify Website Design Pricing in Canada (CAD) | Shopify Studio',
    seoDescription: 'Shopify pricing in Canadian dollars: new stores, redesigns, migrations, custom apps, SEO, backend cleanup and monthly care. Clear packages, no surprises.',
  },
  {
    id: 'tips', title: 'Shopify Tips', path: '/shopify-studio/tips', kind: 'Tips list', source: 'Articles come from Shopify Tips',
    heading: '', lead: '',
    seoTitle: 'Shopify Tips: How-To Guides for Canadian Retailers | Shopify Studio',
    seoDescription: 'Step-by-step Shopify how-to guides from a Hamilton, Ontario developer: setup, shipping, taxes, speed, SEO and store design for Canadian shops.',
  },
  {
    id: 'about', title: 'About', path: '/shopify-studio/about', kind: 'Info page', source: 'Business details',
    heading: 'Canadian-owned. Ontario-based. Built around your business.', lead: '',
    seoTitle: 'About Shopify Studio | Canadian Shopify Developer',
    seoDescription: 'Ontario-based Shopify design and development. Custom storefronts, apps, backend solutions and digital marketing for Canadian retailers.',
  },
  {
    id: 'privacy', title: 'Privacy Policy', path: '/shopify-studio/privacy', kind: 'Legal', source: 'Info page',
    heading: 'Privacy Policy', lead: '',
    seoTitle: 'Privacy Policy | Shopify Studio',
    seoDescription: 'How Shopify Studio collects, uses and protects information sent through justindematteis.com.',
  },
  {
    id: 'terms', title: 'Terms of Service', path: '/shopify-studio/terms', kind: 'Legal', source: 'Info page',
    heading: 'Terms of Service', lead: '',
    seoTitle: 'Terms of Service | Shopify Studio',
    seoDescription: 'Terms for using the Shopify Studio website and requesting Shopify services.',
  },
].map(page => ({ ...page, edit: `/admin/studio-pages/${page.id}` }));

export const studioPage = id => STUDIO_PAGES.find(page => page.id === id);
