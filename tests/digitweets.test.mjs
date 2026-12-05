import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { searchIndiaLocations, resolveBranchToDistrict } from '../src/data/locations.js';
import { categorizeCreator } from '../src/utils/helpers.js';
import { hashPassword, verifyPassword } from '../src/lib/password.js';
import { parseExcelFile } from '../src/utils/excelImport.js';

test('searchIndiaLocations resolves V, H, states, and districts', () => {
  const vHits = searchIndiaLocations('v').map((x) => x.name);
  assert.ok(vHits.includes('Visakhapatnam'), `Expected Visakhapatnam in ${vHits}`);
  assert.ok(vHits.includes('Vijayawada'), `Expected Vijayawada in ${vHits}`);

  const hHits = searchIndiaLocations('h').map((x) => x.name);
  assert.ok(hHits.includes('Hyderabad'), `Expected Hyderabad in ${hHits}`);

  assert.equal(resolveBranchToDistrict('NAD'), 'VISAKHAPATNAM');
  assert.equal(resolveBranchToDistrict('Gajuwaka'), 'VISAKHAPATNAM');
  assert.equal(resolveBranchToDistrict('Poranki'), 'VIJAYAWADA');
  assert.equal(resolveBranchToDistrict('Tenali'), 'GUNTUR');
});

test('categorizeCreator maps follower ranges to Barter, Mini-Nano, Nano, Micro, Macro', () => {
  assert.equal(categorizeCreator(8000), 'Barter');
  assert.equal(categorizeCreator(30000), 'Mini-Nano');
  assert.equal(categorizeCreator(75000), 'Nano');
  assert.equal(categorizeCreator(150000), 'Micro');
  assert.equal(categorizeCreator(250000), 'Macro');
});

test('hashPassword and verifyPassword validate bcrypt hashes', () => {
  const hash = hashPassword('TestPass@123');
  assert.ok(hash.startsWith('$2'));
  assert.equal(verifyPassword('TestPass@123', hash), true);
  assert.equal(verifyPassword('WrongPass', hash), false);
});

test('parseExcelFile extracts carried location, compact followers, tier, and mode', async () => {
  const rows = [
    ['profile name', 'Insta page', 'Followers', 'mobile', 'Cost', 'Mode', 'YouTube'],
    ['Location (Mangalagiri)', '', '', '', '', '', ''],
    ['pavani_vlogs56', 'https://www.instagram.com/pavani_vlogs56/', '65k', '8341022879', '5000', 'Paid', ''],
    ['mini_creator', '@mini_creator_test', '20.5k', '9848011223', '0', 'Barter', 'https://youtube.com/@mini'],
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  const fakeFile = {
    name: 'test-influencers.xlsx',
    arrayBuffer: async () => buf,
  };

  const parsed = await parseExcelFile(fakeFile);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].location, 'MANGALAGIRI');
  assert.equal(parsed[0].followers, 65000);
  assert.equal(parsed[0].tier, 'Nano');
  assert.equal(parsed[0].compensationType, 'Paid');
  assert.equal(parsed[0].youtubeUrl, null);

  assert.equal(parsed[1].location, 'MANGALAGIRI');
  assert.equal(parsed[1].followers, 20500);
  assert.equal(parsed[1].tier, 'Mini-Nano');
  assert.equal(parsed[1].compensationType, 'Barter');
  assert.equal(parsed[1].youtubeUrl, 'https://youtube.com/@mini');
});

test('Live server endpoints (/api/bootstrap, /api/auth/admin, /api/clients)', async (t) => {
  let probe;
  try {
    probe = await fetch('http://127.0.0.1:3000/api/bootstrap', { cache: 'no-store' });
  } catch {
    t.skip('Local Next.js server not running on port 3000');
    return;
  }

  assert.equal(probe.status, 200);
  const boot = await probe.json();
  assert.ok(Array.isArray(boot.creators));
  assert.ok(Array.isArray(boot.clients));

  const adminOk = await fetch('http://127.0.0.1:3000/api/auth/admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'DigiTweets@2026' }),
  });
  assert.equal(adminOk.status, 200);

  const adminBad = await fetch('http://127.0.0.1:3000/api/auth/admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'wrong' }),
  });
  assert.equal(adminBad.status, 401);

  const clientsRes = await fetch('http://127.0.0.1:3000/api/clients', { cache: 'no-store' });
  assert.equal(clientsRes.status, 200);
  const clientsJson = await clientsRes.json();
  assert.ok(Array.isArray(clientsJson.clients));
});
