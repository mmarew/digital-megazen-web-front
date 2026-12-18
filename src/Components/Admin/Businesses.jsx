import React, { useState, useEffect } from "react";
import api from "../../api/client.js";
import Table from "@mui/material/Table";
import TableRow from "@mui/material/TableRow";
import TableCell from "@mui/material/TableCell";
import { Button } from "@mui/material";
import { DateFormatter } from "../Body/Date/currentDate";

function MyComponent() {
  const [businesses, setBusinesses] = useState([]);
  let serverAddress = localStorage.getItem("targetUrl");
  useEffect(() => {
    api
      .get("admin/get__businesses")
      .then((response) => {
        setBusinesses(response.data.data);
      })
      .catch((error) => {});
  }, []);
  const getBusinessTransactions = async (business) => {
    try {
      const response = await api.get("Ledger", {
        params: {
          businessId: business.BusinessID,
          page: 1,
          limit: 100,
        },
      });
      return response.data;
    } catch (error) {
      alert(error.message || "Unable to load transactions");
    }
  };
  return (
    <div>
      <Table>
        <TableRow>
          <TableCell>No</TableCell>
          <TableCell>Name</TableCell>
          <TableCell>Business Name</TableCell>
          <TableCell>Created Date</TableCell>
          <TableCell>Detail</TableCell>
        </TableRow>
        {businesses.map((business, index) => (
          <TableRow key={"Business_" + index}>
            <TableCell>{index}</TableCell>
            <TableCell>{business.employeeName}</TableCell>
            <TableCell>{business.BusinessName}</TableCell>
            <TableCell>{DateFormatter(business.createdDate)}</TableCell>
            <TableCell>
              <Button
                onClick={() => {
                  getBusinessTransactions(business);
                }}
              >
                View Detailes
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </Table>
    </div>
  );
}
export default MyComponent;
