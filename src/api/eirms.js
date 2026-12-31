import api from "./client";

const MOR_TIMEOUT_MS = 45000;

export const getEirmsConfig = async (businessId) => {
  const { data } = await api.get("eirms/config", { params: { businessId } });
  return data;
};

export const upsertEirmsConfig = async (payload) => {
  const { data } = await api.put("eirms/config", payload, {
    timeout: MOR_TIMEOUT_MS,
  });
  return data;
};

export const testEirmsConfig = async (businessId) => {
  const { data } = await api.post(
    "eirms/config/test",
    { businessId },
    { timeout: MOR_TIMEOUT_MS }
  );
  return data;
};

export const checkoutEirms = async (payload) => {
  const { data } = await api.post("eirms/checkout", payload, {
    timeout: MOR_TIMEOUT_MS,
  });
  return data;
};

export const listEirmsInvoices = async (params) => {
  const { data } = await api.get("eirms/invoices", { params });
  return data;
};

export const getEirmsInvoiceById = async (invoiceId, businessId) => {
  const { data } = await api.get(`eirms/invoices/${invoiceId}`, {
    params: { businessId },
  });
  return data;
};

export const retryEirmsInvoice = async (invoiceId, businessId) => {
  const { data } = await api.post(
    `eirms/invoices/${invoiceId}/retry`,
    { businessId },
    { timeout: MOR_TIMEOUT_MS }
  );
  return data;
};

export const verifyEirmsInvoice = async (invoiceId, businessId, irn) => {
  const { data } = await api.post(
    `eirms/invoices/${invoiceId}/verify`,
    { businessId, ...(irn ? { irn } : {}) },
    { timeout: MOR_TIMEOUT_MS }
  );
  return data;
};

export const cancelEirmsInvoice = async (invoiceId, payload) => {
  const { data } = await api.post(
    `eirms/invoices/${invoiceId}/cancel`,
    payload,
    { timeout: MOR_TIMEOUT_MS }
  );
  return data;
};

export const issueEirmsReceipt = async (invoiceId, payload) => {
  const { data } = await api.post(
    `eirms/invoices/${invoiceId}/receipts`,
    payload,
    { timeout: MOR_TIMEOUT_MS }
  );
  return data;
};

export const listBusinessProducts = async (businessId) => {
  const { data } = await api.get("products/searchProducts", {
    params: { businessId },
  });
  return data?.data || data?.products || [];
};
