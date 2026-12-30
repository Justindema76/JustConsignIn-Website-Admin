import { useEffect, useState } from 'react';
import { ChevronRight, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AdminAuthContext';
import { loadDemoRequests } from '../../features/demo-requests/demoRequests.service';
import { loadShopEmails } from '../../features/shop-emails/shopEmails.service';
import { adminFetch, parseJsonResponse } from '../../services/apiClient';
import { loadSocialAutomation } from '../../services/socialAutomationService';
import { getSiteIcon } from '../icons';

// JustConsignIn's Home, Website, Social and Settings: short lists that say what each page is for.

function Row({ icon, count, warn, title, copy, to, href, onClick }) {
  const Icon = icon && getSiteIcon(icon);
  const inside = <>
    {count !== undefined ? <span className={`jci-row-count ${warn ? 'warn' : ''}`}>{count}</span> : Icon && <span className="jci-row-icon"><Icon size={21}/></span>}
    <span className="jci-row-text"><strong>{title}</strong><small>{copy}</small></span>
    <ChevronRight size={18} className="jci-row-go"/>
  </>;
  if (to) return <Link className="jci-row" to={to}>{inside}</Link>;
  if (href) return <a className="jci-row" href={href} target="_blank" rel="noreferrer">{inside}</a>;
  return <button className="jci-row" type="button" onClick={onClick}>{inside}</button>;
}

const List = ({ rows }) => <div className="jci-list">{rows.map(row => <Row key={row.title + (row.to || '')} {...row}/>)}</div>;
const Section = ({ title, children }) => <section className="jci-section"><h2>{title}</h2>{children}</section>;
const Head = ({ title, copy }) => <div className="jci-head"><h1>{title}</h1><p>{copy}</p></div>;
const plural = (count, one, many) => (count === 1 ? one : many);
const names = rows => rows.slice(0, 2).join(', ') + (rows.length > 2 ? ` and ${rows.length - 2} more` : '');
const demoName = item => item.business_name || [item.first_name, item.last_name].filter(Boolean).join(' ') || 'No name';

// One person or shop: go straight to them. Several: go to the list.
const linkTo = (page, rows) => (rows.length === 1 ? `${page}?open=${rows[0].id}` : page);

// Each check loads by itself, so one that fails doesn't hide the others.
function todoRows({ demos, shops, google }) {
  const rows = [];
  if (Array.isArray(demos)) {
    const replied = demos.filter(item => item.reply_unseen);
    const fresh = demos.filter(item => !item.reply_unseen && item.status === 'new');
    const open = demos.filter(item => !item.reply_unseen && ['contacted', 'scheduled'].includes(item.status));
    if (replied.length) rows.push({ count: replied.length, title: plural(replied.length, 'Demo lead wrote back', 'Demo leads wrote back'), copy: `${names(replied.map(demoName))}. Tap to read it.`, to: linkTo('/admin/demo-requests', replied) });
    if (fresh.length) rows.push({ count: fresh.length, title: plural(fresh.length, 'New demo request', 'New demo requests'), copy: `${names(fresh.map(demoName))}. Not answered yet.`, to: linkTo('/admin/demo-requests', fresh) });
    if (open.length) rows.push({ count: open.length, title: plural(open.length, 'Demo request still open', 'Demo requests still open'), copy: `${names(open.map(demoName))}. Reply or set a follow-up.`, to: linkTo('/admin/demo-requests', open) });
  }
  if (Array.isArray(shops)) {
    const replied = shops.filter(item => item.reply_unseen && item.replied_at);
    const automatic = shops.filter(item => item.reply_unseen && !item.replied_at);
    const ready = shops.filter(item => item.status === 'draft');
    if (replied.length) rows.push({ count: replied.length, title: plural(replied.length, 'Shop wrote back', 'Shops wrote back'), copy: `${names(replied.map(item => item.name))}. Tap to read it.`, to: linkTo('/admin/shop-emails', replied) });
    if (automatic.length) rows.push({ count: automatic.length, title: plural(automatic.length, 'Automatic reply', 'Automatic replies'), copy: `${names(automatic.map(item => item.name))}. Not from a person.`, to: linkTo('/admin/shop-emails', automatic) });
    if (ready.length) rows.push({ count: ready.length, title: plural(ready.length, 'Email ready to check', 'Emails ready to check'), copy: 'To shops that could use your app', to: '/admin/shop-emails' });
  }
  if (google && google.canConnect && !google.googleConnected) rows.push({ count: '!', warn: true, title: 'Analytics is off', copy: 'Sign in to Google once to turn it on', to: '/admin/jci-analytics' });
  const failed = [[demos, 'Demo requests', '/admin/demo-requests'], [shops, 'Shops to email', '/admin/shop-emails'], [google, 'Analytics', '/admin/jci-analytics']].filter(([value]) => value === false);
  failed.forEach(([, title, to]) => rows.push({ count: '!', warn: true, title: `${title} didn’t load`, copy: 'Open the page to try again', to }));
  return rows;
}

export function JciHome() {
  const { accessToken } = useAuth();
  const [todo, setTodo] = useState({});
  useEffect(() => {
    if (!accessToken) return undefined;
    let active = true;
    const put = (key, load) => load.then(value => active && setTodo(now => ({ ...now, [key]: value }))).catch(() => active && setTodo(now => ({ ...now, [key]: false })));
    put('demos', loadDemoRequests(accessToken));
    put('shops', loadShopEmails(accessToken).then(data => data.leads));
    put('google', adminFetch('/api/admin/jci-analytics?site=justconsignin&days=7', {}, accessToken).then(response => parseJsonResponse(response, 'Unable to load Analytics.')));
    return () => { active = false; };
  }, [accessToken]);
  const rows = todoRows(todo);
  const loading = ['demos', 'shops', 'google'].some(key => todo[key] === undefined);

  return <div className="jci-pages">
    <Head title="What needs you" copy="JustConsignIn, right now"/>
    {rows.length ? <List rows={rows}/> : <div className="jci-list"><p className="jci-empty">{loading ? 'Checking…' : 'Nothing needs you right now.'}</p></div>}
    <div className="jci-two">
      <Section title="Do something"><List rows={[
        { icon: 'pen', title: 'Write a blog post', copy: 'Goes on justconsignin.com', to: '/admin/blog/new' },
        { icon: 'calendar', title: 'Make a social post', copy: 'Instagram, Facebook, TikTok, YouTube', to: '/admin/social-automation/new' },
        { icon: 'panels', title: 'Change a website page', copy: 'Words, photos and buttons', to: '/admin/website/pages' },
      ]}/></Section>
      <Section title="Where things are"><List rows={[
        { icon: 'users', title: 'Leads', copy: 'People who want the app, and shops to ask', to: '/admin/demo-requests' },
        { icon: 'share', title: 'Social', copy: 'Your posts and social links', to: '/admin/social-home' },
        { icon: 'chart', title: 'Analytics', copy: 'Who visits and how they find you', to: '/admin/jci-analytics' },
      ]}/></Section>
    </div>
  </div>;
}

export function JciWebsite() {
  return <div className="jci-pages">
    <Head title="Website" copy="Everything people see on justconsignin.com"/>
    <div className="jci-two">
      <Section title="What it says"><List rows={[
        { icon: 'file', title: 'Pages', copy: 'Home, Features, How It Works and the rest', to: '/admin/website/pages' },
        { icon: 'book', title: 'Blog posts', copy: 'Write and edit articles', to: '/admin/blog' },
        { icon: 'video', title: 'Videos', copy: 'The YouTube videos shown on your site', to: '/admin/videos' },
        { icon: 'image', title: 'Photos', copy: 'Every picture you have uploaded', to: '/admin/media' },
      ]}/></Section>
      <Section title="How it looks"><List rows={[
        { icon: 'panelTop', title: 'Top menu', copy: 'Logo and links at the top of every page', to: '/admin/website/global/header' },
        { icon: 'panelBottom', title: 'Footer', copy: 'Links at the bottom of every page', to: '/admin/website/global/footer' },
        { icon: 'palette', title: 'Colours and fonts', copy: 'Change them once for the whole site', to: '/admin/website/styles' },
        { icon: 'library', title: 'Page sections', copy: 'Ready-made pieces you can add to a page', to: '/admin/website/blocks' },
      ]}/></Section>
    </div>
  </div>;
}

const NETWORKS = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube' };
const isLive = item => item.status === 'active' || (item.status === 'scheduled' && item.autoPublish);
const postCopy = item => [
  (item.platforms || []).map(key => NETWORKS[key] || key).join(', '),
  item.scheduledAt && new Date(item.scheduledAt).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }),
  isLive(item) ? 'Posted or scheduled' : item.status === 'failed' ? 'Didn’t post' : 'Draft',
].filter(Boolean).join(' · ');

export function JciSocial() {
  const { accessToken } = useAuth();
  const [posts, setPosts] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!accessToken) return;
    loadSocialAutomation(accessToken).then(data => setPosts(data.campaigns || [])).catch(err => setError(err.message));
  }, [accessToken]);

  return <div className="jci-pages">
    <Head title="Social" copy="Your posts and your social links"/>
    <Link className="site-admin-btn jci-main-btn" to="/admin/social-automation/new"><Plus size={18}/> Make a post</Link>
    <div className="jci-two">
      <Section title="Your posts">{posts?.length
        ? <List rows={posts.slice(0, 6).map(item => ({ title: item.title || 'No title', copy: postCopy(item), to: `/admin/social-automation/${item.id}` }))}/>
        : <div className="jci-list"><p className="jci-empty">{error || (posts ? 'No posts yet.' : 'Loading…')}</p></div>}</Section>
      <Section title="Set up"><List rows={[
        { icon: 'calendar', title: 'All posts', copy: 'Edit, delete, and choose the account they post from', to: '/admin/social-automation' },
        { icon: 'link', title: 'Social links', copy: 'The icons on your website', to: '/admin/social' },
      ]}/></Section>
    </div>
  </div>;
}

export function JciSetup() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  return <div className="jci-pages">
    <Head title="Settings" copy="Things you set up once"/>
    <List rows={[
      { icon: 'mail', title: 'Email', copy: 'The address your website sends from', to: '/admin/settings' },
      { icon: 'pin', title: 'Mailing address', copy: 'Goes at the bottom of emails to shops', to: '/admin/shop-emails#mailing-address' },
      { icon: 'external', title: 'View website', copy: 'Opens justconsignin.com', href: 'https://www.justconsignin.com' },
      { icon: 'logout', title: 'Log out', copy: 'Sign out on this device', onClick: () => { signOut(); navigate('/'); } },
    ]}/>
  </div>;
}
