# Worldwide station directory

Run Node 24, `npm ci --ignore-scripts`, then `npm run dev` and open /stations. The public finder works without credentials. Auth, submissions, operator feeds and reservations still require your Supabase environment. Refer to [the full setup](IMPLEMENTATION.md). The initial map shows Pune, India. Near me requests permission and the browser tab remembers the map center and zoom.

## Coverage

The packaged snapshot contains **483,538 source records**. The records cover public, private, restricted and unconfirmed sites. One location can contain multiple connectors and appear in more than one dataset. The figure is not a count of unique stations, functional chargers or public ports.

| Source | Included | Scope and terms |
|---|---:|---|
| Open Charge Map | 263,821 | [Export f6fc24a](https://github.com/openchargemap/ocm-export/tree/f6fc24a285f48a3e21c922d0bc836c59d37c3a8d), published listings from selected providers across 133 country and territory codes. Planned, removed and unlocatable records excluded. [Provider credits and licenses](public/catalog/credits.txt) |
| OpenStreetMap | 219,717 | Global amenity=charging_station extract. One relation lacked coordinates. Separate geographic files with selected fields and centroids, © OpenStreetMap contributors under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [License and query](public/osm/LICENSE.txt) |
| GeoNames | City search | [cities5000](https://download.geonames.org/export/dump/) plus OCM towns. [Credit](public/places/credits.txt) |

City names move the map. Station name, address, postcode and network search filter the current area. Availability is marked unknown unless a local connector has recent telemetry. Check directions and access with the operator. Duplicate handling prefers the local operator, then OCM, then OSM. Within each provider the ID is authoritative. Across providers only close matches with the same normalized name of at least five characters within 25 m are suppressed. Different names, shared addresses and adjacent units still require review. Counts at broad zoom are unfiltered source totals per region. Precise locations appear when zoomed in. Filters require reported information. Choosing a plug or speed can omit locations with incomplete specifications.

## Map service and privacy

The packaged data loads one-degree shards over HTTP using browser gzip decompression. Serve the entire dist directory with HTTPS, preserving paths and returning actual static files for /catalog, /osm and /places before applying SPA fallback. Support HTTP caching and invalidate these paths with each new release. Do not include the service role key in the web build.

The development basemap uses [OpenStreetMap standard tiles](https://operations.osmfoundation.org/policies/tiles/). Do not bulk download tiles. For public production traffic configure **VITE_MAPTILER_KEY** for the MapTiler Streets basemap with a suitable plan and domain restrictions. VITE_OCM_API_KEY enables optional additional Open Charge Map API queries up to 500 results per viewport. Refresh from OSM sends a user-requested bounding box to Overpass at local zoom. Configure VITE_OVERPASS_URL for a dedicated endpoint at scale. Consider rate limits, provider licensing and privacy disclosures before launch. Map providers can see the area requested. No automatic full-catalog downloads occur on page load.

## Refreshing the bundled data

The archive includes a snapshot, not a continuously synchronized copy. Rebuild in a fresh staging directory with Python 3 and current source downloads. Verify attribution and source permissions when updating. Avoid repeated world-scale queries against public Overpass services. Use a dedicated instance or a local planet extract for regular updates.

```sh
python scripts/catalog.py ocm-export-main.tar.gz stage/catalog
python scripts/osm.py > stations.overpassql
# Supply the complete tab-separated response, including its count row.
python scripts/osm.py stations.tsv stage/osm
python scripts/places.py cities5000.zip stage/places
```

Replace the corresponding public subdirectories as a unit in the staging build, then run `npm run check`. The catalog test reads every shard, checks coordinates, detail ID lookups and counts. Review unexpected count changes and any rejected providers before publishing. The OpenStreetMap extract and index are available separately under public/osm. Their data license does not apply to the application source.
