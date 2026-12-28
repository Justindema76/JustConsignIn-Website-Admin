import { useState } from 'react';
import { Check, Copy, ExternalLink, MapPinned, RotateCcw } from 'lucide-react';
import './outreachMap.css';

const STORAGE_KEY = 'jci-fb-outreach-v1';

// Hamilton first, then outward. Each group and shop below has one of these as its area.
const areas = [
  { id: 'hamilton', name: 'Hamilton' },
  { id: 'burlington', name: 'Burlington' },
  { id: 'toronto', name: 'Toronto' },
  { id: 'guelph', name: 'Guelph, Waterloo & area' },
  { id: 'southwest', name: 'Southwestern Ontario' },
  { id: 'east', name: 'Central & Eastern Ontario' },
  { id: 'north', name: 'Northern Ontario' },
  { id: 'ontario', name: 'All of Ontario' },
  { id: 'canada', name: 'All of Canada' },
  { id: 'online', name: 'Online' },
];

const groups = [
  { id: 'g1', area: 'toronto', name: 'Shop My WORK Closet – Toronto Designer Resale', url: 'https://www.facebook.com/groups/1987418448193177/', badge: 'Facebook', figures: ['Toronto resale community', 'Sign-in required to verify current size'], why: 'A local resale audience likely to understand the need for better inventory workflows. Check current rules before mentioning the app.' },
  { id: 'g2', area: 'online', name: 'Boutique, Resale & Consignment Ideas & Inspiration', url: 'https://www.facebook.com/groups/649348616486312/', badge: 'Facebook', figures: ['Resale-business niche', 'Sign-in required to verify current size'], why: 'A targeted community for operational discussions. Only post if its current rules permit software recommendations.' },
  { id: 'g6', area: 'hamilton', name: 'Hamilton Networking For Business Owners & Entrepreneurs', url: 'https://www.facebook.com/groups/1753235494956566/', badge: 'Facebook', figures: ['Hamilton-area businesses', 'Sign-in required to verify current size'], why: 'Your local market and warmest general-business audience. The Stoney Creek founder connection makes outreach more personal.' },
  { id: 'g7', area: 'ontario', name: 'Small Business Owners – Ontario (Support & Networking)', url: 'https://www.facebook.com/groups/sboontario/', badge: 'Facebook', figures: ['Ontario businesses', 'Sign-in required to verify current size'], why: 'Province-wide networking reach for a transparent founder story, subject to the group’s current promotion rules.' },
  { id: 'g8', area: 'toronto', name: 'Toronto Small Business Owners', url: 'https://www.facebook.com/groups/smallbusinessownersTO/', badge: 'Facebook', figures: ['Toronto businesses', 'Sign-in required to verify current size'], why: 'A broad Toronto audience where the Jill & the Beanstalk origin story provides relevant local context.' },
  { id: 'g9', area: 'canada', name: 'Canadian Entrepreneurs', url: 'https://www.facebook.com/groups/370231967704681/', badge: 'Facebook', figures: ['Canadian businesses', 'Sign-in required to verify current size'], why: 'National founder and product reach beyond Ontario, provided vendor or promotional posts are allowed.' },
  { id: 'g10', area: 'online', name: "The Shopify Store Owner's Network", url: 'https://www.facebook.com/groups/182811227011330/', badge: 'Facebook', figures: ['Shopify merchants', 'Sign-in required to verify current size'], why: 'An owner-focused audience where merchants discuss Shopify apps and operational workflows.' },
  { id: 'g11', area: 'online', name: 'Shopify Store Owners | Ads, Sales & Growth', url: 'https://www.facebook.com/groups/shopifyowner/', badge: 'Facebook', figures: ['Shopify merchants', 'Sign-in required to verify current size'], why: 'Useful Shopify reach once the post includes a concrete workflow result instead of a generic product pitch.' },
];

const shops = [
  { id: 's10', area: 'hamilton', name: 'The Reloved Boutique', url: 'https://therelovedboutique.com/', links: [{ label: 'Website', type: 'website', url: 'https://therelovedboutique.com/' }, { label: 'Facebook', type: 'facebook', url: 'https://www.facebook.com/the.reloved.boutique/' }, { label: 'Contact form', type: 'contact', url: 'https://therelovedboutique.com/pages/contact' }, { label: '289-389-2667', type: 'phone', url: 'tel:+12893892667' }], badge: 'Shopify verified', badgeTone: 'shopify', figures: ['Hamilton, ON', '226 James St N, L8R 2L3', 'Live online consignment shop'], why: 'The strongest local fit: a women’s consignment shop with scheduled intake, consignor accounts, store credit, requested payouts, and a newly live Shopify catalogue. Lead with eliminating its manual account checks and Tuesday payout requests.' },
  { id: 's12', area: 'burlington', name: 'Treasures and Trends', url: 'https://treasuresandtrends.ca/', links: [{ label: 'Website', type: 'website', url: 'https://treasuresandtrends.ca/' }, { label: 'Contact form', type: 'contact', url: 'https://treasuresandtrends.ca/contact-us' }, { label: '289-337-9337', type: 'phone', url: 'tel:+12893379337' }], badge: 'Non-Shopify', badgeTone: 'local', figures: ['Burlington, ON', '3300 Fairview St, Unit 6B, L7N 3N7', 'GoDaddy Website Builder'], why: 'A local mixed-inventory consignment store. It is not currently on Shopify, so qualify its ecommerce plans before pitching the integrated tier.' },
  { id: 's13', area: 'burlington', name: "Zoey's Consignment", url: 'https://zoeys.ca/', links: [{ label: 'Website', type: 'website', url: 'https://zoeys.ca/' }, { label: 'Contact form', type: 'contact', url: 'https://zoeys.ca/pages/contact-us' }, { label: 'info@zoeys.ca', type: 'email', url: 'mailto:info@zoeys.ca' }, { label: '905-681-9639', type: 'phone', url: 'tel:+19056819639' }], badge: 'Shopify verified', badgeTone: 'shopify', figures: ['Burlington, ON', '4155 Fairview St, Units 13–14, L7L 2A4', 'Shopify storefront'], why: 'A confirmed Shopify storefront and an especially strong integration prospect for higher-value furniture inventory.' },
  { id: 's14', area: 'southwest', name: 'Doorstep Consignment', url: 'https://doorstepconsignment.com/', links: [{ label: 'Website', type: 'website', url: 'https://doorstepconsignment.com/' }, { label: 'Facebook group', type: 'facebook', url: 'https://www.facebook.com/groups/308289843386397/' }, { label: 'shop.info.dsc@gmail.com', type: 'email', url: 'mailto:shop.info.dsc@gmail.com' }], badge: 'Shopify verified', badgeTone: 'shopify', figures: ['Mitchell / St. Marys, ON', '5405 Line 32 / 4920 Line 16', 'Shopify storefront'], why: 'A confirmed Shopify consignment store that started as a Facebook group. Its online inventory and store-credit workflow make this a high-priority product-fit lead.' },
  { id: 's15', area: 'southwest', name: 'CWK Consignment', url: 'https://cwkconsignment.ca/', links: [{ label: 'Website', type: 'website', url: 'https://cwkconsignment.ca/' }, { label: 'Contact form', type: 'contact', url: 'https://cwkconsignment.ca/pages/contact' }], badge: 'Shopify verified', badgeTone: 'shopify', figures: ['Southwestern Ontario', '7 pickup locations', '15,000+ Shopify listings'], why: 'A very large catalogue spanning children, adults, housewares and local vendors. The volume and multi-location pickup workflow make it a high-value integration prospect.' },
  { id: 's16', area: 'guelph', name: 'The Dress Exchange', url: 'https://thedress-exchange.myshopify.com/', links: [{ label: 'Website', type: 'website', url: 'https://thedress-exchange.myshopify.com/' }, { label: 'Contact form', type: 'contact', url: 'https://thedress-exchange.myshopify.com/pages/contact' }, { label: 'TracyLCole@outlook.com', type: 'email', url: 'mailto:TracyLCole@outlook.com' }], badge: 'Shopify verified', badgeTone: 'shopify', figures: ['East Garafraxa, ON', '232375 County Road 24', 'Shopify storefront'], why: 'An appointment-based bridal and formalwear consignment store selling unique, higher-value inventory online—well matched to item ownership and payout tracking.' },
  { id: 's17', area: 'guelph', name: 'KW Consignment Inc.', url: 'https://www.kwconsignment.com/', links: [{ label: 'Website', type: 'website', url: 'https://www.kwconsignment.com/' }, { label: 'Contact form', type: 'contact', url: 'https://www.kwconsignment.com/pages/contact-us' }, { label: 'info@kwconsignment.com', type: 'email', url: 'mailto:info@kwconsignment.com' }, { label: '519-778-4415', type: 'phone', url: 'tel:+15197784415' }], badge: 'Shopify verified', badgeTone: 'shopify', figures: ['Waterloo, ON', '86 Rankin St, Unit 4', 'Shopify storefront'], why: 'An active multi-category consignment business covering luxury fashion, furniture, décor, collectibles and auctions. It is an excellent fit for linked consignor and inventory records.' },
  { id: 's18', area: 'toronto', name: 'Fashionably Yours', url: 'https://fashionablyyours.com/', links: [{ label: 'Website', type: 'website', url: 'https://fashionablyyours.com/' }, { label: 'Contact form', type: 'contact', url: 'https://fashionablyyours.com/pages/contact-us' }, { label: 'sell@fashionablyyours.com', type: 'email', url: 'mailto:sell@fashionablyyours.com' }, { label: '647-802-9687', type: 'phone', url: 'tel:+16478029687' }], badge: 'Shopify verified', badgeTone: 'shopify', figures: ['Toronto, ON', '707 Queen St W, M6J 1E6', 'Shopify storefront'], why: 'A mature luxury-consignment operation with online and physical sales, item-by-item inventory and consignor intake. Lead with workflow efficiency rather than basic ecommerce.' },
  { id: 's19', area: 'southwest', name: 'Closet Cravings Consignment', url: 'https://closetcravings.ca/', links: [{ label: 'Website', type: 'website', url: 'https://closetcravings.ca/' }, { label: 'Contact page', type: 'contact', url: 'https://closetcravings.ca/pages/hours-1' }, { label: 'Closetcravingsinc@gmail.com', type: 'email', url: 'mailto:Closetcravingsinc@gmail.com' }, { label: '519-956-9977', type: 'phone', url: 'tel:+15199569977' }], badge: 'Shopify + ConsignTill', badgeTone: 'shopify', figures: ['Tecumseh, ON', '25 Amy Croft Dr, N9K 1C7', 'Uses ConsignTill'], why: 'A verified Shopify consignment store with more than 1,200 products. Its public contact page confirms an existing ConsignTill account, making this a competitor-replacement lead rather than a greenfield prospect.' },
  { id: 's20', area: 'toronto', name: 'Designer Exchange Consignment', url: 'https://www.designerexchange.ca/', links: [{ label: 'Website', type: 'website', url: 'https://www.designerexchange.ca/' }, { label: 'Contact form', type: 'contact', url: 'https://www.designerexchange.ca/pages/contact-us' }, { label: '647-342-8500', type: 'phone', url: 'tel:+16473428500' }], badge: 'Shopify verified', badgeTone: 'shopify', figures: ['Toronto, ON', '3A–3 Wendover Rd, M8X 2L1', 'Shopify storefront'], why: 'An established luxury-consignment store with active online inventory and local pickup. Strong fit for accurate product ownership, sale status and payouts.' },
  { id: 's21', area: 'toronto', name: 'Of Things Past', url: 'https://www.ofthingspast.com/', links: [{ label: 'Website', type: 'website', url: 'https://www.ofthingspast.com/' }, { label: 'Submission form', type: 'contact', url: 'https://www.ofthingspast.com/pages/consignor-submission-form' }, { label: 'sales@ofthingspast.com', type: 'email', url: 'mailto:sales@ofthingspast.com' }, { label: '416-256-9256', type: 'phone', url: 'tel:+14162569256' }], badge: 'Shopify + consignor login', badgeTone: 'shopify', figures: ['Toronto, ON', '185 Bridgeland Ave, M6A 1Y7', 'Large furniture catalogue'], why: 'A large Shopify furniture and décor consignment showroom with online intake and a consignor login. Treat it as a replacement or integration lead and ask what currently powers the consignor account.' },
  { id: 's22', area: 'east', name: 'The Carson House', url: 'https://thecarsonhouse.ca/', links: [{ label: 'Website', type: 'website', url: 'https://thecarsonhouse.ca/' }, { label: 'sales@thecarsonhouse.ca', type: 'email', url: 'mailto:sales@thecarsonhouse.ca' }, { label: '613-389-2278', type: 'phone', url: 'tel:+16133892278' }], badge: 'Shopify + ConsignorAccess', badgeTone: 'shopify', figures: ['Kingston, ON', '1640 Bath Rd, K7M 4X6', '5,000 sq. ft. showroom'], why: 'A major furniture and home-décor consignment store with live Shopify inventory and an external ConsignorAccess portal. This is a competitor-replacement lead, best approached around tighter Shopify synchronization.' },
  { id: 's23', area: 'north', name: 'Sacred Spaces Consignment', url: 'https://shopsacredspaces.ca/', links: [{ label: 'Website', type: 'website', url: 'https://shopsacredspaces.ca/' }, { label: 'Facebook', type: 'facebook', url: 'https://www.facebook.com/sacredspacesconsignment/' }, { label: 'Contact page', type: 'contact', url: 'https://shopsacredspaces.ca/pages/contact' }, { label: 'sacredspaces999@outlook.com', type: 'email', url: 'mailto:sacredspaces999@outlook.com' }], badge: 'Shopify + Aravenda', badgeTone: 'shopify', figures: ['Dryden, ON', '29 King St, P8N 1B4', '900+ consignors'], why: 'A high-volume multi-category Shopify store whose public portal and FAQs confirm Aravenda. Keep it as a competitor-replacement prospect and focus on Shopify-native workflow simplicity.' },
  { id: 's24', area: 'east', name: 'Archives by BÉS', url: 'https://www.bes57.com/pages/contact', links: [{ label: 'Website', type: 'website', url: 'https://www.bes57.com/' }, { label: 'Contact form', type: 'contact', url: 'https://www.bes57.com/pages/contact' }, { label: 'besfiftyseven@gmail.com', type: 'email', url: 'mailto:besfiftyseven@gmail.com' }], badge: 'Shopify verified', badgeTone: 'shopify', figures: ['Fenelon Falls, ON', '65 Colborne St, K0M 1N0', 'Appointment-based consignment'], why: 'A Shopify fashion boutique building a curated consignment program with appointment intake and consignor accounts. It is a strong early-stage lead where JustConsignIn could prevent a separate manual workflow from taking hold.' },
  { id: 's25', area: 'toronto', name: '1132 Consignment', url: 'https://1132consignment.com/', links: [{ label: 'Website', type: 'website', url: 'https://1132consignment.com/' }, { label: 'Contact form', type: 'contact', url: 'https://1132consignment.com/pages/contact' }, { label: '1132consignment@gmail.com', type: 'email', url: 'mailto:1132consignment@gmail.com' }, { label: '416-964-1132', type: 'phone', url: 'tel:+14169641132' }], badge: 'Shopify verified', badgeTone: 'shopify', figures: ['Toronto, ON', '1132 Yonge St, M4W 2L8', 'Luxury consignment'], why: 'A Shopify luxury-consignment store with unique, high-value inventory, emailed price lists and monthly payouts by e-transfer or cheque. Its intake-to-payout workflow is a strong fit for linked consignor records.' },
  { id: 's26', area: 'toronto', name: 'VSP Consignment', url: 'https://vspconsignment.com/', links: [{ label: 'Website', type: 'website', url: 'https://vspconsignment.com/' }, { label: 'Contact form', type: 'contact', url: 'https://vspconsignment.com/pages/contact' }, { label: 'info@vspconsignment.com', type: 'email', url: 'mailto:info@vspconsignment.com' }, { label: '416-588-9821', type: 'phone', url: 'tel:+14165889821' }], badge: 'Shopify verified', badgeTone: 'shopify', figures: ['Toronto, ON', '1410 Dundas St W, M6J 1Y5', 'Toronto + Calgary workflow'], why: 'A large luxury-consignment operation with Shopify ecommerce and separate Toronto and Calgary consignor workflows. Its FAQ tells consignors to call, email or text for account balances, creating a clear automation opportunity.' },
  { id: 's27', area: 'toronto', name: 'The Comeback Consignment', url: 'https://www.thecomeback.ca/', links: [{ label: 'Website', type: 'website', url: 'https://www.thecomeback.ca/' }, { label: 'Contact form', type: 'contact', url: 'https://www.thecomeback.ca/pages/contact' }, { label: 'info@thecomeback.ca', type: 'email', url: 'mailto:info@thecomeback.ca' }, { label: '416-231-0381', type: 'phone', url: 'tel:+14162310381' }], badge: 'Shopify + ConsignorAccess', badgeTone: 'shopify', figures: ['Toronto, ON', '4893 Dundas St W, M9A 1B2', '40+ years in business'], why: 'An established Shopify consignment store with online intake forms and an external ConsignorAccess portal. Treat it as a competitor-replacement lead and focus on native Shopify product, sale and payout synchronization.' },
  { id: 's28', area: 'toronto', name: 'Canopy Kids', url: 'https://canopykidsworld.com/', links: [{ label: 'Website', type: 'website', url: 'https://canopykidsworld.com/' }, { label: 'Facebook', type: 'facebook', url: 'https://www.facebook.com/canopykids.shop/' }, { label: 'Consignment info', type: 'contact', url: 'https://canopykidsworld.com/pages/sell-or-donate-to-us' }, { label: 'canopykidsworld@gmail.com', type: 'email', url: 'mailto:canopykidsworld@gmail.com' }, { label: '416-720-2323', type: 'phone', url: 'tel:+14167202323' }], badge: 'Shopify + Consignify', badgeTone: 'shopify', figures: ['Toronto, ON', '946 Queen St E, M4M 1J7', 'Kids + adult inventory'], why: 'A busy Shopify secondhand store that publishes frequent product drops and pays consignors monthly. Its public dashboard runs on Consignify, so this is a competitor-replacement lead focused on tighter Shopify-native inventory and payout synchronization.' },
  { id: 's29', area: 'east', name: 'The Recollective', url: 'https://shoptherecollective.com/', links: [{ label: 'Website', type: 'website', url: 'https://shoptherecollective.com/' }, { label: 'Contact form', type: 'contact', url: 'https://shoptherecollective.com/pages/contact' }, { label: 'hello@shoptherecollective.com', type: 'email', url: 'mailto:hello@shoptherecollective.com' }, { label: '613-728-2020', type: 'phone', url: 'tel:+16137282020' }], badge: 'Shopify + ConsignCloud', badgeTone: 'shopify', figures: ['Ottawa, ON', '455 Churchill Ave N', 'Manual payout requests'], why: 'An active Shopify consignment boutique with ConsignCloud account access. Its public process still requires a separate payout-request form and allows up to 30 days for e-transfer processing, creating a concrete Shopify-native automation pitch.' },
  { id: 's30', area: 'toronto', name: 'Heritage Consignment Club', url: 'https://heritageconsignmentclub.com/', links: [{ label: 'Website', type: 'website', url: 'https://heritageconsignmentclub.com/' }, { label: 'Contact page', type: 'contact', url: 'https://heritageconsignmentclub.com/pages/our-location' }, { label: 'info@heritageconsignment.club', type: 'email', url: 'mailto:info@heritageconsignment.club' }, { label: '416-922-0808', type: 'phone', url: 'tel:+14169220808' }], badge: 'Shopify verified', badgeTone: 'shopify', figures: ['Toronto, ON', '110 Yorkville Ave', 'Luxury consignment'], why: 'A Shopify luxury-consignment store with unique high-value inventory and both consignment and buyout terms. It is a strong fit for precise product ownership, commission and payout records.' },
  { id: 's4', area: 'guelph', name: 'Time after Time Furniture Consignment', url: 'https://www.facebook.com/profile.php?id=100080876462699', links: [{ label: 'Facebook', type: 'facebook', url: 'https://www.facebook.com/profile.php?id=100080876462699' }, { label: '519-265-0702', type: 'phone', url: 'tel:+15192650702' }], badge: 'Facebook only', figures: ['Guelph, ON', '666 Woolwich St, N1H 7G5', 'Shopify not found'], why: 'Furniture consignment creates a distinct pitch around accuracy and accountability for fewer, higher-value items.' },
  { id: 's6', area: 'southwest', name: 'Sharafli Upscale Consignment Boutique', url: 'https://www.facebook.com/Sharafli.Upscale.Consignment.Boutique', links: [{ label: 'Facebook', type: 'facebook', url: 'https://www.facebook.com/Sharafli.Upscale.Consignment.Boutique' }, { label: '226-246-9775', type: 'phone', url: 'tel:+12262469775' }], badge: 'Facebook only', figures: ['Windsor, ON', '1385 Tecumseh Rd E, N8W 1B9', 'Shopify not found'], why: 'An upscale Windsor consignment lead. Use Facebook or phone because no current standalone website was found.' },
];

// Places to go and buy stock, not to pitch the app. Addresses checked December 27, 2026, on each store's
// own page or, for redbook.hpl.ca and halton.cioc.ca links, a public library or community directory.
const thriftStores = [
  { id: 't1', area: 'hamilton', name: "Value Village – Fennell", address: "530 Fennell Ave E, L8V 1S9", phone: "905-318-0409", url: "https://stores.savers.com/on/hamilton/valuevillage-thrift-store-2045.html", why: "Large chain thrift store on the Mountain." },
  { id: 't2', area: 'hamilton', name: "Value Village – Ancaster", address: "120 Portia Dr, Ancaster, L9G 0G1", phone: "289-204-1135", url: "https://stores.savers.com/on/ancaster/valuevillage-thrift-store-2141.html", why: "Large chain thrift store." },
  { id: 't3', area: 'hamilton', name: "Value Village – Waterdown", address: "40 Clappison Ave, Unit 1, Waterdown, L8B 0Y2", phone: "905-689-0565", url: "https://stores.savers.com/on/waterdown/valuevillage-thrift-store-2117.html", why: "Large chain thrift store." },
  { id: 't4', area: 'hamilton', name: "Talize", address: "1400 Upper James St, L9B 1K3", phone: "905-318-2376", url: "https://talize.com/stores/hamilton/", why: "Large chain thrift store. Listed as open Mon–Sat 9–9, Sun 10–7." },
  { id: 't5', area: 'hamilton', name: "Mission Thrift Store – Hamilton", address: "601 Upper Gage Ave, L8V 4J7", phone: "905-383-0004", url: "https://missionthriftstore.com/stores/hamilton-store-hamilton/", why: "Charity store run by volunteers." },
  { id: 't6', area: 'hamilton', name: "Mission Thrift Store – Dundas", address: "33 King St E, Dundas, L9H 1B7", phone: "905-627-2412", url: "https://missionthriftstore.com/stores/dundas-store-dundas/", why: "Charity store run by volunteers." },
  { id: 't7', area: 'hamilton', name: "Salvation Army Thrift Store – Downtown", address: "250 King St E, L8N 1B7", phone: "905-526-0131", url: "https://redbook.hpl.ca/node/12006", why: "Charity thrift store." },
  { id: 't8', area: 'hamilton', name: "Salvation Army Thrift Store – Mountain", address: "1151 Upper James St, L9C 3B2", phone: "905-388-6876", url: "https://redbook.hpl.ca/node/12016", why: "Charity thrift store." },
  { id: 't9', area: 'hamilton', name: "Salvation Army Thrift Store – Stoney Creek", address: "2500 Barton St E, L8E 4A2", phone: "905-578-1561", url: "https://redbook.hpl.ca/node/39401", why: "Charity thrift store. Listed as open Mon–Sat 10–8, closed Sunday." },
  { id: 't10', area: 'hamilton', name: "St. Vincent de Paul – Parkdale", address: "200 Parkdale Ave N, L8H 5X2", phone: "905-549-3902", url: "https://ssvphamiltonpc.org/store/", why: "Charity store. Listed as open Tue–Fri 10–4:30, Sat 10–4." },
  { id: 't11', area: 'hamilton', name: "St. Vincent de Paul – Barton", address: "429 Barton St E, L8L 2Y5", phone: "905-522-7045", url: "https://www.ssvp429barton.ca/", why: "Charity store. Listed as open Wed–Sat 10–4." },
  { id: 't12', area: 'hamilton', name: "The Giving Closet Thrift Shop", address: "1162 Barton St E, L8H 2V6", phone: "289-389-0717", url: "https://redbook.hpl.ca/node/1691", why: "Run by Crown Point Community Church." },
  { id: 't13', area: 'hamilton', name: "Drop 'n' Shop", address: "37 Kilbride Rd, L8W 3P2", phone: "905-385-3434", url: "https://redbook.hpl.ca/node/29636", why: "Run by Community Living Hamilton." },
  { id: 't14', area: 'hamilton', name: "Habitat ReStore – Nash", address: "285 Nash Rd N, Unit 1, L8H 7P4", phone: "905-560-6707", url: "https://habitathamilton.ca/about-the-hamilton-restore/", why: "New and used home-improvement goods. Listed as open Mon–Fri 10–6, Sat 9–5." },
  { id: 't15', area: 'hamilton', name: "Habitat ReStore – Stone Church", address: "1525 Stone Church Rd E, L8W 3P8", phone: "", url: "https://habitathamilton.ca/about-the-hamilton-restore/", why: "New and used home-improvement goods. Listed as open Mon–Fri 10–6, Sat 9–5." },
  { id: 't16', area: 'hamilton', name: "Rescued and Restored", address: "248 Freelton Rd, Freelton, L0R 1K0", phone: "289-679-0481", url: "https://redbook.hpl.ca/node/38901", why: "Charity store in rural Hamilton." },
  { id: 't17', area: 'burlington', name: "Value Village – Fairview", address: "2340 Fairview St, L7R 2E3", phone: "905-631-6990", url: "https://stores.savers.com/on/burlington/valuevillage-thrift-store-2061.html", why: "Large chain thrift store." },
  { id: 't18', area: 'burlington', name: "Value Village – Appleby", address: "2030 Appleby Line, L7L 6M6", phone: "289-812-0247", url: "https://stores.savers.com/on/burlington/valuevillage-thrift-store-2144.html", why: "Large chain thrift store." },
  { id: 't19', area: 'burlington', name: "Salvation Army Thrift Store – Burlington", address: "3245 Fairview St, L7N 3L1", phone: "905-633-8762", url: "https://halton.cioc.ca/record/BTN0291", why: "Charity thrift store." },
  { id: 't20', area: 'burlington', name: "Mission Thrift Store – Burlington", address: "3305 Fairview St, Unit 3, L7N 3N9", phone: "905-631-1199", url: "https://missionthriftstore.com/stores/burlington-store-burlington/", why: "Charity store run by volunteers. Listed as open Mon–Fri 10–8, Sat 10–5." },
].map(store => ({
  ...store,
  badge: 'Thrift',
  badgeTone: 'local',
  figures: [store.address, store.phone].filter(Boolean),
  links: [
    { label: /redbook|cioc/.test(store.url) ? 'Listing' : 'Store page', type: 'website', url: store.url },
    { label: 'Map', type: 'contact', url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${store.name.split(' – ')[0]}, ${store.address}, ON`)}` },
  ],
}));

const templates = [
  {
    title: 'For owner groups — a post, not an ad',
    guidance: 'Lead with the problem and your founder story. Check the group rules before mentioning the free trial or website.',
    text: `I built JustConsignIn after seeing how much time a busy consignment store was losing to paper tags and spreadsheets. It keeps consignors, inventory, sales and payouts connected, with Shopify and Shopify POS integration for stores that need it.\n\nI’m currently looking for a small group of consignment-store owners to help beta test it while it goes through the Shopify App Store process. If this sounds like your workflow, I’d be happy to show you what we’ve built and learn how your store handles intake and payouts: https://www.justconsignin.com/`,
  },
  {
    title: 'For a specific shop — a personalized DM',
    guidance: 'Replace both bracketed sections with something real from the shop’s page before sending.',
    text: `Hi [Shop Name] team — I was looking at your page and really liked [specific detail from their page]. I’m the developer of JustConsignIn, a Shopify consignment-management app built to simplify consignor intake, item tracking, sales and payouts.\n\nWe’re preparing for beta testing while the app goes through the Shopify App Store process. I’d be happy to give you a personal walkthrough, learn about your current workflow and invite you to test it if it looks like a good fit. There’s no pressure or obligation: https://www.justconsignin.com/`,
  },
];

function loadProgress() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
  catch { return {}; }
}

function LeadCard({ lead, checked, onToggle, action }) {
  const links = lead.links || [{ label: 'Facebook', type: 'facebook', url: lead.url }];
  return <article className={`outreach-card ${checked ? 'complete' : ''}`}>
    <div className="outreach-card-top">
      <h3><a href={lead.url} target="_blank" rel="noreferrer">{lead.name}</a></h3>
      <span className={`outreach-badge ${lead.badgeTone || ''}`}>{lead.badge}</span>
    </div>
    <div className="outreach-figures">{lead.figures.map(figure => <span key={figure}>{figure}</span>)}</div>
    <p>{lead.why}</p>
    <div className="outreach-card-actions">
      <div className="outreach-card-links">{links.map(link => <a className={link.type || 'website'} key={link.url} href={link.url} target="_blank" rel="noreferrer">{link.label} <ExternalLink size={14}/></a>)}</div>
      <label><input type="checkbox" checked={checked} onChange={() => onToggle(lead.id)}/>{action}</label>
    </div>
  </article>;
}

function AreaSections({ leads, areaFilter, progress, onToggle, action, noun }) {
  const shown = areas.filter(area => (areaFilter === 'all' || area.id === areaFilter) && leads.some(lead => lead.area === area.id));
  if (!shown.length) return <p className="outreach-none">No {noun} listed for {areas.find(area => area.id === areaFilter)?.name} yet.</p>;
  return shown.map(area => <div className="outreach-category" key={area.id}>
    <h3>{area.name}</h3>
    <div className="outreach-grid">{leads.filter(lead => lead.area === area.id).map(lead => <LeadCard key={lead.id} lead={lead} checked={Boolean(progress[lead.id])} onToggle={onToggle} action={action}/>)}</div>
  </div>);
}

export default function OutreachMap() {
  const [progress, setProgress] = useState(loadProgress);
  const [copied, setCopied] = useState(null);
  const [areaFilter, setAreaFilter] = useState('all');
  const groupCount = groups.filter(group => progress[group.id]).length;
  const shopCount = shops.filter(shop => progress[shop.id]).length;

  const thriftCount = thriftStores.filter(store => progress[store.id]).length;

  const toggle = id => setProgress(current => {
    const next = { ...current, [id]: !current[id] };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  });

  const copyTemplate = async (text, index) => {
    await navigator.clipboard.writeText(text);
    setCopied(index);
    window.setTimeout(() => setCopied(null), 1800);
  };

  const resetProgress = () => {
    if (!window.confirm('Clear every joined, posted, contacted, and visited checkbox?')) return;
    localStorage.removeItem(STORAGE_KEY);
    setProgress({});
  };

  return <div className="outreach-page">
    <div className="site-admin-page-head outreach-head">
      <div>
        <p className="site-admin-eyebrow">Leads & Growth</p>
        <h1>Facebook Outreach Map</h1>
        <p>Facebook groups and real consignment shops to approach for JustConsignIn beta testing.</p>
      </div>
      <button className="site-admin-btn secondary" type="button" onClick={resetProgress}><RotateCcw size={15}/> Reset progress</button>
    </div>

    <div className="outreach-stats">
      <div><strong>{groups.length}</strong><span>Groups mapped</span></div>
      <div><strong>Oct 19</strong><span>Last verified</span></div>
      <div><strong>{shops.length}</strong><span>Shop leads</span></div>
      <div><strong>{groupCount + shopCount}/{groups.length + shops.length}</strong><span>Actions completed</span></div>
    </div>

    <div className="outreach-areas" role="group" aria-label="Show one area">
      {[{ id: 'all', name: 'All areas' }, ...areas].map(area => <button key={area.id} type="button" className={areaFilter === area.id ? 'on' : ''} aria-pressed={areaFilter === area.id} onClick={() => setAreaFilter(area.id)}>
        {area.name} <span>{[...groups, ...shops, ...thriftStores].filter(lead => area.id === 'all' || lead.area === area.id).length}</span>
      </button>)}
    </div>

    <section className="outreach-section">
      <div className="outreach-section-head"><div><h2>Groups to join and post in</h2><p>Sorted by area, Hamilton first. Read every group’s pinned rules before posting—some prohibit vendor promotion.</p></div><span>{groupCount} / {groups.length} joined</span></div>
      <AreaSections leads={groups} areaFilter={areaFilter} progress={progress} onToggle={toggle} action="Joined / posted" noun="groups"/>
    </section>

    <section className="outreach-section">
      <div className="outreach-section-head"><div><h2>Shops to contact directly</h2><p>Research the shop first, personalize the message, and approach them as potential beta partners—not as names on a mass-DM list.</p></div><span>{shopCount} / {shops.length} contacted</span></div>
      <AreaSections leads={shops} areaFilter={areaFilter} progress={progress} onToggle={toggle} action="Contacted" noun="shops"/>
    </section>

    <section className="outreach-section">
      <div className="outreach-section-head"><div><h2>Thrift stores to visit</h2><p>Places to look for things to buy. Addresses checked December 27, 2026. Call before you go, because hours can change.</p></div><span>{thriftCount} / {thriftStores.length} visited</span></div>
      <AreaSections leads={thriftStores} areaFilter={areaFilter} progress={progress} onToggle={toggle} action="Visited" noun="thrift stores"/>
    </section>

    <section className="outreach-section">
      <div className="outreach-section-head"><div><h2>Outreach messages</h2><p>Use a different approach for owner communities and individual businesses.</p></div></div>
      <div className="outreach-template-grid">{templates.map((template, index) => <article className="outreach-template" key={template.title}>
        <div><span>Message {index + 1}</span><h3>{template.title}</h3><p>{template.guidance}</p></div>
        <pre>{template.text}</pre>
        <button className="site-admin-btn secondary" type="button" onClick={() => copyTemplate(template.text, index)}>{copied === index ? <Check size={15}/> : <Copy size={15}/>} {copied === index ? 'Copied' : 'Copy message'}</button>
      </article>)}</div>
    </section>

    <div className="outreach-reminder"><MapPinned size={20}/><div><strong>Start local and specific.</strong><span>Begin with Hamilton and the niche consignment-owner groups. Never post the identical message across several groups on the same day.</span></div></div>
  </div>;
}
