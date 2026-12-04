// The built-in gallery: Justin's art from Shopify Studio → Media, sorted into collections.
// Used until a gallery is saved in the admin (Shopify Studio → Gallery). Keep in sync with the
// website copy (Justin-Main-Site src/features/shopify-studio/home/galleryArt.js).
const M = 'https://nowsajdmbpxvlvrhopjg.supabase.co/storage/v1/object/public/blog-images/shopifystudio/';
const S = 'https://www.justindematteis.com/shopify-studio/gallery/';
const piece = (collection, title, image) => ({ collection, title, image });

export const GALLERY_COLLECTIONS = ['Americana Pop', 'Pop Portraits', 'Pin-Up Pop', 'Glam Portraits', 'Neon Lips', 'Street Love'];

export const GALLERY_ART = [
  piece('Americana Pop', 'Jukebox Diner', `${M}1796343631922-justindematteis_1950s_pop_art_collage_black_and_white_glamorous_54221d02-059b-490b-9e92-1fde392f9f3d.webp`),
  piece('Americana Pop', 'Bam!', `${M}1796343631589-justindematteis_1950s_pop_art_collage_black_and_white_glamorous_9e3dcb1f-59fa-46de-8a0f-3f9b38525ef2.webp`),
  piece('Americana Pop', 'Pop! Boom!', `${M}1796343631133-justindematteis_maximalist_1950s_Americana_pop_art_mashup_black_00c23434-6364-4da9-91ac-bd35ca479a99.webp`),
  piece('Americana Pop', 'Kiss Me Diner', `${S}art-57.webp`),
  piece('Americana Pop', 'Boom Town', `${M}1796343543232-justindematteis_maximalist_1950s_Americana_pop_art_mashup_black_8b1e599d-430d-4ee3-b014-40176bc873bc.webp`),
  piece('Americana Pop', 'Diner Boom', `${M}1796343542963-justindematteis_maximalist_1950s_Americana_pop_art_mashup_black_3ca4134b-e3fb-418a-a5c5-a5dc1dd1ea78.webp`),
  piece('Americana Pop', 'Movie Night', `${M}1796343542738-justindematteis_maximalist_1950s_Americana_pop_art_mashup_black_14af0a65-d2df-4c0f-9280-6b77a1c9df42.webp`),
  piece('Americana Pop', 'Kiss Me', `${S}art-58.webp`),
  piece('Americana Pop', 'Four of a Kind', `${M}1796343542477-justindematteis_1950s_pop_art_collage_black_and_white_glamorous_e2889aee-7621-424e-bd3b-a5ea873cf7d1.webp`),
  piece('Americana Pop', 'Pop! Cruiser', `${M}1796343542003-justindematteis_maximalist_1950s_Americana_pop_art_mashup_black_1f947ba6-2a88-407a-abac-79794d44b00a.webp`),
  piece('Americana Pop', 'Pow Bam Wow', `${M}1796343634463-justindematteis_1950s_pop_art_collage_black_and_white_glamorous_be6692f5-d6e8-448d-b9f6-bb1c2f579e9b.png`),
  piece('Americana Pop', 'Pow! Bam!', `${M}1796343634283-IMG_2516.png`),
  piece('Americana Pop', 'Wow Cruiser', `${M}1796343632714-IMG_2518.png`),
  piece('Pop Portraits', 'Wide Eyes', `${S}pop-portrait-07.webp`),
  piece('Pop Portraits', 'Oh No!', `${S}pop-portrait-08.webp`),
  piece('Pop Portraits', 'Surprise', `${S}pop-portrait-09.webp`),
  piece('Pop Portraits', 'Turtleneck', `${S}pop-portrait-10.webp`),
  piece('Pop Portraits', 'Big Smile', `${S}pop-portrait-11.webp`),
  piece('Pop Portraits', 'Giggle', `${S}pop-portrait-12.webp`),
  piece('Pop Portraits', 'Laugh Out Loud', `${S}pop-portrait-13.webp`),
  piece('Pop Portraits', 'Neon Green', `${S}pop-portrait-14.webp`),
  piece('Pop Portraits', 'Close Up', `${S}pop-portrait-15.webp`),
  piece('Pop Portraits', 'Bangs', `${S}pop-portrait-16.webp`),
  piece('Pop Portraits', 'Pink Braids', `${S}pop-portrait-17.webp`),
  piece('Pop Portraits', 'Side Eye', `${S}pop-portrait-18.webp`),
  piece('Pop Portraits', 'Attitude', `${S}pop-portrait-19.webp`),
  piece('Pop Portraits', 'Daydream', `${S}pop-portrait-20.webp`),
  piece('Pop Portraits', 'Quiet Moment', `${S}pop-portrait-21.webp`),
  piece('Pin-Up Pop', 'Happy Hour Wink', `${M}1796343633983-justindematteis_pop_art_illustration_of_a_blonde_woman_holding__0c318edd-0728-4fba-95e5-344bd005cab0.webp`),
  piece('Pin-Up Pop', 'Happy Hour', `${M}1796343632248-justindematteis_pop_art_illustration_of_a_blonde_woman_holding__3c3b9385-20e9-416c-ac73-bb05c57b63c8.webp`),
  piece('Glam Portraits', 'Pink Glow', `${M}1796343633194-IMG_2520.png`),
  piece('Neon Lips', 'Neon Kiss', `${M}1796343540362-29DE1E45-FCA9-45B8-B786-C9AF3F694920.webp`),
  piece('Neon Lips', 'Gloss', `${M}1796343539764-F46353A7-0305-4B00-B4EA-04CFD1C72CCF.webp`),
  piece('Neon Lips', 'Red Bite', `${M}1796343496321-9FFF51BC-D1DB-45FB-8326-D8E8162E878B.webp`),
  piece('Neon Lips', 'Pink Drip', `${M}1796343496109-F020CD76-C145-458E-89A7-48D167751BB1.webp`),
  piece('Street Love', 'I Will Love You Forever', `${M}1796343543728-justindematteis_vibrant_mixed_media_pop_art_street_painting_on__31afb854-fb2c-4d1f-9152-210dcc5ef841.webp`),
  piece('Street Love', 'Love Forever', `${M}1796343543500-justindematteis_vibrant_mixed_media_pop_art_street_painting_on__6b2562b4-9935-4cb2-ac13-21351de60ade.webp`),
];
