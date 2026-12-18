import {
  Box,
  Button,
  IconButton,
  MenuItem,
  Modal,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import React, { useState } from "react";
import CloseIcon from "@mui/icons-material/Close";
import singleSalesCss from "../../../CSS/AddSingleSales.module.css";
import CurrencyFormatter, { ButtonProcessing } from "../../Utilities/Utility";
import api from "../../../api/client.js";
import { DateFormatter } from "../../Body/Date/currentDate";
function ModalToEditEachTransaction({ Data }) {
  let token = localStorage.getItem("storeToken"),
    serverAddress = localStorage.getItem("targetUrl");

  let {
    EditSingleItem,
    setEditSingleItem,
    setErrorsOrSuccess,
    getDailyTransaction,
  } = Data;
  let { Items } = EditSingleItem;
  let { ProductId } = Items;
  const [formInputValues, setFormInputValues] = useState({
    salesType: "Default",
    ...Items,
  });
  const [Processing, setProcessing] = useState(false);
  const editDailyTransaction = async (e) => {
    e.preventDefault();

    try {
      const isPurchase =
        Items.sourceType === "purchase" || Items.transactionType === "purchase";
      const id = Items.saleId ?? Items.purchaseId ?? Items.dailySalesId;
      const businessId = localStorage.getItem("businessId");
      const budget = new FormData();
      budget.set("businessId", businessId);
      if (formInputValues.registeredTimeDaily) {
        budget.set(
          "registeredTimeDaily",
          DateFormatter(formInputValues.registeredTimeDaily)
        );
      }
      budget.set("brokenQty", formInputValues.brokenQty ?? 0);
      if (formInputValues.Description !== undefined) {
        budget.set("Description", formInputValues.Description ?? "");
      }
      if (isPurchase) {
        budget.set("purchaseQty", formInputValues.purchaseQty ?? 0);
        budget.set("unitCost", formInputValues.unitCost ?? 0);
        budget.set(
          "purchasePaymentType",
          formInputValues.purchasePaymentType || "On cash"
        );
        if (formInputValues.debtDueDate) {
          budget.set(
            "debtDueDate",
            DateFormatter(formInputValues.debtDueDate) === "Invalid Date"
              ? ""
              : DateFormatter(formInputValues.debtDueDate)
          );
        }
      } else {
        budget.set("cashQty", Number(formInputValues.salesQty || 0));
        budget.set("creditQty", Number(formInputValues.creditsalesQty || 0));
        budget.set("unitPrice", formInputValues.unitPrice ?? 0);
        budget.set(
          "salesTypeValues",
          formInputValues.salesTypeValues || "On cash"
        );
        if (formInputValues.creditPaymentDate) {
          const payDate = DateFormatter(formInputValues.creditPaymentDate);
          if (payDate !== "Invalid Date") budget.set("creditPaymentDate", payDate);
        }
      }
      if (formData.get("newlyAttachedFile")) {
        budget.set("newlyAttachedFile", formData.get("newlyAttachedFile"));
      }

      setProcessing(true);
      const endpoint = isPurchase ? "Purchase" : "Sales";
      const response = await api.put(
        serverAddress + `${endpoint}/${id}`,
        budget,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            "x-access-token": token,
          },
        }
      );
      setProcessing(false);

      if (response.data.Message === "Success") {
        setEditSingleItem((prevstate) => ({ ...prevstate, open: false }));
        setErrorsOrSuccess("SUCCESS");
        await getDailyTransaction(ProductId);
      } else {
        setErrorsOrSuccess(response.data.Error || "Unable to update");
      }
    } catch (error) {
      setProcessing(false);
      setErrorsOrSuccess(error.message);
    }
  };
  let handleTransactionsInput = (e, ProductId) => {
    setFormInputValues((prev) => {
      return {
        ...prev,
        [e.target.name]: e.target.value,
        ProductId,
      };
    });
  };
  const [formData, setFormData] = useState(new FormData());
  let handleFileInputChanges = (e) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    formData.set("newlyAttachedFile", file);
  };
  return (
    <div>
      <Modal open={EditSingleItem.open}>
        <Box className="modalBox">
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 2,
            }}
          >
            <Typography variant="h6" component="h2">
              Form To Edit Item {EditSingleItem.Items.productName}
            </Typography>
            <IconButton
              onClick={() =>
                setEditSingleItem((prev) => {
                  return { ...prev, open: false };
                })
              }
            >
              <CloseIcon />
            </IconButton>
          </Box>
          <Typography variant="body1" component="p">
            <form
              className={singleSalesCss.singleTransactionForm}
              onSubmit={(e) => editDailyTransaction(e)}
            >
              <TextField
                fullWidth
                type="number"
                required
                value={formInputValues.purchaseQty}
                className={"dailyRegistrationInputs"}
                onInput={(e) =>
                  handleTransactionsInput(e, EditSingleItem.Items.ProductId)
                }
                name="purchaseQty"
                label="purchase quantity"
              />
              <br />
              <TextField
                fullWidth
                value={formInputValues.unitCost}
                type="number"
                className=""
                label="Unit Cost"
                name={"unitCost"}
                onInput={(e) => {
                  handleTransactionsInput(e, EditSingleItem.Items.ProductId);
                }}
              />{" "}
              <br />
              <div>
                {" "}
                Total Cost{" "}
                {CurrencyFormatter(
                  formInputValues.purchaseQty * formInputValues.unitCost
                )}
              </div>{" "}
              <br />
              <label>Purchase Payment Type</label>
              <Select
                onChange={(e) =>
                  handleTransactionsInput(e, EditSingleItem.Items.ProductId)
                }
                fullWidth
                name="purchasePaymentType"
                value={formInputValues?.purchasePaymentType}
              >
                {/*  */}
                <MenuItem value="On cash">On cash</MenuItem>
                <MenuItem value="On debt">On debt</MenuItem>
                <MenuItem value="By bank">By Bank</MenuItem>
                <MenuItem value="Free gift">Free Gift</MenuItem>
              </Select>
              {/*it is credit duedate */}
              {formInputValues?.purchasePaymentType == "On debt" ? (
                <>
                  <br />
                  <label>Debt Due Date</label>
                  <TextField
                    onChange={(e) =>
                      handleTransactionsInput(e, EditSingleItem.Items.ProductId)
                    }
                    name="debtDueDate"
                    value={DateFormatter(formInputValues?.debtDueDate)}
                    required
                    fullWidth
                    type="date"
                  />
                  <br />
                </>
              ) : null}
              <br />
              <TextField
                fullWidth
                type="number"
                required
                className={"dailyRegistrationInputs"}
                onInput={(e) =>
                  handleTransactionsInput(e, EditSingleItem.Items.ProductId)
                }
                name={
                  formInputValues.salesTypeValues == "On credit" ||
                  formInputValues.salesTypeValues == "credit paied"
                    ? "creditsalesQty"
                    : "salesQty"
                }
                label="Sales quantity"
                value={
                  formInputValues.salesTypeValues == "On credit" ||
                  formInputValues.salesTypeValues == "credit paied"
                    ? formInputValues.creditsalesQty
                    : formInputValues.salesQty
                }
              />
              <br /> <br />
              <TextField
                onChange={(e) => {
                  handleTransactionsInput(e, EditSingleItem.Items.ProductId);
                }}
                value={formInputValues.unitPrice}
                name="unitPrice"
                fullWidth
                required
                type="number"
                label="Unit price"
              />{" "}
              <br />
              Total Sales={" "}
              {CurrencyFormatter(
                (Number(formInputValues.creditsalesQty) +
                  Number(formInputValues.salesQty)) *
                  Number(formInputValues.unitPrice)
              )}
              <br />
              <br />
              <TextField
                fullWidth
                required
                type="number"
                className={"dailyRegistrationInputs"}
                onInput={(e) =>
                  handleTransactionsInput(e, EditSingleItem.Items.ProductId)
                }
                name="brokenQty"
                label="Broken quantity"
                value={formInputValues.brokenQty}
              />
              <br />
              <label>payment type</label>
              <Select
                value={formInputValues.salesTypeValues}
                name="salesTypeValues"
                onChange={(e) =>
                  handleTransactionsInput(e, EditSingleItem.Items.ProductId)
                }
                sx={{ margin: "20px auto" }}
                fullWidth
                required
              >
                <MenuItem value={"On cash"}>On cash</MenuItem>
                <MenuItem value={"By bank"}>By bank</MenuItem>
                <MenuItem value={"On credit"}>On credit</MenuItem>
                <MenuItem value={"credit paied"}>credit paied</MenuItem>
              </Select>
              {formInputValues.salesTypeValues == "On credit" && (
                <Box>
                  <lab>Payment date</lab>
                  <TextField
                    id=""
                    onChange={(e) =>
                      handleTransactionsInput(e, EditSingleItem.Items.ProductId)
                    }
                    value={DateFormatter(formInputValues.creditPaymentDate)}
                    name="creditPaymentDate"
                    className=""
                    required
                    fullWidth
                    type="date"
                  />
                  <br /> <br />
                </Box>
              )}
              <TextField
                fullWidth
                required
                className={"dailyRegistrationInputs"}
                onInput={(e) =>
                  handleTransactionsInput(e, EditSingleItem.Items.ProductId)
                }
                value={formInputValues.Description}
                name="Description"
                label="Description"
              />
              <br />
              <TextField
                type="file"
                name="newlyAttachedFile"
                onChange={handleFileInputChanges}
              />
              <br />
              {Processing ? (
                <ButtonProcessing />
              ) : (
                <Box>
                  <Button color="primary" variant="contained" type="submit">
                    UPDATE
                  </Button>
                  &nbsp; &nbsp; &nbsp;
                  <Button
                    onClick={() =>
                      setEditSingleItem((prevstate) => {
                        return { ...prevstate, open: false };
                      })
                    }
                    color="warning"
                    variant="contained"
                    type="submit"
                  >
                    CANCEL
                  </Button>
                </Box>
              )}
            </form>
          </Typography>
        </Box>
      </Modal>
    </div>
  );
}

export default ModalToEditEachTransaction;
