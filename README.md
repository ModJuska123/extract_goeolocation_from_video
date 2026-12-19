# Fishing Intelligence System

Frontend-only fishing knowledge application. It imports and analyses fishing articles locally, creates a Leaflet/OpenStreetMap fishing map, and stores data in browser IndexedDB.

## Run

Open `index.html` directly in a modern browser, or start the project from the project folder:

```powershell
cd "C:\Seimos dokumentai\Modesto informacija\IT mokslai\BIT\zvejybos vieta iš video\extract_goeolocation_from_video"
npm start
```

For reliable direct-URL fetching and IndexedDB behavior, serving the folder over a local static server is recommended. A simple static server does not provide application data storage or business logic.

```powershell
python -m http.server 8080
```

Then open `http://localhost:8080`.

## Importing articles

1. Open **Tinklaraščio skaitytuvas**.
2. Enter a public article URL and use **Bandyti atsisiųsti** where CORS permits.
3. If direct retrieval is blocked, paste the article or import an HTML/TXT/JSON/CSV file.
4. Use **Analizuoti ir išsaugoti**.

Article HTML is parsed in the browser. Script elements and event attributes are removed before text is extracted.

## Geographic data

The app includes a small built-in Lithuanian lake, river, town and reservoir dataset. Additional CSV or GeoJSON data can be imported through **Geografiniai duomenys**.

CSV headers:

```csv
name,type,lat,lon,country,region
Example lake,lake,54.6872,25.2797,Lithuania,Vilnius
```

GeoJSON should contain `Feature` or `FeatureCollection` data. Point coordinates are used directly. Polygon and multipolygon areas are reduced to a centroid.

## Storage and export

Articles, reports, sources and geographic places are stored in IndexedDB. Settings use localStorage where applicable. Use **Nustatymai** to export JSON backups, CSV locations or GeoJSON locations.

## Fishing Article Discovery

The temporary **Straipsnių paieška** module generates Google and Bing search links from fishing parameters. It does not scrape, read search-result pages, call APIs or download article content.

Useful article links copied from search results can be pasted into the module and transferred to **Tinklaraščio skaitytuvas**. The original URL remains available in the scanner workflow.

For study use, the discovery module can also accept an explicit list of public article URLs and attempt direct browser-only retrieval of those pages. It uses CORS and 12-second request limits, removes scripts and advertisements, extracts text locally, and shows each result for confirmation before IndexedDB saving. It does not use proxies, bypass CORS, or bypass website restrictions.

## Safety and limitations

- No backend, API keys, AI service or paid service is used.
- No YouTube scraping or video downloading is performed.
- Direct article retrieval depends on browser CORS and site permissions.
- No login or paywall bypass is implemented.
- Rule-based extraction can miss text or produce LOW-confidence interpretations.
- Ambiguous place names are not treated as exact GPS locations.
- Only GPS coordinates explicitly found in text or manually confirmed are exact.
