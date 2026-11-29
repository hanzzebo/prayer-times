# Jadwal Sholat

Daily prayer times for every regency and city in Indonesia, from the official schedule of the Ministry of Religious Affairs (Kementerian Agama). It runs as an installable web app, works offline, and covers all three time zones: WIB, WITA and WIT.

The whole app is static files on GitHub Pages. There is no backend, no account, and no tracking.

## How the data gets in

The app never calls a prayer-time API while you use it. A GitHub Actions workflow, "Build and deploy", does the fetching ahead of time:

1. `scripts/fetch-data.mjs` downloads the schedule from `api.myquran.com` and saves it as JSON.
2. The workflow commits any new files to `data/`.
3. It copies the app and the data into a site folder, builds the city pages (see below) and publishes it to GitHub Pages.

The workflow runs on every push to `main` (pushes that only change Markdown files are skipped), just after midnight WIB at the end of each month so the city pages show the new month from the 1st, again on the morning of the 1st in case that run was missed, and daily in December. The script keeps files it has already downloaded, so a normal run only fetches what is missing. From November onward it also fetches the next year, so the schedule carries on past New Year; until Kemenag publishes that year, the script checks one city and skips it. If the API is down, the deploy still goes ahead with the data already committed.

The data comes in two shapes:

- `data/cities.json` lists every city with its ID, name, province, time zone and coordinates. The current data has 517 cities.
- `data/<year>/<cityId>.json` holds one city's year, one entry per day, with the times for imsak, subuh, terbit, dzuhur, ashar, maghrib and isya.

The coordinates come from OpenStreetMap's Nominatim service, looked up once while building the data. The app only uses them to find the nearest city when you ask it to.

## City pages and search engines

The app itself is one page, so search engines would only see one generic page. At deploy, `scripts/build-pages.mjs` adds a page for every city in both languages:

- `jadwal-sholat/<city>/` in Indonesian, for example `jadwal-sholat/kota-bandung/` and `jadwal-sholat/kab-bandung/`
- `en/prayer-times/<city>/` in English
- `jadwal-sholat/` and `en/prayer-times/`, which list every city by province
- `sitemap.xml`

Each city page is the normal app opened on that city, plus a section with the city's name, this month's table and links to the other cities in the province. The pages carry canonical, `hreflang` and link-preview tags. Picking another city or language in the app hides that section, since it no longer matches.

To try it locally, copy the app into a folder and run `SITE_URL=https://<user>.github.io/<repo>/ node scripts/build-pages.mjs <folder>`. The links to the city lists on the home page only work in a built site.

To get the pages into Google, add the site as a URL-prefix property in Google Search Console and submit `sitemap.xml`. Bing Webmaster Tools works the same way. The site is not under a domain root, so a `robots.txt` would be ignored; the sitemap does that job.

## Offline and updates

A service worker (`sw.js`) saves the app itself (HTML, styles, scripts, icons and fonts) on the first visit. It saves each city's schedule the first time you open it, and refreshes that copy in the background when you are online. After the first visit, the app works with no connection.

Each deploy stamps the service worker with a hash of the app's files. The hash only changes when the app changes, so new schedule data or a README edit does not make phones download anything. When the app does change, the new version installs in the background and is used the next time you open it.

## Time zones

The countdown and the next prayer are worked out in the selected city's time zone, not the phone's. If you are in Bali and pick Jakarta, you see Jakarta's times.

## Location and privacy

On first launch the app guesses your city from the phone's time zone setting (Jakarta for WIB, Makassar for WITA, Jayapura for WIT) and saves nothing until you pick a city yourself. It asks for location permission only if you tap "Use my location". The nearest city is then found on the phone, and the coordinates are thrown away.

The app only loads files from its own site. It has no analytics, sets no cookies and makes no requests to other services. The font and icons ship with the app. Your city, language and theme are kept in the browser's local storage on your phone.

## Interface

The app speaks Bahasa Indonesia and English. It starts in Indonesian on a phone set to Indonesian and in English otherwise; a city page starts in its own language. The ID/EN button switches between them.

The painting in the header is the next prayer's. To see a particular one, add `?prayer=fajr`, `dhuhr`, `asr`, `maghrib` or `isha` to the URL.

The Hijri date is calculated by the browser with the Umm al-Qura calendar. Treat it as an estimate: it can be a day off from Indonesia's official date, which the government sets at the sidang isbat.

## Credits

- Prayer times: Kementerian Agama RI (Bimas Islam), served by [api.myquran.com](https://api.myquran.com). That service is run by the community; it is not an official government API.
- City coordinates: © OpenStreetMap contributors, through Nominatim.
- Fonts: [Jost](https://github.com/indestructible-type/Jost), [Sora](https://github.com/sora-xor/sora-font) and [Amiri](https://github.com/aliftype/amiri), SIL Open Font License 1.1 (`assets/fonts/OFL-*.txt`).
