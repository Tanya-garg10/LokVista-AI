import { db } from './db.ts';
import { hashPassword } from './auth.ts';

const IMG_HERO = '/src/assets/images/hero_lokvista_india_1795845827526.jpg';
const IMG_ORCHHA = '/src/assets/images/dest_orchha_cenotaphs_1795845828021.jpg';
const IMG_MAJULI = '/src/assets/images/dest_majuli_island_1795845828853.jpg';
const IMG_ZIRO = '/src/assets/images/dest_ziro_valley_1795845829084.jpg';
const IMG_FOOD = '/src/assets/images/food_regional_thali_1795845829075.jpg';
const IMG_ARTISAN = '/src/assets/images/culture_folk_artisan_1795845829643.jpg';
const IMG_MANDU = '/src/assets/images/dest_mandu_mahal_1795848384800.jpg';
const IMG_CHETTINAD = '/src/assets/images/dest_chettinad_mansion_1795848384779.jpg';
const IMG_BEKAL = '/src/assets/images/dest_bekal_fort_1795848385319.jpg';
const IMG_ROOTBRIDGE = '/src/assets/images/dest_meghalaya_rootbridge_1795848386071.jpg';
const IMG_FOOD_SOUTH = '/src/assets/images/food_south_coastal_1795848386413.jpg';
const IMG_FOOD_HEARTH = '/src/assets/images/food_desert_hearth_1795848387314.jpg';

const DEST_IMAGE_MAP: Record<string, string> = {
  orchha: IMG_ORCHHA,
  majuli: IMG_MAJULI,
  'ziro-valley': IMG_ZIRO,
  chitrakoot: IMG_HERO,
  barmer: IMG_ARTISAN,
  mandu: IMG_MANDU,
  chettinad: IMG_CHETTINAD,
  bekal: IMG_BEKAL,
  dudhwa: IMG_ROOTBRIDGE,
  'mawlynnong-nongriat': IMG_ROOTBRIDGE,
  'mon-longwa': IMG_ZIRO,
  raghurajpur: IMG_ARTISAN,
  anegundi: IMG_ORCHHA,
  'nalanda-rajgir': IMG_MANDU,
};

const FOOD_IMAGE_MAP: Record<string, string> = {
  'bundeli-mahua-ladoo': IMG_FOOD,
  'assamese-khar-masor-tenga': IMG_FOOD,
  'apatani-pika-pila': IMG_FOOD_HEARTH,
  'chettinad-kavuni-arisi': IMG_FOOD_SOUTH,
  'ker-sangri-bajra-rotla': IMG_FOOD_HEARTH,
  'malabar-pathiri-stew': IMG_FOOD_SOUTH,
  'odisha-pakhala-bhata': IMG_FOOD,
  'silao-khaja-litti-chokha': IMG_FOOD_HEARTH,
  'jadoh-tungrymbai': IMG_FOOD,
  'chitrakoot-sattu-peda': IMG_FOOD_HEARTH,
};

export function syncSeedImages(): void {
  const updateDest = db.prepare("UPDATE destinations SET image_url = ? WHERE slug = ? AND (image_url IS NULL OR image_url = '')");
  for (const [slug, url] of Object.entries(DEST_IMAGE_MAP)) {
    updateDest.run(url, slug);
  }
  const updateFood = db.prepare("UPDATE foods SET image_url = ? WHERE slug = ? AND (image_url IS NULL OR image_url = '')");
  for (const [slug, url] of Object.entries(FOOD_IMAGE_MAP)) {
    updateFood.run(url, slug);
  }
}

export function seedDatabase(): void {
  const existingDestCount = (db.prepare('SELECT COUNT(*) as c FROM destinations').get() as { c: number }).c;
  if (existingDestCount > 0) {
    syncSeedImages();
    return;
  }

  // 1. Seed Demo Users (Traveller & Local Business).
  // Admin account is seeded only if ADMIN_PASSCODE env var is configured; otherwise claimed via first-run Admin setup.
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, bio, home_city)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const travellerRes = insertUser.run(
    'Aarav Kulkarni',
    'aarav@lokvista.in',
    hashPassword('Traveler@2026'),
    'traveller',
    'Slow-travel chronicler documenting river islands, regional kitchens, and craft villages across India.',
    'Pune'
  );
  const travellerId = Number(travellerRes.lastInsertRowid);

  const bizRes = insertUser.run(
    'Meera Devi Crafts',
    'meera.craft@lokvista.in',
    hashPassword('Artisan@2026'),
    'business',
    'Third-generation Bundeli terracotta and handloom collective partnering with local homestays in Orchha and Chitrakoot.',
    'Orchha'
  );
  const bizOwnerId = Number(bizRes.lastInsertRowid);

  if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length >= 8) {
    insertUser.run(
      'LokVista Curator',
      'admin@lokvista.in',
      hashPassword(process.env.ADMIN_PASSCODE.trim()),
      'admin',
      'Platform heritage verification and moderation lead.',
      'New Delhi'
    );
  }

  // 2. Seed Curated Destinations
  const destinations = [
    {
      slug: 'orchha',
      name: 'Orchha',
      state: 'Madhya Pradesh',
      region: 'Central India',
      category: 'Heritage',
      themes: ['heritage', 'culture', 'spirituality', 'nature'],
      short_tagline: '16th-century Bundela palaces & sandstone cenotaphs on the Betwa River',
      description:
        'Founded in 1531 CE by Bundela Rajput chief Rudra Pratap Singh, Orchha rises quietly beside the boulder-strewn Betwa River. Beyond its iconic Chhatris and Jahangir Mahal, visitors encounter living Rai folk traditions, Ram Raja Temple devotion, and tranquil riverside forest trails.',
      best_season: 'October – March',
      estimated_budget_inr: 9500,
      distance_band: 'medium',
      travel_duration_days: 3,
      travel_styles: ['solo', 'couple', 'family', 'group'],
      lat: 25.3519,
      lng: 78.6419,
      image_url: IMG_ORCHHA,
      cultural_relevance: 94,
      accessibility_score: 88,
      content_quality: 92,
      underexposure_score: 79,
      cultural_highlights: ['Betwa River Chhatris', 'Jahangir Mahal frescoes', 'Bundeli Rai folk music', 'Ram Raja evening aarti'],
      food_highlights: ['Bundeli Mahua Ladoo', 'Bedmi Poori & Aloo Rasa', 'Kodo Millet Khichdi'],
      history_summary:
        'Orchha served as the capital of the Bundela kingdom from 1531 until 1783. Its architecture blends Rajput military stonework with Mughal-influenced domes and delicate Chhatri cenotaphs aligned along Kanchana Ghat.',
      traditions: ['Bundeli morning river rituals', 'Paper-mache and brass craft workshops', 'Evening folk storytelling near Phool Bagh'],
      festivals: ['Ram Navami', 'Vivah Panchami', 'Orchha Namaste Heritage Gathering'],
      folk_art: 'Bundeli wall painting (Chouk Purna) and traditional terracotta relief work',
      handicrafts: 'Bell-metal Dhokra figurines, hand-woven Bundelkhandi cotton, stone carving',
      regional_languages: 'Bundeli, Hindi',
      source_attribution: 'Madhya Pradesh Tourism Board & Archaeological Survey of India records',
    },
    {
      slug: 'majuli',
      name: 'Majuli',
      state: 'Assam',
      region: 'Northeast India',
      category: 'Culture',
      themes: ['culture', 'spirituality', 'nature'],
      short_tagline: 'The Brahmaputra river island of Neo-Vaishnavite Satras & mask artisans',
      description:
        'Accessible by wooden ferry across the Brahmaputra from Jorhat, Majuli is one of the world’s largest inhabited river islands and the cradle of Assam’s Neo-Vaishnavite Satra culture founded by Srimanta Sankardev in the 15th–16th century.',
      best_season: 'November – March',
      estimated_budget_inr: 13500,
      distance_band: 'long',
      travel_duration_days: 3,
      travel_styles: ['solo', 'couple', 'family'],
      lat: 26.9544,
      lng: 94.1678,
      image_url: IMG_MAJULI,
      cultural_relevance: 97,
      accessibility_score: 72,
      content_quality: 93,
      underexposure_score: 90,
      cultural_highlights: ['Samaguri Satra Mukha mask-making', 'Auniati & Kamalabari Satras', 'Mising bamboo stilt villages', 'Bhaona dance drama'],
      food_highlights: ['Assamese Khar', 'Masor Tenga', 'Apong & Bamboo-steamed Pitha'],
      history_summary:
        'Shaped by shifting Brahmaputra channels, Majuli evolved into a spiritual sanctuary where over 20 surviving Satras preserve classical Sattriya dance, Borgeet music, and manuscript painting on Sanchi bark.',
      traditions: ['Mukha-making with split bamboo and river clay', 'Mising backstrap loom weaving', 'Monastic Sattriya morning prayers'],
      festivals: ['Raas Mahotsav (November)', 'Ali-Aye-Ligang (Mising spring festival)', 'Bihu'],
      folk_art: 'Samaguri Mukha (theatrical bamboo-clay masks) and Sanchi-bark manuscript illumination',
      handicrafts: 'Mising handloom shawls, Salmora unbaked river-clay pottery, cane & bamboo baskets',
      regional_languages: 'Assamese, Mising, Deori',
      source_attribution: 'Assam State Tourism & Sangeet Natak Akademi cultural documentation',
    },
    {
      slug: 'ziro-valley',
      name: 'Ziro Valley',
      state: 'Arunachal Pradesh',
      region: 'Northeast India',
      category: 'Nature',
      themes: ['nature', 'culture', 'adventure'],
      short_tagline: 'Emerald Apatani plateau of wet-rice terraces & pine-ringed bamboo villages',
      description:
        'Nestled at 1,500 meters in Lower Subansiri district, Ziro Valley is home to the Apatani community, renowned worldwide for sustainable zero-machinery paddy-cum-pisciculture farming and deeply woven oral traditions.',
      best_season: 'March – May & September – November',
      estimated_budget_inr: 16500,
      distance_band: 'long',
      travel_duration_days: 4,
      travel_styles: ['solo', 'couple', 'group'],
      lat: 27.5449,
      lng: 93.8197,
      image_url: IMG_ZIRO,
      cultural_relevance: 95,
      accessibility_score: 68,
      content_quality: 91,
      underexposure_score: 92,
      cultural_highlights: ['Hong Village Apatani granaries', 'Paddy-cum-fish terrace channels', 'Talley Valley Wildlife Sanctuary', 'Meghna Cave Temple'],
      food_highlights: ['Pika Pila Bamboo Pickle', 'Tapyo Bamboo Ash Salt Dishes', 'Smoked Millet & Steamed Greens'],
      history_summary:
        'For centuries, the Apatani people engineered Gravity-fed wooden irrigation channels across the Ziro basin, sustaining high-yield rice and fish cultivation without chemical fertilizers or draft animals.',
      traditions: ['Community irrigation maintenance', 'Bamboo clan altar crafting', 'Oral chanting during Dree and Myoko'],
      festivals: ['Dree Festival (July)', 'Myoko Festival (March)', 'Murung'],
      folk_art: 'Apatani geometric textile weaving and cane basketry',
      handicrafts: 'Handwoven Gale skirts, intricate bamboo headgear, cane traps',
      regional_languages: 'Apatani, Nyishi, Hindi, English',
      source_attribution: 'Arunachal Pradesh Tourism & UNESCO Tentative World Heritage dossier',
    },
    {
      slug: 'chitrakoot',
      name: 'Chitrakoot',
      state: 'Uttar Pradesh',
      region: 'North India',
      category: 'Spirituality',
      themes: ['spirituality', 'nature', 'heritage'],
      short_tagline: 'Sacred Vindhyan hills, Mandakini riverfront ghats & serene forest parikramas',
      description:
        'Straddling the border of Uttar Pradesh and Madhya Pradesh in the northern Vindhya range, Chitrakoot weaves calm river ghats along the Mandakini with forested hill paths, ancient caves, and living Bundelkhandi hospitality.',
      best_season: 'October – March',
      estimated_budget_inr: 7500,
      distance_band: 'medium',
      travel_duration_days: 2,
      travel_styles: ['solo', 'family', 'couple'],
      lat: 25.1986,
      lng: 80.8655,
      image_url: IMG_HERO,
      cultural_relevance: 90,
      accessibility_score: 84,
      content_quality: 87,
      underexposure_score: 81,
      cultural_highlights: ['Ramghat dawn earthen lamp ritual', 'Kamadgiri Forest Parikrama', 'Gupt Godavari limestone caverns', 'Sphatik Shila riverside'],
      food_highlights: ['Bundeli Peda', 'Chitrakoot Kheer', 'Sattu Paratha & Tamatar Chutney'],
      history_summary:
        'Revered in classical Sanskrit literature and celebrated by poet-saint Tulsidas, Chitrakoot’s ghats and surrounding Vindhyan hillocks preserve centuries of devotional architecture and seasonal pilgrimage music.',
      traditions: ['Dawn boat processions on the Mandakini', 'Handcrafted wooden toy making', 'Folk bhajan circles along Kamadgiri'],
      festivals: ['Deepavali Deepdan', 'Ram Navami', 'Sharad Purnima'],
      folk_art: 'Chitrakoot lacquered wooden toys and devotional folk singing',
      handicrafts: 'Hand-turned wooden toys, brass puja vessels, natural herbal incense',
      regional_languages: 'Awadhi, Bundeli, Hindi',
      source_attribution: 'Uttar Pradesh Tourism Department & District Cultural Gazetteer',
    },
    {
      slug: 'barmer',
      name: 'Barmer',
      state: 'Rajasthan',
      region: 'West India',
      category: 'Culture',
      themes: ['culture', 'heritage', 'adventure'],
      short_tagline: 'Thar Desert Ajrakh block-printing ateliers, sandstone temples & Manganiyar music',
      description:
        'Far removed from Rajasthan’s crowded palace circuits, Barmer in western Marwar anchors living Thar craft guilds: sixteen-stage natural-dye Ajrakh block printing, Kashidakari mirror embroidery, and the 11th-century Kiradu sandstone temples.',
      best_season: 'November – February',
      estimated_budget_inr: 11000,
      distance_band: 'long',
      travel_duration_days: 3,
      travel_styles: ['solo', 'couple', 'group'],
      lat: 25.7521,
      lng: 71.3967,
      image_url: IMG_ARTISAN,
      cultural_relevance: 93,
      accessibility_score: 76,
      content_quality: 88,
      underexposure_score: 88,
      cultural_highlights: ['Khatri Ajrakh printing workshops', 'Kiradu 11th-century temple ruins', 'Mahabar Sand Dunes at dusk', 'Manganiyar desert ballads'],
      food_highlights: ['Ker Sangri', 'Bajra Rotla & Lehsun Chutney', 'Ghevar & Dal Baati'],
      history_summary:
        'Situated along ancient camel caravan routes between Sindh and Marwar, Barmer became a crossroads of indigo, madder, and pomegranate-rind textile dyeing alongside Solanki-era stone architecture.',
      traditions: ['Natural indigo and madder resist dyeing', 'Sufiana & Manganiyar kamaicha recitals', 'Community embroidery circles'],
      festivals: ['Thar Mahotsav', 'Mallinath Cattle Fair (Tilwara)', 'Teej'],
      folk_art: 'Ajrakh double-sided block printing and Barmer Kashidakari needlework',
      handicrafts: 'Ajrakh textiles, camel-wool dhurries, carved desert woodwork',
      regional_languages: 'Marwari, Dhatki, Hindi',
      source_attribution: 'Rajasthan Tourism & Crafts Council of India documentation',
    },
    {
      slug: 'mandu',
      name: 'Mandu',
      state: 'Madhya Pradesh',
      region: 'Central India',
      category: 'Heritage',
      themes: ['heritage', 'nature', 'culture'],
      short_tagline: 'Monsoon-cooled Malwa plateau of Afghan-era arches, lakes & ancient baobabs',
      description:
        'Perched atop a Vindhya plateau overlooking the Narmada valley, Mandu (Mandavgad) features expansive stone water pavilions like Jahaz Mahal, acoustic domes, and centuries-old African-origin baobab trees.',
      best_season: 'July – March',
      estimated_budget_inr: 9000,
      distance_band: 'medium',
      travel_duration_days: 2,
      travel_styles: ['couple', 'family', 'solo', 'group'],
      lat: 22.3627,
      lng: 75.3941,
      image_url: IMG_MANDU,
      cultural_relevance: 92,
      accessibility_score: 86,
      content_quality: 90,
      underexposure_score: 82,
      cultural_highlights: ['Jahaz Mahal between twin lakes', 'Hindola Mahal swinging arches', 'Jami Masjid & Hoshang Shah Tomb', 'Rani Roopmati Pavilion'],
      food_highlights: ['Malwa Dal Bafla', 'Bhutte Ka Kees', 'Imli (Baobab fruit) Sherbet'],
      history_summary:
        'Celebrated as Shadiabad ("City of Joy") under the Malwa Sultanate in the 15th century, Mandu pioneered rainwater harvesting reservoirs and Afghan-Indian sandstone engineering.',
      traditions: ['Malwi folk ballads of Baz Bahadur & Roopmati', 'Baobab seed harvest crafts', 'Monsoon plateau heritage walks'],
      festivals: ['Mandu Festival (December)', 'Malwa Utsav', 'Narmada Jayanti'],
      folk_art: 'Bagh natural-dye print heritage nearby and Malwi Mandana floor murals',
      handicrafts: 'Maheshwari weaves from neighboring Nimar, stone inlay souvenirs',
      regional_languages: 'Malwi, Nimadi, Hindi',
      source_attribution: 'Archaeological Survey of India & Madhya Pradesh Tourism',
    },
    {
      slug: 'chettinad',
      name: 'Chettinad',
      state: 'Tamil Nadu',
      region: 'South India',
      category: 'Culture',
      themes: ['culture', 'heritage', 'culinary'],
      short_tagline: 'Grand courtyard mansions, Athangudi handmade tiles & heirloom Tamil cuisine',
      description:
        'Centered around Karaikudi and Kanadukathan, Chettinad reveals palatial 19th-century Nattukottai Chettiar mansions built with Burma teak, Italian marble, and locally pressed Athangudi terracotta floor tiles.',
      best_season: 'November – February',
      estimated_budget_inr: 12500,
      distance_band: 'medium',
      travel_duration_days: 2,
      travel_styles: ['couple', 'family', 'solo'],
      lat: 10.0735,
      lng: 78.7802,
      image_url: IMG_CHETTINAD,
      cultural_relevance: 93,
      accessibility_score: 89,
      content_quality: 91,
      underexposure_score: 80,
      cultural_highlights: ['Athangudi handmade tile workshops', 'Kanadukathan heritage mansions', 'Karaikudi antique lanes', 'Kandanur Kandangi sari looms'],
      food_highlights: ['Kavuni Arisi Black Rice Pudding', 'Kuzhi Paniyaram', 'Vellai Paniyaram & Kara Chutney'],
      history_summary:
        'Maritime merchant families of Chettinad blended global architectural influences with Tamil rainwater-harvesting courtyards and zero-kiln glass-cured Athangudi tile craftsmanship.',
      traditions: ['Hand-pouring mineral oxide floor tiles', 'Kandangi cotton sari weaving', 'Heirloom spice sun-drying'],
      festivals: ['Thaipusam', 'Pongal', 'Chithirai'],
      folk_art: 'Athangudi geometric tile casting and Chettinad egg-plaster wall finishes',
      handicrafts: 'Kandangi cotton saris, Kottan palm-leaf baskets, brass cookware',
      regional_languages: 'Tamil, English',
      source_attribution: 'Tamil Nadu Tourism & INTACH Heritage Archives',
    },
    {
      slug: 'bekal',
      name: 'Bekal',
      state: 'Kerala',
      region: 'South India',
      category: 'Heritage',
      themes: ['heritage', 'nature', 'culture'],
      short_tagline: 'Laterite keyhole sea fort, quiet Malabar backwaters & sacred Theyyam groves',
      description:
        'On Kerala’s northern Kasaragod coast, Bekal’s 17th-century coastal laterite fort juts directly into the Arabian Sea, flanked by palm-lined Valiyaparamba backwaters and villages preserving nocturnal Theyyam ritual art.',
      best_season: 'October – March',
      estimated_budget_inr: 13000,
      distance_band: 'medium',
      travel_duration_days: 3,
      travel_styles: ['couple', 'family', 'solo'],
      lat: 12.3924,
      lng: 75.0332,
      image_url: IMG_BEKAL,
      cultural_relevance: 88,
      accessibility_score: 87,
      content_quality: 88,
      underexposure_score: 83,
      cultural_highlights: ['Bekal Laterite Sea Fort', 'Valiyaparamba backwater cruises', 'Kavu sacred groves & Theyyam', 'Ananthapura Lake Temple'],
      food_highlights: ['Malabar Pathiri & Stew', 'Kallummakkaya (Mussels) Roast', 'Elaneer Payasam'],
      history_summary:
        'Constructed around 1650 CE by Shivappa Nayaka of Keladi, Bekal Fort served as a coastal defense sentinel without royal palaces—designed purely around sea observation bastions and subterranean magazines.',
      traditions: ['Seasonal Theyyam ritual performances (Nov–Apr)', 'Coir rope spinning', 'Traditional Kasaragod sari weaving'],
      festivals: ['Theyyam Kalasham season', 'Onam', 'Bekal Beach Cultural Nights'],
      folk_art: 'Theyyam face-painting (Mukhathezhuthu) and coconut-frond headgear crafting',
      handicrafts: 'Kasaragod handloom saris, coir craft, bell-metal lamps',
      regional_languages: 'Malayalam, Tulu, Kannada',
      source_attribution: 'Kerala Tourism & Archaeological Survey of India',
    },
    {
      slug: 'dudhwa',
      name: 'Dudhwa',
      state: 'Uttar Pradesh',
      region: 'North India',
      category: 'Nature',
      themes: ['nature', 'adventure', 'culture'],
      short_tagline: 'Terai alluvial grasslands, wetland bird sanctuaries & indigenous Tharu villages',
      description:
        'Bordering Nepal along the Himalayan foothills, Dudhwa preserves rare Terai Sal forests, swamp deer habitats, and quiet Tharu community homestays where clay-relief murals and bamboo crafts thrive.',
      best_season: 'November – April',
      estimated_budget_inr: 12000,
      distance_band: 'medium',
      travel_duration_days: 3,
      travel_styles: ['family', 'couple', 'group'],
      lat: 28.4914,
      lng: 80.6805,
      image_url: IMG_ROOTBRIDGE,
      cultural_relevance: 85,
      accessibility_score: 77,
      content_quality: 84,
      underexposure_score: 89,
      cultural_highlights: ['Sathiana wetland birding', 'Tharu Tribal Craft Homestays', 'Kishanpur Sanctuary grasslands', 'Dudhwa Sal forest trails'],
      food_highlights: ['Tharu Anadi Sticky Rice', 'Bariya Steamed Lentil Dumplings', 'Mustard Greens & River Fish'],
      history_summary:
        'Notified as a National Park in 1977 thanks to conservationist Billy Arjan Singh, Dudhwa protects one of the last intact Terai floodplain ecosystems alongside indigenous Tharu heritage.',
      traditions: ['Tharu mud-relief wall artistry', 'Moonj grass basket weaving', 'Seasonal Jhumra folk dances'],
      festivals: ['Maghi (Tharu New Year)', 'Holi (Horil)', 'Wildlife Conservation Week'],
      folk_art: 'Tharu geometric clay wall reliefs and natural-fiber Moonj weaving',
      handicrafts: 'Moonj grass baskets, hand-embroidered Tharu blouses, bamboo fish traps',
      regional_languages: 'Tharu, Awadhi, Hindi',
      source_attribution: 'UP Forest & Wildlife Department & Community Ecotourism Records',
    },
    {
      slug: 'mawlynnong-nongriat',
      name: 'Nongriat & Mawlynnong',
      state: 'Meghalaya',
      region: 'Northeast India',
      category: 'Nature',
      themes: ['nature', 'adventure', 'culture'],
      short_tagline: 'Khasi living root bridges, misty canyon trails & community eco-stewardship',
      description:
        'Tucked in the East Khasi Hills, Nongriat’s bio-engineered Double-Decker Living Root Bridge (Jingkieng Jri) and Mawlynnong’s community-run bamboo pathways showcase centuries of Khasi ecological wisdom.',
      best_season: 'October – May',
      estimated_budget_inr: 14500,
      distance_band: 'long',
      travel_duration_days: 3,
      travel_styles: ['solo', 'couple', 'group'],
      lat: 25.2504,
      lng: 91.8705,
      image_url: IMG_ROOTBRIDGE,
      cultural_relevance: 92,
      accessibility_score: 70,
      content_quality: 90,
      underexposure_score: 84,
      cultural_highlights: ['Jingkieng Jri Double-Decker Root Bridge', 'Rainbow Falls canyon hike', 'Mawlynnong bamboo skywalks', 'Khasi sacred forest groves'],
      food_highlights: ['Jadoh Spiced Rice', 'Tungrymbai Fermented Soybean', 'Dohneiiong Black Sesame Curry'],
      history_summary:
        'Khasi communities guide aerial roots of Ficus elastica across monsoon torrents over decades, creating living bridges that grow stronger with each generation.',
      traditions: ['Matrilineal stewardship of sacred forests (Law Kyntang)', 'Split-cane root bridge weaving', 'Bamboo dustbin & zero-plastic village craft'],
      festivals: ['Shad Suk Mynsiem', 'Nongkrem Dance Festival'],
      folk_art: 'Khasi bamboo weaving and traditional archery (Teer) craftsmanship',
      handicrafts: 'Knup bamboo rain shields, cane mats, wild Khasi honey',
      regional_languages: 'Khasi, English, Hindi',
      source_attribution: 'Meghalaya Tourism & UNESCO Tentative Heritage Submission',
    },
    {
      slug: 'mon-longwa',
      name: 'Mon & Longwa',
      state: 'Nagaland',
      region: 'Northeast India',
      category: 'Culture',
      themes: ['culture', 'heritage', 'adventure'],
      short_tagline: 'Konyak Naga highland ridges, woodcarving ateliers & trans-border hilltop villages',
      description:
        'High in northeastern Nagaland, Mon and Longwa village offer intimate encounters with Konyak elders, monumental log-drum morungs, intricate beadwork, and mist-draped Patkai hills.',
      best_season: 'November – April',
      estimated_budget_inr: 17500,
      distance_band: 'long',
      travel_duration_days: 4,
      travel_styles: ['solo', 'group'],
      lat: 26.7435,
      lng: 95.0414,
      image_url: IMG_ZIRO,
      cultural_relevance: 95,
      accessibility_score: 58,
      content_quality: 87,
      underexposure_score: 95,
      cultural_highlights: ['Longwa Angh chief house', 'Konyak log-drum Morungs', 'Chui village weavers', 'Shangnyu carved wooden monument'],
      food_highlights: ['Axone Smoked Bamboo Shoot', 'Anishi Fermented Yam Leaves', 'Steamed Naga Sticky Rice'],
      history_summary:
        'The Konyak Naga are celebrated master woodcarvers and brass-smiths of the eastern Patkai range, preserving oral clan histories inside communal youth dormitories called Morungs.',
      traditions: ['Log-drum carving from single forest trunks', 'Glass-bead collar weaving', 'Seasonal agricultural song cycles'],
      festivals: ['Aoleang Monyu (April)', 'Lao Ong Mo'],
      folk_art: 'Konyak geometric beadwork, brass miniature sculpting, wood relief',
      handicrafts: 'Multi-strand bead necklaces, handwoven shawls, carved bamboo mugs',
      regional_languages: 'Konyak, Nagamese, English',
      source_attribution: 'Nagaland Tourism & Anthropological Survey Cultural Archives',
    },
    {
      slug: 'raghurajpur',
      name: 'Raghurajpur',
      state: 'Odisha',
      region: 'East India',
      category: 'Culture',
      themes: ['culture', 'heritage', 'culinary'],
      short_tagline: 'Living Odisha crafts village of Pattachitra scroll painters & Gotipua dancers',
      description:
        'Nestled among coconut and betel-nut groves near Puri, every household in Raghurajpur practices traditional arts—from tamarind-paste Pattachitra cloth scrolls and palm-leaf engravings to Gotipua acrobatics.',
      best_season: 'October – March',
      estimated_budget_inr: 8500,
      distance_band: 'medium',
      travel_duration_days: 2,
      travel_styles: ['solo', 'couple', 'family'],
      lat: 19.8825,
      lng: 85.8266,
      image_url: IMG_ARTISAN,
      cultural_relevance: 96,
      accessibility_score: 90,
      content_quality: 91,
      underexposure_score: 86,
      cultural_highlights: ['Painted village courtyard walls', 'Tala-Pattachitra palm-leaf etching', 'Gotipua dance gurukul', 'Ganjapa circular playing cards'],
      food_highlights: ['Pakhala Bhata with Badi Chura', 'Dalma Lentil Stew', 'Chhena Poda'],
      history_summary:
        'Recognized as India’s first INTACH-designated Heritage Crafts Village, Raghurajpur preserves temple art lineages linked to Jagannath culture since the 16th century.',
      traditions: ['Boiling tamarind seeds for natural canvas glue', 'Grinding conch-shell and lampblack mineral pigments', 'Evening Gotipua rehearsal courtyards'],
      festivals: ['Basanta Utsav', 'Rath Yatra craft gatherings', 'Pattachitra Mela'],
      folk_art: 'Pattachitra scroll painting, Tala-Patra palm-leaf engraving, papier-mache masks',
      handicrafts: 'Hand-painted Ganjapa cards, stone carvings, tusser silk scrolls',
      regional_languages: 'Odia, Hindi, English',
      source_attribution: 'Odisha Tourism & INTACH Heritage Village Dossier',
    },
    {
      slug: 'anegundi',
      name: 'Anegundi',
      state: 'Karnataka',
      region: 'South India',
      category: 'Heritage',
      themes: ['heritage', 'nature', 'culture'],
      short_tagline: 'Pre-Vijayanagara riverside village, coracle ferries & banana-fibre artisan collectives',
      description:
        'Across the Tungabhadra River from Hampi, quiet Anegundi predates the Vijayanagara Empire itself—surrounded by boulder hills, ancient cave paintings, and women-led banana-fibre craft cooperatives.',
      best_season: 'October – February',
      estimated_budget_inr: 10500,
      distance_band: 'medium',
      travel_duration_days: 3,
      travel_styles: ['solo', 'couple', 'family', 'group'],
      lat: 15.3504,
      lng: 76.4914,
      image_url: IMG_ORCHHA,
      cultural_relevance: 90,
      accessibility_score: 85,
      content_quality: 88,
      underexposure_score: 85,
      cultural_highlights: ['Tungabhadra bamboo coracle ferry', 'Onake Kindi Neolithic rock art', 'Kishkindha Trust banana-fibre studio', 'Pampa Sarovar'],
      food_highlights: ['Jolada Rotti & Ennegayi', 'Bisi Bele Bath', 'Ragi Mudde with Soppu Saaru'],
      history_summary:
        'Once the early seat of the Vijayanagara rulers before the southern bank city expanded, Anegundi maintains intact rural heritage lanes and restored lime-mortar courtyard homes.',
      traditions: ['Coracle river crossings', 'Upcycling banana stems into woven baskets', 'Heritage lime-wash home conservation'],
      festivals: ['Hampi-Anegundi Utsav', 'Ugadi', 'Vijayanagara Heritage Walk'],
      folk_art: 'Prehistoric rock art preservation and rural Kannada folk ballads',
      handicrafts: 'Banana-fibre bags & mats, natural dyed cotton, terracotta',
      regional_languages: 'Kannada, Telugu, Hindi',
      source_attribution: 'Karnataka Tourism & Kishkindha Trust Heritage Archive',
    },
    {
      slug: 'nalanda-rajgir',
      name: 'Rajgir & Nalanda Foothills',
      state: 'Bihar',
      region: 'East India',
      category: 'Heritage',
      themes: ['heritage', 'spirituality', 'culture'],
      short_tagline: 'Ancient monastic brick ruins, Cyclopean stone walls & Silao Khaja craft alleys',
      description:
        'Set between the five forested hills of Rajgir and the excavated brick monasteries of Nalanda, this quiet corridor pairs millennia-old Buddhist and Jain heritage with traditional Magahi culinary craft.',
      best_season: 'October – March',
      estimated_budget_inr: 8000,
      distance_band: 'medium',
      travel_duration_days: 2,
      travel_styles: ['solo', 'family', 'couple'],
      lat: 25.0258,
      lng: 85.4208,
      image_url: IMG_MANDU,
      cultural_relevance: 94,
      accessibility_score: 88,
      content_quality: 89,
      underexposure_score: 78,
      cultural_highlights: ['Nalanda Mahavihara ruins', 'Cyclopean Stone Wall of Rajgir', 'Gridhakuta Vulture Peak trail', 'Silao Khaja artisan street'],
      food_highlights: ['GI-tagged Silao Khaja', 'Litti Chokha', 'Thekua & Sattu Drink'],
      history_summary:
        'From the 5th-century CE residential university of Nalanda to the pre-Mauryan stone fortifications of Rajagriha, the valley holds over two millennia of scholarly and spiritual history.',
      traditions: ['Hand-layering 52-fold Silao Khaja pastry', 'Tonga horse-cart heritage rides', 'Winter hot-spring bathing at Brahmakund'],
      festivals: ['Rajgir Mahotsav', 'Buddha Jayanti', 'Chhath Puja'],
      folk_art: 'Magahi Madhubani-inspired textile borders and stone carving',
      handicrafts: 'Tussar silk weaves, stone sculptures from Patharkatti, bamboo craft',
      regional_languages: 'Magahi, Hindi',
      source_attribution: 'Bihar State Tourism & UNESCO World Heritage Dossier',
    },
  ];

  const insertDest = db.prepare(`
    INSERT INTO destinations (
      slug, name, state, region, category, themes_json, short_tagline, description,
      best_season, estimated_budget_inr, distance_band, travel_duration_days, travel_styles_json,
      lat, lng, image_url, cultural_relevance, accessibility_score, content_quality, underexposure_score,
      cultural_highlights_json, food_highlights_json, history_summary, traditions_json, festivals_json,
      folk_art, handicrafts, regional_languages, source_attribution, verification_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'verified')
  `);

  const destIdBySlug = new Map<string, number>();

  for (const d of destinations) {
    const res = insertDest.run(
      d.slug,
      d.name,
      d.state,
      d.region,
      d.category,
      JSON.stringify(d.themes),
      d.short_tagline,
      d.description,
      d.best_season,
      d.estimated_budget_inr,
      d.distance_band,
      d.travel_duration_days,
      JSON.stringify(d.travel_styles),
      d.lat,
      d.lng,
      d.image_url,
      d.cultural_relevance,
      d.accessibility_score,
      d.content_quality,
      d.underexposure_score,
      JSON.stringify(d.cultural_highlights),
      JSON.stringify(d.food_highlights),
      d.history_summary,
      JSON.stringify(d.traditions),
      JSON.stringify(d.festivals),
      d.folk_art,
      d.handicrafts,
      d.regional_languages,
      d.source_attribution
    );
    destIdBySlug.set(d.slug, Number(res.lastInsertRowid));
  }

  // 3. Seed FoodTrail Dishes across all 6 Indian regions
  const foods = [
    {
      slug: 'bundeli-mahua-ladoo',
      name: 'Bundeli Mahua Ladoo & Bhakri',
      region: 'Central India',
      state: 'Madhya Pradesh',
      category: 'Heritage Grain & Forest Sweet',
      destSlug: 'orchha',
      destination_name: 'Orchha',
      description: 'Slow-roasted coarse wheat and millet flatbreads paired with nutrient-rich ladoos crafted from sun-dried forest Mahua blossoms and sesame.',
      ingredients: ['Sun-dried Mahua flowers', 'Roasted sesame seeds', 'Coarse wheat & jowar flour', 'Desi ghee', 'Jaggery'],
      cooking_practice: 'Mahua blossoms are sun-dried on woven mats, ground in stone mortars, and slow-roasted with ghee before binding with warm jaggery.',
      cultural_story: 'For Bundelkhand rural households, Mahua harvest marks spring abundance and provides winter warmth during seasonal river pilgrimages.',
      vendor_info: 'Prepared by village women self-help kitchens near Ram Raja Bazaar, Orchha.',
      image_url: IMG_FOOD,
    },
    {
      slug: 'assamese-khar-masor-tenga',
      name: 'Khar & Masor Tenga',
      region: 'Northeast India',
      state: 'Assam',
      category: 'River Island Traditional Meal',
      destSlug: 'majuli',
      destination_name: 'Majuli',
      description: 'An earthy, palate-cleansing Assamese meal pairing alkaline banana-peel Khar with tangy river-fish curry soured by elephant apple (Ou Tenga).',
      ingredients: ['Sun-dried Bhimkol banana ash filtrate', 'Raw papaya', 'Fresh Brahmaputra fish', 'Ou Tenga (Elephant Apple)', 'Mustard oil'],
      cooking_practice: 'Dried Bhimkol banana peels are burned to ash and filtered slowly with water through bamboo sieves to create natural culinary alkali (Kola Khar).',
      cultural_story: 'No traditional Assamese feast in Majuli Satras or Mising homes begins without a spoon of Khar to balance digestion.',
      vendor_info: 'Served at Mising community eco-kitchens in Garamur, Majuli.',
      image_url: IMG_FOOD,
    },
    {
      slug: 'apatani-pika-pila',
      name: 'Pika Pila & Tapyo Bamboo Platter',
      region: 'Northeast India',
      state: 'Arunachal Pradesh',
      category: 'Indigenous Highland Cuisine',
      destSlug: 'ziro-valley',
      destination_name: 'Ziro Valley',
      description: 'Fermented bamboo shoot relish seasoned with fiery bird’s-eye chili and Tapyo—an indigenous mineral salt extracted from burned marsh reeds.',
      ingredients: ['Fermented bamboo shoots', 'Tapyo plant ash salt', 'Hill millet', 'Local leafy greens', 'King chili'],
      cooking_practice: 'Young bamboo shoots are fermented in sealed bamboo cylinders, while Tapyo is filtered from burned aquatic grasses grown on Ziro’s valley floor.',
      cultural_story: 'Tapyo historically served as Ziro’s local iodine-rich salt substitute long before mountain highways connected the plateau.',
      vendor_info: 'Home-cooked meals available through Apatani homestays in Hong Village.',
      image_url: IMG_FOOD_HEARTH,
    },
    {
      slug: 'chettinad-kavuni-arisi',
      name: 'Chettinad Kavuni Arisi & Kuzhi Paniyaram',
      region: 'South India',
      state: 'Tamil Nadu',
      category: 'Heirloom Rice & Spice Craft',
      destSlug: 'chettinad',
      destination_name: 'Chettinad',
      description: 'Nutty heirloom black glutinous rice simmered with coconut milk and palm jaggery, alongside crisp fermented lentil-rice Kuzhi Paniyaram.',
      ingredients: ['Kavuni black rice', 'Fresh coconut milk', 'Karuppatti palm jaggery', 'Cardamom', 'Urad & idli rice batter'],
      cooking_practice: 'Kavuni rice is soaked overnight and gently simmered in thick brass urulis until glossy, never rushed over high flame.',
      cultural_story: 'Originally reserved for auspicious Chettiar weddings, Kavuni Arisi reflects centuries of maritime spice and grain exchange.',
      vendor_info: 'Traditional tiffin kitchens along Karaikudi’s heritage street.',
      image_url: IMG_FOOD_SOUTH,
    },
    {
      slug: 'ker-sangri-bajra-rotla',
      name: 'Ker Sangri & Bajra Rotla',
      region: 'West India',
      state: 'Rajasthan',
      category: 'Arid Desert Delicacy',
      destSlug: 'barmer',
      destination_name: 'Barmer',
      description: 'Sun-foraged wild desert capers (Ker) and Khejri tree pods (Sangri) tempered with amchoor and cumin, served over wood-fired pearl millet flatbread.',
      ingredients: ['Wild Ker berries', 'Dried Sangri pods', 'Pearl millet (Bajra) flour', 'Dry mango powder', 'Mathania red chili'],
      cooking_practice: 'Harvested in peak summer when greenery is scarce, berries are cured in buttermilk for days to remove bitterness before slow tempering.',
      cultural_story: 'A triumph of Thar Desert preservation—turning drought-hardy shrubs into a celebratory delicacy.',
      vendor_info: 'Village dhabas and craft courtyard kitchens in Barmer.',
      image_url: IMG_FOOD_HEARTH,
    },
    {
      slug: 'malabar-pathiri-stew',
      name: 'Malabar Pathiri & Mussels Roast',
      region: 'South India',
      state: 'Kerala',
      category: 'Coastal Heritage',
      destSlug: 'bekal',
      destination_name: 'Bekal',
      description: 'Paper-thin roasted rice-flour flatbreads paired with fragrant coconut-milk stew or North Malabar spiced black mussels.',
      ingredients: ['Fine roasted rice flour', 'Fresh coconut milk', 'Curry leaves', 'Black pepper', 'Shallots & fennel'],
      cooking_practice: 'Boiling water is folded into finely milled rice flour to form a silky dough pressed thin and lightly puffed on clay tawas.',
      cultural_story: 'A staple of Kasaragod coastal hospitality uniting Arabian Sea spice routes with paddy harvests.',
      vendor_info: 'Coastal family kitchens near Bekal and Pallikere.',
      image_url: IMG_FOOD_SOUTH,
    },
    {
      slug: 'odisha-pakhala-bhata',
      name: 'Pakhala Bhata with Badi Chura',
      region: 'East India',
      state: 'Odisha',
      category: 'Fermented Comfort Staple',
      destSlug: 'raghurajpur',
      destination_name: 'Raghurajpur',
      description: 'Cool, lightly fermented cooked rice steeped in curd and tempered water, accompanied by crushed sun-dried lentil dumplings and roasted greens.',
      ingredients: ['Parboiled rice', 'Fresh curd', 'Mustard seeds & curry leaves', 'Sun-dried Urad Badi', 'Roasted green chili'],
      cooking_practice: 'Cooked rice is rested overnight in earthen pots with water, developing natural probiotics ideal for coastal humidity.',
      cultural_story: 'Celebrated across Odisha every March 20 as Pakhala Dibasa and offered in sacred temple traditions.',
      vendor_info: 'Artisan homestead lunches in Raghurajpur village.',
      image_url: IMG_FOOD,
    },
    {
      slug: 'silao-khaja-litti-chokha',
      name: 'Silao Khaja & Wood-Fired Litti Chokha',
      region: 'East India',
      state: 'Bihar',
      category: 'GI Heritage Pastry & Hearth Meal',
      destSlug: 'nalanda-rajgir',
      destination_name: 'Rajgir & Nalanda Foothills',
      description: 'Crisp 52-layer wheat pastry crafted in Silao village near Nalanda, paired in regional itineraries with ember-roasted sattu-stuffed Litti.',
      ingredients: ['Refined & whole wheat', 'Roasted chickpea flour (Sattu)', 'Carom seeds', 'Cardamom syrup', 'Mustard oil & smoked brinjal'],
      cooking_practice: 'Artisans roll ultra-thin dough sheets layered with ghee paste to yield crisp, airy flakes upon frying.',
      cultural_story: 'Silao Khaja holds a Geographical Indication (GI) tag and has been prepared along the Nalanda route for generations.',
      vendor_info: 'Traditional halwai workshops along Silao Bazaar, Nalanda.',
      image_url: IMG_FOOD_HEARTH,
    },
    {
      slug: 'jadoh-tungrymbai',
      name: 'Jadoh & Tungrymbai',
      region: 'Northeast India',
      state: 'Meghalaya',
      category: 'Khasi Highland Kitchen',
      destSlug: 'mawlynnong-nongriat',
      destination_name: 'Nongriat & Mawlynnong',
      description: 'Aromatic hill rice cooked with wild black pepper, turmeric, and ginger, served alongside fermented soybean paste stir-fried with black sesame.',
      ingredients: ['Joha or hill red rice', 'Tungrymbai fermented soy', 'Lakadong turmeric', 'Black sesame', 'Ginger & bay leaf'],
      cooking_practice: 'Soybeans are boiled, wrapped in wild leaves to ferment naturally, and pounded with roasted black sesame.',
      cultural_story: 'Lakadong turmeric from Meghalaya’s Jaintia hills lends its vivid golden hue and medicinal warmth.',
      vendor_info: 'Local Khasi tea-shops and homestays in Mawlynnong.',
      image_url: IMG_FOOD,
    },
    {
      slug: 'chitrakoot-sattu-peda',
      name: 'Bundeli Sattu Paratha & Mandakini Peda',
      region: 'North India',
      state: 'Uttar Pradesh',
      category: 'Pilgrim Trail Kitchen',
      destSlug: 'chitrakoot',
      destination_name: 'Chitrakoot',
      description: 'Hearty spiced roasted-gram flatbreads favored by Kamadgiri walkers, followed by slow-simmered milk peda near Ramghat.',
      ingredients: ['Roasted Bengal gram (Sattu)', 'Pickled mango masala', 'Buffalo milk khoya', 'Cardamom', 'Whole wheat'],
      cooking_practice: 'Milk is simmered for hours in heavy iron karahis over wood fires until caramelized into dense, crumbly pedas.',
      cultural_story: 'Sustained generations of pilgrims and forest wanderers along the Mandakini riverfront.',
      vendor_info: 'Heritage sweetmakers along Ramghat steps, Chitrakoot.',
      image_url: IMG_FOOD_HEARTH,
    },
  ];

  const insertFood = db.prepare(`
    INSERT INTO foods (
      slug, name, region, state, category, destination_id, destination_name,
      description, ingredients_json, cooking_practice, cultural_story, vendor_info, image_url, is_verified
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  for (const f of foods) {
    insertFood.run(
      f.slug,
      f.name,
      f.region,
      f.state,
      f.category,
      destIdBySlug.get(f.destSlug) ?? null,
      f.destination_name,
      f.description,
      JSON.stringify(f.ingredients),
      f.cooking_practice,
      f.cultural_story,
      f.vendor_info,
      f.image_url
    );
  }

  // 4. Seed CultureLens Records
  const insertCulture = db.prepare(`
    INSERT INTO culture_records (
      destination_id, title, state, category, historical_background, traditions,
      festivals, folk_art, handicrafts, languages, significance, source_attribution, verification_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'verified')
  `);

  const cultureSeeds = [
    {
      destSlug: 'majuli',
      title: 'Samaguri Satra Mukha Craft & Neo-Vaishnavite Theatre',
      state: 'Assam',
      category: 'Performing Arts & Craft',
      historical_background: 'Introduced by 15th-century polymath Srimanta Sankardev as part of Ankia Bhaona devotional drama to make spiritual epics accessible to rural communities.',
      traditions: 'Monks and lay artisans weave split bamboo frames coated with Kumarimati river clay and cow dung, painted with Hengul (vermilion) and Haital (yellow arsenic) mineral hues.',
      festivals: 'Raas Mahotsav in autumn transforms Majuli’s Satras into open-air nocturnal performance arenas.',
      folk_art: 'Mukha-bhaona dramatic mask theatre and Sattriya classical dance',
      handicrafts: 'Bamboo-clay theatrical masks, Sanchi bark manuscripts',
      languages: 'Assamese, Brajavali, Mising',
      significance: 'Represents an unbroken 500-year synthesis of ecology, devotion, and community theatre on a shifting river island.',
      source_attribution: 'Sangeet Natak Akademi & Assam State Cultural Archive',
    },
    {
      destSlug: 'barmer',
      title: 'Ajrakh Natural-Dye Resist Printing of Barmer',
      state: 'Rajasthan',
      category: 'Textile Heritage',
      historical_background: 'Practiced by Khatri artisan families who migrated across the Thar belt, preserving a 16-step washing, mordanting, and double-sided hand-block printing discipline.',
      traditions: 'Every pattern uses hand-carved teak blocks dipped in fermented iron-jaggery black, madder red, and natural indigo vats.',
      festivals: 'Worn during desert fairs, weddings, and winter camel gatherings.',
      folk_art: 'Geometric symmetry inspired by desert night skies and Islamic-Rajput latticework',
      handicrafts: 'Double-sided Ajrakh cottons, camel-wool dhurries, mirrorwork embroidery',
      languages: 'Marwari, Dhatki',
      significance: 'Demonstrates water-conscious desert textile chemistry using botanical dyes without synthetic bleaches.',
      source_attribution: 'Crafts Council of India & Rajasthan Handloom Archive',
    },
    {
      destSlug: 'raghurajpur',
      title: 'Pattachitra & Tala-Patra Lineages of Raghurajpur',
      state: 'Odisha',
      category: 'Living Heritage Village',
      historical_background: 'Chitrakara painters of Raghurajpur historically served the Jagannath Temple in Puri, painting ceremonial scrolls (Anasara Patti) using home-ground mineral pigments.',
      traditions: 'Artists coat cotton strips with tamarind-seed paste and chalk before drawing fine botanical borders without preliminary pencil sketches.',
      festivals: 'Chandan Yatra, Rath Yatra, and village Basanta Utsav.',
      folk_art: 'Pattachitra cloth painting, Tala-Pattachitra incised palm-leaf storytelling, Gotipua acrobatics',
      handicrafts: 'Ganjapa circular hand-painted cards, papier-mache masks, stone carving',
      languages: 'Odia',
      significance: 'One of India’s rare villages where virtually every household operates as an open studio workshop.',
      source_attribution: 'INTACH Heritage Village Documentation & Odisha Tourism',
    },
    {
      destSlug: 'ziro-valley',
      title: 'Apatani Wet-Rice & Fish Eco-Engineering',
      state: 'Arunachal Pradesh',
      category: 'Ecological Heritage',
      historical_background: 'Developed across centuries in the Ziro basin, the Apatani system pairs highland pine forest conservation with valley-floor paddy terraces.',
      traditions: 'Wooden bamboo sluices channel nutrient-rich forest runoff through stepped plots that simultaneously raise native rice and common carp.',
      festivals: 'Dree agricultural festival (July) and Myoko community friendship rites (March).',
      folk_art: 'Cane bamboo weaving and ceremonial priest chants',
      handicrafts: 'Woven Gale textiles, bamboo baskets, pinewood architecture',
      languages: 'Apatani',
      significance: 'Studied internationally as a model of zero-chemical mountain agroecology.',
      source_attribution: 'UNESCO Tentative World Heritage Nomination & Arunachal Pradesh Gazetteer',
    },
  ];

  for (const c of cultureSeeds) {
    const destId = destIdBySlug.get(c.destSlug);
    if (destId) {
      insertCulture.run(
        destId,
        c.title,
        c.state,
        c.category,
        c.historical_background,
        c.traditions,
        c.festivals,
        c.folk_art,
        c.handicrafts,
        c.languages,
        c.significance,
        c.source_attribution
      );
    }
  }

  // 5. Seed Local Businesses
  const insertBiz = db.prepare(`
    INSERT INTO businesses (
      owner_id, name, category, state, city_village, destination_id, destination_name,
      description, services_json, contact_email, image_url, tier, verification_status, views_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertBiz.run(
    bizOwnerId,
    'Betwa Courtyard Homestay & Craft Studio',
    'homestay',
    'Madhya Pradesh',
    'Orchha',
    destIdBySlug.get('orchha') ?? null,
    'Orchha',
    'Family-run sandstone courtyard stay five minutes from Kanchana Ghat, hosting evening Bundeli terracotta workshops and home-cooked millet meals.',
    JSON.stringify(['3 Garden Courtyard Rooms', 'Bundeli Clay Painting Workshop', 'Home-cooked Bundeli Thali']),
    'stay@betwacourtyard.example',
    IMG_ORCHHA,
    'premium',
    'verified',
    142
  );

  insertBiz.run(
    bizOwnerId,
    'Samaguri Mask & Bamboo Guild',
    'artisan',
    'Assam',
    'Samaguri, Majuli',
    destIdBySlug.get('majuli') ?? null,
    'Majuli',
    'Collective of traditional Satra mask makers offering guided morning demonstrations on bamboo frame shaping and natural mineral pigment preparation.',
    JSON.stringify(['2-Hour Mask Craft Demonstration', 'Natural Pigment Grinding Session', 'Ethically Commissioned Wall Masks']),
    'guild@samagurimasks.example',
    IMG_MAJULI,
    'free',
    'verified',
    98
  );

  insertBiz.run(
    bizOwnerId,
    'Khatri Ajrakh Cooperative',
    'artisan',
    'Rajasthan',
    'Barmer',
    destIdBySlug.get('barmer') ?? null,
    'Barmer',
    'Multi-generational indigo and madder block-printing studio welcoming slow travellers for half-day natural dye workshops.',
    JSON.stringify(['Hands-on Block Printing', 'Indigo Vat Tour', 'Direct Artisan Stole Purchases']),
    'atelier@khatriajrakh.example',
    IMG_ARTISAN,
    'premium',
    'verified',
    115
  );

  insertBiz.run(
    bizOwnerId,
    'Hong Bamboo Trails & Kitchen',
    'cultural_provider',
    'Arunachal Pradesh',
    'Hong Village, Ziro',
    destIdBySlug.get('ziro-valley') ?? null,
    'Ziro Valley',
    'Apatani community guides leading morning walks across wet-rice terraces followed by traditional hearth lunches.',
    JSON.stringify(['Guided Terrace Ecology Walk', 'Apatani Hearth Lunch', 'Village Granary Heritage Tour']),
    'walks@hongtrails.example',
    IMG_ZIRO,
    'free',
    'pending',
    24
  );

  // 6. Seed Community Posts (Verified + Pending for Admin Moderation)
  const insertPost = db.prepare(`
    INSERT INTO community_posts (
      user_id, author_name, post_type, title, state, destination_name, content, image_url, verification_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertPost.run(
    travellerId,
    'Aarav Kulkarni',
    'cultural_story',
    'Dawn Ferry Crossing to Kamalabari Ghat, Majuli',
    'Assam',
    'Majuli',
    'Taking the 7:15 AM wooden ferry from Nimati Ghat reveals Brahmaputra sandbars dotted with migratory bar-headed geese. Once ashore, cycling past bamboo fences to Samaguri Satra lets you hear bamboo chisels and Borgeet rehearsals drifting from open prayer halls.',
    IMG_MAJULI,
    'verified'
  );

  insertPost.run(
    travellerId,
    'Aarav Kulkarni',
    'food_tip',
    'Evening Mahua & Clay-Pot Kadhi Near Chhatris in Orchha',
    'Madhya Pradesh',
    'Orchha',
    'Skip the highway cafes and walk behind Lakshmi Temple around 5 PM where local women’s collectives roast fresh jowar bhakri over earthen chulhas paired with spiced Mahua blossom chutney.',
    IMG_FOOD,
    'verified'
  );

  insertPost.run(
    bizOwnerId,
    'Meera Devi Crafts',
    'hidden_gem',
    'Unmarked 14th-Century Stepwell Trail Beyond Kanchana Ghat',
    'Madhya Pradesh',
    'Orchha',
    'A quiet 20-minute morning walk downstream from the Betwa cenotaphs leads to an overgrown Bundela stone baori shaded by banyan roots, ideal for birdwatchers at sunrise.',
    IMG_HERO,
    'pending'
  );

  // 7. Seed Reviews
  const insertReview = db.prepare(`
    INSERT INTO reviews (destination_id, user_id, author_name, rating, comment, verification_status)
    VALUES (?, ?, ?, ?, ?, 'verified')
  `);

  const orchhaId = destIdBySlug.get('orchha');
  if (orchhaId) {
    insertReview.run(
      orchhaId,
      travellerId,
      'Aarav Kulkarni',
      5,
      'Walking along the Betwa cenotaphs at dusk with almost no crowds felt deeply restorative. Stayed at a courtyard homestay and tried Bundeli millet bhakri.',
    );
  }
  const majuliId = destIdBySlug.get('majuli');
  if (majuliId) {
    insertReview.run(
      majuliId,
      travellerId,
      'Aarav Kulkarni',
      5,
      'Samaguri Satra artisans spent an entire afternoon explaining natural clay and bamboo mask engineering. Renting a bicycle is the best way to explore.',
    );
  }
}
