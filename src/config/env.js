const API_BASE_URL =
  (import.meta.env.VITE_APP_targetUrl || "http://localhost:2020/").replace(
    /\/?$/,
    "/"
  );

const rawWsUrl = import.meta.env.VITE_APP_targetWSUrl || "ws://localhost:2020";
const WS_URL =
  API_BASE_URL.startsWith("https://") && rawWsUrl.startsWith("ws://")
    ? rawWsUrl.replace(/^ws:\/\//, "wss://")
    : rawWsUrl;

const APP_CONFIG = {
  API_BASE_URL,
  WS_URL,
  IS_PRODUCTION: import.meta.env.PROD,
};

// Expose config globally so legacy modules that read localStorage can be
// migrated mechanically without importing config into every file.
if (typeof window !== "undefined") {
  window.__APP_CONFIG__ = APP_CONFIG;
}

export { API_BASE_URL, WS_URL, APP_CONFIG };
export default APP_CONFIG;
