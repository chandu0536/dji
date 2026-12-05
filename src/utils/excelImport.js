import * as XLSX from 'xlsx';
import { categorizeCreator } from './helpers.js';
import { resolveCreatorLocation } from '../data/locations.js';

const LOCATION_KEYWORDS = [
  ['visakhapatnam', 'VISAKHAPATNAM'],
  ['vizag', 'VISAKHAPATNAM'],
  ['vijayawada', 'VIJAYAWADA'],
  ['bezawada', 'VIJAYAWADA'],
  ['vjw', 'VIJAYAWADA'],
  ['mangalagiri', 'MANGALAGIRI'],
  ['managalagiri', 'MANGALAGIRI'],
  ['tadepalle', 'TADEPALLE'],
  ['guntur', 'GUNTUR'],
  ['tenali', 'TENALI'],
  ['tirupati', 'TIRUPATI'],
  ['hyderabad', 'HYDERABAD'],
  ['hyd', 'HYDERABAD'],
  ['kakinada', 'KAKINADA'],
  ['rajamahendravaram', 'RAJAMAHENDRAVARAM'],
  ['rajahmundry', 'RAJAMAHENDRAVARAM'],
  ['bhimavaram', 'BHIMAVARAM'],
  ['nellore', 'NELLORE'],
  ['kadapa', 'KADAPA'],
  ['kurnool', 'KURNOOL'],
  ['ananthapur', 'ANANTAPUR'],
  ['anantapur', 'ANANTAPUR'],
  ['ongole', 'ONGOLE'],
  ['eluru', 'ELURU'],
  ['tanuku', 'TANUKU'],
  ['chirala', 'CHIRALA'],
  ['chittoor', 'CHITTOOR'],
  ['madanapalli', 'MADANAPALLI'],
  ['adoni', 'ADONI'],
  ['tuni', 'TUNI'],
];

function inferLocationFromText(text) {
  const lower = String(text || '').toLowerCase();
  if (!lower) return '';
  for (const [kw, city] of LOCATION_KEYWORDS) {
    if (lower.includes(kw)) return city;
  }
  return '';
}

function parseCompactNumber(val) {
  if (typeof val === 'number') return Math.round(val);
  const str = String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[₹,\s]/g, '');
  if (!str) return 0;
  if (str.endsWith('m')) return Math.round(parseFloat(str) * 1000000) || 0;
  if (str.endsWith('k')) return Math.round(parseFloat(str) * 1000) || 0;
  return Math.round(parseFloat(str)) || 0;
}

function parseBool(val) {
  if (typeof val === 'boolean') return val;
  const s = String(val || '')
    .trim()
    .toLowerCase();
  return s === 'yes' || s === 'true' || s === '1' || s === 'approved' || s === 'done';
}

function extractHandle(profileVal) {
  const s = String(profileVal || '').trim();
  if (!s) return '';
  const igMatch = s.match(/instagram\.com\/([^/?#]+)/i);
  if (igMatch) return igMatch[1].replace(/^@/, '');
  const ytMatch = s.match(/youtube\.com\/@?([^/?#]+)/i);
  if (ytMatch) return ytMatch[1].replace(/^@/, '');
  return s.replace(/^@/, '').replace(/\s+/g, '_');
}

function normalizeKey(k) {
  return String(k || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function pickField(row, candidates) {
  const keys = Object.keys(row);
  // 1. Exact normalized match
  for (const cand of candidates) {
    const match = keys.find((k) => normalizeKey(k) === cand);
    if (match !== undefined && row[match] !== '' && row[match] !== undefined) {
      return row[match];
    }
  }
  // 2. Partial normalized match
  for (const cand of candidates) {
    if (cand.length < 4) continue;
    const match = keys.find((k) => normalizeKey(k).includes(cand));
    if (match !== undefined && row[match] !== '' && row[match] !== undefined) {
      return row[match];
    }
  }
  return '';
}

const HEADER_KEYWORDS = [
  'location',
  'city',
  'hometown',
  'profilelink',
  'creatorprofilelink',
  'profilename',
  'instapage',
  'handle',
  'instagram',
  'followers',
  'pricing',
  'cost',
  'ourprice',
  'clientprice',
  'contactnumber',
  'mobile',
  'phone',
  'name',
];

function sheetToSmartObjects(sheet) {
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  if (!matrix || matrix.length === 0) return [];

  // Find the first row (within top 20 rows) that looks like a header row
  let headerRowIdx = -1;
  let bestScore = 0;
  const maxScan = Math.min(matrix.length, 20);
  for (let i = 0; i < maxScan; i++) {
    const rowCells = (matrix[i] || []).map((c) => normalizeKey(c)).filter(Boolean);
    if (rowCells.length < 2) continue;
    let score = 0;
    rowCells.forEach((cell) => {
      if (HEADER_KEYWORDS.some((kw) => cell === kw || cell.includes(kw))) {
        score += 1;
      }
    });
    if (score > bestScore) {
      bestScore = score;
      headerRowIdx = i;
    }
  }

  if (headerRowIdx === -1 || bestScore === 0) {
    // Fallback: use standard sheet_to_json
    return XLSX.utils.sheet_to_json(sheet, { defval: '' });
  }

  const headers = (matrix[headerRowIdx] || []).map((h, idx) => {
    const s = String(h || '').trim();
    return s || `col_${idx}`;
  });

  const objects = [];
  for (let r = headerRowIdx + 1; r < matrix.length; r++) {
    const cells = matrix[r] || [];
    const hasAnyValue = cells.some((v) => String(v ?? '').trim() !== '');
    if (!hasAnyValue) continue;
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = cells[idx] ?? '';
    });
    objects.push(obj);
  }
  return objects;
}

function mapRawRows(rawRows, sheetFallbackCity = '') {
  let carryLocation = '';
  return rawRows
    .map((r, idx) => {
      let location = String(
        pickField(r, [
          'location',
          'city',
          'currentcity',
          'baselocation',
          'mandal',
          'area',
          'place',
          'hometown',
          'town',
          'district',
          'branch',
          'region',
        ]) || ''
      ).trim();

      if (!location) {
        for (const [k, v] of Object.entries(r)) {
          const nk = normalizeKey(k);
          if (
            (nk.includes('location') || nk.includes('city') || nk.includes('place') || nk.includes('hometown')) &&
            String(v || '').trim()
          ) {
            location = String(v).trim();
            break;
          }
        }
      }

      let profileRaw = String(
        pickField(r, [
          'creatorprofilelink',
          'profilelink',
          'instapage',
          'instagramurl',
          'instalink',
          'instagram',
          'handle',
          'profile',
          'username',
          'influencer',
          'creator',
        ]) || ''
      ).trim();
      let nameRaw = String(
        pickField(r, ['profilename', 'influencername', 'creatorname', 'fullname', 'name']) || ''
      ).trim();

      let extractedLocation = location;
      const locNoteMatch = (nameRaw || profileRaw).match(/^location\s*[:(-]\s*([^)]+)\)?/i);
      if (locNoteMatch?.[1] && !/instagram\.com\//i.test(profileRaw)) {
        const parsedLoc = locNoteMatch[1].trim();
        if (!extractedLocation) extractedLocation = parsedLoc;
        carryLocation = parsedLoc;
        return null;
      }

      let handle = extractHandle(profileRaw || nameRaw);
      // Fallback: check any cell containing instagram.com/ or @handle
      if (!handle) {
        const anyIg = Object.values(r).find((v) =>
          /instagram\.com\/|^@[a-z0-9._]+/i.test(String(v || '').trim())
        );
        if (anyIg) handle = extractHandle(anyIg);
      }

      // Section header row with just a city/location name and no handle
      if (!handle && (extractedLocation || nameRaw)) {
        const maybeLoc = inferLocationFromText(extractedLocation || nameRaw);
        if (maybeLoc) carryLocation = maybeLoc;
        if (!nameRaw) return null;
      }

      if (!handle && !nameRaw) return null;

      const followers = parseCompactNumber(
        pickField(r, ['followers', 'followercount', 'igfollowers', 'ig'])
      );
      const pricing = parseCompactNumber(
        pickField(r, ['pricing', 'theircost', 'creatorprice', 'creatorcost', 'quotedrate', 'cost', 'rate'])
      );
      const ourPrice = parseCompactNumber(
        pickField(r, ['ourprice', 'clientprice', 'clientrate'])
      );
      const mobile = String(
        pickField(r, ['contactnumber', 'mobile', 'mobilenumber', 'phone', 'whatsapp']) || ''
      )
        .replace(/\s+/g, '')
        .trim();
      const phonePe = String(
        pickField(r, ['phonepe', 'phonepay', 'upi', 'phonepenumber']) || mobile || ''
      )
        .replace(/\s+/g, '')
        .trim();
      const paymentMethod = String(pickField(r, ['paymentmethod', 'paymode']) || 'Both').trim();
      const bankAccountName = String(
        pickField(r, ['accountholder', 'accountholdername', 'bankaccountname']) || ''
      ).trim();
      const bankName = String(pickField(r, ['bankname', 'bank']) || '').trim();
      const bankAccountNumber = String(
        pickField(r, ['accountnumber', 'bankaccountnumber', 'acno', 'accountno']) || ''
      ).trim();
      const bankIfsc = String(pickField(r, ['ifsc', 'ifsccode', 'bankifsc']) || '').trim().toUpperCase();
      const youtubeRaw = String(
        pickField(r, ['youtube', 'youtubeurl', 'youtubechannel', 'ytlink', 'yt']) || ''
      ).trim();
      const youtubeSubscribers = parseCompactNumber(
        pickField(r, ['youtubesubs', 'ytsubs', 'subscribers', 'youtubesubscribers'])
      );
      const state = String(pickField(r, ['state']) || '').trim();
      const district = String(pickField(r, ['district']) || '').trim();
      const mandal = String(pickField(r, ['mandal', 'city', 'location']) || extractedLocation).trim();
      const modeRaw = String(
        pickField(r, ['mode', 'compensation', 'paidbarter', 'paymentmode']) || ''
      ).toLowerCase();
      const tier = followers > 0 ? categorizeCreator(followers) : 'Pending';
      const compensationType = modeRaw.includes('barter')
        ? 'Barter'
        : modeRaw.includes('paid')
        ? 'Paid'
        : followers > 0 && followers < 15000
        ? 'Barter'
        : 'Paid';

      const instagramUrl = profileRaw.startsWith('http')
        ? profileRaw
        : `https://www.instagram.com/${handle}`;

      const youtubeUrl = youtubeRaw
        ? youtubeRaw.startsWith('http')
          ? youtubeRaw
          : `https://www.youtube.com/@${youtubeRaw.replace(/^@/, '')}`
        : null;

      const inferredFromHandle = inferLocationFromText(`${nameRaw} ${handle}`);
      const finalLocation = (
        extractedLocation ||
        carryLocation ||
        inferredFromHandle ||
        sheetFallbackCity ||
        'GENERAL'
      ).toUpperCase();
      const resolvedLoc = resolveCreatorLocation({ hometown: finalLocation });

      const reelUrl = String(pickField(r, ['url', 'reelurl', 'reellink', 'link']) || '').trim();
      const views = parseCompactNumber(pickField(r, ['views', 'viewcount', 'reach']));

      return {
        idx,
        location: finalLocation,
        name: nameRaw || handle,
        handle: handle || `creator_${idx + 1}`,
        instagramUrl,
        youtubeUrl,
        youtubeSubscribers,
        followers,
        tier,
        pricing,
        ourPrice,
        mobile: mobile || '-',
        phonePe: phonePe || '-',
        paymentMethod,
        bankAccountName,
        bankName,
        bankAccountNumber,
        bankIfsc,
        state: state || resolvedLoc.state,
        district: district || resolvedLoc.district,
        mandal: mandal || resolvedLoc.mandal || finalLocation,
        compensationType,
        contacted: parseBool(pickField(r, ['contacted'])),
        clientApproval: parseBool(pickField(r, ['clientapproval', 'approval']))
          ? 'Approved'
          : 'Pending',
        shootTimeDate: String(
          pickField(r, ['shoottimedate', 'shoottime', 'shootdate']) || ''
        ).trim(),
        draftVideoBy: String(
          pickField(r, ['draftvideoby', 'draftby', 'drafttime']) || ''
        ).trim(),
        shootDone: parseBool(pickField(r, ['shootdone'])),
        draftGiven: parseBool(pickField(r, ['draftgiven'])),
        contentApproved: parseBool(pickField(r, ['approved', 'contentapproved'])),
        posted: parseBool(pickField(r, ['posted'])) || Boolean(reelUrl),
        reelUrl,
        views,
      };
    })
    .filter(Boolean);
}

export async function parseExcelFile(file) {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const fileFallback = inferLocationFromText(file?.name || '');

  // Scan all sheets and return rows from the first sheet that has valid influencer rows
  for (const sheetName of wb.SheetNames) {
    const sheet = wb.Sheets[sheetName];
    const sheetFallback = inferLocationFromText(sheetName) || fileFallback;
    const rawRows = sheetToSmartObjects(sheet);
    const mapped = mapRawRows(rawRows, sheetFallback);
    if (mapped.length > 0) {
      return mapped;
    }
  }
  return [];
}

export function downloadSampleInfluencersExcel() {
  const sampleRows = [
    {
      Location: 'Visakhapatnam',
      'Influencer Name': 'Kiran Vlogs',
      'Profile Link': 'https://www.instagram.com/kiran_vizag_reels',
      Followers: '107k',
      YouTube: 'https://www.youtube.com/@kiranvlogs',
      'YT Subs': '28.4k',
      'Creator Price': 7000,
      'Client Price': '',
      'Contact Number': '9848991122',
      PhonePe: '9848991122@ybl',
      Mode: 'Paid',
    },
    {
      Location: 'Guntur',
      'Influencer Name': 'Asha Lifestyle',
      'Profile Link': '@asha_guntur',
      Followers: '65.1k',
      YouTube: '',
      'YT Subs': '',
      'Creator Price': 6000,
      'Client Price': '',
      'Contact Number': '9881640978',
      PhonePe: '9881640978',
      Mode: 'Paid',
    },
    {
      Location: 'Hyderabad',
      'Influencer Name': 'Sneha Tech',
      'Profile Link': 'https://www.instagram.com/sneha_hyd_gadgets',
      Followers: '88k',
      YouTube: '',
      'YT Subs': '',
      'Creator Price': 0,
      'Client Price': '',
      'Contact Number': '9000556677',
      PhonePe: '',
      Mode: 'Barter',
    },
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sampleRows);
  XLSX.utils.book_append_sheet(wb, ws, 'Influencers');
  XLSX.writeFile(wb, 'DigiTweets-Sample-Influencers.xlsx');
}
