import {
  Box,
  Button,
  Chip,
  Grid,
  IconButton,
  LinearProgress,
  MenuItem,
  Select,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Typography,
} from "@mui/material";
import api from "../../../api/client.js";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import React, { useEffect, useState } from "react";
import currentDates, { DateFormatter } from "../../Body/Date/currentDate";
import CurrencyFormatter, { ButtonProcessing } from "../../Utilities/Utility";
import { ConsumeableContext } from "../../Body/UserContext/UserContext";
import { Checkbox, Paper } from "@mui/material";
import ExportToExcel from "../../PDF_EXCEL/PDF_EXCEL";

import { ExpandMore, ExpandLess, MoreVert } from "@mui/icons-material";
import SuccessOrError from "../../Body/Others/SuccessOrError";
import ModalTodeleteEachTransaction from "./ModalTodeleteEachTransaction";
import ModalToEditEachTransaction from "./ModalToEditEachTransaction";
import HRTAG from "../../Utilities/HRTAG";
import renderFilePreview from "../../Utilities/filesViewer/fileViewer";
import ActionsToEachItems from "./ActionsToEachBuySales";
import tableNavCSS from "../../../CSS/Tablenav.module.css";
import TablesExpandOrLess from "../../Utilities/TablesExpandOrLess";

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

// The backend now sends these fields. Keep a local fallback so this screen
// still renders correctly if an older backend response is received.
const classifyTransactionRow = (row) => {
  const purchaseQty = toNumber(row.purchaseQty);
  const salesQty = toNumber(row.salesQty) + toNumber(row.creditsalesQty);
  const salesType = String(row.salesTypeValues || "").toLowerCase();
  const purchasePaymentType = String(
    row.purchasePaymentType || "",
  ).toLowerCase();

  let transactionType = row.transactionType;
  if (!transactionType || transactionType === "unknown") {
    if (purchaseQty > 0 && salesQty > 0) transactionType = "both";
    else if (purchaseQty > 0) transactionType = "purchase";
    else if (salesQty > 0) transactionType = "sales";
    else transactionType = "unknown";
  }

  let paymentType = row.paymentType;
  if (!paymentType) {
    const creditSale =
      toNumber(row.creditsalesQty) > 0 ||
      ["on credit", "credit", "credit paied", "credit paid"].includes(
        salesType.trim(),
      );
    const debtPurchase =
      ["on debt", "debt", "on credit", "credit"].includes(
        purchasePaymentType.trim(),
      ) ||
      (row.debtDueDate &&
        String(row.debtDueDate).slice(0, 10) !== "1900-01-01");
    paymentType =
      transactionType === "purchase"
        ? debtPurchase
          ? "debt"
          : "cash"
        : transactionType === "sales"
          ? creditSale
            ? "credit"
            : "cash"
          : creditSale || debtPurchase
            ? "credit"
            : "cash";
  }

  const amount =
    transactionType === "purchase"
      ? purchaseQty * toNumber(row.unitCost)
      : salesQty * toNumber(row.unitPrice);

  return { ...row, transactionType, paymentType, amount };
};

function GetEachTransaction(props) {
  const { initialTab = "all" } = props || {};
  let { singleSalesInputValues } = ConsumeableContext();
  let employeeRole = JSON.parse(localStorage.getItem("employeeRole"));
  let { ProductId, searchInput, currentDay, fromDate, toDate, searchTarget } =
    singleSalesInputValues;
  // return;
  let token = localStorage.getItem("storeToken");
  let openedBusiness = localStorage.getItem("openedBusiness");
  // use state starts here
  const [ErrorsOrSuccess, setErrorsOrSuccess] = useState("");
  const [EditSingleItem, setEditSingleItem] = useState({
    open: false,
    Items: {},
  });
  const [ShowDeleteConfirmationModal, setShowDeleteConfirmationModal] =
    useState({
      open: false,
      Items: {},
    });
  let businessId = localStorage.getItem("businessId");
  let businessName = localStorage.getItem("businessName");
  let serverAddress = localStorage.getItem("targetUrl");
  const { Processing, setProcessing } = ConsumeableContext();

  let Today = currentDates();
  const [DailyTransaction, setDailyTransaction] = useState([]);
  const [mergedDataArray, setmergedDataArray] = useState([]);
  const [transactionTab, setTransactionTab] = useState(
    ["sales", "purchase", "all"].includes(initialTab) ? initialTab : "all",
  );
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalRows, setTotalRows] = useState(0);
  const [summary, setSummary] = useState({
    salesAmount: 0,
    purchaseAmount: 0,
  });
  const PAGE_SIZE = 10;

  const showSalesColumns = transactionTab !== "purchase";
  const showPurchaseColumns = transactionTab !== "sales";
  const tableTitle =
    transactionTab === "sales"
      ? "Sales Transaction Table"
      : transactionTab === "purchase"
        ? "Purchase Transaction Table"
        : "All Transactions - Audit View";

  useEffect(() => {
    if (["sales", "purchase", "all"].includes(initialTab)) {
      setTransactionTab(initialTab);
      setPage(1);
    }
  }, [initialTab]);

  // Each API returns its own table shape. Map to the display shape used by
  // the table below: Sales -> cashQty/creditQty, Purchase -> purchaseQty/unitCost,
  // Ledger -> both sides in one row.
  const mapRowToDisplay = (row) => {
    const isPurchase =
      row.transactionType === "purchase" ||
      row.sourceType === "purchase" ||
      row.purchaseId !== undefined;
    const purchaseQty = Number(row.purchaseQty || 0);
    const cashQty = Number(row.cashQty ?? row.salesQty ?? 0);
    const creditQty = Number(row.creditQty ?? row.creditsalesQty ?? 0);
    const unitCost = Number(row.unitCost || 0);
    const unitPrice = Number(row.unitPrice || 0);
    return {
      ...row,
      sourceType: isPurchase ? "purchase" : "sales",
      dailySalesId: Number(row.saleId ?? row.purchaseId ?? row.transactionId),
      purchaseQty: isPurchase ? purchaseQty : 0,
      salesQty: isPurchase ? 0 : cashQty,
      creditsalesQty: isPurchase ? 0 : creditQty,
      unitCost: isPurchase ? unitCost : 0,
      unitPrice: isPurchase ? 0 : unitPrice,
      purchasePaymentType: row.purchasePaymentType || "",
      debtDueDate: row.debtDueDate || null,
      salesTypeValues: row.salesTypeValues || "",
      creditPaymentDate: row.creditPaymentDate || null,
      paymentType:
        row.paymentType ||
        (isPurchase ? "cash" : creditQty > 0 ? "credit" : "cash"),
      transactionType: isPurchase ? "purchase" : "sales",
    };
  };

  /** Load rows from /Sales, /Purchase, or /Ledger (All tab). */
  let getDailyTransaction = async (targetproductId) => {
    try {
      const useDateRange = Boolean(
        searchTarget &&
        !["recent", "getLast10records", "getLastRecord"].includes(searchTarget),
      );
      const numericProductId =
        Number(targetproductId) > 0
          ? targetproductId
          : Number(singleSalesInputValues?.ProductId) > 0
            ? singleSalesInputValues.ProductId
            : undefined;

      let endpoint = "Ledger";
      const params = {
        businessId,
        page,
        limit: PAGE_SIZE,
      };
      if (useDateRange) {
        if (fromDate) params.fromDate = fromDate;
        if (toDate) params.toDate = toDate;
      }
      if (numericProductId) params.productId = numericProductId;
      if (searchInput) params.search = searchInput;

      if (transactionTab === "sales") {
        endpoint = "Sales";
        params.paymentType =
          paymentFilter === "credit" || paymentFilter === "cash"
            ? paymentFilter
            : "all";
      } else if (transactionTab === "purchase") {
        endpoint = "Purchase";
        params.paymentType =
          paymentFilter === "debt" || paymentFilter === "cash"
            ? paymentFilter
            : "all";
      } else {
        endpoint = "Ledger";
        params.transactionType = "all";
        params.paymentType = paymentFilter;
      }

      setProcessing(true);
      setErrorsOrSuccess();
      setTransactionData((prev) => ({ TotalSales: 0, TotalPurchase: 0 }));
      const responce = await api.get(endpoint, { params });
      setProcessing(false);

      if (responce.data.Message === "Error") {
        setErrorsOrSuccess(responce.data.Error || "Unable to load data");
        setDailyTransaction([]);
        setmergedDataArray([]);
        setTotalRows(0);
        return;
      }
      const rows = Array.isArray(responce.data.data) ? responce.data.data : [];
      const data = rows.map(mapRowToDisplay);
      const apiSummary = responce.data.summary || {};
      setSummary((prev) => ({
        salesAmount:
          endpoint === "Purchase"
            ? 0
            : Number(apiSummary.salesAmount ?? apiSummary.totalAmount ?? 0),
        purchaseAmount:
          endpoint === "Sales"
            ? 0
            : Number(apiSummary.purchaseAmount ?? apiSummary.totalAmount ?? 0),
      }));
      setTotalRows(Number(responce.data.total || 0));
      setDailyTransaction(data);
      setmergedDataArray(data);
      if (data.length === 0) {
        setErrorsOrSuccess("There is no registered data on this date.");
      }
    } catch (error) {
      setProcessing(false);
      setErrorsOrSuccess(error.message);
    }
  };

  useEffect(() => {
    setDailyTransaction([]);
    getDailyTransaction(ProductId);
  }, [ProductId, transactionTab, paymentFilter, page]);
  const [viewInTable, setViewInTable] = useState(true);
  // window.addEventListener("resize", () => {
  //   setdeviceSize(window.innerWidth);
  // });
  let {
    TransactionData,
    setTransactionData,
    netCahFlowValue,
    setNetCahFlowValue,
  } = ConsumeableContext();
  useEffect(() => {
    let salesMoney = 0,
      purchaseMoney = 0;
    DailyTransaction.map((items) => {
      let revenue =
        (Number(items.salesQty) + Number(items.creditsalesQty)) *
        Number(items.unitPrice);

      salesMoney = salesMoney + revenue;
      purchaseMoney += Number(items.purchaseQty) * Number(items.unitCost);
      // setTransactionData((prev) => {
      //   return {
      //     ...prev,
      //     TotalSales:
      //       Number(prev.TotalSales) +
      //       Number(items.salesQty + items.creditsalesQty) *
      //         Number(items.unitPrice),
      //     TotalPurchase:
      //       Number(prev.TotalPurchase) +
      //       Number(items.purchaseQty) * Number(items.unitCost),
      //   };
      // });
      setTransactionData(() => ({}));
    });
    setNetCahFlowValue((prev) => ({
      ...prev,
      totalSalesRevenue: salesMoney,
      totalCost: purchaseMoney,
    }));
  }, [DailyTransaction]);
  const [viewEachTransactions, setviewEachTransactions] = useState(true);

  const [viewableData, setviewableData] = useState([]);
  useEffect(() => {
    setviewableData(viewEachTransactions ? DailyTransaction : mergedDataArray);
  }, [viewEachTransactions, DailyTransaction, mergedDataArray]);
  const [ExpandView, setExpandView] = useState(false);
  const totalPages = Math.max(1, Math.ceil(totalRows / PAGE_SIZE));
  const handleTabChange = (event, newValue) => {
    setTransactionTab(newValue);
    setPage(1);
  };

  const typeChip = (row) => {
    const type = row.transactionType || "unknown";
    return (
      <Chip
        size="small"
        color={
          type === "sales"
            ? "success"
            : type === "purchase"
              ? "primary"
              : "default"
        }
        variant={type === "both" || type === "unknown" ? "outlined" : "filled"}
        label={type.toUpperCase()}
      />
    );
  };

  return (
    <div>
      <TablesExpandOrLess
        data={{
          minimizeTable: ExpandView,
          setminimizeTable: setExpandView,
          Title: tableTitle,
        }}
      />

      {!ExpandView && (
        <div>
          <Tabs
            value={transactionTab}
            onChange={handleTabChange}
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab value="sales" label="Sales" />
            <Tab value="purchase" label="Purchases" />
            <Tab value="all" label="All (audit)" />
          </Tabs>
          <Box sx={{ mt: 1, display: "flex", alignItems: "center", gap: 1 }}>
            <Typography variant="body2">Payment:</Typography>
            <Select
              size="small"
              value={paymentFilter}
              onChange={(event) => {
                setPaymentFilter(event.target.value);
                setPage(1);
              }}
            >
              <MenuItem value="all">All</MenuItem>
              <MenuItem value="cash">Cash</MenuItem>
              <MenuItem value="credit">Credit</MenuItem>
              <MenuItem value="debt">Debt</MenuItem>
            </Select>
            <Typography variant="body2" sx={{ ml: "auto", color: "text.secondary" }}>
              {searchTarget &&
              !["recent", "getLast10records", "getLastRecord"].includes(
                searchTarget
              )
                ? `${fromDate || "..."} to ${toDate || "..."}`
                : "All dates"}
              {" • "}
              {transactionTab === "all"
                ? "Sales and Purchases"
                : transactionTab === "sales"
                  ? "Sales"
                  : "Purchases"}
            </Typography>
          </Box>
          {ErrorsOrSuccess && (
            <SuccessOrError
              request={ErrorsOrSuccess}
              setErrorsOrSuccess={setErrorsOrSuccess}
            />
          )}
          {Processing ? (
            <LinearProgress />
          ) : DailyTransaction.length > 0 ? (
            <div>
              <br />
              {showSalesColumns &&
                (openedBusiness == "myBusiness" ||
                  employeeRole?.includes("Sales")) && (
                  <div>
                    <strong>Sales amount (all filtered rows):</strong>{" "}
                    {CurrencyFormatter(summary.salesAmount)}
                  </div>
                )}

              {showPurchaseColumns &&
                (openedBusiness == "myBusiness" ||
                  employeeRole?.includes("Purchasing")) && (
                  <div>
                    <strong>Purchase cost (all filtered rows):</strong>{" "}
                    {CurrencyFormatter(summary.purchaseAmount)}
                  </div>
                )}

              <div>
                <Checkbox
                  checked={viewInTable}
                  onChange={() => {
                    setViewInTable(!viewInTable);
                  }}
                />{" "}
                View in table
                <Checkbox
                  onChange={() =>
                    setviewEachTransactions(!viewEachTransactions)
                  }
                  checked={viewEachTransactions}
                />{" "}
                View Each Transaction
                {!viewInTable ? (
                  <Grid container spacing={2}>
                    {viewableData?.map((items, index) => {
                      return (
                        <Grid
                          item
                          xs={12}
                          sm={6}
                          md={3}
                          key={"minimum_" + index}
                        >
                          <Paper
                            sx={{
                              padding: "40px 8%",
                              // maxWidth: "280px",
                            }}
                          >
                            {/* <div>
                                <strong className="MuiTableCell-root">
                                  Product Name:{" "}
                                </strong>
                                {items.itemDetailInfo
                                  ? JSON.parse(items.itemDetailInfo).productName
                                  : ""}
                              </div> */}
                            <div>
                              <strong>Registration Date: </strong>
                              {DateFormatter(items.registeredTimeDaily)}
                            </div>
                            <div>
                              <strong>Registered By:- </strong>
                              {items.employeeName}
                            </div>
                            <div>
                              <strong>Payment: </strong>
                              {transactionTab === "all" &&
                                typeChip(items)}
                              <Chip
                                size="small"
                                variant="outlined"
                                sx={{ ml: transactionTab === "all" ? 1 : 0 }}
                                label={items.paymentType}
                              />
                            </div>
                            {showPurchaseColumns &&
                              (openedBusiness == "myBusiness" ||
                                employeeRole?.includes("Purchasing")) && (
                                <>
                                  <div>
                                    <strong>Purchase QTY: </strong>
                                    {items.purchaseQty}
                                  </div>
                                  <div>
                                    <strong>Purchase Payment Type:- </strong>
                                    {items.purchaseQty > 0 ? (
                                      <>
                                        <span>
                                          {items.purchasePaymentType}{" "}
                                        </span>
                                        <span>
                                          On Date{" "}
                                          {DateFormatter(items.debtDueDate)}
                                        </span>
                                      </>
                                    ) : (
                                      "No Purchase"
                                    )}
                                  </div>

                                  {/* //////////////// */}
                                  <div>
                                    <strong>Unit Cost:- </strong>
                                    <span>
                                      {CurrencyFormatter(items.unitCost)}
                                    </span>
                                  </div>

                                  <div>
                                    <strong>Total Cost:- </strong>
                                    <span>
                                      {CurrencyFormatter(
                                        items.purchaseQty * items.unitCost,
                                      )}
                                    </span>
                                  </div>
                                </>
                              )}
                            {showSalesColumns &&
                              (openedBusiness == "myBusiness" ||
                                employeeRole?.includes("Sales")) && (
                                <>
                                  <div>
                                    <strong>Sales QTY: </strong>
                                    {Number(items.salesQty || 0) +
                                      Number(items.creditsalesQty || 0)}
                                  </div>
                                </>
                              )}
                            <div
                              style={{
                                color: "white",
                                backgroundColor:
                                  Number(items.inventoryItem) < 0
                                    ? "#c62828"
                                    : "green",
                              }}
                            >
                              <strong>Inventory: </strong>
                              {items.inventoryItem}
                            </div>
                            {showSalesColumns &&
                              (openedBusiness == "myBusiness" ||
                                employeeRole?.includes("Sales")) && (
                                <>
                                  <div>
                                    <strong>Unit Price: </strong>
                                    {CurrencyFormatter(items.unitPrice)}
                                  </div>
                                  <div>
                                    <strong>Total Price: </strong>
                                    {CurrencyFormatter(
                                      items.unitPrice *
                                        (Number(items.creditsalesQty) +
                                          Number(items.salesQty)),
                                    )}
                                  </div>
                                </>
                              )}
                            {showSalesColumns && (
                              <>
                                <div>
                                  <strong>Payment Date: </strong>
                                  {DateFormatter(items.creditPaymentDate)}
                                </div>
                                <div>
                                  <strong>Sales Type : </strong>
                                  {items.salesTypeValues}
                                </div>
                              </>
                            )}
                            {/* {(creditPaymentDate, creditsalesQty,)} */}
                            <div>
                              <strong>Broken QTY: </strong>
                              {items.brokenQty}
                            </div>
                            <div>
                              <strong>Description: </strong> {items.Description}
                            </div>
                            <div>
                              <strong>files: </strong>{" "}
                              {items.attachedFilesName ? (
                                <a
                                  href={
                                    serverAddress +
                                    "uploads/" +
                                    items.attachedFilesName
                                  }
                                  // download={true}
                                >
                                  {" "}
                                  {renderFilePreview(items?.attachedFilesName)}
                                </a>
                              ) : (
                                "No file attached"
                              )}
                            </div>
                            <div>
                              <strong>Actions: </strong>
                              {openedBusiness !== "employersBusiness"
                                ? viewEachTransactions && (
                                    <>
                                      <IconButton
                                        onClick={() => {
                                          setShowDeleteConfirmationModal({
                                            open: true,
                                            Items: items,
                                          });
                                        }}
                                        aria-label="delete"
                                      >
                                        <DeleteIcon color="error" />
                                      </IconButton>
                                      <IconButton
                                        onClick={() => {
                                          setEditSingleItem((previousState) => {
                                            return {
                                              ...previousState,
                                              open: true,
                                              Items: items,
                                            };
                                          });
                                        }}
                                      >
                                        <EditIcon color="info" />
                                      </IconButton>
                                    </>
                                  )
                                : ""}
                            </div>
                          </Paper>
                        </Grid>
                      );
                    })}
                  </Grid>
                ) : (
                  <TableContainer>
                    <Table>
                      <TableHead className="tableHeader">
                        <TableRow>
                          <TableCell>NO</TableCell>
                          <TableCell className="thTitle">
                            Product Name
                          </TableCell>
                          <TableCell className="thTitle">
                            Transaction Date
                          </TableCell>
                          <TableCell className="thTitle">
                            Registered by
                          </TableCell>
                          {showPurchaseColumns &&
                            (openedBusiness == "myBusiness" ||
                              employeeRole?.includes("Purchasing")) && (
                              <>
                                <TableCell className="thTitle">
                                  Purchase Qty{" "}
                                </TableCell>
                                <TableCell>Purchase Payment Type</TableCell>
                                <TableCell>Debt payment Date</TableCell>
                                <TableCell className="thTitle">
                                  Unit Cost{" "}
                                </TableCell>

                                <TableCell className="thTitle">
                                  Total Cost{" "}
                                </TableCell>
                              </>
                            )}
                          {showSalesColumns &&
                            (openedBusiness == "myBusiness" ||
                              employeeRole?.includes("Sales")) && (
                              <>
                                <TableCell className="thTitle">
                                  Sales Qty
                                </TableCell>
                                <TableCell className="thTitle">
                                  {" "}
                                  Sales Type
                                </TableCell>
                                <TableCell className="thTitle">
                                  unit Price
                                </TableCell>
                                <TableCell className="thTitle">
                                  Sales amount
                                </TableCell>

                                <TableCell className="thTitle">
                                  Credit Payment Date
                                </TableCell>
                              </>
                            )}
                          <TableCell className="thTitle"> Inventory</TableCell>
                          <TableCell className="thTitle">Broken Qty</TableCell>
                          <TableCell className="thTitle">Description</TableCell>
                          <TableCell>files</TableCell>
                          {viewEachTransactions &&
                            openedBusiness !== "employersBusiness" && (
                              <TableCell className="thTitle">
                                {" "}
                                Actions{" "}
                              </TableCell>
                            )}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {viewableData?.map((items, index) => {
                          return (
                            <TableRow key={"detailes_" + index}>
                              <TableCell>{index + 1}</TableCell>
                              <TableCell>
                                {transactionTab === "all" && (
                                  <Box sx={{ mb: 0.5 }}>
                                    {typeChip(items)}
                                  </Box>
                                )}
                                {items.productName ||
                                  (items.itemDetailInfo
                                    ? JSON.parse(items.itemDetailInfo).productName
                                    : "")}
                              </TableCell>
                              <TableCell>
                                {DateFormatter(items.registeredTimeDaily)}
                              </TableCell>
                              <TableCell>{items.employeeName}</TableCell>
                              {showPurchaseColumns &&
                                (openedBusiness == "myBusiness" ||
                                  employeeRole?.includes("Purchasing")) && (
                                  <>
                                    <TableCell>{items.purchaseQty}</TableCell>
                                    <TableCell>
                                      {items.purchasePaymentType}
                                    </TableCell>
                                    <TableCell>
                                      {DateFormatter(items.debtDueDate)}
                                    </TableCell>
                                    <TableCell>
                                      {CurrencyFormatter(items.unitCost)}
                                    </TableCell>
                                    <TableCell>
                                      {CurrencyFormatter(
                                        items.purchaseQty * items.unitCost,
                                      )}
                                    </TableCell>{" "}
                                  </>
                                )}
                              {showSalesColumns &&
                                (openedBusiness == "myBusiness" ||
                                  employeeRole?.includes("Sales")) && (
                                  <>
                                    <TableCell>
                                      {Number(items.salesQty || 0) +
                                        Number(items.creditsalesQty || 0)}
                                    </TableCell>
                                    <TableCell>
                                      {Number(items.creditsalesQty) > 0 ||
                                      Number(items.salesQty) > 0
                                        ? items.salesTypeValues
                                        : "No sales"}
                                    </TableCell>
                                    <TableCell>
                                      {CurrencyFormatter(items.unitPrice)}
                                    </TableCell>
                                    <TableCell>
                                      {CurrencyFormatter(
                                        (items.salesQty +
                                          items.creditsalesQty) *
                                          items.unitPrice,
                                      )}
                                    </TableCell>

                                    <TableCell>
                                      {DateFormatter(items.creditPaymentDate)}
                                    </TableCell>
                                  </>
                                )}{" "}
                              <TableCell
                                sx={{
                                  color:
                                    Number(items.inventoryItem) < 0
                                      ? "error.main"
                                      : "inherit",
                                  fontWeight:
                                    Number(items.inventoryItem) < 0 ? 700 : 400,
                                }}
                              >
                                {items.inventoryItem}
                              </TableCell>
                              {/* {(creditPaymentDate, creditsalesQty,)} */}
                              <TableCell> {items.brokenQty} </TableCell>
                              <TableCell> {items.Description}</TableCell>
                              <TableCell>
                                {items?.attachedFilesName ? (
                                  <a
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                      textDecoration: "none",
                                      height: "50px",
                                      width: "50px",
                                    }}
                                    href={
                                      serverAddress +
                                      "uploads/" +
                                      items?.attachedFilesName
                                    }
                                    download
                                  >
                                    {renderFilePreview(
                                      items?.attachedFilesName,
                                    )}
                                  </a>
                                ) : (
                                  "No files attached"
                                )}
                              </TableCell>
                              <TableCell>
                                {openedBusiness !== "employersBusiness"
                                  ? viewEachTransactions && (
                                      <>
                                        <ActionsToEachItems
                                          data={{
                                            items,
                                            setShowDeleteConfirmationModal,
                                            setEditSingleItem,
                                            EditSingleItem,
                                            ShowDeleteConfirmationModal,
                                          }}
                                        />
                                        {/* <MoreVert /> */}
                                      </>
                                    )
                                  : ""}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                        <TableRow>
                          <TableCell colSpan={6}></TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
                <Box sx={{ display: "flex", justifyContent: "center" }}>
                  {!Processing ? (
                    <div style={{ width: "600px", margin: "auto" }}>
                      <ExportToExcel
                        data={DailyTransaction}
                        target="dailySales"
                      />
                    </div>
                  ) : (
                    <>
                      <ButtonProcessing />
                      <LinearProgress />
                    </>
                  )}
                </Box>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: 2,
                    my: 1,
                  }}
                >
                  <Button
                    size="small"
                    disabled={page <= 1 || Processing}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    Previous
                  </Button>
                  <Typography variant="body2">
                    Page {page} of {totalPages} ({totalRows} transactions)
                  </Typography>
                  <Button
                    size="small"
                    disabled={page >= totalPages || Processing}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                  </Button>
                </Box>
              </div>

              {/*ModalToEditEachTransaction  */}
              {EditSingleItem.open && (
                <ModalToEditEachTransaction
                  Data={{
                    EditSingleItem,
                    setEditSingleItem,
                    setErrorsOrSuccess,
                    getDailyTransaction: getDailyTransaction,
                  }}
                />
              )}
              {/* modal to delete items */}
              {ShowDeleteConfirmationModal.open && (
                <ModalTodeleteEachTransaction
                  getDailyTransaction={getDailyTransaction}
                  setShowDeleteConfirmationModal={
                    setShowDeleteConfirmationModal
                  }
                  ShowDeleteConfirmationModal={ShowDeleteConfirmationModal}
                />
              )}
            </div>
          ) : (
            <Chip
              sx={{ margin: "10px 0" }}
              color="error"
              label={`No ${
                transactionTab === "all"
                  ? "Sales or Purchase"
                  : transactionTab === "sales"
                    ? "Sales"
                    : "Purchase"
              } Transaction Data Found`}
            />
          )}
        </div>
      )}
    </div>
  );
}

export default GetEachTransaction;
// dani biruk ,saron asech, bek seif
