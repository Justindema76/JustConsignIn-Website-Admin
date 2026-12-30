import { Menu, Phone } from 'lucide-react';
import { imageField } from './siteBuilderConfig';
import { SOCIAL_NETWORKS } from '../../config/siteContent';
import './sunwingsLivePreview.css';

function telHref(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  return digits ? `tel:+${digits.startsWith('1') ? digits : `1${digits}`}` : '#';
}

export const headerDefaults = {
  logo: 'https://www.justconsignin.com/images/brand/justconsigin-logo.png',
  brand: 'JustConsignIn',
  nav1Label: 'Features', nav1Url: '/features',
  nav2Label: 'How it works', nav2Url: '/how-it-works',
  nav3Label: 'Pricing', nav3Url: '/pricing',
  nav4Label: 'FAQ', nav4Url: '/faq',
  nav5Label: 'Blog', nav5Url: '/blog',
  nav6Label: 'Partner Program', nav6Url: '/partner-program',
  nav7Label: 'Contact', nav7Url: '/contact',
  buttonText: 'Shopify App Demo',
  buttonUrl: '/shopify-app',
  background: 'white',
};

// JustConsignIn's live header (two rows) and footer. The website only uses a saved header with
// layout 'jci-two-row' and a saved footer with layout 'jci-v2', so these must stay in step with it.
export const jciHeaderDefaults = {
  layout: 'jci-two-row',
  logo: 'https://www.justconsignin.com/images/brand/JustConsignIn-Header-Logo-1000.png', brand: 'JustConsignIn',
  offerOn: 'true', offerLabel: 'Launch offer:', offerText: 'the first 10 stores get',
  offerHighlight: '6 months of Marketplace free', offerButton: 'Claim your spot',
  demoButtonText: 'See the demo store', demoButtonUrl: 'https://justinnovate-test.myshopify.com/',
  buttonText: 'Get the app', buttonUrl: 'https://apps.shopify.com/justconsignin',
  menuLabel: 'All pages',
  nav1Label: 'In-store consignment', nav1Url: '/in-store-consignment',
  nav2Label: 'Online sellers', nav2Url: '/online-sellers',
  nav3Label: 'Features', nav3Url: '/features',
  nav4Label: 'Pricing', nav4Url: '/pricing',
  nav5Label: 'Videos', nav5Url: '/videos',
  nav6Label: 'FAQ', nav6Url: '/faq',
  nav7Label: 'Blog', nav7Url: '/blog',
  nav8Label: '', nav8Url: '',
  accent1Label: 'Partner Program', accent1Url: '/partner-program',
  accent2Label: 'Store redesign', accent2Url: '/store-redesign',
  extra1Label: 'Contact', extra1Url: '/contact',
  extra2Label: 'Demo store', extra2Url: 'https://justinnovate-test.myshopify.com/',
  extra3Label: '', extra3Url: '',
  background: 'white',
};

export const jciFooterDefaults = {
  layout: 'jci-v2',
  logo: 'https://www.justconsignin.com/images/brand/JustConsignIn-Icon-3D.png',
  brand: 'JustConsignIn',
  tagline: 'Consignment management built for Shopify stores.',
  column1Title: 'Explore',
  link1Label: 'In-store consignment', link1Url: '/in-store-consignment',
  link2Label: 'Online sellers', link2Url: '/online-sellers',
  link3Label: 'Features', link3Url: '/features',
  link4Label: 'Pricing', link4Url: '/pricing',
  link5Label: 'Store redesign', link5Url: '/store-redesign',
  link6Label: 'Partner Program', link6Url: '/partner-program',
  column2Title: 'Resources',
  link7Label: 'FAQ', link7Url: '/faq',
  link8Label: 'Blog', link8Url: '/blog',
  link9Label: 'Shopify Tips', link9Url: 'https://www.justindematteis.com/shopify-studio/tips',
  link10Label: 'Videos', link10Url: '/videos',
  link11Label: 'Contact', link11Url: '/contact',
  link12Label: 'Demo store', link12Url: 'https://justinnovate-test.myshopify.com/',
  socialTitle: 'Follow JustConsignIn',
  socialText: 'Product updates, demos, and consignment tips.',
  copyright: 'JustConsignIn. All rights reserved.',
  privacyLabel: 'Privacy', privacyUrl: '/privacy',
  termsLabel: 'Terms', termsUrl: '/terms',
  background: 'dark',
};

export const justinHeaderDefaults = {
  logo: '',
  brand: 'Justin DeMatteis',
  brandFirst: 'Justin',
  brandSecond: 'DeMatteis',
  brandFirstColor: '#0B1F33',
  brandSecondColor: '#2F6BFF',
  // Business menu (2026-11-28 restructure). My Work, Resources, About and Shopify Studio get their dropdowns from the website.
  nav1Label: 'Home', nav1Url: '/',
  nav2Label: 'Services', nav2Url: '/#services',
  nav3Label: 'Shopify Studio', nav3Url: '/shopify-studio',
  nav4Label: 'My Work', nav4Url: '/work',
  nav5Label: 'Resources', nav5Url: '/blog',
  nav6Label: 'About', nav6Url: '/about',
  nav7Label: '', nav7Url: '',
  buttonText: 'Start a Project',
  buttonUrl: '/contact',
  socialIconColor: '#415162',
  socialIconBackground: 'var(--site-surface,#fff)',
  socialIconBorder: 'var(--site-border,#DCE4EC)',
  socialIconHoverColor: '#ffffff',
  socialIconHoverBackground: 'var(--site-primary,#2F6BFF)',
  background: 'white',
}


export const sunwingsHeaderDefaults = {
  logo: 'https://nowsajdmbpxvlvrhopjg.supabase.co/storage/v1/object/public/site-assets/sunwings/1791334339517-SUNWING-site-logo.png',
  brand: 'Sunwings Transport',
  topbarEmphasis: 'Reliable • On-Time • Professional',
  topbarText: 'Moving & delivery from Toronto to Niagara',
  topbarEnabled: 'true',
  logoDesktopWidth: 140,
  logoMobileWidth: 170,
  logoDesktopMaxHeight: 100,
  logoMobileMaxHeight: 90,
  logoOffsetX: 0,
  logoOffsetY: 0,
  headerDesktopHeight: 110,
  headerMobileHeight: 105,
  callButtonEnabled: 'true',
  callButtonText: 'Call Now',
  nav1Label: 'Services', nav1Url: '/services',
  nav2Label: 'Service Areas', nav2Url: '/locations',
  nav3Label: 'Pricing', nav3Url: '/pricing',
  nav4Label: 'Moving Tips', nav4Url: '/blog',
  nav5Label: 'Contact', nav5Url: '/contact',
  nav6Label: '', nav6Url: '',
  nav7Label: '', nav7Url: '',
  buttonText: 'Free Quote',
  buttonUrl: '/contact',
  background: 'white',
};

export const footerDefaults = {
  logo: 'https://www.justconsignin.com/images/brand/justconsigin-logo.png',
  brand: 'JustConsignIn',
  tagline: 'Consignment management built for Shopify stores.',
  column1Title: 'Explore',
  link1Label: 'Features', link1Url: '/features',
  link2Label: 'How it works', link2Url: '/how-it-works',
  link3Label: 'Pricing', link3Url: '/pricing',
  link4Label: 'Partner Program', link4Url: '/partner-program',
  column2Title: 'Resources',
  link5Label: 'FAQ', link5Url: '/faq',
  link6Label: 'Blog', link6Url: '/blog',
  link7Label: 'Contact', link7Url: '/contact',
  link8Label: 'Shopify App Demo', link8Url: '/shopify-app',
  socialTitle: 'Follow JustConsignIn',
  socialText: 'Product updates, demos, and consignment tips.',
  copyright: 'JustConsignIn. All rights reserved.',
  privacyLabel: 'Privacy', privacyUrl: '/privacy',
  termsLabel: 'Terms', termsUrl: '/terms',
  socialIconColor: '#ffffff',
  socialIconBackground: 'rgba(255,255,255,.04)',
  socialIconBorder: 'rgba(255,255,255,.18)',
  socialIconHoverColor: '#ffffff',
  socialIconHoverBackground: 'var(--site-primary,#2F6BFF)',
  background: 'dark',
};

export const justinFooterDefaults = {
  logo: '',
  brand: 'Justin DeMatteis',
  tagline: 'Web development, e-commerce and custom business solutions. Hamilton, Ontario, Canada.',
  column1Title: 'Services',
  link1Label: 'Web development', link1Url: '/#web',
  link2Label: 'E-commerce', link2Url: '/#commerce',
  link3Label: 'Custom applications', link3Url: '/#apps',
  link4Label: 'Automation', link4Url: '/#automation',
  column2Title: 'Explore',
  link5Label: 'Shopify Studio', link5Url: '/shopify-studio',
  link6Label: 'My work', link6Url: '/work',
  link7Label: 'Resources', link7Url: '/blog',
  link8Label: 'About', link8Url: '/about',
  socialTitle: 'Connect',
  socialText: 'Start a project, or find me on LinkedIn and GitHub.',
  copyright: 'Justin DeMatteis. All rights reserved.',
  privacyLabel: 'Privacy', privacyUrl: '/privacy',
  termsLabel: 'Terms', termsUrl: '/terms',
  socialIconColor: '#ffffff',
  socialIconBackground: 'rgba(255,255,255,.04)',
  socialIconBorder: 'rgba(255,255,255,.18)',
  socialIconHoverColor: '#ffffff',
  socialIconHoverBackground: 'var(--site-primary,#2F6BFF)',
  background: 'dark',
};

export const sunwingsFooterDefaults = {
  logo: 'https://nowsajdmbpxvlvrhopjg.supabase.co/storage/v1/object/public/site-assets/sunwings/1791334339517-SUNWING-site-logo.png',
  brand: 'Sunwings Transport',
  ctaTitle: 'Ready when you are.',
  ctaPrimaryText: 'Request a Quote',
  ctaPrimaryAction: 'quote',
  ctaPrimaryUrl: '#quote',
  ctaSecondaryText: 'Call',
  tagline: 'Reliable • On-Time • Professional. Moving, delivery and commercial transport from Toronto to Niagara.',
  column1Title: 'Services',
  link1Label: 'Residential Moving', link1Url: '/services/residential-moving',
  link2Label: 'Furniture Delivery', link2Url: '/services/furniture-delivery',
  link3Label: 'Commercial Transport', link3Url: '/services/commercial-transport',
  link4Label: 'All Services', link4Url: '/services',
  column2Title: 'Service Areas',
  link5Label: 'Toronto', link5Url: '/locations/toronto',
  link6Label: 'Hamilton', link6Url: '/locations/hamilton',
  link7Label: 'Niagara Falls', link7Url: '/locations/niagara-falls',
  link8Label: 'All Areas', link8Url: '/locations',
  socialTitle: 'Sunwings Transport',
  socialText: 'Moving, delivery and transport across Toronto, GTA, Hamilton and Niagara.',
  copyright: 'Sunwings Transport. All rights reserved.',
  privacyLabel: 'Privacy', privacyUrl: '/privacy',
  termsLabel: '', termsUrl: '',
  background: 'dark',
};

export const justinProjectRequestDefaults = {
  id: 'project-request',
  tabLabel: 'Start a Project',
  mobileLabel: 'Start a Project',
  eyebrow: 'Project request',
  title: 'Send a project request.',
  description: 'Share the problem, the systems involved, your timeline, and what you want the finished solution to do.',
  websiteLabel: 'Website',
  serviceLabel: 'Service needed',
  budgetLabel: 'Budget range',
  timelineLabel: 'Timeline',
  messageLabel: 'Project details',
  messagePlaceholder: 'What are you doing manually now? What systems are involved? What do you want the finished solution to do?',
  consentLabel: 'You can contact me about this request.',
  submitLabel: 'Send Service Request',
  submittingLabel: 'Sending request…',
  successTitle: 'Request received.',
  successMessage: 'I have your project details and will review the right next step.',
  nextStepTitle: 'What happens next?',
  nextStepText: 'Your request is saved, organized by service type, and sent to me for review.',
  privacyText: 'By submitting, you are asking Justin DeMatteis to contact you about this project request.',
  errorMessage: 'Unable to submit your request right now.',
  closeLabel: 'Close',
  primary: '#2F6BFF',
  primaryHover: '#2458D8',
  primaryDark: '#1748BE',
};

const backgroundOptions = [
  { label: 'White', value: 'white' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

function previewClick(event) { event.preventDefault(); }

function CssColorField({ field, value, onChange }) {
  const raw = value || '';
  const pickerValue = /^#[0-9a-f]{6}$/i.test(raw) ? raw : '#000000';
  return <label className="global-css-color-field">
    <span>{field.label}</span>
    <div>
      <input type="color" value={pickerValue} onChange={event => onChange(event.target.value)} aria-label={field.label}/>
      <input type="text" value={raw} onChange={event => onChange(event.target.value)} placeholder="#000000 or any CSS colour"/>
    </div>
  </label>;
}

const cssColorField = label => ({
  type: 'custom',
  label,
  render: props => <CssColorField {...props}/>,
});

export function globalConfigFor(type, siteKey = 'justconsignin', socialLinks = {}) {
  const isJustin = siteKey === 'justindematteis';
  const isSunwings = siteKey === 'sunwings';
  const isJci = !isJustin && !isSunwings;
  const activeHeaderDefaults = isJustin ? justinHeaderDefaults : isSunwings ? sunwingsHeaderDefaults : jciHeaderDefaults;
  const activeFooterDefaults = isJustin ? justinFooterDefaults : isSunwings ? sunwingsFooterDefaults : jciFooterDefaults;
  const socialOrder = ['linkedin','github','instagram','facebook','youtube','tiktok'];
  const activeSocial = socialOrder
    .map(key => SOCIAL_NETWORKS.find(network => network.key === key))
    .filter(Boolean)
    .filter(network => socialLinks?.[network.key]?.url && socialLinks?.[network.key]?.enabled !== false);

  if (type === 'project-request') {
    const defaults = justinProjectRequestDefaults;
    return {
      categories: { global: { title: 'Global Project Request Drawer', components: ['ProjectRequestBlock'] } },
      components: {
        ProjectRequestBlock: {
          label: 'Project Request Drawer',
          fields: {
            tabLabel: { type: 'text', label: 'Desktop tab label' },
            mobileLabel: { type: 'text', label: 'Mobile button label' },
            eyebrow: { type: 'text', label: 'Eyebrow' },
            title: { type: 'text', label: 'Drawer heading' },
            description: { type: 'textarea', label: 'Drawer description' },
            websiteLabel: { type: 'text', label: 'Website field label' },
            serviceLabel: { type: 'text', label: 'Service field label' },
            budgetLabel: { type: 'text', label: 'Budget field label' },
            timelineLabel: { type: 'text', label: 'Timeline field label' },
            messageLabel: { type: 'text', label: 'Project details field label' },
            messagePlaceholder: { type: 'textarea', label: 'Project details placeholder' },
            consentLabel: { type: 'text', label: 'Consent checkbox text' },
            nextStepTitle: { type: 'text', label: 'Next step heading' },
            nextStepText: { type: 'textarea', label: 'Next step text' },
            submitLabel: { type: 'text', label: 'Submit button text' },
            submittingLabel: { type: 'text', label: 'Submitting button text' },
            successTitle: { type: 'text', label: 'Success heading' },
            successMessage: { type: 'textarea', label: 'Success text' },
            privacyText: { type: 'textarea', label: 'Privacy / consent footer' },
            errorMessage: { type: 'text', label: 'Error message' },
            closeLabel: { type: 'text', label: 'Close button text' },
            primary: cssColorField('Primary colour'),
            primaryHover: cssColorField('Primary hover colour'),
            primaryDark: cssColorField('Primary dark colour'),
          },
          defaultProps: defaults,
          render: raw => {
            const p = { ...defaults, ...raw };
            return <div style={{
              '--drawer-primary': p.primary || '#2F6BFF',
              maxWidth:'760px',
              margin:'0 auto',
              border:'1px solid #dce4ec',
              borderRadius:'18px',
              overflow:'hidden',
              background:'#fff',
              boxShadow:'0 16px 40px rgba(18,40,60,.08)',
            }}>
              <div style={{padding:'24px 26px',borderBottom:'1px solid #e4e9ee'}}>
                <span style={{display:'inline-flex',padding:'7px 12px',borderRadius:'999px',background:'#eaf2ff',color:'var(--drawer-primary)',fontSize:'11px',fontWeight:900,letterSpacing:'.08em',textTransform:'uppercase'}}>{p.eyebrow}</span>
                <h2 style={{margin:'14px 0 8px',fontSize:'36px',lineHeight:1.05}}>{p.title}</h2>
                <p style={{margin:0,color:'#66727e',lineHeight:1.55}}>{p.description}</p>
              </div>
              <div style={{padding:'22px 26px',display:'grid',gap:'12px'}}>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'12px'}}>
                  <div style={{height:'48px',border:'1px solid #d7dce1',borderRadius:'10px',background:'#f8fafc'}} />
                  <div style={{height:'48px',border:'1px solid #d7dce1',borderRadius:'10px',background:'#f8fafc'}} />
                </div>
                <div style={{height:'48px',border:'1px solid #d7dce1',borderRadius:'10px',background:'#f8fafc'}} />
                <div style={{height:'120px',border:'1px solid #d7dce1',borderRadius:'10px',background:'#f8fafc'}} />
                <div style={{padding:'13px 14px',border:'1px solid #dfe5ea',borderRadius:'10px',background:'#f7f9fb'}}>
                  <strong style={{display:'block',fontSize:'12px'}}>{p.nextStepTitle}</strong>
                  <span style={{display:'block',marginTop:'4px',color:'#6d7782',fontSize:'11px'}}>{p.nextStepText}</span>
                </div>
                <button type="button" style={{height:'48px',border:0,borderRadius:'10px',background:'var(--drawer-primary)',color:'#fff',fontWeight:900}}>{p.submitLabel}</button>
              </div>
            </div>;
          },
        },
      },
    };
  }

  if (type === 'header' && isJci) {
    const text = label => ({ type: 'text', label });
    const pair = (prefix, n, name) => ({ [`${prefix}${n}Label`]: text(`${name} ${n}: words`), [`${prefix}${n}Url`]: text(`${name} ${n}: link`) });
    return {
      categories: { global: { title: 'Global Header', components: ['HeaderBlock'] } },
      components: {
        HeaderBlock: {
          label: 'Website Header',
          fields: {
            offerOn: { type: 'select', label: 'Offer bar at the very top', options: [{label:'Show',value:'true'},{label:'Hide',value:'false'}] },
            offerLabel: text('Offer bar: bold start'),
            offerText: text('Offer bar: words'),
            offerHighlight: text('Offer bar: pink words'),
            offerButton: text('Offer bar: button (opens the demo form)'),
            logo: { ...imageField, label: 'Logo' },
            demoButtonText: text('Top row: white button words'),
            demoButtonUrl: text('Top row: white button link'),
            buttonText: text('Top row: purple button words'),
            buttonUrl: text('Top row: purple button link'),
            menuLabel: text('Second row: menu button words'),
            ...[1,2,3,4,5,6,7,8].reduce((all, n) => ({ ...all, ...pair('nav', n, 'Second row link') }), {}),
            ...pair('accent', 1, 'Right-side link'),
            ...pair('accent', 2, 'Right-side link (pink)'),
            ...[1,2,3].reduce((all, n) => ({ ...all, ...pair('extra', n, 'Only in the menu') }), {}),
          },
          defaultProps: jciHeaderDefaults,
          render: raw => {
            const p = { ...jciHeaderDefaults, ...raw, layout: 'jci-two-row' };
            const pick = (prefix, count) => Array.from({ length: count }, (_, i) => [p[`${prefix}${i + 1}Label`], p[`${prefix}${i + 1}Url`]]).filter(([label, url]) => label && url);
            const row = pick('nav', 8); const accents = pick('accent', 2); const all = [...row, ...accents, ...pick('extra', 3)];
            const linkStyle = { color: '#14162b', fontWeight: 700, fontSize: 14, textDecoration: 'none', whiteSpace: 'nowrap' };
            return <div style={{ fontFamily: 'Inter, system-ui, sans-serif', background: '#fff' }}>
              {String(p.offerOn) !== 'false' && <div style={{ background: '#14162b', color: '#fff', fontSize: 13, padding: '9px 16px', display: 'flex', gap: 12, justifyContent: 'center', alignItems: 'center' }}>
                <span>{p.offerLabel && <b>{p.offerLabel} </b>}{p.offerText} {p.offerHighlight && <b style={{ color: '#ff8bd0' }}>{p.offerHighlight}</b>}.</span>
                {p.offerButton && <span style={{ background: 'linear-gradient(90deg,#5b2fd6,#e8399a)', borderRadius: 999, padding: '5px 12px', fontWeight: 700 }}>{p.offerButton}</span>}
              </div>}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '16px 24px', borderBottom: '1px solid #f0edf7' }}>
                {p.logo ? <img src={p.logo} alt="" style={{ height: 34 }}/> : <strong>{p.brand}</strong>}
                <span style={{ marginLeft: 'auto' }}/>
                {p.demoButtonText && <span style={{ border: '1.5px solid #14162b', borderRadius: 8, padding: '9px 14px', fontWeight: 700, fontSize: 14 }}>{p.demoButtonText}</span>}
                {p.buttonText && <span style={{ background: 'linear-gradient(90deg,#5b2fd6,#e8399a)', color: '#fff', borderRadius: 8, padding: '10px 14px', fontWeight: 700, fontSize: 14 }}>{p.buttonText}</span>}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 20, padding: '12px 24px', borderBottom: '1px solid #ece8f5', flexWrap: 'wrap' }}>
                <span style={linkStyle} title={all.map(([label]) => label).join(', ')}><Menu size={16} style={{ verticalAlign: '-3px' }}/> {p.menuLabel || 'All pages'}</span>
                {row.map(([label, url], i) => <a key={i} href={url} onClick={previewClick} style={linkStyle}>{label}</a>)}
                <span style={{ marginLeft: 'auto' }}/>
                {accents.map(([label, url], i) => <a key={i} href={url} onClick={previewClick} style={{ ...linkStyle, color: i === accents.length - 1 ? '#e8399a' : '#14162b' }}>{label}</a>)}
              </div>
              <p style={{ margin: 0, padding: '12px 24px', fontSize: 13, color: '#5d6470' }}>The “{p.menuLabel || 'All pages'}” menu lists: {all.map(([label]) => label).join(' · ')}</p>
            </div>;
          },
        },
      },
    };
  }

  if (type === 'header') {
    return {
      categories: { global: { title: 'Global Header', components: ['HeaderBlock'] } },
      components: {
        HeaderBlock: {
          label: 'Website Header',
          fields: {
            logo: { ...imageField, label: 'Logo' },
            ...(isSunwings ? {
              topbarEmphasis: { type: 'text', label: 'Top bar emphasis' },
              topbarText: { type: 'text', label: 'Top bar text' },
              topbarEnabled: { type: 'select', label: 'Show top bar', options: [{label:'Yes',value:'true'},{label:'No',value:'false'}] },
              logoDesktopWidth: { type: 'number', label: 'Logo width — desktop (px)', min: 40, max: 400 },
              logoMobileWidth: { type: 'number', label: 'Logo width — mobile (px)', min: 40, max: 300 },
              logoDesktopMaxHeight: { type: 'number', label: 'Logo max height — desktop (px)', min: 40, max: 220 },
              logoMobileMaxHeight: { type: 'number', label: 'Logo max height — mobile (px)', min: 40, max: 180 },
              logoOffsetX: { type: 'number', label: 'Logo horizontal position (px)', min: -100, max: 100 },
              logoOffsetY: { type: 'number', label: 'Logo vertical position (px)', min: -100, max: 100 },
              headerDesktopHeight: { type: 'number', label: 'Header height — desktop (px)', min: 70, max: 220 },
              headerMobileHeight: { type: 'number', label: 'Header height — mobile (px)', min: 70, max: 180 },
              callButtonEnabled: { type: 'select', label: 'Show Call Now button', options: [{label:'Yes',value:'true'},{label:'No',value:'false'}] },
              callButtonText: { type: 'text', label: 'Call button text' },
            } : {}),
            ...(isJustin ? {
              brandFirst: { type: 'text', label: 'Brand first part' },
              brandFirstColor: { type: 'text', label: 'Brand first colour' },
              brandSecond: { type: 'text', label: 'Brand second part' },
              brandSecondColor: { type: 'text', label: 'Brand second colour' },
            } : {
              brand: { type: 'text', label: 'Brand name' },
            }),
            nav1Label: { type: 'text', label: 'Link 1 label' }, nav1Url: { type: 'text', label: 'Link 1 URL' },
            nav2Label: { type: 'text', label: 'Link 2 label' }, nav2Url: { type: 'text', label: 'Link 2 URL' },
            nav3Label: { type: 'text', label: 'Link 3 label' }, nav3Url: { type: 'text', label: 'Link 3 URL' },
            nav4Label: { type: 'text', label: 'Link 4 label' }, nav4Url: { type: 'text', label: 'Link 4 URL' },
            nav5Label: { type: 'text', label: 'Link 5 label' }, nav5Url: { type: 'text', label: 'Link 5 URL' },
            nav6Label: { type: 'text', label: 'Link 6 label' }, nav6Url: { type: 'text', label: 'Link 6 URL' },
            nav7Label: { type: 'text', label: 'Link 7 label' }, nav7Url: { type: 'text', label: 'Link 7 URL' },
            buttonText: { type: 'text', label: 'Button text' },
            buttonUrl: { type: 'text', label: 'Button URL' },
            ...(isJustin ? {
              socialIconColor: cssColorField('Social icon colour'),
              socialIconBackground: cssColorField('Social icon background'),
              socialIconBorder: cssColorField('Social icon border'),
              socialIconHoverColor: cssColorField('Social icon hover colour'),
              socialIconHoverBackground: cssColorField('Social icon hover background'),
            } : {}),
            background: { type: 'select', label: 'Background', options: backgroundOptions },
          },
          defaultProps: activeHeaderDefaults,
          render: raw => {
            const p = { ...activeHeaderDefaults, ...raw };
            const links = Array.from({ length: 7 }, (_, i) => [p[`nav${i + 1}Label`], p[`nav${i + 1}Url`]]).filter(([label]) => label);

            if (isSunwings) {
              const headerVars = {
                '--logo-desktop-width': `${Number(p.logoDesktopWidth) || 140}px`,
                '--logo-desktop-max-height': `${Number(p.logoDesktopMaxHeight) || 100}px`,
                '--header-desktop-height': `${Number(p.headerDesktopHeight) || 110}px`,
              };
              return <div className="sunwings-live-preview">
                {String(p.topbarEnabled) !== 'false' && <div className="topbar">
                  <div className="container"><span><b>{p.topbarEmphasis}</b>{p.topbarText ? <> — {p.topbarText}</> : null}</span></div>
                </div>}
                <header className="site">
                  <div className="container nav">
                    <a className="logo" href="/" onClick={previewClick} style={{transform:`translate(${Number(p.logoOffsetX)||0}px,${Number(p.logoOffsetY)||0}px)`, ...headerVars}}>
                      {p.logo ? <img src={p.logo} alt=""/> : <strong>{p.brand}</strong>}
                    </a>
                    <nav className="nav-links">{links.map(([label,url],i)=><a key={i} href={url || '#'} onClick={previewClick}>{label}</a>)}</nav>
                    <div className="nav-cta">
                      {String(p.callButtonEnabled) !== 'false' && <a className="btn btn-accent header-call" href="#" onClick={previewClick}><Phone size={17}/>{p.callButtonText || 'Call Now'}</a>}
                    </div>
                  </div>
                </header>
              </div>;
            }

            return <div>
              <div className={`global-header-preview global-theme-${p.background || 'white'}`}>
              <a className="global-preview-brand" href="/" onClick={previewClick}>
                {p.logo ? <img src={p.logo} alt=""/> : null}
                {isJustin
                  ? <strong><span style={{color:p.brandFirstColor || '#0B1F33'}}>{p.brandFirst || 'Justin'}</span>{' '}<span style={{color:p.brandSecondColor || '#2F6BFF'}}>{p.brandSecond || 'DeMatteis'}</span></strong>
                  : <strong>{p.brand}</strong>}
              </a>
              <nav>{links.map(([label,url],i)=><a key={i} href={url || '#'} onClick={previewClick}>{label}{['/work','/ai-development'].includes(url) ? ' ▾' : ''}</a>)}</nav>
              {isJustin && activeSocial.length > 0 && <div className="global-social-preview" style={{
                '--preview-social-color':p.socialIconColor,
                '--preview-social-background':p.socialIconBackground,
                '--preview-social-border':p.socialIconBorder,
                '--preview-social-hover-color':p.socialIconHoverColor,
                '--preview-social-hover-background':p.socialIconHoverBackground,
              }}>{activeSocial.map(network => <a key={network.key} href={socialLinks[network.key].url} onClick={previewClick} aria-label={network.label}><img src={network.icon} alt=""/></a>)}</div>}
              {p.buttonText && <a className="global-preview-button" href={p.buttonUrl || '#'} onClick={previewClick}>{p.buttonText}</a>}
              <span className="global-mobile-menu"><Menu size={24}/></span>
            </div></div>;
          },
        },
      },
    };
  }

  const footer = {
    categories: { global: { title: 'Global Footer', components: ['FooterBlock'] } },
    components: {
      FooterBlock: {
        label: 'Website Footer',
        fields: {
          logo: { ...imageField, label: 'Logo' },
          brand: { type: 'text', label: 'Brand name' },
          tagline: { type: 'text', label: 'Tagline' },
          ...(isSunwings ? {
            ctaTitle: { type: 'text', label: 'CTA band heading' },
            ctaPrimaryText: { type: 'text', label: 'CTA primary button text' },
            ctaPrimaryAction: { type: 'select', label: 'CTA primary button action', options: [{label:'Open quote drawer',value:'quote'},{label:'Go to URL',value:'link'}] },
            ctaPrimaryUrl: { type: 'text', label: 'CTA primary button URL' },
            ctaSecondaryText: { type: 'text', label: 'CTA call button text' },
          } : {}),
          column1Title: { type: 'text', label: 'Column 1 title' },
          link1Label: { type: 'text', label: 'Link 1 label' }, link1Url: { type: 'text', label: 'Link 1 URL' },
          link2Label: { type: 'text', label: 'Link 2 label' }, link2Url: { type: 'text', label: 'Link 2 URL' },
          link3Label: { type: 'text', label: 'Link 3 label' }, link3Url: { type: 'text', label: 'Link 3 URL' },
          link4Label: { type: 'text', label: 'Link 4 label' }, link4Url: { type: 'text', label: 'Link 4 URL' },
          column2Title: { type: 'text', label: 'Column 2 title' },
          link5Label: { type: 'text', label: 'Link 5 label' }, link5Url: { type: 'text', label: 'Link 5 URL' },
          link6Label: { type: 'text', label: 'Link 6 label' }, link6Url: { type: 'text', label: 'Link 6 URL' },
          link7Label: { type: 'text', label: 'Link 7 label' }, link7Url: { type: 'text', label: 'Link 7 URL' },
          link8Label: { type: 'text', label: 'Link 8 label' }, link8Url: { type: 'text', label: 'Link 8 URL' },
          ...(isJci ? {
            link9Label: { type: 'text', label: 'Link 9 label' }, link9Url: { type: 'text', label: 'Link 9 URL' },
            link10Label: { type: 'text', label: 'Link 10 label' }, link10Url: { type: 'text', label: 'Link 10 URL' },
            link11Label: { type: 'text', label: 'Link 11 label' }, link11Url: { type: 'text', label: 'Link 11 URL' },
            link12Label: { type: 'text', label: 'Link 12 label' }, link12Url: { type: 'text', label: 'Link 12 URL' },
          } : {}),
          socialTitle: { type: 'text', label: 'Social heading' },
          socialText: { type: 'text', label: 'Social text' },
          copyright: { type: 'text', label: 'Copyright text' },
          privacyLabel: { type: 'text', label: 'Privacy label' }, privacyUrl: { type: 'text', label: 'Privacy URL' },
          termsLabel: { type: 'text', label: 'Terms label' }, termsUrl: { type: 'text', label: 'Terms URL' },
          ...(isJustin ? {
            socialIconColor: cssColorField('Social icon colour'),
            socialIconBackground: cssColorField('Social icon background'),
            socialIconBorder: cssColorField('Social icon border'),
            socialIconHoverColor: cssColorField('Social icon hover colour'),
            socialIconHoverBackground: cssColorField('Social icon hover background'),
          } : {}),
          background: { type: 'select', label: 'Background', options: backgroundOptions },
        },
        defaultProps: activeFooterDefaults,
        render: raw => {
          const p = { ...activeFooterDefaults, ...raw };
          const col1 = (isJci ? [1,2,3,4,5,6] : [1,2,3,4]).map(i => [p[`link${i}Label`], p[`link${i}Url`]]).filter(([label]) => label);
          const col2 = (isJci ? [7,8,9,10,11,12] : [5,6,7,8]).map(i => [p[`link${i}Label`], p[`link${i}Url`]]).filter(([label]) => label);

          if (isSunwings) {
            const col1Links = col1.length ? col1 : [['Residential Moving','/services/residential-moving'],['Furniture Delivery','/services/furniture-delivery'],['Commercial Transport','/services/commercial-transport'],['All Services','/services']];
            const col2Links = col2.length ? col2 : [['Toronto','/locations/toronto'],['Hamilton','/locations/hamilton'],['Niagara Falls','/locations/niagara-falls'],['All Areas','/locations']];
            return <div className="sunwings-live-preview">
              <section className="cta-band">
                <div className="container">
                  <h2>{p.ctaTitle}</h2>
                  <div className="cta-actions">
                    {p.ctaPrimaryText && <a className="btn btn-navy" href="#" onClick={previewClick}>{p.ctaPrimaryText}</a>}
                    {p.ctaSecondaryText && <a className="btn btn-line" href="#" onClick={previewClick}>{p.ctaSecondaryText} 647-526-5132</a>}
                  </div>
                </div>
              </section>
              <footer>
                <div className="container">
                  <div className="foot">
                    <div>
                      {p.logo ? <a href="/" onClick={previewClick} aria-label={p.brand}><img className="foot-logo" src={p.logo} alt={p.brand}/></a> : <h3>{p.brand}</h3>}
                      <p>{p.tagline}</p>
                      {activeSocial.length > 0 && <div className="footer-social-icons">
                        {activeSocial.map(network => <a key={network.key} className="footer-social-icon" href={socialLinks[network.key].url} onClick={previewClick} aria-label={network.label}><img src={network.icon} alt=""/></a>)}
                      </div>}
                    </div>
                    <div>
                      <h4>{p.column1Title}</h4>
                      {col1Links.map(([l,u],i)=><a href={u || '#'} onClick={previewClick} key={i}>{l}</a>)}
                    </div>
                    <div>
                      <h4>{p.column2Title}</h4>
                      {col2Links.map(([l,u],i)=><a href={u || '#'} onClick={previewClick} key={i}>{l}</a>)}
                    </div>
                    <div>
                      <h4>{p.socialTitle}</h4>
                      <a href="#" onClick={previewClick}>Pricing</a>
                      <a href="#" onClick={previewClick}>Moving Tips</a>
                      <a href="#" onClick={previewClick}>Contact</a>
                    </div>
                  </div>
                  <div className="foot-bottom">
                    <span>© {new Date().getFullYear()} {p.copyright}</span>
                    <span>{p.privacyLabel && <a href={p.privacyUrl || '#'} onClick={previewClick}>{p.privacyLabel}</a>}{p.termsLabel && <a href={p.termsUrl || '#'} onClick={previewClick}>{p.termsLabel}</a>}</span>
                  </div>
                </div>
              </footer>
            </div>;
          }

          return <footer className={`global-footer-preview global-theme-${p.background || 'light'}`}>
            <div className="global-footer-grid">
              <div><a className="global-preview-brand" href="/" onClick={previewClick}>{p.logo ? <img src={p.logo} alt=""/> : null}<strong>{p.brand}</strong></a><p>{p.tagline}</p></div>
              <div className="global-footer-links"><strong>{p.column1Title}</strong>{col1.map(([l,u],i)=><a href={u || '#'} onClick={previewClick} key={i}>{l}</a>)}</div>
              <div className="global-footer-links"><strong>{p.column2Title}</strong>{col2.map(([l,u],i)=><a href={u || '#'} onClick={previewClick} key={i}>{l}</a>)}</div>
              <div><strong>{p.socialTitle}</strong><p>{p.socialText}</p>{activeSocial.length > 0
                ? <div className="global-social-preview" style={isJustin ? {
                    '--preview-social-color':p.socialIconColor,
                    '--preview-social-background':p.socialIconBackground,
                    '--preview-social-border':p.socialIconBorder,
                    '--preview-social-hover-color':p.socialIconHoverColor,
                    '--preview-social-hover-background':p.socialIconHoverBackground,
                  } : undefined}>{activeSocial.map(network => <a key={network.key} href={socialLinks[network.key].url} onClick={previewClick} aria-label={network.label}><img src={network.icon} alt=""/></a>)}</div>
                : <div className="global-social-placeholder">No enabled social links</div>}</div>
            </div>
            <div className="global-footer-bottom"><span>© {new Date().getFullYear()} {p.copyright}</span><span><a href={p.privacyUrl} onClick={previewClick}>{p.privacyLabel}</a><a href={p.termsUrl} onClick={previewClick}>{p.termsLabel}</a></span></div>
          </footer>;
        },
      },
    },
  };
  if (isJci) {
    // JustConsignIn's footer has two columns of six links: show each column title above its own links.
    const fields = footer.components.FooterBlock.fields;
    const order = ['logo', 'brand', 'tagline', 'column1Title', ...[1,2,3,4,5,6].flatMap(n => [`link${n}Label`, `link${n}Url`]), 'column2Title', ...[7,8,9,10,11,12].flatMap(n => [`link${n}Label`, `link${n}Url`])];
    footer.components.FooterBlock.fields = { ...Object.fromEntries(order.filter(key => fields[key]).map(key => [key, fields[key]])), ...fields };
  }
  return footer;
}

export function defaultGlobalData(type, siteKey = 'justconsignin') {
  const isJustin = siteKey === 'justindematteis';
  const isSunwings = siteKey === 'sunwings';
  if (type === 'project-request') {
    return {
      content: [{ type: 'ProjectRequestBlock', props: { id: 'project-request', ...justinProjectRequestDefaults } }],
      root: { props: {} },
    };
  }
  const defaults = type === 'header'
    ? (isJustin ? justinHeaderDefaults : isSunwings ? sunwingsHeaderDefaults : jciHeaderDefaults)
    : (isJustin ? justinFooterDefaults : isSunwings ? sunwingsFooterDefaults : jciFooterDefaults);
  return {
    content: [{ type: type === 'header' ? 'HeaderBlock' : 'FooterBlock', props: { id: `global-${type}`, ...defaults } }],
    root: { props: {} },
  };
}
