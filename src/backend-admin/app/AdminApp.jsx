import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import AdminLogin from '../auth/AdminLogin';
import RequireAdmin from '../auth/RequireAdmin';
import AdminLayout from '../components/layout/AdminLayout';
import SiteOnly from '../components/routing/SiteOnly';
import BetaApplicationsAdmin from '../features/beta-applications/BetaApplicationsAdmin';
import BlogAdmin from '../features/blog/BlogAdmin';
import Dashboard from '../features/dashboard/Dashboard';
import DemoRequestsAdmin from '../features/demo-requests/DemoRequestsAdmin';
import ServiceRequestsAdmin from '../features/service-requests/ServiceRequestsAdmin';
import HiringContactsAdmin from '../features/hiring-contacts/HiringContactsAdmin';
import BusinessOutreachAdmin from '../features/business-outreach/BusinessOutreachAdmin';
import DepartmentsAdmin from '../features/departments/DepartmentsAdmin';
import MediaAdmin from '../features/media/MediaAdmin';
import OutreachMap from '../features/outreach/OutreachMap';
import ShopEmailsAdmin from '../features/shop-emails/ShopEmailsAdmin';
import SocialImageStudio from '../features/media/SocialImageStudio';
import SettingsAdmin from '../features/settings/SettingsAdmin';
import SiteBuilder from '../features/site-builder/SiteBuilder';
import WebsitePages from '../features/site-builder/WebsitePages';
import BlockLibrary from '../features/site-builder/BlockLibrary';
import GlobalBuilder from '../features/site-builder/GlobalBuilder';
import GlobalStylesAdmin from '../features/site-builder/GlobalStylesAdmin';
import SocialAdmin from '../features/social-links/SocialAdmin';
import SocialAutomation from '../features/social-automation/SocialAutomation';
import VideosAdmin from '../features/videos/VideosAdmin';
import WorkPostsAdmin from '../features/work-posts/WorkPostsAdmin';
import AiPostsAdmin from '../features/ai-posts/AiPostsAdmin';
import ShopifyStudioAdmin from '../features/shopify-studio/ShopifyStudioAdmin';
import ServicePostsAdmin from '../sites/sunwings/ServicePostsAdmin';
import LocationPostsAdmin from '../sites/sunwings/LocationPostsAdmin';
import QuoteRequestsAdmin from '../sites/sunwings/QuoteRequestsAdmin';
import SunwingsAnalytics from '../features/analytics/SunwingsAnalytics';
import SunwingsSettingsAdmin from '../sites/sunwings/SunwingsSettingsAdmin';
import PromotionsAdmin from '../sites/sunwings/PromotionsAdmin';
import CommissionAdmin from '../sites/sunwings/CommissionAdmin';
import PricingAdmin from '../sites/sunwings/PricingAdmin';
import StorePartnersAdmin from '../sites/sunwings/StorePartnersAdmin';
import PartnerJobsAdmin from '../sites/sunwings/PartnerJobsAdmin';
import JobCalendarAdmin from '../sites/sunwings/JobCalendarAdmin';
import IntegrationsAdmin from '../sites/sunwings/IntegrationsAdmin';
import TeamAdmin from '../sites/sunwings/TeamAdmin';
import BannerStudio from '../features/code-studio/BannerStudio';
import BannerStudioEditor from '../features/code-studio/BannerStudioEditor';
import sunwingsCodeStudio from '../sites/sunwings/codeStudio';
import RentalsAdmin from '../sites/rentrally/RentalsAdmin';
import RentrallyPackagesAdmin from '../sites/rentrally/PackagesAdmin';
import RentrallyCategoriesAdmin from '../sites/rentrally/CategoriesAdmin';
import RentrallyQuotesAdmin from '../sites/rentrally/QuoteRequestsAdmin';
import RentrallySettingsAdmin from '../sites/rentrally/SettingsAdmin';
import { getAdminSiteKey, setAdminSiteKey } from '../services/siteAdminService';
import ContentCalendar from '../sites/shopifystudio/ContentCalendar';
import StudioApiAdmin from '../sites/shopifystudio/StudioApiAdmin';
import StudioAnalytics from '../sites/shopifystudio/StudioAnalytics';
import JillAnalytics from '../sites/shopifystudio/JillAnalytics';
import StudioPagesAdmin from '../sites/shopifystudio/StudioPagesAdmin';
import StudioPageEditor from '../sites/shopifystudio/StudioPageEditor';
import GalleryAdmin from '../sites/shopifystudio/GalleryAdmin';
import SiteAnalytics from '../sites/justindematteis/SiteAnalytics';
import JciAnalytics from '../sites/justconsignin/JciAnalytics';
import { JciSetup, JciSocial, JciWebsite } from '../sites/justconsignin/JciPages';
import ArtStoreAdmin from '../sites/shopifystudio/ArtStoreAdmin';

const JUSTIN = ['justindematteis'];
const JCI = ['justconsignin'];
const STANDARD_SITES = ['justindematteis', 'justconsignin'];
const SOCIAL_SITES = ['justindematteis', 'justconsignin', 'rentrally', 'shopifystudio'];
const STUDIO = ['shopifystudio'];
const JUSTIN_AND_STUDIO = ['justindematteis', 'shopifystudio'];
const CONTENT_SITES = ['justindematteis', 'justconsignin', 'shopifystudio'];
const SUNWINGS = ['sunwings'];
const RENTRALLY = ['rentrally'];
const PAGE_BUILDER_SITES = ['justindematteis', 'justconsignin', 'sunwings', 'rentrally'];

const only = (sites, element) => <SiteOnly sites={sites}>{element}</SiteOnly>;

function GlobalSectionRoute() {
  const { section } = useParams();
  const siteKey = getAdminSiteKey();
  const allowed = siteKey === 'justindematteis'
    ? ['header', 'footer', 'project-request']
    : ['header', 'footer'];

  if (!PAGE_BUILDER_SITES.includes(siteKey) || !allowed.includes(section)) {
    return <Navigate to="/admin" replace />;
  }
  return <GlobalBuilder />;
}

// /admin/go?site=justindematteis&to=/admin/shopify-studio — switch website and open a page in one click
// (Shopify Studio's pages live on JustinDeMatteis.com, its marketing on the Shopify Studio site).
function SwitchSite() {
  const params = new URLSearchParams(window.location.search);
  const site = String(params.get('site') || '').trim();
  const to = String(params.get('to') || '/admin');
  if (site) setAdminSiteKey(site);
  window.location.replace(to.startsWith('/admin') ? to : '/admin');
  return null;
}

export default function AdminApp() {
  return <Routes>
    <Route path="/admin-login" element={<AdminLogin />} />
    <Route element={<RequireAdmin />}>
      <Route element={<AdminLayout />}>
        <Route path="/admin" element={<Dashboard />} />
        <Route path="/admin/go" element={<SwitchSite />} />

        <Route path="/admin/demo-requests" element={only(JCI, <DemoRequestsAdmin />)} />
        <Route path="/admin/beta-partners" element={only(JCI, <BetaApplicationsAdmin />)} />
        <Route path="/admin/outreach" element={only(JCI, <OutreachMap />)} />
        <Route path="/admin/shop-emails" element={only(JCI, <ShopEmailsAdmin />)} />

        <Route path="/admin/website" element={only(JCI, <JciWebsite />)} />
        <Route path="/admin/social-home" element={only(JCI, <JciSocial />)} />
        <Route path="/admin/setup" element={only(JCI, <JciSetup />)} />

        <Route path="/admin/service-requests" element={only(JUSTIN_AND_STUDIO, <ServiceRequestsAdmin key={getAdminSiteKey()} />)} />
        <Route path="/admin/hiring-contacts" element={only(JUSTIN, <HiringContactsAdmin />)} />
        <Route path="/admin/business-outreach" element={only(JUSTIN, <BusinessOutreachAdmin />)} />
        <Route path="/admin/departments" element={only(JUSTIN_AND_STUDIO, <DepartmentsAdmin />)} />
        <Route path="/admin/shopify-studio" element={only(STUDIO, <ShopifyStudioAdmin />)} />
        <Route path="/admin/studio-pages" element={only(STUDIO, <StudioPagesAdmin />)} />
        <Route path="/admin/studio-pages/:pageId" element={only(STUDIO, <StudioPageEditor />)} />

        <Route path="/admin/blog" element={only(CONTENT_SITES, <BlogAdmin />)} />
        <Route path="/admin/blog/:id" element={only(CONTENT_SITES, <BlogAdmin />)} />
        <Route path="/admin/work-posts" element={only(JUSTIN, <WorkPostsAdmin />)} />
        <Route path="/admin/work-posts/:id" element={only(JUSTIN, <WorkPostsAdmin />)} />
        <Route path="/admin/ai-posts" element={only(JUSTIN, <AiPostsAdmin />)} />
        <Route path="/admin/gallery" element={only(STUDIO, <GalleryAdmin />)} />
        <Route path="/admin/art-store" element={only(STUDIO, <ArtStoreAdmin />)} />
        <Route path="/admin/ai-posts/:id" element={only(JUSTIN, <AiPostsAdmin />)} />
        <Route path="/admin/videos" element={only(CONTENT_SITES, <VideosAdmin />)} />
        <Route path="/admin/videos/:id" element={only(CONTENT_SITES, <VideosAdmin />)} />
        <Route path="/admin/social" element={only(SOCIAL_SITES, <SocialAdmin />)} />
        <Route path="/admin/media" element={only(CONTENT_SITES, <MediaAdmin />)} />
        <Route path="/admin/content-calendar" element={only(STUDIO, <ContentCalendar />)} />
        <Route path="/admin/studio-api" element={only(STUDIO, <StudioApiAdmin />)} />
        <Route path="/admin/studio-analytics" element={only(STUDIO, <StudioAnalytics />)} />
        <Route path="/admin/site-analytics" element={only(JUSTIN, <SiteAnalytics />)} />
        <Route path="/admin/jci-analytics" element={only(JCI, <JciAnalytics />)} />
        <Route path="/admin/jill-analytics" element={only(STUDIO, <JillAnalytics />)} />
        <Route path="/admin/social-image" element={only(JCI, <SocialImageStudio />)} />
        <Route path="/admin/social-automation" element={only(SOCIAL_SITES, <SocialAutomation />)} />
        <Route path="/admin/social-automation/:id" element={only(SOCIAL_SITES, <SocialAutomation />)} />

        <Route path="/admin/site-builder" element={only(PAGE_BUILDER_SITES, <Navigate to="/admin/website/pages" replace />)} />
        <Route path="/admin/website/pages" element={only(PAGE_BUILDER_SITES, <WebsitePages />)} />
        <Route path="/admin/website/pages/:pageId" element={only(PAGE_BUILDER_SITES, <SiteBuilder />)} />
        <Route path="/admin/website/blocks" element={only(PAGE_BUILDER_SITES, <BlockLibrary />)} />
        <Route path="/admin/website/styles" element={only(PAGE_BUILDER_SITES, <GlobalStylesAdmin />)} />
        <Route path="/admin/website/global/:section" element={<GlobalSectionRoute />} />
        <Route path="/admin/settings" element={only(STANDARD_SITES, <SettingsAdmin />)} />

        <Route path="/admin/sunwings/pages" element={only(SUNWINGS, <WebsitePages />)} />
        <Route path="/admin/sunwings/pages/:pageId" element={only(SUNWINGS, <SiteBuilder />)} />
        <Route path="/admin/sunwings/blocks" element={only(SUNWINGS, <BlockLibrary />)} />
        <Route path="/admin/sunwings/media" element={only(SUNWINGS, <MediaAdmin />)} />
        <Route path="/admin/sunwings/social" element={only(SUNWINGS, <SocialAdmin />)} />
        <Route path="/admin/sunwings/social-posts" element={only(SUNWINGS, <SocialAutomation />)} />
        <Route path="/admin/sunwings/social-posts/:id" element={only(SUNWINGS, <SocialAutomation />)} />
        <Route path="/admin/sunwings/styles" element={only(SUNWINGS, <GlobalStylesAdmin />)} />
        <Route path="/admin/sunwings/global/:section" element={only(SUNWINGS, <GlobalSectionRoute />)} />
        <Route path="/admin/sunwings/blog" element={only(SUNWINGS, <BlogAdmin />)} />
        <Route path="/admin/sunwings/blog/:id" element={only(SUNWINGS, <BlogAdmin />)} />
        <Route path="/admin/sunwings/services" element={only(SUNWINGS, <ServicePostsAdmin />)} />
        <Route path="/admin/sunwings/services/:id" element={only(SUNWINGS, <ServicePostsAdmin />)} />
        <Route path="/admin/sunwings/locations" element={only(SUNWINGS, <LocationPostsAdmin />)} />
        <Route path="/admin/sunwings/locations/:id" element={only(SUNWINGS, <LocationPostsAdmin />)} />
        <Route path="/admin/sunwings/analytics" element={only(SUNWINGS, <SunwingsAnalytics />)} />
        <Route path="/admin/sunwings/quotes" element={only(SUNWINGS, <QuoteRequestsAdmin />)} />
        <Route path="/admin/sunwings/calendar" element={only(SUNWINGS, <JobCalendarAdmin />)} />
        <Route path="/admin/sunwings/settings" element={only(SUNWINGS, <SunwingsSettingsAdmin />)} />
        <Route path="/admin/sunwings/promotions" element={only(SUNWINGS, <PromotionsAdmin />)} />
        <Route path="/admin/sunwings/banner-studio" element={only(SUNWINGS, <BannerStudio studio={sunwingsCodeStudio} />)} />
        <Route path="/admin/sunwings/banner-studio/:id" element={only(SUNWINGS, <BannerStudioEditor studio={sunwingsCodeStudio} />)} />
        <Route path="/admin/sunwings/commission" element={only(SUNWINGS, <CommissionAdmin />)} />
        <Route path="/admin/sunwings/pricing" element={only(SUNWINGS, <PricingAdmin />)} />
        <Route path="/admin/sunwings/store-partners" element={only(SUNWINGS, <StorePartnersAdmin />)} />
        <Route path="/admin/sunwings/jobs" element={only(SUNWINGS, <PartnerJobsAdmin />)} />
        <Route path="/admin/sunwings/integrations" element={only(SUNWINGS, <IntegrationsAdmin />)} />
        <Route path="/admin/sunwings/team" element={only(SUNWINGS, <TeamAdmin />)} />

        <Route path="/admin/rentrally/rentals" element={only(RENTRALLY, <RentalsAdmin />)} />
        <Route path="/admin/rentrally/rentals/:id" element={only(RENTRALLY, <RentalsAdmin />)} />
        <Route path="/admin/rentrally/shop" element={only(RENTRALLY, <RentalsAdmin />)} />
        <Route path="/admin/rentrally/shop/:id" element={only(RENTRALLY, <RentalsAdmin />)} />
        <Route path="/admin/rentrally/packages" element={only(RENTRALLY, <RentrallyPackagesAdmin />)} />
        <Route path="/admin/rentrally/packages/:id" element={only(RENTRALLY, <RentrallyPackagesAdmin />)} />
        <Route path="/admin/rentrally/categories" element={only(RENTRALLY, <RentrallyCategoriesAdmin />)} />
        <Route path="/admin/rentrally/quotes" element={only(RENTRALLY, <RentrallyQuotesAdmin />)} />
        <Route path="/admin/rentrally/settings" element={only(RENTRALLY, <RentrallySettingsAdmin />)} />
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/admin" replace />} />
  </Routes>;
}
