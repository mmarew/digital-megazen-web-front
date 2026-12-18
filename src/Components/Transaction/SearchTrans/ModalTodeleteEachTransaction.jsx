import React from "react";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Button,
} from "@mui/material";
import { useState } from "react";
import api from "../../../api/client.js";
import SuccessOrError from "../../Body/Others/SuccessOrError";
function ModalTodeleteEachTransaction({
  getDailyTransaction,
  ShowDeleteConfirmationModal,
  setShowDeleteConfirmationModal,
}) {
  let token = localStorage.getItem("storeToken");
  let serverAddress = localStorage.getItem("targetUrl");
  const [Processing, setProcessing] = useState(false);
  const [Errors, setErrors] = useState(null);
  const deleteDailyTransaction = async (items) => {
    try {
      const isPurchase =
        items.sourceType === "purchase" ||
        items.transactionType === "purchase";
      const id = items.saleId ?? items.purchaseId ?? items.dailySalesId;
      const businessId = localStorage.getItem("businessId");
      const endpoint = isPurchase ? "Purchase" : "Sales";
      setProcessing(true);
      const response = await api.delete(
        serverAddress + `${endpoint}/${id}?businessId=${businessId}`
      );
      setProcessing(false);
      setShowDeleteConfirmationModal({
        open: false,
        Items: {},
      });
      await getDailyTransaction(items.ProductId);
      if (response.data.Message === "Success") {
        setErrors("You have deleted data successfully");
      } else {
        setErrors(response.data.Error || "Unknown error");
      }
      setErrors(null);
    } catch (error) {
      setProcessing(false);
      setErrors(error.message);
    }
  };
  return (
    <Dialog
      open={ShowDeleteConfirmationModal.open}
      onClose={() => {
        setShowDeleteConfirmationModal({ open: false, Items: {} });
      }}
    >
      {Errors && <SuccessOrError setErrors={setErrors} request={Errors} />}
      <DialogTitle>Confirm Delete</DialogTitle>
      <DialogContent>
        <DialogContentText>
          Are you sure you want to delete this item?
          <form
            onSubmit={(e) => {
              e.preventDefault();

              deleteDailyTransaction(ShowDeleteConfirmationModal.Items);
            }}
          >
            <DialogActions>
              {Processing ? (
                <Button disabled>Processing</Button>
              ) : (
                <>
                  <Button type="submit" color="error">
                    Delete
                  </Button>{" "}
                  <Button
                    onClick={() =>
                      setShowDeleteConfirmationModal({
                        open: false,
                        Items: {},
                      })
                    }
                  >
                    Cancel
                  </Button>
                </>
              )}
            </DialogActions>
          </form>
        </DialogContentText>
      </DialogContent>
    </Dialog>
  );
}

export default ModalTodeleteEachTransaction;
