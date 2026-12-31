import React, { useEffect, useState } from "react";
import { Button, IconButton, LinearProgress, Paper } from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import { useNavigate } from "react-router-dom";
import api from "../../api/client.js";
import Businessmodulecss from "../../CSS/Business.module.css";
import { ConsumeableContext } from "../Body/UserContext/UserContext";
import SuccessOrError from "../Body/Others/SuccessOrError";
import CreateBusiness from "./CreateBusiness";
import ModalToEditBusinessName from "./ModalToEditBusinessName";
import ModalToDeleteBusiness from "./ModalToDeleteBusiness";
import ModalToRemoveEmployerBusiness from "./ModalToRemoveEmployerBusiness";
import ErrorHandler from "../Utilities/ErrorHandler";
import BusinessIcon from "../ICONS/BusinessJS/businessBlack.svg";

function MiddleBusiness() {
  const modalInitial = { Open: false, datas: {} };
  const [openBusinessEditingModal, setopenBusinessEditingModal] =
    useState(modalInitial);
  const [openBusinessDeletingModal, setopenBusinessDeletingModal] =
    useState(modalInitial);
  const [RemoveEmployerBusiness, setRemoveEmployerBusiness] =
    useState(modalInitial);

  const serverAddress = localStorage.getItem("targetUrl");
  const token = localStorage.getItem("storeToken");
  const navigate = useNavigate();

  const [createdBusiness, setcreatedBusiness] = useState([]);
  const [employeerBusiness, setemployeerBusiness] = useState([]);
  const [businessListsInfo, setBusinessListsInfo] = useState(
    <h4 className={Businessmodulecss.noBusinessMessage}>
      Looking for your business lists ....
    </h4>
  );
  const [getBusinessErrors, setgetBusinessErrors] = useState(null);
  const [requestFailOrSuccess, setRequestFailOrSuccess] = useState({
    Detail: "",
    Message: "",
  });
  const [newBusiness, setnewBusiness] = useState({ Open: false });

  const { ownersName, ShowProgressBar, setShowProgressBar } =
    ConsumeableContext();

  const getBusiness = async () => {
    try {
      setShowProgressBar(true);
      setcreatedBusiness([]);
      setemployeerBusiness([]);
      if (!token || token === "undefined") {
        return navigate("/login");
      }
      const results = await api.get(`${serverAddress}business/getBusiness`, {
        headers: { "x-access-token": token },
      });
      setShowProgressBar(false);

      if (results.data.data === "You haven't loged in before.") {
        navigate("/login");
        return;
      }
      if (
        results.data.myBusiness?.length === 0 &&
        results.data.employeerBusiness?.length === 0
      ) {
        setBusinessListsInfo(
          <h4 className={Businessmodulecss.noBusinessMessage}>
            You haven&apos;t created a business yet. Click Add to create one.
          </h4>
        );
        return;
      }
      if (results.data.myBusiness) {
        setBusinessListsInfo("");
        setcreatedBusiness(results.data.myBusiness);
      }
      if (results.data.employeerBusiness) {
        setBusinessListsInfo("");
        setemployeerBusiness(results.data.employeerBusiness);
      }
      setgetBusinessErrors("");
    } catch (error) {
      ErrorHandler(error, setRequestFailOrSuccess);
      setShowProgressBar(false);
      setBusinessListsInfo("");
    }
  };

  useEffect(() => {
    getBusiness();
  }, []);

  const openThisBusiness = (businessId, businessName) => {
    try {
      localStorage.setItem("businessId", businessId);
      localStorage.setItem("businessName", businessName);
      localStorage.setItem("openedBusiness", "myBusiness");
      navigate("/OpenBusiness");
    } catch {
      alert("Unable to open business");
    }
  };

  const openEmployeerBusiness = (
    businessID,
    ownersId,
    businessName,
    employeeRole
  ) => {
    localStorage.setItem("employeeRole", employeeRole);
    localStorage.setItem("businessId", businessID);
    localStorage.setItem("businessName", businessName);
    localStorage.setItem("businessOwnreId", ownersId);
    localStorage.setItem("openedBusiness", "employersBusiness");
    navigate("/OpenBusiness");
  };

  const handleSignOut = () => {
    localStorage.setItem("storeToken", "");
    navigate("/login");
  };

  return (
    <div className={Businessmodulecss.MiddelSideBusinessWrapper}>
      {requestFailOrSuccess.Message && (
        <SuccessOrError
          request={requestFailOrSuccess.Message}
          setErrors={setRequestFailOrSuccess}
        />
      )}

      <div className={Businessmodulecss.topBar}>
        <div>
          <h2 className={Businessmodulecss.pageHeading}>Business</h2>
          <p className={Businessmodulecss.greetingLine}>
            Hello, {ownersName || "User"} -
            <span className={Businessmodulecss.greetingSub}>
              Here are your businesses
            </span>
          </p>
        </div>
        <Button
          variant="contained"
          className={Businessmodulecss.signOutBtn}
          onClick={handleSignOut}
        >
          Sign out
        </Button>
      </div>

      <div className={Businessmodulecss.BusinessWrapper}>
        <div className={Businessmodulecss.actionBar}>
          <Button
            variant="contained"
            className={Businessmodulecss.addBtn}
            onClick={() => setnewBusiness({ Open: true })}
          >
            Add
          </Button>
          <Button
            className={Businessmodulecss.helpBtn}
            onClick={() =>
              window.open(
                "https://www.youtube.com/watch?v=NWCT9229vYM",
                "_blank"
              )
            }
          >
            Help?
          </Button>
        </div>

        {ShowProgressBar && <LinearProgress />}

        {newBusiness.Open && (
          <CreateBusiness
            setRequestFailOrSuccess={setRequestFailOrSuccess}
            getBusiness={getBusiness}
            setnewBusiness={setnewBusiness}
            newBusiness={newBusiness}
          />
        )}

        {getBusinessErrors && (
          <div className={Businessmodulecss.errorBox}>{getBusinessErrors}</div>
        )}

        {businessListsInfo}

        <div className={Businessmodulecss.cardsGrid}>
          {createdBusiness?.map((datas) => (
            <Paper
              elevation={0}
              key={datas.BusinessID}
              className={Businessmodulecss.businessCard}
            >
              <div className={Businessmodulecss.cardHeader}>
                <img
                  src={BusinessIcon}
                  alt={datas.BusinessName}
                  className={Businessmodulecss.cardIcon}
                />
                <h4 className={Businessmodulecss.cardTitle}>
                  {datas.BusinessName}
                </h4>
              </div>

              <div className={Businessmodulecss.businessButton}>
                <Button
                  variant="contained"
                  size="small"
                  className={Businessmodulecss.openBtn}
                  onClick={() =>
                    openThisBusiness(datas.BusinessID, datas.BusinessName)
                  }
                >
                  Open
                </Button>
                <Button
                  variant="outlined"
                  size="small"
                  className={Businessmodulecss.editBtn}
                  onClick={() =>
                    setopenBusinessEditingModal({ Open: true, datas })
                  }
                >
                  Edit
                </Button>
                <IconButton
                  size="small"
                  aria-label="Delete business"
                  className={Businessmodulecss.deleteIconBtn}
                  onClick={(event) => {
                    event.preventDefault();
                    setopenBusinessDeletingModal((prev) => ({
                      ...prev,
                      Open: true,
                      datas: {
                        businessId: datas.BusinessID,
                        businessName: datas.BusinessName,
                        getBusiness,
                        setBusinessListsInfo,
                      },
                    }));
                  }}
                >
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </div>
            </Paper>
          ))}
        </div>

        {employeerBusiness?.length > 0 && (
          <div className={Businessmodulecss.othersSection}>
            <h3 className={Businessmodulecss.othersHeading}>Others Business</h3>
            <div className={Businessmodulecss.cardsGrid}>
              {employeerBusiness.map((items) => (
                <Paper
                  elevation={0}
                  key={`EmployyersBusiness_${items.employeeId}`}
                  className={Businessmodulecss.businessCard}
                >
                  <div className={Businessmodulecss.cardHeader}>
                    <img
                      src={BusinessIcon}
                      alt={items.BusinessName}
                      className={Businessmodulecss.cardIcon}
                    />
                    <h4 className={Businessmodulecss.cardTitle}>
                      {items.BusinessName}
                    </h4>
                  </div>

                  <div className={Businessmodulecss.businessButton}>
                    <Button
                      variant="contained"
                      size="small"
                      className={Businessmodulecss.openBtn}
                      onClick={() =>
                        openEmployeerBusiness(
                          items.BusinessID,
                          items.ownerId,
                          items.BusinessName,
                          items.employeeRole
                        )
                      }
                    >
                      Open
                    </Button>
                    <Button
                      disabled
                      size="small"
                      variant="outlined"
                      className={Businessmodulecss.editBtn}
                    >
                      Edit
                    </Button>
                    <IconButton
                      size="small"
                      aria-label="Remove employer business"
                      className={Businessmodulecss.deleteIconBtn}
                      onClick={() =>
                        setRemoveEmployerBusiness({
                          Open: true,
                          getBusiness,
                          items,
                        })
                      }
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </div>
                </Paper>
              ))}
            </div>
          </div>
        )}
      </div>

      {openBusinessDeletingModal.Open && (
        <ModalToDeleteBusiness
          Data={{
            setRequestFailOrSuccess,
            getBusiness,
            openBusinessDeletingModal,
            setopenBusinessDeletingModal,
          }}
        />
      )}
      {openBusinessEditingModal.Open && (
        <ModalToEditBusinessName
          getBusiness={getBusiness}
          setopenBusinessEditingModal={setopenBusinessEditingModal}
          openBusinessEditingModal={openBusinessEditingModal}
        />
      )}
      {RemoveEmployerBusiness?.Open && (
        <ModalToRemoveEmployerBusiness
          data={{
            RemoveEmployerBusiness,
            setRemoveEmployerBusiness,
          }}
        />
      )}
    </div>
  );
}

export default MiddleBusiness;
