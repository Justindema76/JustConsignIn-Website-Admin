-- Shops to email: what each shop is, where it is and how to reach it, plus a follow-up date.
alter table public.shop_leads
  add column if not exists area text,
  add column if not exists offer text not null default 'app' check (offer in ('redesign','new_site','app')),
  add column if not exists sells text,
  add column if not exists phone text,
  add column if not exists address text,
  add column if not exists facebook_url text,
  add column if not exists contact_url text,
  add column if not exists follow_up_on date;

update public.shop_leads l set area=f.area, offer=f.offer, sells=f.sells, why=f.why, phone=f.phone, address=f.address, facebook_url=f.facebook_url, contact_url=f.contact_url
from (values
  ('uninstall-flip-the-paige','away','app','Online thrift store','Tried your app in October. Wasn''t sure it would do what they need.',null,null,null,null),
  ('uninstall-vimpura','away','app','Handmade goods from Finland','Tried your app in November. Wasn''t happy with the features.',null,null,null,null),
  ('s25','toronto','app','Designer clothes and bags','Pays consignors on the 1st of each month.','416-964-1132','1132 Yonge St, M4W 2L8',null,'https://1132consignment.com/pages/contact'),
  ('s24','east','app','Clothes, bags, jewellery','Takes pieces by appointment and opens an account for each consignor.',null,'65 Colborne St, K0M 1N0',null,'https://www.bes57.com/pages/contact'),
  ('s14','southwest','redesign','Clothes, sleepwear, accessories','Sticky notes show in the product photos, and items are called things like "Shoes Size 12".',null,'5405 Line 32 / 4920 Line 16','https://www.facebook.com/groups/308289843386397/',null),
  ('s30','toronto','app','Designer bags and sunglasses','Consignors choose between money and store credit.','416-922-0808','110 Yorkville Ave',null,'https://heritageconsignmentclub.com/pages/our-location'),
  ('s17','guelph','redesign','Designer fashion, furniture, décor','Two cookie messages cover the page, and the logo is too small to read.','519-778-4415','86 Rankin St, Unit 4',null,'https://www.kwconsignment.com/pages/contact-us'),
  ('s26','toronto','app','Designer bags, clothes, shoes','Consignors call, email or text to ask what they''re owed. The app shows them.','416-588-9821','1410 Dundas St W, M6J 1Y5',null,'https://vspconsignment.com/pages/contact'),
  ('s13','burlington','redesign','Furniture, art, décor','No furniture on the front page. You have to click through to a gallery to see any.','905-681-9639','4155 Fairview St, Units 13–14, L7L 2A4',null,'https://zoeys.ca/pages/contact-us'),
  ('design-7th-heaven','hamilton','redesign','Women''s clothes, shoes, bags','Dated look, and you can''t buy anything online.','905-628-1055',null,null,null),
  ('design-my-girlfriends-closet','burlington','redesign','Designer women''s clothes and bags','Four small pages, and you can''t buy anything online.','905-635-6549',null,null,null),
  ('design-recycled-kids','east','redesign','Kids'' clothes, toys, baby gear','Very dated site for two stores, and you can''t buy anything online.','705-749-9070',null,null,null),
  ('s29','east','app','Clothes, shoes, bags, jewellery','Two payout rates to keep track of: 30% money or 40% store credit.','613-728-2020','455 Churchill Ave N',null,'https://shoptherecollective.com/pages/contact'),
  ('design-to-be-continued','east','redesign','Kids'' and family clothes, toys, balloons','Cluttered front page, and the online shop is on a separate website.','613-258-0166',null,null,null),
  ('design-redecor','southwest','redesign','Furniture and home décor','Dated look, and no furniture for sale on the front page.','226-884-4144',null,null,null),
  ('design-blackbird','guelph','redesign','Women''s clothes, shoes, bags','Older look, and everything on the New Arrivals page is sold out.','519-846-5566',null,null,null),
  ('design-junie-moon','guelph','new_site','Women''s clothes and accessories','No website that I could find. Call first to check they''re still open.','519-843-6414',null,null,null),
  ('s28','toronto','redesign','Kids'' clothes, shoes, books, toys','The same pair of jeans is on the front page six times, and you scroll past a lot of text before anything for sale.','416-720-2323','946 Queen St E, M4M 1J7','https://www.facebook.com/canopykids.shop/','https://canopykidsworld.com/pages/sell-or-donate-to-us'),
  ('s19','southwest','redesign','Clothes and accessories','The front page goes straight to products and says nothing about the shop.','519-956-9977','25 Amy Croft Dr, N9K 1C7',null,'https://closetcravings.ca/pages/hours-1'),
  ('s18','toronto','app','Designer bags, clothes, shoes','Big, busy shop. Ask if they still do any consignor work by hand.','647-802-9687','707 Queen St W, M6J 1E6',null,'https://fashionablyyours.com/pages/contact-us'),
  ('s21','toronto','redesign','High-end furniture and décor','Items have names like "Accessory", so Google can''t find them.','416-256-9256','185 Bridgeland Ave, M6A 1Y7',null,'https://www.ofthingspast.com/pages/consignor-submission-form'),
  ('s23','north','redesign','Clothes, art, books, kitchenware','The front page is mostly big pictures. You can''t tell what''s for sale.',null,'29 King St, P8N 1B4','https://www.facebook.com/sacredspacesconsignment/','https://shopsacredspaces.ca/pages/contact'),
  ('s22','east','redesign','Furniture and home décor','Blurry photos on the front page, and the furniture is hard to find.','613-389-2278','1640 Bath Rd, K7M 4X6',null,null),
  ('s27','toronto','redesign','Designer women''s clothes, shoes, bags','Thin white words over photos are hard to read. Their story since 1978 is buried.','416-231-0381','4893 Dundas St W, M9A 1B2',null,'https://www.thecomeback.ca/pages/contact'),
  ('s15','southwest','redesign','Kids'' and adult clothes, housewares','Items are called things like "Ladies Large", and there''s a lot of blank space.',null,null,null,'https://cwkconsignment.ca/pages/contact'),
  ('s20','toronto','redesign','Designer bags, jewellery, clothes','Who they are is at the very bottom, where most people won''t see it.','647-342-8500','3A–3 Wendover Rd, M8X 2L1',null,'https://www.designerexchange.ca/pages/contact-us'),
  ('s16','guelph','new_site','Bridal and formal wear','Their online store says it''s unavailable. They may have closed.',null,'232375 County Road 24',null,'https://thedress-exchange.myshopify.com/pages/contact'),
  ('s10','hamilton','redesign','Women''s casual clothes','Nice photos, but the front page doesn''t show a single item for sale.','289-389-2667','226 James St N, L8R 2L3','https://www.facebook.com/the.reloved.boutique/','https://therelovedboutique.com/pages/contact'),
  ('s6','southwest','new_site','Upscale consignment boutique','Only on Facebook. No website that I could find.','226-246-9775','1385 Tecumseh Rd E, N8W 1B9','https://www.facebook.com/Sharafli.Upscale.Consignment.Boutique',null),
  ('s4','guelph','new_site','Furniture','Only on Facebook. No website that I could find.','519-265-0702','666 Woolwich St, N1H 7G5','https://www.facebook.com/profile.php?id=100080876462699',null),
  ('s12','burlington','new_site','Mixed consignment','Their website won''t open.','289-337-9337','3300 Fairview St, Unit 6B, L7N 3N7',null,'https://treasuresandtrends.ca/contact-us')
) as f(key,area,offer,sells,why,phone,address,facebook_url,contact_url)
where l.legacy_key=f.key;

-- The owner can change these two from the page.
grant update (offer, follow_up_on) on public.shop_leads to authenticated;
