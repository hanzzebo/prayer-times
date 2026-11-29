// Pure time logic, kept out of app.js so tests can import it without a page.
// Also the one copy of the date rules the app, fetch-data.mjs and build-pages.mjs share.
export const KEYS = ['imsak', 'subuh', 'terbit', 'dzuhur', 'ashar', 'maghrib', 'isya'];
export const TZ = { WIB: 'Asia/Jakarta', WITA: 'Asia/Makassar', WIT: 'Asia/Jayapura' };
export const PRAYERS = [1, 3, 4, 5, 6]; // indices that count as "next prayer"
export const SECTIONS = { id: 'jadwal-sholat/', en: 'en/prayer-times/' }; // where the city pages live, per language

// date and seconds since midnight in a city's zone (WIB, WITA, WIT), whatever the device's own zone is
const fmtCache = {};
export function zoned(zone, date = new Date()) {
  const f = fmtCache[zone] || (fmtCache[zone] = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ[zone], hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
  }));
  const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, s: (+p.hour % 24) * 3600 + +p.minute * 60 + +p.second }; // % 24: some engines print midnight as 24
}
// index into a year file's days: 0 is 1 January
export const doy = (y, m, d) => (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5;
export const sec = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 3600 + m * 60; };

// T, yday, tmrw: [imsak, subuh, terbit, dzuhur, ashar, maghrib, isya]; yday and tmrw may be null. s: seconds since midnight.
export function computeNext(T, yday, tmrw, s) {
  for (const i of PRAYERS) if (sec(T[i]) > s) {
    const prevIdx = PRAYERS[PRAYERS.indexOf(i) - 1];
    const prev = prevIdx != null ? sec(T[prevIdx]) : yday ? sec(yday[6]) - 86400 : sec(T[i]) - 3600;
    return { i, target: sec(T[i]), prev, tomorrow: false };
  }
  const nt = tmrw ? sec(tmrw[1]) + 86400 : null;
  return { i: 1, target: nt, prev: sec(T[6]), tomorrow: true };
}
