import { City, State } from 'country-state-city';

export const INDIA_LOCATIONS = {
  'Andhra Pradesh': {
    Visakhapatnam: ['Visakhapatnam', 'Bheemunipatnam', 'Gajuwaka', 'Pendurthi', 'Anakapalli'],
    Anakapalli: ['Anakapalli', 'Tuni', 'Narsipatnam', 'Yelamanchili'],
    Guntur: ['Guntur', 'Tenali', 'Mangalagiri', 'Tadepalle', 'Ponnur'],
    Palnadu: ['Narasaraopet', 'Piduguralla', 'Sattenapalli', 'Chilakaluripet'],
    Bapatla: ['Bapatla', 'Chirala', 'Repalle'],
    NTR: ['Vijayawada', 'Gollapudi', 'Nandigama', 'Jaggayyapeta', 'Mylavaram'],
    Krishna: ['Machilipatnam', 'Gudivada', 'Gannavaram', 'Poranki'],
    Tirupati: ['Tirupati', 'Srikalahasti', 'Gudur', 'Sullurpeta', 'Nayudupeta'],
    Chittoor: ['Chittoor', 'Palamaner', 'Nagari', 'Kuppam'],
    Annamayya: ['Madanapalli', 'Rajampeta', 'Rayachoty'],
    YSR_Kadapa: ['Kadapa', 'Proddatur', 'Pulivendula', 'Jammalamadugu'],
    Anantapur: ['Anantapur', 'Tadipatri', 'Gooty', 'Dharmavaram', 'Hindupur'],
    Kurnool: ['Kurnool', 'Adoni', 'Yemmiganur'],
    Nandyal: ['Nandyal', 'Allagadda', 'Dhone'],
    SPSR_Nellore: ['Nellore', 'Kavali', 'Atmakur'],
    Prakasam: ['Ongole', 'Markapur', 'Kandukur'],
    East_Godavari: ['Rajamahendravaram', 'Kovvur', 'Nidadavole'],
    Kakinada: ['Kakinada', 'Peddapuram', 'Samalkot', 'Pithapuram'],
    West_Godavari: ['Bhimavaram', 'Tanuku', 'Tadepalligudem', 'Narasapuram'],
    Eluru: ['Eluru', 'Jangareddygudem', 'Nuzvid'],
    Vizianagaram: ['Vizianagaram', 'Bobbili', 'Gajapathinagaram'],
    Srikakulam: ['Srikakulam', 'Palasa', 'Tekkali', 'Amadalavalasa'],
  },
  Telangana: {
    Hyderabad: ['Hyderabad', 'Secunderabad', 'Madhapur', 'Kukatpally', 'Gachibowli'],
    Rangareddy: ['LB Nagar', 'Shamshabad', 'Rajendranagar'],
    Warangal: ['Warangal', 'Hanamkonda', 'Kazipet'],
    Karimnagar: ['Karimnagar', 'Jagitial', 'Sircilla'],
    Nizamabad: ['Nizamabad', 'Bodhan', 'Kamareddy'],
    Khammam: ['Khammam', 'Kothagudem'],
  },
  Delhi: {
    'New Delhi': ['New Delhi', 'Connaught Place', 'Chanakyapuri'],
    'South Delhi': ['Saket', 'Hauz Khas', 'Greater Kailash', 'Lajpat Nagar'],
    'West Delhi': ['Rajouri Garden', 'Janakpuri', 'Punjabi Bagh'],
    'North Delhi': ['Civil Lines', 'Rohini', 'Pitampura'],
  },
  Karnataka: {
    Bengaluru: ['Bengaluru', 'Koramangala', 'Indiranagar', 'Whitefield', 'Jayanagar'],
    Mysuru: ['Mysuru', 'Nanjangud'],
    Mangaluru: ['Mangaluru', 'Udupi'],
  },
  'Tamil Nadu': {
    Chennai: ['Chennai', 'T. Nagar', 'Adyar', 'Velachery', 'Anna Nagar'],
    Coimbatore: ['Coimbatore', 'Pollachi'],
    Madurai: ['Madurai'],
  },
  Maharashtra: {
    Mumbai: ['Mumbai', 'Andheri', 'Bandra', 'Powai', 'Dadar'],
    Pune: ['Pune', 'Kothrud', 'Hinjewadi'],
    Nagpur: ['Nagpur'],
  },
};

export function formatDistrictLabel(key) {
  return key.replace(/_/g, ' ');
}

const CITY_LOOKUP_ALIASES = {
  ananthapur: { state: 'Andhra Pradesh', district: 'Anantapur', mandal: 'Anantapur' },
  anantapur: { state: 'Andhra Pradesh', district: 'Anantapur', mandal: 'Anantapur' },
  adoni: { state: 'Andhra Pradesh', district: 'Kurnool', mandal: 'Adoni' },
  kadapa: { state: 'Andhra Pradesh', district: 'YSR_Kadapa', mandal: 'Kadapa' },
  proddutur: { state: 'Andhra Pradesh', district: 'YSR_Kadapa', mandal: 'Proddatur' },
  proddatur: { state: 'Andhra Pradesh', district: 'YSR_Kadapa', mandal: 'Proddatur' },
  pulivendula: { state: 'Andhra Pradesh', district: 'YSR_Kadapa', mandal: 'Pulivendula' },
  madanapalli: { state: 'Andhra Pradesh', district: 'Annamayya', mandal: 'Madanapalli' },
  rajampeta: { state: 'Andhra Pradesh', district: 'Annamayya', mandal: 'Rajampeta' },
  chittoor: { state: 'Andhra Pradesh', district: 'Chittoor', mandal: 'Chittoor' },
  tirupati: { state: 'Andhra Pradesh', district: 'Tirupati', mandal: 'Tirupati' },
  srikalahasti: { state: 'Andhra Pradesh', district: 'Tirupati', mandal: 'Srikalahasti' },
  sullurpeta: { state: 'Andhra Pradesh', district: 'Tirupati', mandal: 'Sullurpeta' },
  nayudupeta: { state: 'Andhra Pradesh', district: 'Tirupati', mandal: 'Nayudupeta' },
  nellore: { state: 'Andhra Pradesh', district: 'SPSR_Nellore', mandal: 'Nellore' },
  chirala: { state: 'Andhra Pradesh', district: 'Bapatla', mandal: 'Chirala' },
  ongole: { state: 'Andhra Pradesh', district: 'Prakasam', mandal: 'Ongole' },
  guntur: { state: 'Andhra Pradesh', district: 'Guntur', mandal: 'Guntur' },
  tenali: { state: 'Andhra Pradesh', district: 'Guntur', mandal: 'Tenali' },
  mangalagiri: { state: 'Andhra Pradesh', district: 'Guntur', mandal: 'Mangalagiri' },
  tadepalle: { state: 'Andhra Pradesh', district: 'Guntur', mandal: 'Tadepalle' },
  piduguralla: { state: 'Andhra Pradesh', district: 'Palnadu', mandal: 'Piduguralla' },
  vijayawada: { state: 'Andhra Pradesh', district: 'NTR', mandal: 'Vijayawada' },
  'vijayawada (eluru road)': { state: 'Andhra Pradesh', district: 'NTR', mandal: 'Vijayawada' },
  'vijayawada (poranki)': { state: 'Andhra Pradesh', district: 'Krishna', mandal: 'Poranki' },
  gollapudi: { state: 'Andhra Pradesh', district: 'NTR', mandal: 'Gollapudi' },
  gannavaram: { state: 'Andhra Pradesh', district: 'Krishna', mandal: 'Gannavaram' },
  poranki: { state: 'Andhra Pradesh', district: 'Krishna', mandal: 'Poranki' },
  tanuku: { state: 'Andhra Pradesh', district: 'West_Godavari', mandal: 'Tanuku' },
  bhimavaram: { state: 'Andhra Pradesh', district: 'West_Godavari', mandal: 'Bhimavaram' },
  eluru: { state: 'Andhra Pradesh', district: 'Eluru', mandal: 'Eluru' },
  rajamahendravaram: { state: 'Andhra Pradesh', district: 'East_Godavari', mandal: 'Rajamahendravaram' },
  rajahmundry: { state: 'Andhra Pradesh', district: 'East_Godavari', mandal: 'Rajamahendravaram' },
  kakinada: { state: 'Andhra Pradesh', district: 'Kakinada', mandal: 'Kakinada' },
  tuni: { state: 'Andhra Pradesh', district: 'Anakapalli', mandal: 'Tuni' },
  anakapalle: { state: 'Andhra Pradesh', district: 'Anakapalli', mandal: 'Anakapalli' },
  anakapalli: { state: 'Andhra Pradesh', district: 'Anakapalli', mandal: 'Anakapalli' },
  visakhapatnam: { state: 'Andhra Pradesh', district: 'Visakhapatnam', mandal: 'Visakhapatnam' },
  vizianagaram: { state: 'Andhra Pradesh', district: 'Vizianagaram', mandal: 'Vizianagaram' },
  srikakulam: { state: 'Andhra Pradesh', district: 'Srikakulam', mandal: 'Srikakulam' },
  kurnool: { state: 'Andhra Pradesh', district: 'Kurnool', mandal: 'Kurnool' },
  hyderabad: { state: 'Telangana', district: 'Hyderabad', mandal: 'Hyderabad' },
  delhi: { state: 'Delhi', district: 'New Delhi', mandal: 'New Delhi' },
  'new delhi': { state: 'Delhi', district: 'New Delhi', mandal: 'New Delhi' },
  bengaluru: { state: 'Karnataka', district: 'Bengaluru', mandal: 'Bengaluru' },
  chennai: { state: 'Tamil Nadu', district: 'Chennai', mandal: 'Chennai' },
  mumbai: { state: 'Maharashtra', district: 'Mumbai', mandal: 'Mumbai' },
};

export function resolveCreatorLocation(creator) {
  if (creator?.state && creator?.district && creator?.mandal) {
    return {
      state: creator.state,
      district: creator.district,
      mandal: creator.mandal,
    };
  }
  const key = String(creator?.hometown || '')
    .trim()
    .toLowerCase();
  if (CITY_LOOKUP_ALIASES[key]) {
    return CITY_LOOKUP_ALIASES[key];
  }
  return {
    state: creator?.state || 'Andhra Pradesh',
    district: creator?.district || '',
    mandal: creator?.mandal || creator?.hometown || '',
  };
}

const LOCATION_SHORTCUT_ALIASES = {
  v: ['Visakhapatnam', 'Vijayawada', 'Vizianagaram'],
  viz: ['Visakhapatnam', 'Vizianagaram'],
  vizag: ['Visakhapatnam'],
  vzg: ['Visakhapatnam'],
  vjw: ['Vijayawada'],
  vij: ['Vijayawada'],
  bza: ['Vijayawada'],
  bezawada: ['Vijayawada'],
  h: ['Hyderabad'],
  hyd: ['Hyderabad'],
  cyberabad: ['Hyderabad'],
  tpt: ['Tirupati'],
  gnt: ['Guntur'],
  rjy: ['Rajamahendravaram'],
  rajahmundry: ['Rajamahendravaram'],
  kkd: ['Kakinada'],
  atp: ['Anantapur'],
  ananthapur: ['Anantapur'],
  nlr: ['Nellore'],
  bvm: ['Bhimavaram'],
  elr: ['Eluru'],
  kdp: ['Kadapa'],
  cuddapah: ['Kadapa'],
  knl: ['Kurnool'],
  sklm: ['Srikakulam'],
  vzm: ['Vizianagaram'],
  akp: ['Anakapalli'],
  ong: ['Ongole'],
  tnk: ['Tanuku'],
  crl: ['Chirala'],
  mdp: ['Madanapalli'],
  blr: ['Bengaluru'],
  bangalore: ['Bengaluru'],
  bom: ['Mumbai'],
  maa: ['Chennai'],
  del: ['New Delhi', 'Delhi'],
  ap: ['Andhra Pradesh'],
  ts: ['Telangana'],
  tg: ['Telangana'],
  tn: ['Tamil Nadu'],
  ka: ['Karnataka'],
  mh: ['Maharashtra'],
};

let cachedIndiaLocationIndex = null;

function getIndiaLocationIndex() {
  if (cachedIndiaLocationIndex) return cachedIndiaLocationIndex;

  const entries = [];
  const seen = new Set();

  const addEntry = (name, subtitle, type) => {
    const cleanName = String(name || '').trim();
    if (!cleanName) return;
    const key = `${cleanName.toLowerCase()}::${type}`;
    if (seen.has(key)) return;
    seen.add(key);
    entries.push({
      name: cleanName,
      lower: cleanName.toLowerCase(),
      subtitle,
      type,
    });
  };

  // 1. Priority local agency locations (States, Districts, Mandals/Cities)
  Object.entries(INDIA_LOCATIONS).forEach(([stateName, districts]) => {
    addEntry(stateName, 'India • State', 'State');
    Object.entries(districts).forEach(([distKey, mandals]) => {
      const distName = formatDistrictLabel(distKey);
      addEntry(distName, `${stateName} • District`, 'District');
      mandals.forEach((m) => {
        addEntry(m, `${distName}, ${stateName}`, 'City');
      });
    });
  });

  // 2. Full India States & Cities from country-state-city
  const states = State.getStatesOfCountry('IN') || [];
  const stateByCode = {};
  states.forEach((st) => {
    stateByCode[st.isoCode] = st.name;
    addEntry(st.name, 'India • State/UT', 'State');
  });

  const cities = City.getCitiesOfCountry('IN') || [];
  cities.forEach((ct) => {
    const stateName = stateByCode[ct.stateCode] || 'India';
    addEntry(ct.name, `${stateName} • City`, 'City');
  });

  cachedIndiaLocationIndex = entries;
  return cachedIndiaLocationIndex;
}

export function searchIndiaLocations(rawQuery, limit = 12) {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (!q) return [];

  const index = getIndiaLocationIndex();
  const results = [];
  const addedNames = new Set();

  const pushEntry = (entry) => {
    const norm = entry.name.toLowerCase();
    if (addedNames.has(norm)) return;
    addedNames.add(norm);
    results.push(entry);
  };

  // 1. Exact alias hits (e.g. "v" -> Visakhapatnam, Vijayawada; "h" -> Hyderabad)
  const aliasHits = LOCATION_SHORTCUT_ALIASES[q] || [];
  aliasHits.forEach((target) => {
    const found = index.find((e) => e.lower === target.toLowerCase());
    if (found) {
      pushEntry(found);
    } else {
      pushEntry({ name: target, lower: target.toLowerCase(), subtitle: 'India', type: 'City' });
    }
  });

  // 2. StartsWith matches
  for (const entry of index) {
    if (results.length >= limit) break;
    if (entry.lower.startsWith(q)) {
      pushEntry(entry);
    }
  }

  // 3. Contains matches
  for (const entry of index) {
    if (results.length >= limit) break;
    if (entry.lower.includes(q)) {
      pushEntry(entry);
    }
  }

  return results.slice(0, limit);
}

const BRANCH_TO_DISTRICT_MAP = {
  nad: 'VISAKHAPATNAM',
  'nad kotha road': 'VISAKHAPATNAM',
  gajuwaka: 'VISAKHAPATNAM',
  pendurthi: 'VISAKHAPATNAM',
  bheemunipatnam: 'VISAKHAPATNAM',
  bhimili: 'VISAKHAPATNAM',
  madhurawada: 'VISAKHAPATNAM',
  mvp: 'VISAKHAPATNAM',
  'mvp colony': 'VISAKHAPATNAM',
  kurmannapalem: 'VISAKHAPATNAM',
  seethammadhara: 'VISAKHAPATNAM',
  jagadamba: 'VISAKHAPATNAM',
  dwarakanagar: 'VISAKHAPATNAM',
  vizag: 'VISAKHAPATNAM',
  vzg: 'VISAKHAPATNAM',
  vsp: 'VISAKHAPATNAM',
  visakhapatnam: 'VISAKHAPATNAM',
  anakapalli: 'VISAKHAPATNAM',
  anakapalle: 'VISAKHAPATNAM',
  tuni: 'VISAKHAPATNAM',
  narsipatnam: 'VISAKHAPATNAM',
  yelamanchili: 'VISAKHAPATNAM',
  poranki: 'VIJAYAWADA',
  gollapudi: 'VIJAYAWADA',
  patamata: 'VIJAYAWADA',
  'benz circle': 'VIJAYAWADA',
  gannavaram: 'VIJAYAWADA',
  vijayawada: 'VIJAYAWADA',
  vjw: 'VIJAYAWADA',
  bza: 'VIJAYAWADA',
  bezawada: 'VIJAYAWADA',
  tenali: 'GUNTUR',
  mangalagiri: 'GUNTUR',
  managalagiri: 'GUNTUR',
  tadepalle: 'GUNTUR',
  brodipet: 'GUNTUR',
  guntur: 'GUNTUR',
  gnt: 'GUNTUR',
  madhapur: 'HYDERABAD',
  kukatpally: 'HYDERABAD',
  gachibowli: 'HYDERABAD',
  secunderabad: 'HYDERABAD',
  'lb nagar': 'HYDERABAD',
  shamshabad: 'HYDERABAD',
  jubilee: 'HYDERABAD',
  banjara: 'HYDERABAD',
  hyderabad: 'HYDERABAD',
  hyd: 'HYDERABAD',
  tirupati: 'TIRUPATI',
  tpt: 'TIRUPATI',
  rajahmundry: 'RAJAMAHENDRAVARAM',
  rajamahendravaram: 'RAJAMAHENDRAVARAM',
  rjy: 'RAJAMAHENDRAVARAM',
  kakinada: 'KAKINADA',
  kkd: 'KAKINADA',
  nellore: 'NELLORE',
  nlr: 'NELLORE',
  kurnool: 'KURNOOL',
  knl: 'KURNOOL',
  kadapa: 'KADAPA',
  kdp: 'KADAPA',
  anantapur: 'ANANTAPUR',
  atp: 'ANANTAPUR',
};

export function resolveBranchToDistrict(branchName) {
  const clean = String(branchName || '').trim().toLowerCase();
  if (!clean) return '';
  if (BRANCH_TO_DISTRICT_MAP[clean]) return BRANCH_TO_DISTRICT_MAP[clean];
  for (const [key, dist] of Object.entries(BRANCH_TO_DISTRICT_MAP)) {
    if (clean.includes(key)) return dist;
  }
  const alias = CITY_LOOKUP_ALIASES[clean];
  if (alias?.district) return formatDistrictLabel(alias.district).toUpperCase();
  return clean.toUpperCase();
}
