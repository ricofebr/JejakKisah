const CONFIG = {
  STORY_API_BASE_URL: "https://story-api.dicoding.dev/v1",
  VAPID_PUBLIC_KEY:
    "BCCs2eonMI-6H2ctvFaWg-UYdDv387Vno_bzUzALpB442r2lCnsHmtrx8biyPi_E-1fSGABK_Qs_GlvPoJJqxbk",
  MAPBOX_ACCESS_TOKEN: "YOUR_MAPBOX_ACCESS_TOKEN_HERE", // Ganti dengan token Mapbox Anda
  // Anda bisa menggunakan OpenStreetMap (OSM) tanpa API key untuk Basic/Skilled.
  // Jika ingin Advance (+4) dengan multiple layers, Mapbox atau Leaflet-Providers disarankan.
  DEFAULT_MAP_LATITUDE: -7.257472, // Surabaya (Contoh)
  DEFAULT_MAP_LONGITUDE: 112.75209, // Surabaya (Contoh)
  DEFAULT_MAP_ZOOM: 12,
};

export default CONFIG;
