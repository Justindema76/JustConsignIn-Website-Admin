// JustConsignIn has one short menu (simpleMenu): down the side on computers, along the bottom on phones.
// `paths` are the pages that belong to a menu item, so it stays highlighted and they get a way back to it.
// Every page is described once, on Home, Leads, Website, Social or Settings (JciPages.jsx).
export default {
  key: 'justconsignin',
  name: 'JustConsignIn',
  adminLabel: 'JustConsignIn',
  domain: 'justconsignin.com',
  showSocialSidebar: false,
  navGroups: [],
  simpleMenu: [
    { to: '/admin', label: 'Home', icon: 'home', paths: [] },
    { to: '/admin/demo-requests', label: 'Leads', icon: 'users', paths: ['/admin/shop-emails', '/admin/outreach', '/admin/beta-partners'] },
    { to: '/admin/website', label: 'Website', icon: 'panels', paths: ['/admin/blog', '/admin/videos', '/admin/media', '/admin/social-image'] },
    { to: '/admin/social-home', label: 'Social', icon: 'share', paths: ['/admin/social', '/admin/social-automation'] },
    { to: '/admin/jci-analytics', label: 'Analytics', icon: 'chart', paths: [] },
    { to: '/admin/setup', label: 'Settings', icon: 'settings', paths: ['/admin/settings'], corner: true },
  ],
  // Shown as tabs across the top of these four pages.
  pageTabs: [
    { to: '/admin/demo-requests', label: 'Asked for a demo' },
    { to: '/admin/shop-emails', label: 'Shops to email' },
    { to: '/admin/outreach', label: 'Places to go' },
    { to: '/admin/beta-partners', label: 'Partner program' },
  ],
  dashboard: { intro: '', quick: [], sections: [] },
};
