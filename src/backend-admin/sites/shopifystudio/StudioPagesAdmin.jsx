import PagesAdmin from '../sunwings/PagesAdmin';
import { STUDIO_PAGES, STUDIO_SITE_URL } from './studioPages';

// The Sunwings Pages list, reused for the Shopify Studio pages.
export default function StudioPagesAdmin() {
  return <PagesAdmin
    eyebrow="Shopify Studio Website"
    intro="Every Shopify Studio page. Edit one to change its banner heading, banner text, banner pictures and what Google shows. Shopify Tips are edited in Shopify Tips."
    pages={STUDIO_PAGES}
    publicBase={STUDIO_SITE_URL}
    countLabel="Shopify Studio Pages"
  />;
}
