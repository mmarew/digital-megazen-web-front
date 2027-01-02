import * as yup from "yup";

const DOC_TYPES_REQUIRING_REASON = ["CRE", "DEB", "RTN", "INT", "FIN"];
const B2C_TYPES = ["B2C", "G2C"];
const TAX_CODES = ["VAT15", "VAT0", "VATEX", "DRF1", "DRF5", "HOTEL5"];

const optionalTrimmed = (maxLen) =>
  yup
    .string()
    .transform((v) => (typeof v === "string" ? v.trim() : v))
    .nullable()
    .notRequired()
    .max(maxLen, `Must be at most ${maxLen} characters`);

const optionalPositiveInt = (label) =>
  yup
    .number()
    .transform((val, orig) => (orig === "" || orig === null || orig === undefined ? undefined : val))
    .integer(`${label} must be a whole number`)
    .min(1, `${label} must be at least 1`)
    .notRequired();

export const loginSchema = yup.object({
  phoneNumber: yup
    .string()
    .trim()
    .required("Phone number is required")
    .min(4, "Phone number must be at least 4 characters")
    .max(50, "Phone number is too long"),
  Password: yup
    .string()
    .required("Password is required")
    .min(4, "Password must be at least 4 characters")
    .max(72, "Password must be at most 72 characters"),
});

export const registerSchema = yup.object({
  fullName: yup
    .string()
    .trim()
    .required("Full name is required")
    .min(2, "Full name must be at least 2 characters")
    .max(600, "Full name is too long"),
  registerPhone: yup
    .string()
    .trim()
    .required("Phone number is required")
    .min(7, "Phone number must be at least 7 characters")
    .max(20, "Phone number must be at most 20 characters"),
  registerPassword: yup
    .string()
    .required("Password is required")
    .min(4, "Password must be at least 4 characters")
    .max(72, "Password must be at most 72 characters"),
  retypePasswod: yup
    .string()
    .required("Please confirm your password")
    .oneOf([yup.ref("registerPassword")], "Passwords do not match"),
});

export const forgetPhoneSchema = yup.object({
  phoneNumber: yup
    .string()
    .trim()
    .required("Phone number is required")
    .min(4, "Phone number must be at least 4 characters")
    .max(50, "Phone number is too long"),
});

export const forgetPinSchema = yup.object({
  pincode: yup
    .string()
    .trim()
    .required("PIN code is required")
    .matches(/^\d{6}$/, "PIN code must be a 6-digit number"),
});

export const forgetPasswordSchema = yup.object({
  password: yup
    .string()
    .required("New password is required")
    .min(6, "Password must be at least 6 characters")
    .max(72, "Password must be at most 72 characters"),
  retypedPassword: yup
    .string()
    .required("Please re-enter your new password")
    .oneOf([yup.ref("password")], "Passwords do not match"),
});

export const createEirmsConfigSchema = (isUpdate = false) =>
  yup.object({
    tin: yup
      .string()
      .trim()
      .required("TIN is required")
      .min(5, "TIN must be at least 5 characters")
      .max(20, "TIN must be at most 20 characters"),
    legalName: yup
      .string()
      .trim()
      .required("Legal name is required")
      .min(2, "Legal name must be at least 2 characters")
      .max(200, "Legal name must be at most 200 characters"),
    vatNumber: optionalTrimmed(30),
    regionCode: yup
      .string()
      .trim()
      .required("Region code is required")
      .max(10, "Region code must be at most 10 characters"),
    cityCode: yup
      .string()
      .trim()
      .required("City code is required")
      .max(100, "City code must be at most 100 characters"),
    weredaCode: yup
      .string()
      .trim()
      .required("Wereda code is required")
      .max(50, "Wereda code must be at most 50 characters"),
    kebele: optionalTrimmed(100),
    houseNumber: optionalTrimmed(50),
    phone: yup
      .string()
      .trim()
      .required("Phone is required")
      .min(6, "Phone must be at least 6 characters")
      .max(20, "Phone must be at most 20 characters"),
    email: yup
      .string()
      .trim()
      .nullable()
      .notRequired()
      .test("valid-email", "Enter a valid email address", (v) => !v || yup.string().email().isValidSync(v))
      .max(150, "Email must be at most 150 characters"),
    systemType: yup.string().oneOf(["POS", "ERP", "EBM"]).required("System type is required"),
    systemNumber: yup
      .string()
      .trim()
      .required("System number is required")
      .min(2, "System number must be at least 2 characters")
      .max(20, "System number must be at most 20 characters"),
    clientId: yup
      .string()
      .trim()
      .required("Client ID is required")
      .min(5, "Client ID must be at least 5 characters")
      .max(100, "Client ID must be at most 100 characters"),
    clientSecret: isUpdate
      ? yup.string().trim().notRequired()
      : yup.string().trim().required("Client Secret is required"),
    apiKey: isUpdate
      ? yup.string().trim().notRequired()
      : yup.string().trim().required("API Key is required"),
    certPem: isUpdate
      ? yup.string().trim().notRequired()
      : yup
          .string()
          .trim()
          .required("Certificate PEM is required")
          .test("pem-cert", "Certificate must contain BEGIN CERTIFICATE", (v) =>
            !v || v.includes("BEGIN CERTIFICATE")
          ),
    privateKeyPem: isUpdate
      ? yup.string().trim().notRequired()
      : yup
          .string()
          .trim()
          .required("Private Key PEM is required")
          .test("pem-key", "Private key must contain BEGIN PRIVATE KEY or RSA PRIVATE KEY", (v) =>
            !v || /BEGIN (?:RSA )?PRIVATE KEY/.test(v)
          ),
    nextInvoiceCounter: optionalPositiveInt("Next Invoice Counter"),
    nextDocumentNumber: optionalPositiveInt("Next Document Number"),
    nextReceiptCounter: optionalPositiveInt("Next Receipt Counter"),
  });

const checkoutItemSchema = yup.object({
  productId: yup
    .number()
    .typeError("Select a product")
    .integer("Select a valid product")
    .min(1, "Select a product")
    .required("Product is required"),
  quantity: yup
    .number()
    .typeError("Quantity must be a number")
    .moreThan(0, "Quantity must be greater than 0")
    .required("Quantity is required"),
  unitPrice: yup
    .number()
    .typeError("Unit price must be a number")
    .min(0, "Unit price cannot be negative")
    .required("Unit price is required"),
  discount: yup
    .number()
    .typeError("Discount must be a number")
    .min(0, "Discount cannot be negative")
    .default(0),
  taxCodes: yup
    .array()
    .of(yup.string().oneOf(TAX_CODES))
    .min(1, "Select at least one tax code")
    .required("Tax code is required"),
});

export const eirmsCheckoutSchema = yup.object({
  invoiceType: yup
    .string()
    .oneOf(["INV", "CRE", "DEB", "RTN", "INT", "FIN"])
    .required("Invoice type is required"),
  transactionType: yup
    .string()
    .oneOf(["B2C", "B2B", "B2G", "G2B", "G2C"])
    .required("Transaction type is required"),
  paymentMode: yup
    .string()
    .oneOf(["CASH", "CREDIT", "BANK_TRANSFER", "MOBILE_MONEY", "CHEQUE", "OTHER"])
    .required("Payment mode is required"),
  paymentTerm: yup
    .string()
    .oneOf(["IMMIDIATE", "CREDIT", "PARTIAL"])
    .required("Payment term is required"),
  currency: yup
    .string()
    .trim()
    .uppercase()
    .length(3, "Currency must be a 3-letter code (e.g. ETB)")
    .required("Currency is required"),
  exchangeRate: yup.mixed().when("currency", {
    is: (c) => String(c || "ETB").toUpperCase() !== "ETB",
    then: () =>
      yup
        .number()
        .typeError("Exchange rate must be a number")
        .min(1, "Exchange rate must be at least 1 for non-ETB invoices")
        .required("Exchange rate is required for non-ETB invoices"),
    otherwise: () => yup.mixed().nullable().notRequired(),
  }),
  reason: yup.string().when("invoiceType", {
    is: (t) => DOC_TYPES_REQUIRING_REASON.includes(t),
    then: (s) =>
      s
        .trim()
        .required("Reason is required for CRE/DEB/RTN/INT/FIN invoices")
        .min(3, "Reason must be at least 3 characters")
        .max(100, "Reason must be at most 100 characters"),
    otherwise: (s) => s.trim().nullable().notRequired(),
  }),
  relatedDocumentIrn: yup.string().when("invoiceType", {
    is: (t) => DOC_TYPES_REQUIRING_REASON.includes(t),
    then: (s) =>
      s
        .trim()
        .required("Related Invoice IRN is required")
        .length(64, "Related Invoice IRN must be 64 characters"),
    otherwise: (s) => s.trim().nullable().notRequired(),
  }),
  buyer: yup.object({
    legalName: optionalTrimmed(100),
    tin: yup.string().when("$transactionType", {
      is: (t) => !B2C_TYPES.includes(t),
      then: (s) =>
        s
          .trim()
          .required("Buyer TIN is required for B2B/B2G/G2B transactions")
          .min(5, "Buyer TIN must be at least 5 characters")
          .max(20, "Buyer TIN must be at most 20 characters"),
      otherwise: (s) => s.trim().nullable().notRequired(),
    }),
    email: yup
      .string()
      .trim()
      .nullable()
      .notRequired()
      .test("buyer-email", "Enter a valid buyer email", (v) => !v || yup.string().email().isValidSync(v)),
  }),
  items: yup
    .array()
    .of(checkoutItemSchema)
    .min(1, "Add at least one item")
    .max(150, "Maximum 150 items allowed per EIRMS V2 invoice")
    .required("Items are required"),
});

export const eirmsReceiptSchema = yup.object({
  collectedAmount: yup
    .number()
    .typeError("Collected amount must be a number")
    .moreThan(0, "Collected amount must be greater than 0")
    .required("Collected amount is required"),
  paymentCoverage: yup.string().oneOf(["FULL", "PARTIAL"]).required(),
  remainingAmount: yup.mixed().when("paymentCoverage", {
    is: "PARTIAL",
    then: () =>
      yup
        .number()
        .transform((val, orig) => (orig === "" ? undefined : val))
        .typeError("Remaining amount must be a number")
        .min(0, "Remaining amount cannot be negative")
        .notRequired(),
    otherwise: () => yup.mixed().notRequired(),
  }),
  modeOfPayment: yup
    .string()
    .oneOf(["CASH", "CHEQUE", "BANK_TRANSFER", "MOBILE_MONEY", "OTHER"])
    .required("Payment mode is required"),
  reason: optionalTrimmed(200),
  collectorName: optionalTrimmed(100),
});

export const eirmsCancelSchema = yup.object({
  reasonCode: yup
    .string()
    .trim()
    .required("Reason code is required")
    .min(1, "Reason code is required")
    .max(20, "Reason code must be at most 20 characters"),
  remark: optionalTrimmed(500),
});

/**
 * Validates values against a Yup schema (abortEarly: false) and maps errors
 * by field path so forms can display inline TextField helperText & alerts.
 */
export const validateWithYup = (schema, values, context = {}) => {
  try {
    const data = schema.validateSync(values, {
      abortEarly: false,
      stripUnknown: false,
      context,
    });
    return { valid: true, data, fieldErrors: {}, firstError: "" };
  } catch (err) {
    const fieldErrors = {};
    if (Array.isArray(err?.inner) && err.inner.length > 0) {
      for (const issue of err.inner) {
        if (issue.path && !fieldErrors[issue.path]) {
          fieldErrors[issue.path] = issue.message;
        }
      }
    } else if (err?.path) {
      fieldErrors[err.path] = err.message;
    }
    const firstError =
      Object.values(fieldErrors)[0] || err?.message || "Invalid input";
    return { valid: false, data: values, fieldErrors, firstError };
  }
};
