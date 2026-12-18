import axios from "axios";
import { API_BASE_URL } from "../config/env";

let pendingRequests = 0;
const pendingListeners = new Set();

const notifyPending = () => {
  for (const listener of pendingListeners) listener(pendingRequests);
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("storeToken");
  if (token && token !== "undefined") {
    config.headers.Authorization = `Bearer ${token}`;
  }
  pendingRequests += 1;
  notifyPending();
  return config;
});

const normalizeError = (error) => {
  const data = error?.response?.data;
  const status = error?.response?.status;
  let message = "Request failed";

  if (data?.message) message = data.message;
  else if (data?.error) message = data.error;
  else if (data?.Error) message = data.Error;
  else if (Array.isArray(data?.errors) && data.errors.length) {
    message = data.errors.map((e) => e.message || `${e.field}: invalid`).join(", ");
  } else if (data?.data && typeof data.data === "string") {
    message = data.data;
  } else if (error?.request) {
    message = "Unable to connect to the server.";
  }

  const normalized = new Error(message);
  normalized.status = status;
  normalized.code = data?.code;
  normalized.details = data?.details;
  normalized.response = error?.response;
  return normalized;
};

api.interceptors.response.use(
  (response) => {
    pendingRequests = Math.max(0, pendingRequests - 1);
    notifyPending();
    return response;
  },
  (error) => {
    pendingRequests = Math.max(0, pendingRequests - 1);
    notifyPending();
    return Promise.reject(normalizeError(error));
  }
);

const onPendingChange = (listener) => {
  pendingListeners.add(listener);
  listener(pendingRequests);
  return () => pendingListeners.delete(listener);
};

export { onPendingChange, normalizeError };
export default api;
