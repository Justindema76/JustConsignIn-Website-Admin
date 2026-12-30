-- Shops to email: plain facts for the list, so a shop makes sense without opening it.
alter table public.shop_leads
  add column if not exists offer text not null default 'app' check (offer in ('redesign','new_site','app')),
  add column if not exists sells text not null default '',
  add column if not exists reach text not null default '',
  add column if not exists nearby boolean not null default false;

update public.shop_leads l set offer=f.offer, sells=f.sells, why=f.why, reach=f.reach, nearby=f.nearby
from (values
  ('s17','redesign','Designer fashion, furniture, décor','Two cookie messages cover the page, and the logo is too small to read.','519-778-4415',false),
  ('s13','redesign','Furniture, art, décor','No furniture on the front page. You have to click through to a gallery to see any.','905-681-9639',true),
  ('design-7th-heaven','redesign','Women''s clothes, shoes, bags','Dated look, and you can''t buy anything online.','905-628-1055',true),
  ('design-my-girlfriends-closet','redesign','Designer women''s clothes and bags','Four small pages, and you can''t buy anything online.','905-635-6549',true),
  ('design-recycled-kids','redesign','Kids'' clothes, toys, baby gear','Very dated site for two stores, and you can''t buy anything online.','705-749-9070',false),
  ('design-to-be-continued','redesign','Kids'' and family clothes, toys, balloons','Cluttered front page, and the online shop is on a separate website.','613-258-0166',false),
  ('design-redecor','redesign','Furniture and home décor','Dated look, and no furniture for sale on the front page.','226-884-4144',false),
  ('design-blackbird','redesign','Women''s clothes, shoes, bags','Older look, and everything on the New Arrivals page is sold out.','519-846-5566',false),
  ('s19','redesign','Clothes and accessories','The front page goes straight to products and says nothing about the shop.','',false),
  ('s21','redesign','High-end furniture and décor','Items have names like "Accessory", so Google can''t find them.','416-256-9256',false),
  ('s23','redesign','Clothes, art, books, kitchenware','The front page is mostly big pictures. You can''t tell what''s for sale.','',false),
  ('s22','redesign','Furniture and home décor','Blurry photos on the front page, and the furniture is hard to find.','613-389-2278',false),
  ('s27','redesign','Designer women''s clothes, shoes, bags','Thin white words over photos are hard to read. Their story since 1978 is buried.','416-231-0381',false),
  ('s15','redesign','Kids'' and adult clothes, housewares','Items are called things like "Ladies Large", and there''s a lot of blank space.','Contact form on their website',false),
  ('s20','redesign','Designer bags, jewellery, clothes','Who they are is at the very bottom, where most people won''t see it.','647-342-8500',false),
  ('design-junie-moon','new_site','Women''s clothes and accessories','No website that I could find. Call first to check they''re still open.','519-843-6414',false),
  ('s4','new_site','Furniture','Only on Facebook. No website that I could find.','Facebook page',false),
  ('s6','new_site','Upscale consignment boutique','Only on Facebook. No website that I could find.','Facebook page',false),
  ('s16','new_site','Bridal and formal wear','Their online store says it''s unavailable. They may have closed.','',false),
  ('s12','new_site','Mixed consignment','Their website won''t open.','',true),
  ('s26','app','Designer bags, clothes, shoes','Consignors call, email or text to ask what they''re owed. The app shows them.','416-588-9821',false),
  ('s28','app','Kids'' clothes, shoes, books, toys','Adds new items 3 or 4 times a week and pays consignors every month. Your app costs less if they pay out over $2,000 a month.','416-720-2323',false),
  ('s18','app','Designer bags, clothes, shoes','Big, busy shop. Ask if they still do any consignor work by hand.','647-802-9687',false),
  ('s10','app','Women''s casual clothes','Good site already. They''re full for the winter, so there''s a lot to keep track of.','289-389-2667',true),
  ('s14','app','Clothes, sleepwear, accessories','Consignors have to email them to spend their store credit.','',false),
  ('s25','app','Designer clothes and bags','Pays consignors on the 1st of each month.','416-964-1132',false),
  ('s30','app','Designer bags and sunglasses','Consignors choose between money and store credit.','416-922-0808',false),
  ('s29','app','Clothes, shoes, bags, jewellery','Two payout rates to keep track of: 30% money or 40% store credit.','613-728-2020',false),
  ('s24','app','Clothes, bags, jewellery','Takes pieces by appointment and opens an account for each consignor.','',false),
  ('uninstall-flip-the-paige','app','Online thrift store','Tried your app in October. Wasn''t sure it would do what they need.','',false),
  ('uninstall-vimpura','app','Handmade goods from Finland','Tried your app in November. Wasn''t happy with the features.','',false)
) as f(key,offer,sells,why,reach,nearby)
where l.legacy_key=f.key;
