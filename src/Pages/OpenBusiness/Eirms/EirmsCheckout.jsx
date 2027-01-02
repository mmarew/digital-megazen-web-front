import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import { Link } from "react-router-dom";
import styles from "../../../CSS/Eirms.module.css";
import {
  checkoutEirms,
  getEirmsConfig,
  listBusinessProducts,
} from "../../../api/eirms";
import EirmsPrintReceiptDialog from "../../../Components/Eirms/EirmsPrintReceiptDialog";
import {
  eirmsCheckoutSchema,
  validateWithYup,
} from "../../../validations/yupSchemas";

const TAX_OPTIONS = ["VAT15", "VAT0", "VATEX", "DRF1", "DRF5", "HOTEL5"];
const DOC_TYPES_WITH_REASON = new Set(["CRE", "DEB", "RTN", "INT", "FIN"]);
const B2C_TYPES = new Set(["B2C", "G2C"]);

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const previewLineMath = (line) => {
  const qty = Number(line.quantity || 0);
  const price = Number(line.unitPrice || 0);
  const discount = Number(line.discount || 0);
  const gross = round2(qty * price);
  const preTax = Math.max(0, round2(gross - discount));
  const codes = new Set(line.taxCodes || ["VAT15"]);

  let drf = 0;
  if (codes.has("DRF5")) drf = round2(gross * 0.05);
  else if (codes.has("DRF1")) drf = round2(gross * 0.01);

  const hotel = codes.has("HOTEL5") ? round2(preTax * 0.05) : 0;
  const vat = codes.has("VAT15") ? round2((preTax + drf) * 0.15) : 0;
  const taxTotal = round2(drf + hotel + vat);
  const lineTotal = round2(preTax + taxTotal);
  return { preTax, taxTotal, lineTotal };
};

const makeEmptyItem = (product) => ({
  productId: product?.ProductId || "",
  name: product?.productName || "",
  natureOfSupplies: product?.natureOfSupplies || "goods",
  unit: product?.unit || "PCS",
  quantity: 1,
  unitPrice: Number(product?.productsUnitPrice || 0),
  discount: 0,
  taxCodes: ["VAT15"],
});

function EirmsCheckout() {
  const businessId = Number(localStorage.getItem("businessId"));

  const [products, setProducts] = useState([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [resultModal, setResultModal] = useState({ open: false, data: null });

  const [header, setHeader] = useState({
    invoiceType: "INV",
    transactionType: "B2C",
    reason: "",
    relatedDocumentIrn: "",
    paymentMode: "CASH",
    paymentTerm: "IMMIDIATE",
    creditPaymentDate: "",
    currency: "ETB",
    exchangeRate: "",
    cashierName: localStorage.getItem("ownersName") || "Cashier 1",
    salesPersonName: localStorage.getItem("ownersName") || "Sales 1",
    issueReceiptImmediately: true,
    allowNegativeStock: false,
  });

  const [buyer, setBuyer] = useState({
    legalName: "Walk-in Customer",
    tin: "",
    vatNumber: "",
    phone: "",
    email: "",
    region: "",
    city: "",
    wereda: "",
    kebele: "",
  });

  const [items, setItems] = useState([makeEmptyItem(null)]);

  useEffect(() => {
    const init = async () => {
      if (!businessId) return;
      setLoading(true);
      try {
        const [prodRes, cfgRes] = await Promise.all([
          listBusinessProducts(businessId),
          getEirmsConfig(businessId).catch(() => ({ configured: false })),
        ]);
        const list = Array.isArray(prodRes) ? prodRes : [];
        setProducts(list);
        if (list.length > 0) {
          setItems([makeEmptyItem(list[0])]);
        }
        setConfigured(Boolean(cfgRes?.configured));
      } catch (err) {
        setErrorMsg(err.message);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [businessId]);

  const isB2C = B2C_TYPES.has(header.transactionType);
  const needsReason = DOC_TYPES_WITH_REASON.has(header.invoiceType);
  const isCredit = header.paymentMode === "CREDIT" || header.paymentTerm === "CREDIT";

  const totals = useMemo(() => {
    return items.reduce(
      (acc, line) => {
        const m = previewLineMath(line);
        acc.preTax = round2(acc.preTax + m.preTax);
        acc.tax = round2(acc.tax + m.taxTotal);
        acc.total = round2(acc.total + m.lineTotal);
        return acc;
      },
      { preTax: 0, tax: 0, total: 0 }
    );
  }, [items]);

  const handleHeaderChange = (field) => (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setHeader((prev) => {
      const next = { ...prev, [field]: val };
      if (field === "paymentMode" && val === "CREDIT") {
        next.paymentTerm = "CREDIT";
        next.issueReceiptImmediately = false;
      } else if (field === "paymentMode" && val !== "CREDIT" && prev.paymentTerm === "CREDIT") {
        next.paymentTerm = "IMMIDIATE";
        next.issueReceiptImmediately = true;
      }
      return next;
    });
  };

  const clearItemErrors = (idx, fields) => {
    setFieldErrors((prev) => {
      const next = { ...prev };
      let changed = false;
      fields.forEach((f) => {
        const key = `items[${idx}].${f}`;
        if (next[key]) {
          delete next[key];
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  };

  const handleItemProductChange = (idx, productId) => {
    clearItemErrors(idx, ["productId", "unitPrice"]);
    const prod = products.find((p) => Number(p.ProductId) === Number(productId));
    setItems((prev) =>
      prev.map((row, i) =>
        i === idx
          ? {
              ...row,
              productId,
              name: prod?.productName || row.name,
              unitPrice: Number(prod?.productsUnitPrice || row.unitPrice || 0),
              natureOfSupplies: prod?.natureOfSupplies || row.natureOfSupplies,
              unit: prod?.unit || row.unit,
            }
          : row
      )
    );
  };

  const updateItemField = (idx, field, value) => {
    clearItemErrors(idx, [field]);
    setItems((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const addItemRow = () => {
    if (items.length >= 150) return;
    setItems((prev) => [...prev, makeEmptyItem(products[0] || null)]);
  };

  const removeItemRow = (idx) => {
    if (items.length <= 1) return;
    setFieldErrors((prev) => {
      const next = {};
      Object.keys(prev).forEach((key) => {
        if (!key.startsWith("items[")) next[key] = prev[key];
      });
      return next;
    });
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const candidate = {
      ...header,
      buyer,
      items: items.map((line) => ({
        ...line,
        productId: line.productId ? Number(line.productId) : undefined,
        quantity: line.quantity === "" ? undefined : Number(line.quantity),
        unitPrice: line.unitPrice === "" ? undefined : Number(line.unitPrice),
        discount: line.discount === "" ? 0 : Number(line.discount),
      })),
    };
    const check = validateWithYup(eirmsCheckoutSchema, candidate, {
      transactionType: header.transactionType,
    });
    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      setErrorMsg(check.firstError);
      return;
    }
    setFieldErrors({});
    const validItems = items;

    setSubmitting(true);
    try {
      const payload = {
        businessId,
        invoiceType: header.invoiceType,
        transactionType: header.transactionType,
        paymentMode: header.paymentMode,
        paymentTerm: header.paymentTerm,
        currency: header.currency.trim().toUpperCase(),
        cashierName: header.cashierName.trim(),
        salesPersonName: header.salesPersonName.trim(),
        issueReceiptImmediately: isCredit ? false : header.issueReceiptImmediately,
        allowNegativeStock: header.allowNegativeStock,
        buyer: {
          legalName: buyer.legalName.trim() || "Walk-in Customer",
          ...(buyer.tin.trim() ? { tin: buyer.tin.trim() } : {}),
          ...(buyer.vatNumber.trim() ? { vatNumber: buyer.vatNumber.trim() } : {}),
          ...(buyer.phone.trim() ? { phone: buyer.phone.trim() } : {}),
          ...(buyer.email.trim() ? { email: buyer.email.trim() } : {}),
          ...(buyer.region.trim() ? { region: buyer.region.trim() } : {}),
          ...(buyer.city.trim() ? { city: buyer.city.trim() } : {}),
          ...(buyer.wereda.trim() ? { wereda: buyer.wereda.trim() } : {}),
          ...(buyer.kebele.trim() ? { kebele: buyer.kebele.trim() } : {}),
        },
        items: validItems.map((line) => ({
          productId: Number(line.productId),
          name: line.name,
          natureOfSupplies: line.natureOfSupplies,
          unit: line.unit,
          quantity: Number(line.quantity),
          unitPrice: Number(line.unitPrice),
          discount: Number(line.discount || 0),
          taxCodes: line.taxCodes?.length ? line.taxCodes : ["VAT15"],
        })),
      };

      if (header.reason.trim()) payload.reason = header.reason.trim();
      if (header.relatedDocumentIrn.trim()) {
        payload.relatedDocumentIrn = header.relatedDocumentIrn.trim();
      }
      if (header.creditPaymentDate) payload.creditPaymentDate = header.creditPaymentDate;
      if (payload.currency !== "ETB" && header.exchangeRate) {
        payload.exchangeRate = Number(header.exchangeRate);
      }

      const res = await checkoutEirms(payload);
      const result = res?.data;
      setResultModal({
        open: true,
        data: {
          invoice: result?.invoice,
          receipts: result?.receipt ? [result.receipt] : [],
        },
      });
      if (!result?.morRegistered && result?.morError) {
        const detailMsg =
          result.morError?.details?.[0]?.errorMessage?.join(", ") ||
          result.morError?.message;
        setErrorMsg(
          `Local sale saved, but MOR returned ${result.morError.statusCode}: ${detailMsg}. You can retry it from MOR Invoices.`
        );
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box className={styles.loadingCenter}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box className={styles.checkoutContainer}>
      <Box className={styles.headerRow}>
        <Box>
          <Typography variant="h5" className={styles.pageTitle}>
            E-Invoice Checkout (EIRMS V2)
          </Typography>
          <Typography variant="body2" className={styles.pageSubtitle}>
            Register sales locally and submit signed V2 invoices + QR sales receipts to MOR.
          </Typography>
        </Box>
        <Button component={Link} to="/OpenBusiness/eirms/invoices" variant="outlined" className={styles.secondaryBtn}>
          View MOR Invoices
        </Button>
      </Box>

      {!configured && (
        <Alert severity="warning" className={styles.alertBox}>
          EIRMS is not configured for this business yet.{" "}
          <Link to="/OpenBusiness/eirms/settings">Configure MOR Settings</Link> before submitting.
        </Alert>
      )}

      {errorMsg && (
        <Alert severity="error" className={styles.alertBox} onClose={() => setErrorMsg("")}>
          {errorMsg}
        </Alert>
      )}

      <form noValidate onSubmit={handleSubmit}>
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Card className={styles.surfaceCard}>
              <CardContent className={styles.cardInner}>
                <Typography variant="subtitle1" fontWeight={600} className={styles.sectionTitle}>
                  Invoice & Payment Details
                </Typography>
                <Grid container spacing={1.5}>
                  <Grid item xs={6}>
                    <TextField select fullWidth size="small" label="Invoice Type" value={header.invoiceType} onChange={handleHeaderChange("invoiceType")}>
                      {["INV", "CRE", "DEB", "RTN", "INT", "FIN"].map((t) => (
                        <MenuItem key={t} value={t}>{t}</MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid item xs={6}>
                    <TextField select fullWidth size="small" label="Transaction Type" value={header.transactionType} onChange={handleHeaderChange("transactionType")}>
                      {["B2C", "B2B", "B2G", "G2B", "G2C"].map((t) => (
                        <MenuItem key={t} value={t}>{t}</MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid item xs={6}>
                    <TextField select fullWidth size="small" label="Payment Mode" value={header.paymentMode} onChange={handleHeaderChange("paymentMode")}>
                      {["CASH", "CREDIT", "BANK_TRANSFER", "MOBILE_MONEY", "CHEQUE", "OTHER"].map((m) => (
                        <MenuItem key={m} value={m}>{m}</MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid item xs={6}>
                    <TextField select fullWidth size="small" label="Payment Term" value={header.paymentTerm} onChange={handleHeaderChange("paymentTerm")}>
                      {["IMMIDIATE", "CREDIT", "PARTIAL"].map((p) => (
                        <MenuItem key={p} value={p}>{p}</MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  {isCredit && (
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        size="small"
                        type="date"
                        label="Credit Due Date"
                        InputLabelProps={{ shrink: true }}
                        value={header.creditPaymentDate}
                        onChange={handleHeaderChange("creditPaymentDate")}
                      />
                    </Grid>
                  )}
                  <Grid item xs={6}>
                    <TextField fullWidth size="small" label="Currency" value={header.currency} onChange={handleHeaderChange("currency")} />
                  </Grid>
                  {header.currency.toUpperCase() !== "ETB" && (
                    <Grid item xs={6}>
                      <TextField
                        fullWidth
                        required
                        size="small"
                        type="number"
                        label="Exchange Rate (>= 1)"
                        value={header.exchangeRate}
                        onChange={handleHeaderChange("exchangeRate")}
                        error={Boolean(fieldErrors.exchangeRate)}
                        helperText={fieldErrors.exchangeRate || ""}
                      />
                    </Grid>
                  )}
                  <Grid item xs={6}>
                    <TextField fullWidth size="small" label="Cashier Name" value={header.cashierName} onChange={handleHeaderChange("cashierName")} />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField fullWidth size="small" label="Salesperson" value={header.salesPersonName} onChange={handleHeaderChange("salesPersonName")} />
                  </Grid>

                  {needsReason && (
                    <>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          required
                          size="small"
                          label="Reason (required for CRE/DEB/RTN/INT/FIN)"
                          value={header.reason}
                          onChange={handleHeaderChange("reason")}
                          error={Boolean(fieldErrors.reason)}
                          helperText={fieldErrors.reason || ""}
                        />
                      </Grid>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          required
                          size="small"
                          label="Related Invoice IRN (64 chars)"
                          value={header.relatedDocumentIrn}
                          onChange={handleHeaderChange("relatedDocumentIrn")}
                          error={Boolean(fieldErrors.relatedDocumentIrn)}
                          helperText={fieldErrors.relatedDocumentIrn || ""}
                        />
                      </Grid>
                    </>
                  )}

                  <Grid item xs={12}>
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={!isCredit && header.issueReceiptImmediately}
                          disabled={isCredit}
                          onChange={handleHeaderChange("issueReceiptImmediately")}
                        />
                      }
                      label="Auto-issue MOR Sales Receipt on Checkout"
                    />
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={header.allowNegativeStock}
                          onChange={handleHeaderChange("allowNegativeStock")}
                        />
                      }
                      label="Allow Negative Stock"
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card className={styles.surfaceCard}>
              <CardContent className={styles.cardInner}>
                <Typography variant="subtitle1" fontWeight={600} className={styles.sectionTitle}>
                  Buyer Details ({isB2C ? "Optional Walk-In" : "TIN Required"})
                </Typography>
                <Grid container spacing={1.5}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Buyer Legal Name"
                      value={buyer.legalName}
                      onChange={(e) => setBuyer((b) => ({ ...b, legalName: e.target.value }))}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      size="small"
                      required={!isB2C}
                      disabled={isB2C}
                      label="Buyer TIN"
                      value={isB2C ? "" : buyer.tin}
                      onChange={(e) => {
                        setFieldErrors((p) => ({ ...p, "buyer.tin": "" }));
                        setBuyer((b) => ({ ...b, tin: e.target.value }));
                      }}
                      error={Boolean(fieldErrors["buyer.tin"])}
                      helperText={fieldErrors["buyer.tin"] || ""}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      size="small"
                      disabled={isB2C}
                      label="Buyer VAT Number"
                      value={isB2C ? "" : buyer.vatNumber}
                      onChange={(e) => setBuyer((b) => ({ ...b, vatNumber: e.target.value }))}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Phone"
                      value={buyer.phone}
                      onChange={(e) => setBuyer((b) => ({ ...b, phone: e.target.value }))}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Email"
                      value={buyer.email}
                      onChange={(e) => {
                        setFieldErrors((p) => ({ ...p, "buyer.email": "" }));
                        setBuyer((b) => ({ ...b, email: e.target.value }));
                      }}
                      error={Boolean(fieldErrors["buyer.email"])}
                      helperText={fieldErrors["buyer.email"] || ""}
                    />
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Region"
                      value={buyer.region}
                      onChange={(e) => setBuyer((b) => ({ ...b, region: e.target.value }))}
                    />
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <TextField
                      fullWidth
                      size="small"
                      label="City"
                      value={buyer.city}
                      onChange={(e) => setBuyer((b) => ({ ...b, city: e.target.value }))}
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Wereda"
                      value={buyer.wereda}
                      onChange={(e) => setBuyer((b) => ({ ...b, wereda: e.target.value }))}
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Kebele"
                      value={buyer.kebele}
                      onChange={(e) => setBuyer((b) => ({ ...b, kebele: e.target.value }))}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12}>
            <Card className={styles.surfaceCard}>
              <CardContent className={styles.cardInner}>
                <Box className={styles.headerRow}>
                  <Typography variant="subtitle1" className={styles.sectionTitle}>
                    Line Items ({items.length}/150)
                  </Typography>
                  <Button size="small" className={styles.secondaryBtn} startIcon={<AddIcon />} onClick={addItemRow} disabled={items.length >= 150}>
                    Add Item
                  </Button>
                </Box>

                <Box className={styles.overflowTable}>
                  <Table size="small">
                    <TableHead>
                      <TableRow className={styles.tableHeaderRow}>
                        <TableCell className={`${styles.tableHeaderCell} ${styles.colProduct}`}>Product</TableCell>
                        <TableCell className={`${styles.tableHeaderCell} ${styles.colQty}`}>Qty</TableCell>
                        <TableCell className={`${styles.tableHeaderCell} ${styles.colPrice}`}>Unit Price</TableCell>
                        <TableCell className={`${styles.tableHeaderCell} ${styles.colDiscount}`}>Discount</TableCell>
                        <TableCell className={`${styles.tableHeaderCell} ${styles.colTaxes}`}>Taxes (V2)</TableCell>
                        <TableCell className={styles.tableHeaderCell} align="right">Line Total</TableCell>
                        <TableCell className={styles.tableHeaderCell} />
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {items.map((line, idx) => {
                        const m = previewLineMath(line);
                        return (
                          <TableRow key={idx}>
                            <TableCell>
                              <TextField
                                select
                                fullWidth
                                size="small"
                                value={line.productId}
                                error={Boolean(fieldErrors[`items[${idx}].productId`])}
                                helperText={fieldErrors[`items[${idx}].productId`] || ""}
                                onChange={(e) => handleItemProductChange(idx, e.target.value)}
                              >
                                {products.map((p) => (
                                  <MenuItem key={p.ProductId} value={p.ProductId}>
                                    {p.productName} (#{p.ProductId})
                                  </MenuItem>
                                ))}
                              </TextField>
                            </TableCell>
                            <TableCell>
                              <TextField
                                size="small"
                                type="number"
                                inputProps={{ min: 0.01, step: "any" }}
                                value={line.quantity}
                                error={Boolean(fieldErrors[`items[${idx}].quantity`])}
                                helperText={fieldErrors[`items[${idx}].quantity`] || ""}
                                onChange={(e) => updateItemField(idx, "quantity", e.target.value)}
                              />
                            </TableCell>
                            <TableCell>
                              <TextField
                                size="small"
                                type="number"
                                inputProps={{ min: 0, step: "any" }}
                                value={line.unitPrice}
                                error={Boolean(fieldErrors[`items[${idx}].unitPrice`])}
                                helperText={fieldErrors[`items[${idx}].unitPrice`] || ""}
                                onChange={(e) => updateItemField(idx, "unitPrice", e.target.value)}
                              />
                            </TableCell>
                            <TableCell>
                              <TextField
                                size="small"
                                type="number"
                                inputProps={{ min: 0, step: "any" }}
                                value={line.discount}
                                error={Boolean(fieldErrors[`items[${idx}].discount`])}
                                helperText={fieldErrors[`items[${idx}].discount`] || ""}
                                onChange={(e) => updateItemField(idx, "discount", e.target.value)}
                              />
                            </TableCell>
                            <TableCell>
                              <TextField
                                select
                                fullWidth
                                size="small"
                                error={Boolean(fieldErrors[`items[${idx}].taxCodes`])}
                                helperText={fieldErrors[`items[${idx}].taxCodes`] || ""}
                                SelectProps={{
                                  multiple: true,
                                  renderValue: (selected) => (
                                    <Box className={styles.taxChipsWrap}>
                                      {selected.map((v) => (
                                        <Chip key={v} label={v} size="small" />
                                      ))}
                                    </Box>
                                  ),
                                }}
                                value={line.taxCodes}
                                onChange={(e) =>
                                  updateItemField(
                                    idx,
                                    "taxCodes",
                                    typeof e.target.value === "string"
                                      ? e.target.value.split(",")
                                      : e.target.value
                                  )
                                }
                              >
                                {TAX_OPTIONS.map((code) => (
                                  <MenuItem key={code} value={code}>
                                    {code}
                                  </MenuItem>
                                ))}
                              </TextField>
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" fontWeight={600}>
                                {m.lineTotal.toFixed(2)}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                Tax: {m.taxTotal.toFixed(2)}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">
                              <IconButton
                                size="small"
                                color="error"
                                disabled={items.length <= 1}
                                onClick={() => removeItemRow(idx)}
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </Box>

                <Divider className={styles.sectionDivider} />
                <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
                  <Stack direction="row" spacing={3}>
                    <Typography variant="body2">
                      Pre-Tax: <strong>{totals.preTax.toFixed(2)} {header.currency}</strong>
                    </Typography>
                    <Typography variant="body2">
                      Tax: <strong>{totals.tax.toFixed(2)} {header.currency}</strong>
                    </Typography>
                    <Typography variant="subtitle1">
                      Grand Total: <strong>{totals.total.toFixed(2)} {header.currency}</strong>
                    </Typography>
                  </Stack>

                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    className={styles.primaryBtn}
                    startIcon={<ReceiptLongIcon />}
                    disabled={submitting || !configured}
                  >
                    {submitting ? "Submitting to MOR..." : "Submit Fiscal Invoice"}
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </form>

      <EirmsPrintReceiptDialog
        open={resultModal.open}
        onClose={() => setResultModal({ open: false, data: null })}
        invoice={resultModal.data?.invoice}
        receipts={resultModal.data?.receipts || []}
      />
    </Box>
  );
}

export default EirmsCheckout;
