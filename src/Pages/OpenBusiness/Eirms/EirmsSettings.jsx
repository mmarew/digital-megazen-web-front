import React, { useEffect, useState } from "react";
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
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import SaveIcon from "@mui/icons-material/Save";
import WifiTetheringIcon from "@mui/icons-material/WifiTethering";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import styles from "../../../CSS/Eirms.module.css";
import {
  getEirmsConfig,
  testEirmsConfig,
  upsertEirmsConfig,
} from "../../../api/eirms";
import {
  createEirmsConfigSchema,
  validateWithYup,
} from "../../../validations/yupSchemas";

const INITIAL_FORM = {
  tin: "",
  legalName: "",
  vatNumber: "",
  regionCode: "",
  cityCode: "",
  weredaCode: "",
  kebele: "",
  houseNumber: "",
  phone: "",
  email: "",
  systemType: "POS",
  systemNumber: "",
  clientId: "",
  clientSecret: "",
  apiKey: "",
  certPem: "",
  privateKeyPem: "",
  isVatExempt: false,
  drfCode: "",
  hotelTaxEnabled: false,
  nextInvoiceCounter: "",
  nextDocumentNumber: "",
  nextReceiptCounter: "",
};

function EirmsSettings() {
  const businessId = Number(localStorage.getItem("businessId"));
  const openedBusiness = localStorage.getItem("openedBusiness");
  const isOwner = openedBusiness === "myBusiness";

  const [form, setForm] = useState(INITIAL_FORM);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const loadConfig = async () => {
    if (!businessId) return;
    setLoading(true);
    try {
      const res = await getEirmsConfig(businessId);
      setMeta(res);
      if (res?.config) {
        const c = res.config;
        setForm({
          tin: c.tin || "",
          legalName: c.legalName || "",
          vatNumber: c.vatNumber || "",
          regionCode: c.regionCode || "",
          cityCode: c.cityCode || "",
          weredaCode: c.weredaCode || "",
          kebele: c.kebele || "",
          houseNumber: c.houseNumber || "",
          phone: c.phone || "",
          email: c.email || "",
          systemType: c.systemType || "POS",
          systemNumber: c.systemNumber || "",
          clientId: c.clientId || "",
          clientSecret: "",
          apiKey: "",
          certPem: "",
          privateKeyPem: "",
          isVatExempt: Boolean(c.isVatExempt),
          drfCode: c.drfCode || "",
          hotelTaxEnabled: Boolean(c.hotelTaxEnabled),
          nextInvoiceCounter: "",
          nextDocumentNumber: "",
          nextReceiptCounter: "",
        });
      }
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, [businessId]);

  const handleChange = (field) => (e) => {
    const value =
      e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setFieldErrors((prev) => ({ ...prev, [field]: "" }));
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileLoad = (field) => (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setFieldErrors((prev) => ({ ...prev, [field]: "" }));
      setForm((prev) => ({ ...prev, [field]: String(reader.result || "") }));
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback(null);
    const schema = createEirmsConfigSchema(Boolean(meta?.configured));
    const check = validateWithYup(schema, form);
    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      setFeedback({ type: "error", text: check.firstError });
      return;
    }
    setFieldErrors({});
    setSaving(true);
    try {
      const payload = {
        businessId,
        tin: form.tin.trim(),
        legalName: form.legalName.trim(),
        vatNumber: form.vatNumber.trim() || null,
        regionCode: form.regionCode.trim(),
        cityCode: form.cityCode.trim(),
        weredaCode: form.weredaCode.trim(),
        kebele: form.kebele.trim() || null,
        houseNumber: form.houseNumber.trim() || null,
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        systemType: form.systemType,
        systemNumber: form.systemNumber.trim(),
        clientId: form.clientId.trim(),
        isVatExempt: form.isVatExempt,
        drfCode: form.drfCode || null,
        hotelTaxEnabled: form.hotelTaxEnabled,
      };
      if (form.clientSecret.trim()) payload.clientSecret = form.clientSecret.trim();
      if (form.apiKey.trim()) payload.apiKey = form.apiKey.trim();
      if (form.certPem.trim()) payload.certPem = form.certPem.trim();
      if (form.privateKeyPem.trim()) payload.privateKeyPem = form.privateKeyPem.trim();
      if (form.nextInvoiceCounter) payload.nextInvoiceCounter = Number(form.nextInvoiceCounter);
      if (form.nextDocumentNumber) payload.nextDocumentNumber = Number(form.nextDocumentNumber);
      if (form.nextReceiptCounter) payload.nextReceiptCounter = Number(form.nextReceiptCounter);

      const res = await upsertEirmsConfig(payload);
      setMeta(res);
      setForm((prev) => ({
        ...prev,
        clientSecret: "",
        apiKey: "",
        certPem: "",
        privateKeyPem: "",
        nextInvoiceCounter: "",
        nextDocumentNumber: "",
        nextReceiptCounter: "",
      }));
      setFeedback({ type: "success", text: "EIRMS settings saved cleanly." });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setFeedback(null);
    setTesting(true);
    try {
      const res = await testEirmsConfig(businessId);
      const d = res?.data || {};
      setFeedback({
        type: "success",
        text: `Connected to MOR (${d.systemType} ${d.systemNumber}, TIN ${d.tin}). Token valid until ${new Date(d.expiresAt).toLocaleString()}.`,
      });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setTesting(false);
    }
  };

  if (!isOwner) {
    return (
      <Box className={styles.padSmall}>
        <Alert severity="warning">
          Only the business owner can view or edit MOR EIRMS settings.
        </Alert>
      </Box>
    );
  }

  if (loading) {
    return (
      <Box className={styles.loadingCenter}>
        <CircularProgress />
      </Box>
    );
  }

  const cfg = meta?.config;

  return (
    <Box className={styles.pageContainer}>
      <Box className={styles.headerRow}>
        <Box>
          <Typography variant="h5" className={styles.pageTitle}>
            MOR EIRMS V2 Settings
          </Typography>
          <Typography variant="body2" className={styles.pageSubtitle}>
            Configure taxpayer profile, source system credentials, and RSA signing keys for Ethiopia MOR E-Invoicing.
          </Typography>
        </Box>
        <Chip
          className={styles.statusBadge}
          icon={meta?.configured ? <CheckCircleIcon /> : undefined}
          color={meta?.configured ? "success" : "warning"}
          label={meta?.configured ? "Configured" : "Not Configured"}
        />
      </Box>

      {feedback && (
        <Alert severity={feedback.type} className={styles.alertBox} onClose={() => setFeedback(null)}>
          {feedback.text}
        </Alert>
      )}

      {cfg && (
        <Card className={styles.surfaceCard}>
          <CardContent className={styles.cardInner}>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Chip size="small" label={`Invoice #${cfg.lastInvoiceCounter}`} />
              <Chip size="small" label={`Doc #${cfg.lastDocumentNumber}`} />
              <Chip size="small" label={`Receipt #${cfg.lastReceiptCounter}`} />
              <Chip
                size="small"
                color={cfg.hasClientSecret ? "success" : "default"}
                label={cfg.hasClientSecret ? "Client Secret Saved" : "No Client Secret"}
              />
              <Chip
                size="small"
                color={cfg.hasApiKey ? "success" : "default"}
                label={cfg.hasApiKey ? "API Key Saved" : "No API Key"}
              />
              <Chip
                size="small"
                color={cfg.hasCertificate ? "success" : "default"}
                label={cfg.hasCertificate ? "Certificate Saved" : "No Certificate"}
              />
              <Chip
                size="small"
                color={cfg.hasPrivateKey ? "success" : "default"}
                label={cfg.hasPrivateKey ? "Private Key Saved" : "No Private Key"}
              />
            </Stack>
            {cfg.lastIrn && (
              <Typography variant="caption" color="text.secondary" className={styles.captionTopSpacing}>
                Last IRN: {cfg.lastIrn}
              </Typography>
            )}
          </CardContent>
        </Card>
      )}

      <Card className={styles.surfaceCard}>
        <CardContent className={styles.cardInner}>
          <form noValidate onSubmit={handleSave}>
            <Typography variant="subtitle1" fontWeight={600} className={styles.sectionTitle}>
              Taxpayer & Seller Profile
            </Typography>
            <Grid container spacing={2} className={styles.gridSection}>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth required label="TIN" value={form.tin} onChange={handleChange("tin")} error={Boolean(fieldErrors.tin)} helperText={fieldErrors.tin || ""} size="small" />
              </Grid>
              <Grid item xs={12} sm={8}>
                <TextField fullWidth required label="Legal Name" value={form.legalName} onChange={handleChange("legalName")} error={Boolean(fieldErrors.legalName)} helperText={fieldErrors.legalName || ""} size="small" />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="VAT Number" value={form.vatNumber} onChange={handleChange("vatNumber")} error={Boolean(fieldErrors.vatNumber)} helperText={fieldErrors.vatNumber || ""} size="small" />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth required label="Phone" value={form.phone} onChange={handleChange("phone")} error={Boolean(fieldErrors.phone)} helperText={fieldErrors.phone || ""} size="small" />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Email" type="email" value={form.email} onChange={handleChange("email")} error={Boolean(fieldErrors.email)} helperText={fieldErrors.email || ""} size="small" />
              </Grid>
              <Grid item xs={6} sm={3}>
                <TextField fullWidth required label="Region Code" value={form.regionCode} onChange={handleChange("regionCode")} error={Boolean(fieldErrors.regionCode)} helperText={fieldErrors.regionCode || ""} size="small" />
              </Grid>
              <Grid item xs={6} sm={3}>
                <TextField fullWidth required label="City Code" value={form.cityCode} onChange={handleChange("cityCode")} error={Boolean(fieldErrors.cityCode)} helperText={fieldErrors.cityCode || ""} size="small" />
              </Grid>
              <Grid item xs={6} sm={3}>
                <TextField fullWidth required label="Wereda Code" value={form.weredaCode} onChange={handleChange("weredaCode")} error={Boolean(fieldErrors.weredaCode)} helperText={fieldErrors.weredaCode || ""} size="small" />
              </Grid>
              <Grid item xs={6} sm={3}>
                <TextField fullWidth label="House Number (optional)" value={form.houseNumber} onChange={handleChange("houseNumber")} error={Boolean(fieldErrors.houseNumber)} helperText={fieldErrors.houseNumber || ""} size="small" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Kebele" value={form.kebele} onChange={handleChange("kebele")} error={Boolean(fieldErrors.kebele)} helperText={fieldErrors.kebele || ""} size="small" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField select fullWidth label="Default DRF Levy" value={form.drfCode} onChange={handleChange("drfCode")} size="small">
                  <MenuItem value="">None</MenuItem>
                  <MenuItem value="DRF1">DRF1 (1%)</MenuItem>
                  <MenuItem value="DRF5">DRF5 (5%)</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControlLabel
                  control={<Checkbox checked={form.isVatExempt} onChange={handleChange("isVatExempt")} />}
                  label="VAT-Exempt Taxpayer"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControlLabel
                  control={<Checkbox checked={form.hotelTaxEnabled} onChange={handleChange("hotelTaxEnabled")} />}
                  label="Enable HOTEL5 (5% Hotel Room Tax)"
                />
              </Grid>
            </Grid>

            <Divider className={styles.sectionDivider} />
            <Typography variant="subtitle1" fontWeight={600} className={styles.sectionTitle}>
              Source System & Credentials
            </Typography>
            <Grid container spacing={2} className={styles.gridSection}>
              <Grid item xs={12} sm={4}>
                <TextField select fullWidth label="System Type" value={form.systemType} onChange={handleChange("systemType")} size="small">
                  <MenuItem value="POS">POS</MenuItem>
                  <MenuItem value="ERP">ERP</MenuItem>
                  <MenuItem value="EBM">EBM</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth required label="System Number" value={form.systemNumber} onChange={handleChange("systemNumber")} error={Boolean(fieldErrors.systemNumber)} helperText={fieldErrors.systemNumber || ""} size="small" />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth required label="Client ID" value={form.clientId} onChange={handleChange("clientId")} error={Boolean(fieldErrors.clientId)} helperText={fieldErrors.clientId || ""} size="small" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  type="password"
                  label={cfg?.hasClientSecret ? "Client Secret (leave blank to keep existing)" : "Client Secret"}
                  required={!cfg?.hasClientSecret}
                  value={form.clientSecret}
                  onChange={handleChange("clientSecret")}
                  error={Boolean(fieldErrors.clientSecret)}
                  helperText={fieldErrors.clientSecret || ""}
                  size="small"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  type="password"
                  label={cfg?.hasApiKey ? "API Key (leave blank to keep existing)" : "API Key"}
                  required={!cfg?.hasApiKey}
                  value={form.apiKey}
                  onChange={handleChange("apiKey")}
                  error={Boolean(fieldErrors.apiKey)}
                  helperText={fieldErrors.apiKey || ""}
                  size="small"
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <Box className={styles.fileHeaderRow}>
                  <Typography variant="caption" fontWeight={600}>
                    Certificate Chain (.pem) {cfg?.hasCertificate ? "(Saved — upload/paste to replace)" : "*"}
                  </Typography>
                  <Button component="label" size="small" className={styles.secondaryBtn} startIcon={<UploadFileIcon />}>
                    Load File
                    <input hidden type="file" accept=".pem,.txt,.crt" onChange={handleFileLoad("certPem")} />
                  </Button>
                </Box>
                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  required={!cfg?.hasCertificate}
                  placeholder="-----BEGIN CERTIFICATE-----"
                  value={form.certPem}
                  onChange={handleChange("certPem")}
                  error={Boolean(fieldErrors.certPem)}
                  helperText={fieldErrors.certPem || ""}
                  size="small"
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <Box className={styles.fileHeaderRow}>
                  <Typography variant="caption" fontWeight={600}>
                    Private Key (.key) {cfg?.hasPrivateKey ? "(Saved — upload/paste to replace)" : "*"}
                  </Typography>
                  <Button component="label" size="small" className={styles.secondaryBtn} startIcon={<UploadFileIcon />}>
                    Load File
                    <input hidden type="file" accept=".key,.pem" onChange={handleFileLoad("privateKeyPem")} />
                  </Button>
                </Box>
                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  required={!cfg?.hasPrivateKey}
                  placeholder="-----BEGIN PRIVATE KEY-----"
                  value={form.privateKeyPem}
                  onChange={handleChange("privateKeyPem")}
                  error={Boolean(fieldErrors.privateKeyPem)}
                  helperText={fieldErrors.privateKeyPem || ""}
                  size="small"
                />
              </Grid>
            </Grid>

            <Divider className={styles.sectionDivider} />
            <Typography variant="subtitle1" fontWeight={600} className={styles.counterSectionTitle}>
              Optional Counter Overrides
            </Typography>
            <Grid container spacing={2} className={styles.gridSection}>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  type="number"
                  label="Next Invoice Counter"
                  value={form.nextInvoiceCounter}
                  onChange={handleChange("nextInvoiceCounter")}
                  error={Boolean(fieldErrors.nextInvoiceCounter)}
                  helperText={fieldErrors.nextInvoiceCounter || ""}
                  size="small"
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  type="number"
                  label="Next Document Number"
                  value={form.nextDocumentNumber}
                  onChange={handleChange("nextDocumentNumber")}
                  error={Boolean(fieldErrors.nextDocumentNumber)}
                  helperText={fieldErrors.nextDocumentNumber || ""}
                  size="small"
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  type="number"
                  label="Next Receipt Counter"
                  value={form.nextReceiptCounter}
                  onChange={handleChange("nextReceiptCounter")}
                  error={Boolean(fieldErrors.nextReceiptCounter)}
                  helperText={fieldErrors.nextReceiptCounter || ""}
                  size="small"
                />
              </Grid>
            </Grid>

            <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
              <Button type="submit" variant="contained" className={styles.primaryBtn} startIcon={<SaveIcon />} disabled={saving}>
                {saving ? "Saving..." : "Save Configuration"}
              </Button>
              <Button
                type="button"
                variant="outlined"
                className={styles.secondaryBtn}
                startIcon={<WifiTetheringIcon />}
                disabled={testing || !meta?.configured}
                onClick={handleTest}
              >
                {testing ? "Testing MOR..." : "Test MOR Connection"}
              </Button>
            </Stack>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
}

export default EirmsSettings;
