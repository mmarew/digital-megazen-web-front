import React, { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  MenuItem,
  Pagination,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import ReplayIcon from "@mui/icons-material/Replay";
import VerifiedIcon from "@mui/icons-material/Verified";
import CancelIcon from "@mui/icons-material/Cancel";
import ReceiptIcon from "@mui/icons-material/Receipt";
import VisibilityIcon from "@mui/icons-material/Visibility";
import { Link } from "react-router-dom";
import styles from "../../../CSS/Eirms.module.css";
import {
  cancelEirmsInvoice,
  getEirmsInvoiceById,
  issueEirmsReceipt,
  listEirmsInvoices,
  retryEirmsInvoice,
  verifyEirmsInvoice,
} from "../../../api/eirms";
import EirmsPrintReceiptDialog from "../../../Components/Eirms/EirmsPrintReceiptDialog";
import {
  eirmsCancelSchema,
  eirmsReceiptSchema,
  validateWithYup,
} from "../../../validations/yupSchemas";

const STATUS_COLOR = {
  A: "success",
  PENDING: "warning",
  ERROR: "error",
  CANCELLED: "default",
};

function EirmsInvoices() {
  const businessId = Number(localStorage.getItem("businessId"));
  const isOwner = localStorage.getItem("openedBusiness") === "myBusiness";

  const [invoices, setInvoices] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [dialogErrors, setDialogErrors] = useState({});

  const [filters, setFilters] = useState({
    status: "",
    invoiceType: "",
    transactionType: "",
    search: "",
  });

  const [detailModal, setDetailModal] = useState({ open: false, data: null });
  const [verifyDialog, setVerifyDialog] = useState({ open: false, data: null });
  const [cancelDialog, setCancelDialog] = useState({
    open: false,
    invoice: null,
    reasonCode: "1",
    remark: "",
  });
  const [receiptDialog, setReceiptDialog] = useState({
    open: false,
    invoice: null,
    collectedAmount: "",
    paymentCoverage: "FULL",
    remainingAmount: "",
    modeOfPayment: "CASH",
    reason: "Payment for goods purchased",
    collectorName: localStorage.getItem("ownersName") || "Cashier 1",
  });

  const fetchList = async (targetPage = page) => {
    if (!businessId) return;
    setLoading(true);
    try {
      const params = {
        businessId,
        page: targetPage,
        limit: 15,
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.invoiceType ? { invoiceType: filters.invoiceType } : {}),
        ...(filters.transactionType ? { transactionType: filters.transactionType } : {}),
        ...(filters.search.trim() ? { search: filters.search.trim() } : {}),
      };
      const res = await listEirmsInvoices(params);
      setInvoices(res?.invoices || []);
      setTotal(Number(res?.total || 0));
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList(page);
  }, [businessId, page]);

  const handleOpenDetail = async (invoiceId) => {
    setBusyId(invoiceId);
    try {
      const res = await getEirmsInvoiceById(invoiceId, businessId);
      setDetailModal({ open: true, data: res?.data });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const handleRetry = async (invoiceId) => {
    setBusyId(invoiceId);
    setFeedback(null);
    try {
      const res = await retryEirmsInvoice(invoiceId, businessId);
      setFeedback({
        type: "success",
        text: `Invoice #${res?.data?.invoice?.documentNumber} registered on MOR (IRN: ${res?.data?.invoice?.irn}).`,
      });
      await fetchList(page);
    } catch (err) {
      const detail = err.details?.details?.[0]?.errorMessage?.join(", ");
      setFeedback({
        type: "error",
        text: detail ? `${err.message}: ${detail}` : err.message,
      });
      await fetchList(page);
    } finally {
      setBusyId(null);
    }
  };

  const handleVerify = async (invoiceId) => {
    setBusyId(invoiceId);
    setFeedback(null);
    try {
      const res = await verifyEirmsInvoice(invoiceId, businessId);
      setVerifyDialog({ open: true, data: res?.data });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const openReceiptDialog = async (inv) => {
    setBusyId(inv.invoiceId);
    try {
      const detail = await getEirmsInvoiceById(inv.invoiceId, businessId);
      const receipts = detail?.data?.receipts || [];
      const paidReceipts = receipts.filter((r) => r.status === "A");
      const paidSum = paidReceipts.reduce((s, r) => s + Number(r.collectedAmount || 0), 0);
      const remaining = Math.max(0, Number(inv.totalValue || 0) - paidSum);
      const startedPartial = paidReceipts.some((r) => r.paymentCoverage === "PARTIAL");

      setDialogErrors({});
      setReceiptDialog({
        open: true,
        invoice: inv,
        collectedAmount: String(remaining || inv.totalValue),
        paymentCoverage: startedPartial ? "PARTIAL" : "FULL",
        remainingAmount: startedPartial ? "0" : "",
        modeOfPayment: "CASH",
        reason: "Payment for goods purchased",
        collectorName: localStorage.getItem("ownersName") || "Cashier 1",
      });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitReceipt = async () => {
    const inv = receiptDialog.invoice;
    if (!inv) return;
    const check = validateWithYup(eirmsReceiptSchema, {
      collectedAmount: receiptDialog.collectedAmount === "" ? undefined : Number(receiptDialog.collectedAmount),
      paymentCoverage: receiptDialog.paymentCoverage,
      remainingAmount: receiptDialog.remainingAmount,
      modeOfPayment: receiptDialog.modeOfPayment,
      reason: receiptDialog.reason,
      collectorName: receiptDialog.collectorName,
    });
    if (!check.valid) {
      setDialogErrors(check.fieldErrors);
      return;
    }
    setDialogErrors({});
    setBusyId(inv.invoiceId);
    try {
      const payload = {
        businessId,
        collectedAmount: Number(receiptDialog.collectedAmount),
        paymentCoverage: receiptDialog.paymentCoverage,
        modeOfPayment: receiptDialog.modeOfPayment,
        reason: receiptDialog.reason.trim() || "Payment for goods purchased",
        collectorName: receiptDialog.collectorName.trim() || "Cashier 1",
      };
      if (receiptDialog.paymentCoverage === "PARTIAL" && receiptDialog.remainingAmount !== "") {
        payload.remainingAmount = Number(receiptDialog.remainingAmount);
      }

      const res = await issueEirmsReceipt(inv.invoiceId, payload);
      const rec = res?.data;
      setReceiptDialog((prev) => ({ ...prev, open: false }));
      if (rec?.status === "A") {
        setFeedback({
          type: "success",
          text: `Receipt ${rec.receiptNumber} issued on MOR (RRN: ${rec.rrn}).`,
        });
      } else {
        const msg =
          rec?.errorDetails?.details?.ruleErrorDto?.[0]?.errorMessage?.join(", ") ||
          rec?.errorDetails?.message ||
          "Receipt registration failed on MOR.";
        setFeedback({ type: "error", text: msg });
      }
      await fetchList(page);
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmCancel = async () => {
    const inv = cancelDialog.invoice;
    if (!inv) return;
    const check = validateWithYup(eirmsCancelSchema, {
      reasonCode: cancelDialog.reasonCode,
      remark: cancelDialog.remark,
    });
    if (!check.valid) {
      setDialogErrors(check.fieldErrors);
      return;
    }
    setDialogErrors({});
    setBusyId(inv.invoiceId);
    try {
      await cancelEirmsInvoice(inv.invoiceId, {
        businessId,
        reasonCode: cancelDialog.reasonCode,
        remark: cancelDialog.remark,
      });
      setCancelDialog({ open: false, invoice: null, reasonCode: "1", remark: "" });
      setFeedback({
        type: "success",
        text: `Invoice #${inv.documentNumber} cancelled on MOR.`,
      });
      await fetchList(page);
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / 15));

  return (
    <Box className={styles.widePageContainer}>
      <Box className={styles.headerRow}>
        <Box>
          <Typography variant="h5" className={styles.pageTitle}>
            MOR Fiscal Invoices
          </Typography>
          <Typography variant="body2" className={styles.pageSubtitle}>
            Track IRNs, print QR tax invoices, retry failed submissions, verify, issue receipts, and cancel.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" className={styles.secondaryBtn} startIcon={<RefreshIcon />} onClick={() => fetchList(page)}>
            Refresh
          </Button>
          <Button component={Link} to="/OpenBusiness/eirms/checkout" variant="contained" className={styles.primaryBtn}>
            New E-Invoice
          </Button>
        </Stack>
      </Box>

      {feedback && (
        <Alert severity={feedback.type} className={styles.alertBox} onClose={() => setFeedback(null)}>
          {feedback.text}
        </Alert>
      )}

      <Card className={styles.surfaceCard}>
        <CardContent className={styles.cardInner}>
          <Grid container spacing={1.5} alignItems="center">
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                size="small"
                label="Search Doc #, IRN, Buyer, TIN"
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              />
            </Grid>
            <Grid item xs={4} sm={2}>
              <TextField
                select
                fullWidth
                size="small"
                label="Status"
                value={filters.status}
                onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="A">Active (A)</MenuItem>
                <MenuItem value="ERROR">ERROR</MenuItem>
                <MenuItem value="PENDING">PENDING</MenuItem>
                <MenuItem value="CANCELLED">CANCELLED</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={4} sm={2}>
              <TextField
                select
                fullWidth
                size="small"
                label="Type"
                value={filters.invoiceType}
                onChange={(e) => setFilters((f) => ({ ...f, invoiceType: e.target.value }))}
              >
                <MenuItem value="">All</MenuItem>
                {["INV", "CRE", "DEB", "RTN", "INT", "FIN"].map((t) => (
                  <MenuItem key={t} value={t}>{t}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={4} sm={2}>
              <TextField
                select
                fullWidth
                size="small"
                label="Tx"
                value={filters.transactionType}
                onChange={(e) => setFilters((f) => ({ ...f, transactionType: e.target.value }))}
              >
                <MenuItem value="">All</MenuItem>
                {["B2C", "B2B", "B2G", "G2B", "G2C"].map((t) => (
                  <MenuItem key={t} value={t}>{t}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={2}>
              <Button
                fullWidth
                variant="contained"
                className={styles.primaryBtn}
                onClick={() => {
                  setPage(1);
                  fetchList(1);
                }}
              >
                Filter
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <Card className={styles.surfaceCard}>
        <Box className={styles.overflowTable}>
          {loading ? (
            <Box className={styles.loadingCenter}>
              <CircularProgress />
            </Box>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow className={styles.tableHeaderRow}>
                  <TableCell className={styles.tableHeaderCell}>Doc #</TableCell>
                  <TableCell className={styles.tableHeaderCell}>Type</TableCell>
                  <TableCell className={styles.tableHeaderCell}>Buyer</TableCell>
                  <TableCell className={styles.tableHeaderCell} align="right">Total</TableCell>
                  <TableCell className={styles.tableHeaderCell}>Status</TableCell>
                  <TableCell className={styles.tableHeaderCell}>IRN</TableCell>
                  <TableCell className={styles.tableHeaderCell} align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {invoices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center">
                      No EIRMS invoices found.
                    </TableCell>
                  </TableRow>
                ) : (
                  invoices.map((inv) => (
                    <TableRow key={inv.invoiceId} className={styles.tableRow}>
                      <TableCell>#{inv.documentNumber}</TableCell>
                      <TableCell>
                        {inv.invoiceType} / {inv.transactionType}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{inv.buyerLegalName}</Typography>
                        {inv.buyerTin && (
                          <Typography variant="caption" color="text.secondary">
                            TIN: {inv.buyerTin}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        {Number(inv.totalValue || 0).toFixed(2)} {inv.currency}
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          color={STATUS_COLOR[inv.status] || "default"}
                          label={inv.status}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption" className={styles.monoText}>
                          {inv.irn ? `${inv.irn.slice(0, 14)}...` : "—"}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                          <Tooltip title="View / Print QR">
                            <IconButton
                              size="small"
                              disabled={busyId === inv.invoiceId}
                              onClick={() => handleOpenDetail(inv.invoiceId)}
                            >
                              <VisibilityIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          {(inv.status === "ERROR" || inv.status === "PENDING") && (
                            <Tooltip title="Retry Registration on MOR">
                              <IconButton
                                size="small"
                                color="warning"
                                disabled={busyId === inv.invoiceId}
                                onClick={() => handleRetry(inv.invoiceId)}
                              >
                                <ReplayIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}

                          {inv.status === "A" && inv.irn && (
                            <>
                              <Tooltip title="Verify on MOR">
                                <IconButton
                                  size="small"
                                  color="primary"
                                  disabled={busyId === inv.invoiceId}
                                  onClick={() => handleVerify(inv.invoiceId)}
                                >
                                  <VerifiedIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Issue Sales Receipt">
                                <IconButton
                                  size="small"
                                  color="success"
                                  disabled={busyId === inv.invoiceId}
                                  onClick={() => openReceiptDialog(inv)}
                                >
                                  <ReceiptIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              {isOwner && (
                                <Tooltip title="Cancel on MOR">
                                  <IconButton
                                    size="small"
                                    color="error"
                                    disabled={busyId === inv.invoiceId}
                                    onClick={() => {
                                      setDialogErrors({});
                                      setCancelDialog({
                                        open: true,
                                        invoice: inv,
                                        reasonCode: "1",
                                        remark: "",
                                      });
                                    }}
                                  >
                                    <CancelIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              )}
                            </>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </Box>

        <Box className={styles.paginationBar}>
          <Typography variant="caption" color="text.secondary">
            Total: {total}
          </Typography>
          <Pagination count={totalPages} page={page} onChange={(_, p) => setPage(p)} size="small" />
        </Box>
      </Card>

      <EirmsPrintReceiptDialog
        open={detailModal.open}
        onClose={() => setDetailModal({ open: false, data: null })}
        invoice={detailModal.data?.invoice}
        items={detailModal.data?.items || []}
        receipts={detailModal.data?.receipts || []}
      />

      <Dialog open={verifyDialog.open} onClose={() => setVerifyDialog({ open: false, data: null })} maxWidth="sm" fullWidth>
        <DialogTitle>MOR Verification Result</DialogTitle>
        <DialogContent dividers>
          <pre className={styles.jsonPre}>
            {JSON.stringify(verifyDialog.data, null, 2)}
          </pre>
        </DialogContent>
        <DialogActions>
          <Button className={styles.secondaryBtn} onClick={() => setVerifyDialog({ open: false, data: null })}>Close</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={receiptDialog.open} onClose={() => setReceiptDialog((p) => ({ ...p, open: false }))} maxWidth="xs" fullWidth>
        <DialogTitle>Issue Sales Receipt (#{receiptDialog.invoice?.documentNumber})</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} className={styles.dialogBodyStack}>
            <TextField
              fullWidth
              size="small"
              type="number"
              label="Collected Amount"
              value={receiptDialog.collectedAmount}
              onChange={(e) => {
                setDialogErrors((d) => ({ ...d, collectedAmount: "" }));
                setReceiptDialog((p) => ({ ...p, collectedAmount: e.target.value }));
              }}
              error={Boolean(dialogErrors.collectedAmount)}
              helperText={dialogErrors.collectedAmount || ""}
            />
            <TextField
              select
              fullWidth
              size="small"
              label="Payment Coverage"
              value={receiptDialog.paymentCoverage}
              onChange={(e) => setReceiptDialog((p) => ({ ...p, paymentCoverage: e.target.value }))}
            >
              <MenuItem value="FULL">FULL</MenuItem>
              <MenuItem value="PARTIAL">PARTIAL</MenuItem>
            </TextField>
            {receiptDialog.paymentCoverage === "PARTIAL" && (
              <TextField
                fullWidth
                size="small"
                type="number"
                label="Remaining Amount After Payment"
                value={receiptDialog.remainingAmount}
                onChange={(e) => {
                  setDialogErrors((d) => ({ ...d, remainingAmount: "" }));
                  setReceiptDialog((p) => ({ ...p, remainingAmount: e.target.value }));
                }}
                error={Boolean(dialogErrors.remainingAmount)}
                helperText={dialogErrors.remainingAmount || ""}
              />
            )}
            <TextField
              select
              fullWidth
              size="small"
              label="Mode of Payment"
              value={receiptDialog.modeOfPayment}
              onChange={(e) => setReceiptDialog((p) => ({ ...p, modeOfPayment: e.target.value }))}
            >
              {["CASH", "CHEQUE", "BANK_TRANSFER", "MOBILE_MONEY", "OTHER"].map((m) => (
                <MenuItem key={m} value={m}>{m}</MenuItem>
              ))}
            </TextField>
            <TextField
              fullWidth
              size="small"
              label="Reason"
              value={receiptDialog.reason}
              onChange={(e) => setReceiptDialog((p) => ({ ...p, reason: e.target.value }))}
            />
            <TextField
              fullWidth
              size="small"
              label="Collector Name"
              value={receiptDialog.collectorName}
              onChange={(e) => setReceiptDialog((p) => ({ ...p, collectorName: e.target.value }))}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button className={styles.secondaryBtn} onClick={() => setReceiptDialog((p) => ({ ...p, open: false }))}>Cancel</Button>
          <Button variant="contained" className={styles.primaryBtn} onClick={handleSubmitReceipt} disabled={busyId !== null}>
            Submit Receipt
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={cancelDialog.open} onClose={() => setCancelDialog((p) => ({ ...p, open: false }))} maxWidth="xs" fullWidth>
        <DialogTitle>Cancel MOR Invoice #{cancelDialog.invoice?.documentNumber}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} className={styles.dialogBodyStack}>
            <TextField
              fullWidth
              size="small"
              label="Reason Code"
              value={cancelDialog.reasonCode}
              onChange={(e) => {
                setDialogErrors((d) => ({ ...d, reasonCode: "" }));
                setCancelDialog((p) => ({ ...p, reasonCode: e.target.value }));
              }}
              error={Boolean(dialogErrors.reasonCode)}
              helperText={dialogErrors.reasonCode || ""}
            />
            <TextField
              fullWidth
              size="small"
              multiline
              rows={2}
              label="Remark"
              value={cancelDialog.remark}
              onChange={(e) => {
                setDialogErrors((d) => ({ ...d, remark: "" }));
                setCancelDialog((p) => ({ ...p, remark: e.target.value }));
              }}
              error={Boolean(dialogErrors.remark)}
              helperText={dialogErrors.remark || ""}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button className={styles.secondaryBtn} onClick={() => setCancelDialog((p) => ({ ...p, open: false }))}>Close</Button>
          <Button color="error" variant="contained" className={styles.dangerBtn} onClick={handleConfirmCancel} disabled={busyId !== null}>
            Confirm Cancel
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default EirmsInvoices;
