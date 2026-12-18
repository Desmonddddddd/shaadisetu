/**
 * Category-matched stock photography for the vendor directory.
 *
 * Every demo (sample) vendor in the database has coverImage = null and a random
 * portfolio, so a caterer could show a mandap. This module is applied at READ
 * time only (no database writes): a vendor without a cover gets a deterministic
 * photo from its category's pool, and sample vendors get a category-matched
 * portfolio. A vendor's own uploads always win.
 *
 * All photos are from Unsplash (https://unsplash.com/license). Photographer
 * credit is recorded per photo. Each id was checked to return HTTP 200 with an
 * image content type and was reviewed by eye for relevance (no minors).
 */
import type { PortfolioImage } from "@/types/vendor";
import { isSampleListing } from "@/lib/sample-listing";

export interface CuratedImage {
  /** Unsplash CDN id, the part after "photo-" in images.unsplash.com URLs. */
  id: string;
  photographer: string;
  alt: string;
  /** Subcategory ids (see src/data/categories.ts) this photo suits best. */
  subs?: string[];
}

const p = (id: string, photographer: string, alt: string, subs?: string[]): CuratedImage =>
  subs ? { id, photographer, alt, subs } : { id, photographer, alt };

export const VENDOR_IMAGE_POOLS: Record<string, CuratedImage[]> = {
  "venues": [
    p("1587271407850-8d438ca9fdf2", "Amish Thakkar", "Couple ritual under floral canopy in ballroom", ["banquet-halls"]),
    p("1744805624954-a6686543c3ff", "iKshana Productions", "Decorated stage for ceremony"),
    p("1736155983520-a0f7d5949d39", "Amit Kumar", "Banquet hall set up for an event", ["banquet-halls", "community-halls"]),
    p("1772127822562-a898d9f5733c", "Vidit Goswami", "Outdoor wedding ceremony seating", ["marriage-gardens", "farmhouses"]),
    p("1772127822525-7eda37383b9f", "Vidit Goswami", "Outdoor reception draped canopy tables", ["marriage-gardens", "farmhouses"]),
    p("1749305920634-49a073db2332", "Vidit Goswami", "Pool reflects classical colonnade", ["hotels-resorts", "destination-venues"]),
    p("1749305920577-78ab2df61509", "Vidit Goswami", "Ornate palace reflective spheres pond", ["hotels-resorts", "destination-venues"]),
    p("1718797054890-e58742729f2d", "Rohit Yadav", "White building on lake", ["destination-venues", "hotels-resorts"]),
    p("1724947053227-2335bf21d0ae", "Ish Consul", "Large swimming pool lounge", ["hotels-resorts", "destination-venues"]),
    p("1660145416818-b9a2b1a1f193", "Avinash A.", "Large building red roof", ["hotels-resorts"]),
    p("1745573673416-66e829644ae9", "Zaraq Iqbal", "Decorated stage ready for celebration", ["banquet-halls"]),
    p("1757589227072-0dd17af42433", "Bruno Ngarukiye", "Floral archway chairs ceremony", ["banquet-halls", "marriage-gardens"]),
  ],
  "decor": [
    p("1529636798458-92182e662485", "Samantha Gades", "Bouquets hanging on plank"),
    p("1769812343353-ae6ca1250bc2", "Jonathan Borba", "Table floral centerpiece candelabra"),
    p("1469371670807-013ccf25f16a", "Shardayyy Photography", "White pink aisle flowers"),
    p("1786173071061-e47b0df235c9", "Maximilian Bungart", "Colorful floral arrangement hanging"),
    p("1769812344099-8e52466aea8e", "Jonathan Borba", "Table setting white flowers candles"),
    p("1744891470493-44321ef136a2", "Anubhav Event Productions", "Outdoor event colorful tents"),
    p("1601482441062-b9f13131f33a", "Vaibhav Nagare", "Red green chairs"),
    p("1515715709530-858f7bfa1b10", "Guanfranco G", "Chairs beside table"),
    p("1745573673416-66e829644ae9", "Zaraq Iqbal", "Decorated stage"),
    p("1591203281954-23fa2ff8ef18", "s. m. Ibrahim", "Yellow white pillows bed"),
    p("1560117531-02eeab8e3593", "Jonathan Borba", "Cake with flowers chandeliers"),
    p("1769812344081-92b3e2ac39c0", "Jonathan Borba", "Outdoor ceremony floral arrangements"),
  ],
  "catering": [
    p("1742281257687-092746ad6021", "Zoshua Colah", "Indian thali served", ["caterers", "live-food-counters"]),
    p("1742281258189-3b933879867a", "Zoshua Colah", "Indian meal on platter", ["caterers", "live-food-counters"]),
    p("1758910536889-43ce7b3199fd", "Sadia Alam", "Colorful indian sweets in shop", ["sweet-shops"]),
    p("1778448806852-db6a837fa98f", "Shoeib Abolhassani", "Golden jalebi fried sweets", ["sweet-shops"]),
    p("1695568181363-af5c78f4d059", "Gaurav Kumar", "Plate assorted desserts", ["sweet-shops"]),
    p("1695568181558-034b7d3e49eb", "Gaurav Kumar", "Plate of food with nuts", ["sweet-shops"]),
    p("1699708263762-00ca477760bd", "Prchi Palwe", "Plate of food wooden table", ["sweet-shops"]),
    p("1635952346904-95f2ccfcd029", "Prchi Palwe", "Plate food next to candle", ["sweet-shops"]),
    p("1517244683847-7456b63c5969", "Nisha Ramesh", "Cooked food gold saucer", ["sweet-shops"]),
    p("1623428454614-abaf00244e52", "Mads Eneqvist", "White wedding cake strawberries", ["wedding-cakes"]),
    p("1764269710986-0b69be00d7ca", "Samuel Cruz", "Three tier white wedding cake flowers", ["wedding-cakes"]),
    p("1565661834013-d196ca46e14e", "Melissa Walker Horn", "Three tier cake figs", ["wedding-cakes"]),
  ],
  "photography": [
    p("1629756048377-09540f52caa1", "Chris", "Man holding dslr camera"),
    p("1611550287705-7ff8b459c8eb", "Natilyn Hicks Photography", "Man in suit holding nikon dslr"),
    p("1769635177236-116c95222fab", "Micah & Sammie Chaffin", "Photographer captures couple in alley"),
    p("1630526720753-aa4e71acf67d", "Sean Williams", "Couple in indian attire by river"),
    p("1757647630063-dd5cd82271f3", "Karsten Winegeart", "Couple walks down arched hallway"),
    p("1769540209420-f137f98194e8", "Brianna Parks", "Couple walking on beach at sunset"),
    p("1735052712489-f45220126a0c", "iKshana Productions", "Bride and groom walking down path"),
    p("1759906766080-82b785c61f51", "Royal Photography", "Groom in indian wedding attire"),
    p("1760080903792-874870c70902", "Royal Photography", "Bride groom traditional attire"),
    p("1754782915842-aa4fca6c203a", "Sabesh Photography", "Couple showered with petals indian wedding"),
    p("1756190564669-215843660e93", "roshan pms", "Couple traditional attire holding hands"),
    p("1769500810743-5e5dd4fd5848", "Rejaul Karim", "Bride and groom traditional attire"),
  ],
  "entertainment": [
    p("1470225620780-dba8ba36b745", "Marcela Laskoski", "Man playing red-lighted DJ terminal"),
    p("1788344646661-faa200508f17", "Travis Macfarlane", "Crowd dancing disco ball"),
    p("1594623930572-300a3011d9ae", "Aleksandr Popov", "Audio mixer"),
    p("1758810409996-583f3bad7d51", "Pedro Pulido", "Couple dancing outdoor party"),
    p("1571266028243-d220c6a7edbf", "Kofi Nuamah Barden", "DJ mixer on"),
    p("1544785349-c4a5301826fd", "Krys Amon", "Lighted DJ mixer"),
    p("1618409698966-6caa2b95733a", "Michael Benz", "Dj mixer tilt shift"),
    p("1770558570559-a4c5d92748c2", "Maximilian Brol", "Person mixing on DJ console"),
    p("1651065699236-6a6885503943", "Flavio Anibal", "Dj turntable red light"),
    p("1553190842-24c3f93ba116", "Jorik Kleen", "DJ controller"),
    p("1627234201907-dc3f4418fce1", "Amit Chowdhury", "Woman in red black dress dancing"),
    p("1735052709927-b2ef7615b42b", "iKshana Productions", "Man woman red white"),
  ],
  "essentials": [
    p("1610047614301-13c63f00c032", "Bulbul Ahmed", "Woman red gold sari"),
    p("1610047614256-023d7c028d0b", "Bulbul Ahmed", "Woman red gold on armchair"),
    p("1677691257363-eebd2abeafec", "dras koli", "Woman red bridal outfit"),
    p("1740674570259-a47d713a2976", "Aman Malik", "Red white bridal outfit"),
    p("1721324807083-e9ddaa99310e", "Naeem Ad", "Red gold bridal outfit"),
    p("1746372283841-dbb3838f9935", "Saree Ghar", "Elegantly dressed woman doorway"),
    p("1759906766080-82b785c61f51", "Royal Photography", "Groom indian wedding attire"),
    p("1760080838961-4208536db385", "Royal Photography", "White embroidered sherwani red turban"),
    p("1633104502646-eb5ea88b3190", "Rupinder Singh", "Man pink turban"),
    p("1601121141461-9d6647bca1ed", "Vaibhav Nagare", "Gold purple beaded necklace"),
    p("1671642883395-0ab89c3ac890", "fatemeh zakeri", "Red white earrings on table"),
    p("1576470189712-50fe3ec06b04", "Ashwini Chaudhary", "Man red brown sherwani"),
  ],
  "beauty": [
    p("1512496015851-a90fb38ba796", "Jazmin Quaynor", "Assorted cosmetics"),
    p("1773688189414-7637b9b138e1", "Alexander Mass", "Makeup artist applies blush"),
    p("1774814305111-8298b8cde459", "Rodrigo Rodrigues", "Woman applying eyelashes"),
    p("1764269719546-afc8567db7c6", "Samuel Cruz", "Makeup kit on vanity"),
    p("1774814304885-bb5cc796a6c3", "Rodrigo Rodrigues", "Bride getting makeup"),
    p("1610173827043-9db50e0d8ef9", "Alok Verma", "Bridal outfit gold jewelry henna"),
    p("1684868268327-7e5590bcfbd6", "gurpreet singh", "Red gold bridal outfit"),
    p("1684868265714-fd2300637c23", "gurpreet singh", "Bridal nose ring"),
    p("1684868682581-4cac3af5b8d4", "gurpreet singh", "Red gold outfit"),
    p("1631549424057-403e75d68e2f", "The Artist Studio", "Woman red dress flower in hair"),
    p("1572969147844-920fff94e326", "Mee Nee", "Mehndi holding white rose"),
    p("1730003873829-09b4b16444c1", "anik das", "Woman's hands with henna"),
  ],
  "rituals": [
    p("1577083753695-e010191bacb5", "Udayaditya Barua", "Clay oil lamps tray petals"),
    p("1757308530438-4e2340a6475f", "Yishnu Pramanik", "Tiered oil lamp many flames"),
    p("1780318564594-ef31d7a86419", "Adhitya Sibikumar", "Idol lit lamp offerings"),
    p("1605292356183-a77d0a9c9d1d", "Umesh Soni", "Lighted candle brown holder"),
    p("1606285461069-80ba562575dd", "Devang Punia", "Red candles wooden table"),
    p("1636737512034-518389c47764", "VD Photography", "Small candles on table"),
    p("1587271636175-90d58cdad458", "Amish Thakkar", "Couple ceremony under floral canopy"),
    p("1587271407850-8d438ca9fdf2", "Amish Thakkar", "Couple ritual floral canopy"),
    p("1605302977545-3a09913be1dd", "Jyoti Singh", "Lighted candle black container"),
    p("1605378229010-11aedbb01b24", "Ashwini Chaudhary", "White round light wooden table"),
  ],
  "logistics": [
    p("1592514313074-794923c98162", "Damian Chojnacki", "Black bmw car"),
    p("1570907870057-e1e338bc0665", "Yan Berthemy", "White vintage convertible"),
    p("1561100966-f6aa0145e8e6", "Filiz Mehmed", "Vintage white car flower decorations"),
    p("1523371696700-91e21249c0ed", "Thomas AE", "White coupe on grass"),
    p("1777415923415-1792e87ae078", "Kiarash Mansouri", "White luxury car gravel"),
    p("1571113908007-5d6aae13d73e", "Daniel Salgado", "Red flowers on white vehicle"),
    p("1655757457375-c1668c7bc0ad", "Janosch Jost", "Bouquet on car"),
    p("1729022508881-866e115a51d8", "Laura Espana", "Bouquet on back of car"),
    p("1778606369468-c4048f4f5623", "Leongsan", "White roses in car"),
    p("1782638865004-4e2234e653a7", "Lei Hwang", "Vintage blue car white flowers"),
  ],
  "gifts": [
    p("1549465220-1a8b9238cd48", "Ekaterina Shevchenko", "Wrapped gift box"),
    p("1513201099705-a9746e1e201f", "Jess Bailey", "Brown gift box pink ribbon"),
    p("1774451853657-a45138796465", "Khanh Do", "White gift box green bow"),
    p("1707944145479-12755f0434d8", "Baibhav Kumar", "Mint gift box twine roses"),
    p("1764764138818-0b22ab4d4023", "Raymond Petrik", "Gift box twine greenery"),
    p("1608755728617-aefab37d2edd", "Nina Mercado", "Gold silver gift box"),
    p("1759420303135-0224b8d9b798", "feey", "Bouquet in open box"),
    p("1674620213535-9b2a2553ef40", "Javier Miranda", "Black white boxes gold bows"),
    p("1671150590216-f138600130ce", "Anastasiia Chepinska", "White box red bow"),
    p("1759420319818-1a2c8684a584", "feey", "Bouquet next to open gift box"),
  ],
  "rentals": [
    p("1695393386569-cf141ff2c552", "Hannah Shedrow", "White tent green field"),
    p("1768179123386-a86a85f1c35c", "Sara Kozak", "Large white tent field"),
    p("1775476793931-cb484f197760", "Jacques Dillies", "Wedding reception tent tables chairs"),
    p("1766018096217-1d930a54d36e", "Angie Baongoc", "People under large white tent"),
    p("1625038032515-308ab14d10b9", "Vitor Monthay", "White brown wooden tables chairs"),
    p("1601482441062-b9f13131f33a", "Vaibhav Nagare", "Red green chairs in room"),
    p("1515715709530-858f7bfa1b10", "Guanfranco G", "Black steel chairs table"),
    p("1561593367-66c79c2294e6", "Cody Chan", "Dining table setting"),
    p("1525441273400-056e9c7517b3", "Thomas William", "Fine dining setup"),
    p("1775126964424-913480443772", "Ben Atkins", "Table set for wedding reception"),
    p("1772404245263-440a513a833f", "Alexander Mass", "Long table formal dinner"),
    p("1502635385003-ee1e6a1a742d", "Evelina Friman", "Wine glasses on table"),
  ],
  "planning": [
    p("1513128034602-7814ccaddd4e", "Marissa Grootes", "Notepad and pen flat lay"),
    p("1529651737248-dad5e287768e", "Renata-Adrienn", "Pen on calendar book"),
    p("1767050292710-8e5da59ec5d8", "Katie Puzatova", "Table setting floral gold cutlery"),
    p("1767050302752-e46f3da297ed", "Katie Puzatova", "Table setting name card"),
    p("1775126964424-913480443772", "Ben Atkins", "Table set for reception"),
    p("1653821355736-0c2598d0a63e", "HamZa Nouasria", "Table party candles flowers"),
    p("1764731080480-58b18e519bd9", "Micah & Sammie Chaffin", "Invitations pine branches lights"),
    p("1770757685458-738fe8c72ab6", "Alexander Mass", "Invitation ring perfume"),
    p("1632610992723-82d7c212f6d7", "Fiona Murray-deGraaff", "Stationery black white envelope"),
    p("1633037773384-27d7ac0491e7", "Pau Patterson", "Wedding suite flowers ribbon"),
    p("1767050362923-79ff3b7971dc", "Katie Puzatova", "Place setting pearls ribbon"),
    p("1501556466850-7c9fa1fccb4c", "Marissa Grootes", "Pen writing on paper"),
  ],
  "guests": [
    p("1776763018970-9fdf66bd4666", "Antonio Araujo", "Hotel suite champagne snacks"),
    p("1776763018937-c7a12d3325ba", "Antonio Araujo", "Champagne fruit glasses"),
    p("1797117869099-bfb22dfb1e1f", "Andreas Conrad", "Champagne bucket flowers fruit"),
    p("1797328047992-770bc4b848d9", "Andreas Conrad", "Champagne ice bucket fruit marble"),
    p("1797117878995-a6144fb6f840", "Andreas Conrad", "Coffee table champagne flowers suite"),
    p("1646974400435-8df39fdb67bf", "Masato Tsuchiya", "Table vase flowers plates"),
    p("1601003243101-806fe77dd4b4", "Gary Meulemans", "Padded armchair"),
    p("1724947053227-2335bf21d0ae", "Ish Consul", "Large pool lounge chair"),
    p("1775126964424-913480443772", "Ben Atkins", "Table set for reception"),
    p("1767050292710-8e5da59ec5d8", "Katie Puzatova", "Table setting floral gold cutlery"),
  ],
  "legal": [
    p("1769038949283-34fb6bccb333", "Samuel Cruz", "Couple signing marriage documents"),
    p("1768611873732-47445a3fd78e", "Samuel Cruz", "Signing certificate with officiant"),
    p("1769038934763-c5008377cf0f", "Samuel Cruz", "Groom signing certificate bride beside"),
    p("1768611873586-52db3c0a6963", "Samuel Cruz", "Signing marriage license"),
    p("1606800052052-a08af7148866", "Sandy Millar", "Gold wedding band white textile"),
    p("1553915632-175f60dd8e36", "Sandy Millar", "Two gold rings on paper"),
    p("1637616919953-5943e10bd4bf", "Andres Molina", "Two wedding rings on paper"),
    p("1739387162197-71d328b78987", "Micah & Sammie Chaffin", "Gold rings on open book"),
    p("1620752948588-88675f48bca1", "Anna Might", "Gold diamond ring on paper"),
    p("1680090966820-b7d2fae52f5d", "Tetiana Thiel", "Two rings on paper"),
  ],
  "last-minute": [
    p("1499750310107-5fef28a66643", "Andrew Neel", "Macbook mug smartphone"),
    p("1559163499-413811fb2344", "Unsplash", "Macbook coffee iphone notebook"),
    p("1763568258191-4095520e045b", "Daniil Komov", "Laptop notebook phone mug"),
    p("1587560699334-cc4ff634909a", "Julian Hochgesang", "Macbook white table"),
    p("1666305132656-097bd699e023", "Nahima Aparicio", "Women using laptop"),
    p("1770757685458-738fe8c72ab6", "Alexander Mass", "Invitation ring perfume"),
    p("1764731080480-58b18e519bd9", "Micah & Sammie Chaffin", "Invitations pine lights"),
    p("1512486130939-2c4f79935e4f", "Ben Kolde", "Iphone laptop coffee succulent"),
    p("1426024084828-5da21e13f5dc", "Firmbee.com", "Macbook ipad iphone"),
    p("1734208682292-df2643d0c8d9", "Salah Ait Mokhtar", "Laptop on wooden desk"),
  ],
  "digital": [
    p("1512486130939-2c4f79935e4f", "Ben Kolde", "Iphone laptop coffee succulent"),
    p("1426024084828-5da21e13f5dc", "Firmbee.com", "Macbook ipad iphone"),
    p("1734208682292-df2643d0c8d9", "Salah Ait Mokhtar", "Laptop on wooden desk"),
    p("1763568258191-4095520e045b", "Daniil Komov", "Laptop notebook phone mug"),
    p("1666305132656-097bd699e023", "Nahima Aparicio", "Women using laptop"),
    p("1770757685458-738fe8c72ab6", "Alexander Mass", "Invitation ring perfume"),
    p("1764731080480-58b18e519bd9", "Micah & Sammie Chaffin", "Invitations pine lights"),
    p("1499750310107-5fef28a66643", "Andrew Neel", "Macbook mug smartphone"),
    p("1559163499-413811fb2344", "Unsplash", "Macbook coffee iphone notebook"),
    p("1587560699334-cc4ff634909a", "Julian Hochgesang", "Macbook white table"),
  ],
  "pre-wedding": [
    p("1630526720753-aa4e71acf67d", "Sean Williams", "Couple indian attire on rock by river"),
    p("1631621583126-ed10a80f62b1", "Sourav Dalal", "Man woman red dress"),
    p("1686294589391-f8b1921c8c5a", "Dibakar Roy", "Couple near water"),
    p("1660294502608-d65e5c62f244", "Jorge Rosal", "Couple wedding attire vineyard"),
    p("1686294590191-2149741c707a", "Dibakar Roy", "Couple under tree"),
    p("1727430269557-15707dcd1d83", "shades by 43", "Man kneeling next to woman"),
    p("1731998301507-b0fa4c8ee914", "Babi Putu", "Couple on dirt road"),
    p("1735052709952-5dce6923de0e", "iKshana Productions", "Man woman indian attire"),
    p("1505932794465-147d1f1b2c97", "Vitaliy Lyubezhanin", "Hands with henna patterns"),
    p("1572969147844-920fff94e326", "Mee Nee", "Mehndi hold white rose"),
    p("1619733839322-1e28cdb928a0", "Daniel Lloyd", "Red white floral tattoo hand"),
    p("1632294920473-322fc1740e84", "Red Cat Studio", "Couple in woods"),
  ],
  "honeymoon": [
    p("1648538923547-074724ca7a18", "Ismail Mohamed", "Couple on bench on beach"),
    p("1661793275924-0fada016a273", "Anita Denunzio", "Sandy beach trees water"),
    p("1576158831003-d41033ec31fd", "Serey Kim", "Hammock coconut tree sea"),
    p("1782329556363-3d85b4542b4f", "Rafael Peier", "Overwater bungalows island"),
    p("1759139757888-5a546427f90f", "Ol Cee", "Couple holding hands tropical beach"),
    p("1782329556342-b711a1e83764", "Rafael Peier", "Sunset tropical beach turquoise"),
    p("1791058448025-d5a23a036d00", "hector riverafuentes", "Couple walking into waves"),
    p("1796109954839-d3c106ba6f6c", "Ao Dai Hoi An", "Couple deck infinity pool palms"),
    p("1789608759715-1a23c678254b", "Kwesi Morton", "Couple white sand beach palms"),
    p("1580775949463-2aa4e0ecc2de", "Ice Tea", "Palm tree wooden chairs table beach"),
    p("1769540209420-f137f98194e8", "Brianna Parks", "Couple on beach sunset"),
    p("1617724975854-70b5d0cedb0a", "Asdrubal luna", "Bride groom on beach"),
  ],
};

/** Short label shown on gallery tiles for sample vendors. */
const CATEGORY_LABEL: Record<string, string> = {
  venues: "Venue",
  decor: "Decor",
  catering: "Catering",
  photography: "Photography",
  entertainment: "Entertainment",
  essentials: "Attire",
  beauty: "Beauty",
  rituals: "Rituals",
  logistics: "Transport",
  gifts: "Gifts",
  rentals: "Rentals",
  planning: "Planning",
  guests: "Guests",
  legal: "Legal",
  "last-minute": "Digital",
  digital: "Digital",
  "pre-wedding": "Pre-wedding",
  honeymoon: "Honeymoon",
};

export function unsplashUrl(id: string, width = 800): string {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=75`;
}

/** FNV-1a 32-bit. Stable across runtimes, so a vendor keeps the same photo. */
export function stableHash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function poolFor(categoryId: string, subcategoryId?: string | null): CuratedImage[] {
  const pool = VENDOR_IMAGE_POOLS[categoryId];
  if (!pool) return [];
  if (subcategoryId) {
    const matched = pool.filter((img) => img.subs?.includes(subcategoryId));
    if (matched.length > 0) return matched;
  }
  return pool;
}

/** Deterministic pick: same vendor id + category always gives the same photo. */
export function pickCategoryImage(
  categoryId: string,
  vendorId: string,
  subcategoryId?: string | null,
): CuratedImage | null {
  const pool = poolFor(categoryId, subcategoryId);
  if (pool.length === 0) return null;
  return pool[stableHash(`${vendorId}:${categoryId}`) % pool.length];
}

export interface CoverVendor {
  id: string;
  name?: string;
  categoryId: string;
  coverImage: string | null;
  subcategoryId?: string | null;
}

export interface ResolvedCover {
  url: string;
  alt: string;
  /** True when the photo is a category stock photo rather than the vendor's own. */
  isFallback: boolean;
}

/** A vendor's own cover always wins; otherwise a category-matched stock photo. */
export function resolveCover(vendor: CoverVendor, width = 800): ResolvedCover | null {
  const own = vendor.coverImage?.trim();
  if (own) return { url: own, alt: vendor.name ?? "Vendor photo", isFallback: false };
  const img = pickCategoryImage(vendor.categoryId, vendor.id, vendor.subcategoryId);
  if (!img) return null;
  return { url: unsplashUrl(img.id, width), alt: img.alt, isFallback: true };
}

/**
 * Portfolio for a vendor. Sample (demo) listings get a category-matched gallery;
 * any real vendor's own uploads are returned untouched.
 */
export function resolvePortfolio(
  vendor: { id: string; categoryId: string; subcategoryId?: string | null },
  existing: PortfolioImage[],
  count = 6,
): PortfolioImage[] {
  if (!isSampleListing(vendor)) return existing;
  const pool = poolFor(vendor.categoryId, vendor.subcategoryId);
  if (pool.length === 0) return existing;
  // Fill from the subcategory pool first, then the rest of the category.
  const full = VENDOR_IMAGE_POOLS[vendor.categoryId] ?? pool;
  const ordered = [...pool, ...full.filter((i) => !pool.includes(i))];
  const start = stableHash(vendor.id) % ordered.length;
  const n = Math.min(count, ordered.length);
  const label = CATEGORY_LABEL[vendor.categoryId] ?? "Work";
  const now = new Date(0);
  return Array.from({ length: n }, (_, i) => {
    const img = ordered[(start + i) % ordered.length];
    return {
      id: `sample-${vendor.id}-${i}`,
      vendorId: vendor.id,
      url: unsplashUrl(img.id, 900),
      caption: img.alt,
      eventType: label,
      createdAt: now,
      updatedAt: now,
    };
  });
}
