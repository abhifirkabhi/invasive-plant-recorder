// Observation schema (roadmap Step 3). Keys follow Darwin Core where a term exists.
// Option values are stable English codes (used in exports); labels are shown in the UI.
const o = (v, en, hi) => ({ v, en, hi });

window.PHOTO_SLOTS = [
  { id: 'scale_card',  en: 'Scale card (first shot)', hi: 'स्केल कार्ड (पहली फ़ोटो)', tip: { en: 'Card with observation ID, scale bar and colour patch', hi: 'अवलोकन ID, स्केल और रंग पट्टी वाला कार्ड' } },
  { id: 'habit',       en: 'Whole plant', hi: 'पूरा पौधा', req: true, tip: { en: 'Include a person or 1 m stick for scale', hi: 'पैमाने के लिए व्यक्ति या 1 मीटर की छड़ी रखें' } },
  { id: 'habitat',     en: 'Habitat (3–5 m wide)', hi: 'आवास (3–5 मीटर चौड़ा)', req: true, tip: { en: 'The patch, neighbours and ground cover', hi: 'पूरा झुंड, आसपास के पौधे और ज़मीन' } },
  { id: 'leaf_upper',  en: 'Leaf, upper side', hi: 'पत्ती, ऊपरी सतह', req: true, tip: { en: 'Flat on the scale card', hi: 'स्केल कार्ड पर सीधी रखें' } },
  { id: 'leaf_under',  en: 'Leaf, underside', hi: 'पत्ती, निचली सतह', tip: { en: 'Show veins and hairs', hi: 'नसें और रोएँ दिखाएँ' } },
  { id: 'leaf_arrangement', en: 'Leaf arrangement on stem', hi: 'तने पर पत्तियों की व्यवस्था', tip: { en: 'Opposite, alternate or whorled', hi: 'आमने-सामने, एकांतर या चक्राकार' } },
  { id: 'stem',        en: 'Stem close-up', hi: 'तना (नज़दीक से)', tip: { en: 'Texture, spines, hairs; use the scale', hi: 'बनावट, कांटे, रोएँ; स्केल के साथ' } },
  { id: 'flower',      en: 'Flower / inflorescence', hi: 'फूल / पुष्पक्रम', tip: { en: 'Front and side, colour card in frame', hi: 'सामने और बगल से, रंग कार्ड के साथ' } },
  { id: 'fruit_seed',  en: 'Fruit and seed', hi: 'फल और बीज', tip: { en: 'How seeds are borne, plus seeds on the card', hi: 'बीज कैसे लगते हैं, और कार्ड पर बीज' } },
  { id: 'root',        en: 'Root or base (optional)', hi: 'जड़ या आधार (वैकल्पिक)', tip: { en: 'Rosette, rhizome or root crown', hi: 'रोज़ेट, प्रकंद या जड़ का ऊपरी भाग' } }
];

const YN = [o('yes', 'Yes', 'हाँ'), o('no', 'No', 'नहीं')];

// type: species | select | multi | number | text | textarea | gps | compass
// quick: shown in Quick mode. showIf: (record) => bool
window.FIELD_GROUPS = [
  { id: 'identity', en: 'Identification', hi: 'पहचान', fields: [
    { id: 'scientificName', type: 'species', en: 'Species', hi: 'प्रजाति', req: true, quick: true },
    { id: 'identificationConfidence', type: 'select', en: 'How sure are you?', hi: 'आप कितने निश्चित हैं?', req: true, quick: true,
      options: [o('sure', 'Sure', 'निश्चित'), o('probable', 'Probable', 'संभावित'), o('unsure', 'Unsure', 'अनिश्चित')] },
    { id: 'localName', type: 'text', en: 'Local name heard', hi: 'स्थानीय नाम', quick: true, hint: { en: 'Garhwali, Kumaoni, Hindi…', hi: 'गढ़वाली, कुमाऊँनी, हिंदी…' } }
  ]},
  { id: 'location', en: 'Location', hi: 'स्थान', fields: [
    { id: 'gps', type: 'gps', en: 'GPS position', hi: 'जीपीएस स्थिति', req: true, quick: true },
    { id: 'locality', type: 'text', en: 'Place name / village', hi: 'जगह / गाँव का नाम', quick: true },
    { id: 'siteID', type: 'text', en: 'Site code', hi: 'साइट कोड', hint: { en: 'Used to split train/test by site', hi: 'ट्रेनिंग/टेस्ट को साइट से बाँटने के लिए' } }
  ]},
  { id: 'plant', en: 'Plant', hi: 'पौधा', fields: [
    { id: 'lifeStage', type: 'select', en: 'Life stage', hi: 'जीवन अवस्था', req: true, quick: true, icons: true,
      options: [o('seedling', 'Seedling', 'अंकुर'), o('vegetative', 'Vegetative', 'वानस्पतिक'), o('flowering', 'Flowering', 'फूल वाला'), o('fruiting', 'Fruiting', 'फल वाला'), o('senescent', 'Dying back', 'सूखता हुआ')] },
    { id: 'habit', type: 'select', en: 'Growth form', hi: 'वृद्धि रूप', req: true, quick: true,
      options: [o('herb', 'Herb', 'शाक'), o('shrub', 'Shrub', 'झाड़ी'), o('climber', 'Climber', 'बेल'), o('tree', 'Tree', 'पेड़')] },
    { id: 'heightCm', type: 'number', en: 'Height', hi: 'ऊँचाई', unit: 'cm', req: true, min: 0, max: 3000 }
  ]},
  { id: 'stem', en: 'Stem', hi: 'तना', fields: [
    { id: 'stemDiameterMm', type: 'number', en: 'Stem diameter at base', hi: 'आधार पर तने का व्यास', unit: 'mm', req: true, min: 0, max: 2000 },
    { id: 'stemLengthCm', type: 'number', en: 'Stem length', hi: 'तने की लंबाई', unit: 'cm', min: 0, max: 3000 },
    { id: 'stemTexture', type: 'select', en: 'Stem texture', hi: 'तने की बनावट', req: true,
      options: [o('smooth', 'Smooth', 'चिकना'), o('ridged', 'Ridged / angled', 'धारीदार / कोणीय'), o('woody', 'Woody', 'काष्ठीय'), o('square', 'Square', 'चौकोर'), o('hollow', 'Hollow', 'खोखला')] },
    { id: 'stemSurface', type: 'multi', en: 'Spines / hairs', hi: 'कांटे / रोएँ',
      options: [o('none', 'None', 'कोई नहीं'), o('hairy', 'Hairy', 'रोएँदार'), o('glandular', 'Sticky / glandular', 'चिपचिपा'), o('prickles', 'Prickles', 'छोटे कांटे'), o('thorns', 'Thorns', 'बड़े कांटे')] }
  ]},
  { id: 'leaf', en: 'Leaf', hi: 'पत्ती', fields: [
    { id: 'leafLengthMm', type: 'number', en: 'Leaf length', hi: 'पत्ती की लंबाई', unit: 'mm', req: true, min: 0, max: 2000 },
    { id: 'leafWidthMm', type: 'number', en: 'Leaf width', hi: 'पत्ती की चौड़ाई', unit: 'mm', req: true, min: 0, max: 2000 },
    { id: 'leafType', type: 'select', en: 'Simple or compound', hi: 'सरल या संयुक्त', req: true,
      options: [o('simple', 'Simple', 'सरल'), o('pinnate', 'Pinnate', 'पिच्छाकार'), o('bipinnate', 'Bipinnate', 'द्विपिच्छाकार'), o('palmate', 'Palmate', 'हस्ताकार'), o('trifoliate', 'Trifoliate', 'त्रिपर्णी')] },
    { id: 'leafShape', type: 'select', en: 'Leaf shape', hi: 'पत्ती का आकार', req: true, icons: true,
      options: [o('ovate', 'Ovate', 'अंडाकार'), o('lanceolate', 'Lanceolate', 'भालाकार'), o('deltoid', 'Triangular', 'त्रिकोणीय'), o('linear', 'Linear', 'रेखीय'), o('elliptic', 'Elliptic', 'दीर्घवृत्ताकार'), o('lobed', 'Deeply lobed', 'गहरे कटाव वाली'), o('cordate', 'Heart-shaped', 'हृदयाकार')] },
    { id: 'leafMargin', type: 'select', en: 'Leaf edge', hi: 'पत्ती का किनारा', req: true,
      options: [o('entire', 'Smooth', 'चिकना'), o('serrate', 'Toothed', 'दाँतेदार'), o('crenate', 'Rounded teeth', 'गोल दाँतेदार'), o('spiny', 'Spiny', 'कांटेदार'), o('lobed', 'Lobed', 'कटावदार')] },
    { id: 'leafArrangement', type: 'select', en: 'Arrangement', hi: 'व्यवस्था', req: true,
      options: [o('alternate', 'Alternate', 'एकांतर'), o('opposite', 'Opposite', 'आमने-सामने'), o('whorled', 'Whorled', 'चक्राकार'), o('rosette', 'Basal rosette', 'आधार पर गुच्छा')] },
    { id: 'leafColour', type: 'select', en: 'Leaf colour', hi: 'पत्ती का रंग',
      options: [o('light_green', 'Light green', 'हल्का हरा'), o('dark_green', 'Dark green', 'गहरा हरा'), o('grey_green', 'Grey-green', 'धूसर हरा'), o('purple_tinged', 'Purple tinged', 'बैंगनी आभा'), o('variegated', 'Variegated', 'चितकबरा')] },
    { id: 'leafHairs', type: 'select', en: 'Leaf hairs', hi: 'पत्ती पर रोएँ', options: [o('glabrous', 'None', 'नहीं'), o('sparse', 'Sparse', 'थोड़े'), o('dense', 'Dense', 'घने'), o('glandular', 'Sticky', 'चिपचिपे')] },
    { id: 'leafSmell', type: 'select', en: 'Smell when crushed', hi: 'मसलने पर गंध', options: [o('none', 'None', 'कोई नहीं'), o('pungent', 'Strong / pungent', 'तेज़'), o('aromatic', 'Aromatic', 'सुगंधित'), o('unpleasant', 'Unpleasant', 'बदबूदार')] }
  ]},
  { id: 'flower', en: 'Flower', hi: 'फूल', showIf: r => r.lifeStage === 'flowering' || r.lifeStage === 'fruiting', fields: [
    { id: 'flowerColour', type: 'select', en: 'Flower colour', hi: 'फूल का रंग', req: true, swatches: true,
      options: [o('white', 'White', 'सफ़ेद'), o('yellow', 'Yellow', 'पीला'), o('orange', 'Orange', 'नारंगी'), o('pink', 'Pink', 'गुलाबी'), o('red', 'Red', 'लाल'), o('purple', 'Purple', 'बैंगनी'), o('blue', 'Blue', 'नीला'), o('green', 'Green', 'हरा'), o('multicolour', 'Mixed', 'मिश्रित')] },
    { id: 'inflorescenceType', type: 'select', en: 'Flower arrangement', hi: 'पुष्पक्रम',
      options: [o('solitary', 'Single', 'अकेला'), o('head', 'Head (daisy-like)', 'मुंडक'), o('umbel', 'Umbel', 'छत्रक'), o('spike', 'Spike', 'शूकी'), o('raceme', 'Raceme', 'असीमाक्ष'), o('panicle', 'Panicle', 'पुष्पगुच्छ'), o('cyme', 'Cyme / cluster', 'गुच्छा')] },
    { id: 'flowerDiameterMm', type: 'number', en: 'Flower diameter', hi: 'फूल का व्यास', unit: 'mm', min: 0, max: 500 }
  ]},
  { id: 'seed', en: 'Fruit and seed', hi: 'फल और बीज', showIf: r => r.lifeStage === 'fruiting', fields: [
    { id: 'fruitType', type: 'select', en: 'Fruit type', hi: 'फल का प्रकार', req: true,
      options: [o('capsule', 'Capsule', 'संपुट'), o('pod', 'Pod', 'फली'), o('berry', 'Berry', 'बेरी'), o('achene', 'Achene', 'एकीन'), o('burr', 'Burr', 'कांटेदार फल'), o('drupe', 'Drupe', 'गुठलीदार')] },
    { id: 'dispersalMode', type: 'select', en: 'Seed spread by', hi: 'बीज किससे फैलते हैं', req: true,
      options: [o('wind', 'Wind', 'हवा'), o('animal', 'Animals', 'पशु'), o('water', 'Water', 'पानी'), o('explosive', 'Bursting pods', 'फटने से'), o('human', 'People / vehicles', 'मनुष्य / वाहन'), o('unknown', 'Not known', 'पता नहीं')] },
    { id: 'seedsPerFruit', type: 'number', en: 'Seeds per fruit (estimate)', hi: 'प्रति फल बीज (अनुमान)', min: 0, max: 100000 }
  ]},
  { id: 'invasion', en: 'Spread', hi: 'फैलाव', fields: [
    { id: 'patchAreaM2', type: 'number', en: 'Patch area', hi: 'झुंड का क्षेत्रफल', unit: 'm²', req: true, quick: true, min: 0, max: 10000000 },
    { id: 'coverClass', type: 'select', en: 'Ground cover (Braun-Blanquet)', hi: 'ज़मीन पर फैलाव', req: true, quick: true,
      options: [o('r', 'r: one plant', 'r: एक पौधा'), o('+', '+: few, <1%', '+: कुछ, <1%'), o('1', '1: <5%', '1: <5%'), o('2', '2: 5–25%', '2: 5–25%'), o('3', '3: 25–50%', '3: 25–50%'), o('4', '4: 50–75%', '4: 50–75%'), o('5', '5: >75%', '5: >75%')] },
    { id: 'spreadPattern', type: 'select', en: 'Spread pattern', hi: 'फैलाव का ढंग', req: true,
      options: [o('isolated', 'Isolated plants', 'अलग-अलग पौधे'), o('patch', 'Patches', 'झुंड'), o('continuous', 'Continuous', 'लगातार')] },
    { id: 'invasionStage', type: 'select', en: 'Invasion stage', hi: 'आक्रमण की अवस्था', req: true,
      options: [o('introduced', 'Just arrived', 'अभी आया'), o('establishing', 'Establishing', 'जम रहा है'), o('spreading', 'Spreading', 'फैल रहा है'), o('dominant', 'Dominant', 'हावी')] },
    { id: 'seedlingsNearby', type: 'select', en: 'Seedlings nearby?', hi: 'आसपास अंकुर?', req: true, quick: true, options: YN }
  ]},
  { id: 'ecology', en: 'Habitat and neighbours', hi: 'आवास और पड़ोसी पौधे', fields: [
    { id: 'habitat', type: 'select', en: 'Habitat', hi: 'आवास', req: true, quick: true, icons: true,
      options: [o('crop_field', 'Crop field', 'फसल का खेत'), o('fallow', 'Fallow', 'परती'), o('orchard', 'Orchard', 'बाग'), o('grassland', 'Grassland / pasture', 'घास का मैदान / चरागाह'), o('forest_edge', 'Forest edge', 'जंगल का किनारा'), o('forest_interior', 'Inside forest', 'जंगल के अंदर'), o('roadside', 'Roadside', 'सड़क किनारा'), o('riverbank', 'Riverbank', 'नदी किनारा'), o('wasteland', 'Wasteland', 'बंजर भूमि'), o('settlement', 'Village / town', 'गाँव / शहर')] },
    { id: 'landUse', type: 'select', en: 'Land use', hi: 'भूमि उपयोग', req: true, options: [o('managed', 'Managed / used', 'उपयोग में'), o('abandoned', 'Abandoned', 'छोड़ी हुई'), o('protected', 'Protected area', 'संरक्षित क्षेत्र')] },
    { id: 'associatedSpecies', type: 'textarea', en: 'Main plants within 5 m (top 3–5)', hi: '5 मीटर में मुख्य पौधे (3–5)', req: true,
      hint: { en: 'One per line; local names are fine', hi: 'हर पंक्ति में एक; स्थानीय नाम चलेंगे' } }
  ]},
  { id: 'microclimate', en: 'Site conditions', hi: 'स्थल की स्थिति', fields: [
    { id: 'canopyCoverPct', type: 'number', en: 'Canopy cover', hi: 'ऊपरी छत्र', unit: '%', req: true, min: 0, max: 100 },
    { id: 'light', type: 'select', en: 'Light', hi: 'रोशनी', req: true, quick: true,
      options: [o('full_sun', 'Full sun', 'पूरी धूप'), o('partial', 'Partial shade', 'आंशिक छाया'), o('shade', 'Shade', 'छाया')] },
    { id: 'soilMoisture', type: 'select', en: 'Soil moisture', hi: 'मिट्टी की नमी', req: true,
      options: [o('dry', 'Dry', 'सूखी'), o('moist', 'Moist', 'नम'), o('wet', 'Wet', 'गीली'), o('waterlogged', 'Waterlogged', 'जलभराव')] },
    { id: 'soilType', type: 'select', en: 'Soil type', hi: 'मिट्टी का प्रकार', req: true,
      options: [o('sandy', 'Sandy', 'बलुई'), o('loam', 'Loam', 'दोमट'), o('clay', 'Clay', 'चिकनी'), o('rocky', 'Rocky / stony', 'पथरीली'), o('alluvial', 'Alluvial', 'जलोढ़')] },
    { id: 'slope', type: 'select', en: 'Slope', hi: 'ढलान', req: true,
      options: [o('flat', 'Flat (<5°)', 'समतल (<5°)'), o('gentle', 'Gentle (5–15°)', 'हल्की (5–15°)'), o('moderate', 'Moderate (15–30°)', 'मध्यम (15–30°)'), o('steep', 'Steep (>30°)', 'खड़ी (>30°)')] },
    { id: 'aspect', type: 'compass', en: 'Slope faces (aspect)', hi: 'ढलान की दिशा', req: true,
      options: ['N','NE','E','SE','S','SW','W','NW'].map(d => o(d, d, { N:'उ', NE:'उपू', E:'पू', SE:'दपू', S:'द', SW:'दप', W:'प', NW:'उप' }[d])).concat([o('flat', 'Flat', 'समतल')]) },
    { id: 'disturbance', type: 'multi', en: 'Disturbance', hi: 'व्यवधान', req: true, quick: true,
      options: [o('none', 'None seen', 'कोई नहीं'), o('grazing', 'Grazing', 'चराई'), o('fire', 'Fire', 'आग'), o('clearing', 'Clearing / cutting', 'कटाई / सफ़ाई'), o('road', 'Road / construction', 'सड़क / निर्माण'), o('ploughing', 'Ploughing', 'जुताई'), o('flooding', 'Flooding', 'बाढ़')] }
  ]},
  { id: 'management', en: 'Management and notes', hi: 'प्रबंधन और टिप्पणी', fields: [
    { id: 'managementAction', type: 'text', en: 'Action taken', hi: 'की गई कार्रवाई' },
    { id: 'managementOutcome', type: 'text', en: 'Outcome', hi: 'परिणाम' },
    { id: 'occurrenceRemarks', type: 'textarea', en: 'Notes', hi: 'टिप्पणी', quick: true }
  ]}
];
