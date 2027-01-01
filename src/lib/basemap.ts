import L from "leaflet";
export function basemap(map: L.Map) {
  const key = import.meta.env.VITE_MAPTILER_KEY;
  const osm =
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';
  return L.tileLayer(
    key
      ? `https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${encodeURIComponent(key)}`
      : "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
      maxNativeZoom: 19,
      maxZoom: 20,
      updateWhenIdle: true,
      keepBuffer: 1,
      attribution: key
        ? '&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a> ' +
          osm
        : osm,
    },
  ).addTo(map);
}
