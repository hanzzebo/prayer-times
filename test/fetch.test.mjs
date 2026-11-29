import test from 'node:test';
import assert from 'node:assert/strict';

process.env.PAUSE_MS = '0';
const { fetchYear, isPublished } = await import('../scripts/fetch-data.mjs');

const T = { imsak: '04:20', subuh: '04:30', terbit: '05:45', dzuhur: '11:55', ashar: '15:15', maghrib: '17:50', isya: '19:00' };
const p2 = (n) => String(n).padStart(2, '0');
// a fake api.myquran.com: every day of the month, plus whatever `edit` changes in the rows
function fakeApi(edit = (rows) => rows) {
  globalThis.fetch = async (url) => {
    const [, y, m] = url.match(/\/(\d{4})\/(\d{2})$/).map(Number);
    const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const rows = Array.from({ length: n }, (_, i) => ({ date: `${y}-${p2(m)}-${p2(i + 1)}`, ...T }));
    return Response.json({ status: true, data: { daerah: 'JAWA BARAT', jadwal: edit(rows, m) } });
  };
}

test('a full year is stored one entry per day, ignoring rows from other months', async () => {
  fakeApi((rows, m) => (m === 1 ? [...rows, { date: '2026-02-01', ...T, subuh: '09:99' }] : rows));
  const { days, daerah } = await fetchYear('1301', 2026);
  assert.equal(days.length, 365);
  assert.equal(daerah, 'JAWA BARAT');
  assert.deepEqual(days[31], Object.values(T)); // 1 February comes from February's own reply
});

test('a missing day fails the year instead of writing a gap', async () => {
  fakeApi((rows, m) => (m === 3 ? rows.filter((r) => r.date !== '2026-03-10') : rows));
  await assert.rejects(fetchYear('1301', 2026), /incomplete year 2026 .*day 69/);
});

test('a malformed time fails the year', async () => {
  fakeApi((rows, m) => (m === 5 ? rows.map((r, i) => (i ? r : { ...r, isya: '7pm' })) : rows));
  await assert.rejects(fetchYear('1301', 2026), /bad times/);
});

test('an empty reply means the year is not published yet', async () => {
  globalThis.fetch = async () => Response.json({ status: true, data: { jadwal: [] } });
  assert.equal(await isPublished('1301', 2028), false);
  fakeApi();
  assert.equal(await isPublished('1301', 2028), true);
});
