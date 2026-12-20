// The open business is identified by the uuid in the URL:
// /OpenBusiness?businessId=<businessUUID>
export const BUSINESS_OPEN_PATH = "/OpenBusiness";
export const BUSINESS_ID_PARAM = "businessId";

function safeLocalStorageGet(key) {
  try {
    return localStorage.getItem(key) || "";
  } catch (error) {
    return "";
  }
}

export function readBusinessUuid(search) {
  if (typeof window !== "undefined" && search === undefined) {
    search = window.location.search;
  }
  const params = new URLSearchParams(search || "");
  // Accept the old businessuuid name so existing shared links still work.
  return params.get(BUSINESS_ID_PARAM) || params.get("businessuuid") || "";
}

export function storedBusinessUuid() {
  return safeLocalStorageGet("businessUUID");
}

export function businessOpenUrl(businessUUID, suffix = "") {
  const uuid = businessUUID || readBusinessUuid() || storedBusinessUuid();
  const query = uuid
    ? `?${BUSINESS_ID_PARAM}=${encodeURIComponent(uuid)}`
    : "";
  return `${BUSINESS_OPEN_PATH}${suffix}${query}`;
}

// Keeps the public business uuid in every in-app navigation so reloading or
// sharing any OpenBusiness sub-page still identifies the business.
export function withBusinessUuid(to) {
  if (typeof to !== "string") return to;
  if (to.startsWith("http")) return to;
  const [path, query] = to.split("?");
  const params = new URLSearchParams(query || "");
  if (params.get(BUSINESS_ID_PARAM) || params.get("businessuuid")) return to;
  const uuid = readBusinessUuid() || storedBusinessUuid();
  if (!uuid) return to;
  params.set(BUSINESS_ID_PARAM, uuid);
  return `${path}?${params.toString()}`;
}
