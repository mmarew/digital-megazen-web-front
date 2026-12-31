import React from "react";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import PrintIcon from "@mui/icons-material/Print";
import CloseIcon from "@mui/icons-material/Close";
import styles from "../../CSS/Eirms.module.css";

const STATUS_COLOR = {
  A: "success",
  PENDING: "warning",
  ERROR: "error",
  CANCELLED: "default",
};

const formatQrSrc = (val) => {
  if (!val) return null;
  return val.startsWith("data:") ? val : `data:image/png;base64,${val}`;
};

const parseJson = (val) => {
  if (!val) return null;
  try {
    return typeof val === "string" ? JSON.parse(val) : val;
  } catch {
    return null;
  }
};

function EirmsPrintReceiptDialog({ open, onClose, invoice, items = [], receipts = [] }) {
  if (!invoice) return null;

  const reqPayload = parseJson(invoice.requestPayload);
  const seller = reqPayload?.SellerDetails || {};
  const buyer = reqPayload?.BuyerDetails || {};
  const reqItems = reqPayload?.ItemList || [];
  const activeReceipts = receipts.filter((r) => r.status === "A");
  const latestReceipt = activeReceipts[0] || receipts[0] || null;
  const invQrSrc = formatQrSrc(invoice.signedQR);
  const recQrSrc = formatQrSrc(latestReceipt?.qr);

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle className={styles.dialogTitleBar}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Typography variant="h6" fontWeight={700}>
            Fiscal Tax Invoice #{invoice.documentNumber}
          </Typography>
          <Chip
            size="small"
            color={STATUS_COLOR[invoice.status] || "default"}
            label={invoice.status}
          />
        </Stack>
        <Typography variant="caption" color="text.secondary">
          {invoice.invoiceType} · {invoice.transactionType}
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        <Box id="eirms-print-area" className={styles.printArea}>
          <Grid container spacing={2} className={styles.printHeaderGrid}>
            <Grid item xs={12} sm={6}>
              <Typography variant="subtitle2" fontWeight={700}>
                Seller
              </Typography>
              <Typography variant="body2">{seller.LegalName || "—"}</Typography>
              <Typography variant="body2" color="text.secondary">
                TIN: {seller.Tin || "—"} {seller.VatNumber ? `· VAT: ${seller.VatNumber}` : ""}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Phone: {seller.Phone || "—"} {seller.Email ? `· ${seller.Email}` : ""}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Region {seller.Region || "—"}, City {seller.City || "—"}, Wereda {seller.Wereda || "—"}
              </Typography>
            </Grid>

            <Grid item xs={12} sm={6}>
              <Typography variant="subtitle2" fontWeight={700}>
                Buyer
              </Typography>
              <Typography variant="body2">
                {invoice.buyerLegalName || buyer.LegalName || "Walk-in Customer"}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                TIN: {invoice.buyerTin || buyer.Tin || "N/A"}
                {invoice.buyerVatNumber ? ` · VAT: ${invoice.buyerVatNumber}` : ""}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Phone: {buyer.Phone || "—"}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Date: {reqPayload?.DocumentDetails?.Date || invoice.createdAt}
              </Typography>
            </Grid>
          </Grid>

          <Divider className={styles.sectionDivider} />

          <Table size="small">
            <TableHead>
              <TableRow className={styles.tableHeaderRow}>
                <TableCell className={styles.tableHeaderCell}>#</TableCell>
                <TableCell className={styles.tableHeaderCell}>Item</TableCell>
                <TableCell className={styles.tableHeaderCell} align="right">Qty</TableCell>
                <TableCell className={styles.tableHeaderCell} align="right">Unit Price</TableCell>
                <TableCell className={styles.tableHeaderCell} align="right">Discount</TableCell>
                <TableCell className={styles.tableHeaderCell} align="right">Tax</TableCell>
                <TableCell className={styles.tableHeaderCell} align="right">Line Total</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(reqItems.length > 0 ? reqItems : items).map((line, idx) => {
                const isReq = Boolean(line.ProductDescription || line.TotalLineAmount !== undefined);
                const qty = isReq
                  ? line.Quantity
                  : Number(line.cashQty || 0) + Number(line.creditQty || 0);
                const name = isReq ? line.ProductDescription : line.productName;
                const unitPrice = isReq ? line.UnitPrice : line.unitPrice;
                const discount = isReq ? line.Discount : line.discount;
                const taxAmt = isReq ? line.TaxAmount : line.taxAmount;
                const total = isReq
                  ? line.TotalLineAmount
                  : Number(qty) * Number(unitPrice || 0) - Number(discount || 0) + Number(taxAmt || 0);
                const taxes = isReq
                  ? line.Taxes || []
                  : parseJson(line.taxBreakdown) || [];

                return (
                  <TableRow key={idx}>
                    <TableCell>{idx + 1}</TableCell>
                    <TableCell>
                      <Typography variant="body2">{name}</Typography>
                      {Array.isArray(taxes) && taxes.length > 0 && (
                        <Typography variant="caption" color="text.secondary">
                          {taxes.map((t) => `${t.TaxCode}: ${t.Amount}`).join(", ")}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right">{qty}</TableCell>
                    <TableCell align="right">{Number(unitPrice || 0).toFixed(2)}</TableCell>
                    <TableCell align="right">{Number(discount || 0).toFixed(2)}</TableCell>
                    <TableCell align="right">{Number(taxAmt || 0).toFixed(2)}</TableCell>
                    <TableCell align="right">{Number(total || 0).toFixed(2)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          <Box className={styles.summaryRow}>
            <Stack spacing={0.5} className={styles.summaryBox}>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2">Pre-Tax Subtotal:</Typography>
                <Typography variant="body2">
                  {Number(invoice.preTaxTotal || 0).toFixed(2)} {invoice.currency}
                </Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2">Discount:</Typography>
                <Typography variant="body2">
                  {Number(invoice.discountTotal || 0).toFixed(2)} {invoice.currency}
                </Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2">Total Tax:</Typography>
                <Typography variant="body2">
                  {Number(invoice.taxTotal || 0).toFixed(2)} {invoice.currency}
                </Typography>
              </Stack>
              <Divider />
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="subtitle1" fontWeight={700}>
                  Grand Total:
                </Typography>
                <Typography variant="subtitle1" fontWeight={700}>
                  {Number(invoice.totalValue || 0).toFixed(2)} {invoice.currency}
                </Typography>
              </Stack>
            </Stack>
          </Box>

          <Divider className={styles.sectionDivider} />

          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={7}>
              <Typography variant="caption" color="text.secondary" display="block">
                <strong>IRN:</strong> {invoice.irn || "Not registered"}
              </Typography>
              {invoice.previousIrn && (
                <Typography variant="caption" color="text.secondary" display="block">
                  <strong>Previous IRN:</strong> {invoice.previousIrn}
                </Typography>
              )}
              {invoice.ackDate && (
                <Typography variant="caption" color="text.secondary" display="block">
                  <strong>Ack Date:</strong> {invoice.ackDate}
                </Typography>
              )}
              {receipts.length > 0 && (
                <Box className={styles.receiptSection}>
                  <Typography variant="caption" fontWeight={700} display="block">
                    MOR Sales Receipts ({receipts.length}):
                  </Typography>
                  {receipts.map((r) => (
                    <Typography key={r.receiptId} variant="caption" display="block" color="text.secondary">
                      {r.receiptNumber} · {r.paymentCoverage} · {Number(r.collectedAmount).toFixed(2)}{" "}
                      ({r.status}) {r.rrn ? `· RRN: ${r.rrn}` : ""}
                    </Typography>
                  ))}
                </Box>
              )}
            </Grid>

            <Grid item xs={12} sm={5}>
              <Box className={styles.qrContainer}>
                {invQrSrc && (
                  <Box className={styles.qrItem}>
                    <img src={invQrSrc} alt="MOR Invoice QR" className={styles.qrImage} />
                    <Typography variant="caption" className={styles.qrLabel}>
                      Invoice QR
                    </Typography>
                  </Box>
                )}
                {recQrSrc && (
                  <Box className={styles.qrItem}>
                    <img src={recQrSrc} alt="MOR Receipt QR" className={styles.qrImage} />
                    <Typography variant="caption" className={styles.qrLabel}>
                      Receipt QR
                    </Typography>
                  </Box>
                )}
              </Box>
            </Grid>
          </Grid>
        </Box>
      </DialogContent>

      <DialogActions>
        <Button className={styles.secondaryBtn} onClick={onClose} startIcon={<CloseIcon />}>
          Close
        </Button>
        <Button variant="contained" className={styles.primaryBtn} onClick={handlePrint} startIcon={<PrintIcon />}>
          Print
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default EirmsPrintReceiptDialog;
