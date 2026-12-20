import api from "../../../api/client.js";
import React, { useEffect, useState } from "react";
import currentDates from "../../../Components/Body/Date/currentDate";
import CloseIcon from "@mui/icons-material/Close";

import TextareaAutosize from "@mui/material/TextareaAutosize";
import { Select, MenuItem } from "@mui/material";
import { Box, Button, IconButton, Modal, TextField } from "@mui/material";
import AddTotalSalesCss from "../../../CSS/AddTotalSales.module.css";
import { useNavigate } from "react-router-dom";
import { ButtonProcessing } from "../../../Components/Utilities/Utility";
import { businessOpenUrl } from "../../../utils/businessRoute";
function AddTotalSales({ Time }) {
  let navigate = useNavigate();
  const [Processing, setProcessing] = useState(false);
  const [open, setOpen] = useState(false);
  const [RegistrableProducts, setRegistrableProducts] = useState([{}]);
  const handleOpen = () => {
    setOpen(true);
  };
  const handleClose = () => {
    setOpen(false);
  };
  const [RegistrationModal, setRegistrationModal] = useState();
  let serverAddress = localStorage.getItem("targetUrl");
  const [ProductsList, setProductsList] = useState("Wait");
  const [CollectedProducts, setCollectedProducts] = useState({
    transactionDates: currentDates(),
  });
  // alert(currentDates());
  const [selectedTime, setselectedTime] = useState();
  let token = localStorage.getItem("storeToken");
  let BusinessId = localStorage.getItem("businessId");
  let businessName = localStorage.getItem("businessName");
  let collectFormData = (e) => {
    setCollectedProducts({
      ...CollectedProducts,
      [e.target.name]: e.target.value,
      ProductsList,
      businessName,
      businessId: BusinessId,
      BusinessId,
    });
  };
  let getRegisteredProducts = async () => {
    let Response = await api.post(serverAddress + "getRegisteredProducts/", {
      businessId: BusinessId,
      BusinessId,
      businessName,
    });
    setProductsList(Response.data.data);
  };
  let sendFormDataToServer = async (e, ProductId) => {
    e.preventDefault();
    setProcessing(true);
    const dates = CollectedProducts.dates;
    if (dates == undefined) {
      alert("Date is not selected");
      setProcessing(false);
      return;
    }
    const product =
      (CollectedProducts.ProductsList || []).find(
        (item) => String(item.ProductId) === String(ProductId)
      ) || {};
    const num = (key) =>
      Number(CollectedProducts[`${key}${ProductId}`] ?? 0) || 0;
    const salesQtyInput = num("salesQuantity");
    const purchaseQty = num("purchaseQty");
    const brokenQty = num("wrickageQty");
    const salesTypeValues =
      CollectedProducts[`salesTypeValues${ProductId}`] || "On cash";
    const creditDueDate = CollectedProducts[`creditDueDate${ProductId}`];
    const Description = CollectedProducts[`Description${ProductId}`] || "";
    const businessId = BusinessId;
    const isCredit = salesTypeValues === "On credit";

    const common = {
      businessId,
      ProductId: Number(ProductId),
      mainProductId: product.mainProductId || Number(ProductId),
      registeredTimeDaily: dates,
      Description,
      itemDetailInfo: JSON.stringify({
        registrationSource: "Total",
        productName: product.productName,
        productsUnitPrice: product.productsUnitPrice,
        productsUnitCost: product.productsUnitCost,
      }),
    };

    const requests = [];
    if (purchaseQty > 0) {
      requests.push(
        api.post("Purchase", {
          ...common,
          purchaseQty,
          brokenQty,
          unitCost: product.productsUnitCost ?? 0,
          purchasePaymentType: "On cash",
        })
      );
    }
    if (salesQtyInput > 0) {
      requests.push(
        api.post("Sales", {
          ...common,
          cashQty: isCredit ? 0 : salesQtyInput,
          creditQty: isCredit ? salesQtyInput : 0,
          brokenQty: purchaseQty > 0 ? 0 : brokenQty,
          unitPrice: product.productsUnitPrice ?? 0,
          salesTypeValues,
          ...(isCredit && creditDueDate
            ? { creditPaymentDate: creditDueDate }
            : {}),
        })
      );
    }
    if (requests.length === 0) {
      setProcessing(false);
      alert("Enter purchase quantity or sales quantity");
      return;
    }

    try {
      const responses = await Promise.all(requests);
      const allOk = responses.every(
        (res) => res.data && res.data.Message === "Success"
      );
      if (allOk) {
        alert("successfully registered. Thank you.");
        setOpen(false);
      } else {
        alert("Some data could not be registered. Please check and try again.");
      }
    } catch (error) {
      alert(error.message || "Unable to register");
    }
    setProcessing(false);
  };
  useEffect(() => {
    setCollectedProducts({ ...CollectedProducts, dates: selectedTime });
  }, [selectedTime]);
  useEffect(() => {
    let CDATE = currentDates();
  }, [ProductsList]);

  useEffect(() => {
    let CDATE = currentDates();
    getRegisteredProducts();
    setCollectedProducts({
      ...CollectedProducts,
      dates: CDATE,
    });
  }, []);
  return (
    <div className={AddTotalSalesCss.addTotalSalesWrapper}>
      {ProductsList !== "Wait" ? (
        ProductsList?.length > 0 ? (
          <>
            <div className={AddTotalSalesCss.itemsTobesold}>
              {ProductsList?.map((item) => {
                return (
                  <div className={AddTotalSalesCss.eachItem}>
                    <p style={{ textAlign: "center" }}> {item.productName}</p>
                    <Button
                      onClick={() => {
                        setCollectedProducts({});
                        setRegistrableProducts([item]);
                        setOpen(true);
                      }}
                      size="small"
                      variant="contained"
                      color="primary"
                    >
                      Register
                    </Button>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <h5>
            No product list found{" "}
            <span
              className={AddTotalSalesCss.navigateToAddItems}
              onClick={(e) => {
                navigate(businessOpenUrl("", "/Items"));
              }}
            >
              click here to register
            </span>
          </h5>
        )
      ) : (
        "please wait while fetching datas"
      )}

      <Modal open={open}>
        <Box className="modalBox">
          <IconButton
            aria-label="close"
            onClick={handleClose}
            sx={{
              position: "absolute",
              top: 0,
              right: 0,
            }}
          >
            <CloseIcon sx={{ color: "red", marginRight: "20px" }} />
          </IconButton>

          {RegistrableProducts.map((item) => {
            return (
              <form
                style={{
                  height: "90vh",
                  overflow: "auto",
                  overflowX: "hidden",
                }}
                fullWidth
                id={AddTotalSalesCss.formOnAddTransaction}
                action=""
                onSubmit={(e) => sendFormDataToServer(e, item.ProductId)}
              >
                <div style={{ marginTop: "100px" }}>
                  Registration Form Of Product.
                </div>
                <div key={"itemTransAction_" + item.ProductId}>
                  <div className={AddTotalSalesCss.productNameTransaction}>
                    <h4>{item.productName}</h4>
                    <br />
                  </div>
                  <label>Select date</label>
                  <TextField
                    onChange={(e) => {
                      collectFormData(e, item.ProductId);
                      setselectedTime(e.target.value);
                    }}
                    value={CollectedProducts.dates}
                    required
                    type="date"
                    name="dates"
                    id={AddTotalSalesCss.dateIdInTotalSales}
                  />
                  <br />
                  <TextField
                    required
                    target={item.ProductId}
                    onChange={(e) => collectFormData(e, item.ProductId)}
                    className={AddTotalSalesCss.productInput}
                    type="number"
                    name={"purchaseQty" + item.ProductId}
                    label="Purchase quantity"
                  />
                  <br />
                  <TextField
                    required
                    onChange={collectFormData}
                    className={AddTotalSalesCss.productInput}
                    type="number"
                    name={"salesQuantity" + item.ProductId}
                    label="Sales quantity"
                  />
                  <br />
                  <TextField
                    required
                    onChange={collectFormData}
                    className={AddTotalSalesCss.productInput}
                    type="number"
                    name={"wrickageQty" + item.ProductId}
                    label="Broken quantity"
                  />
                  <br />

                  <label>Select sales type</label>
                  <Select
                    required
                    name={"salesTypeValues" + item.ProductId}
                    labelId="sales-type-label"
                    id="sales-type-select"
                    // value=""
                    onChange={collectFormData}
                  >
                    <MenuItem value="On cash">On cash</MenuItem>
                    <MenuItem value="By bank">By bank</MenuItem>
                    <MenuItem value="On credit">On credit</MenuItem>
                  </Select>
                  <br />

                  {CollectedProducts["salesTypeValues" + item.ProductId] ==
                    "On credit" && (
                    <>
                      <label>Payment date</label>
                      <TextField
                        onChange={collectFormData}
                        name={"creditDueDate" + item.ProductId}
                        required
                        type="date"
                      />
                    </>
                  )}
                  <br />
                  <TextareaAutosize
                    rowsMin={3} // Specify the minimum number of rows
                    placeholder="Enter Description Text Here" // Placeholder text
                    style={{ width: "95%", minHeight: "90px", padding: "5px" }} // Specify the width of the textarea
                    required
                    onChange={collectFormData}
                    className={AddTotalSalesCss.productInput}
                    type="text"
                    name={"Description" + item.ProductId}
                    label="Description"
                  />
                  <br />
                  {!Processing ? (
                    <Button
                      variant="contained"
                      color="primary"
                      type="submit"
                      className={AddTotalSalesCss.RegisterSales}
                    >
                      Register
                    </Button>
                  ) : (
                    <ButtonProcessing />
                  )}
                  <br />
                  <br />
                </div>{" "}
              </form>
            );
          })}
        </Box>
      </Modal>
    </div>
  );
}
export default AddTotalSales;
