import { Box, Button, TextField } from "@mui/material";
import React, { useState } from "react";
import forgetCss from "../CSS/Forget.module.css";
import loginCss from "../CSS/Login.module.css";
import api from "../api/client.js";
import { Link, useNavigate } from "react-router-dom";
import ErrorHandler from "../Components/Utilities/ErrorHandler";
import ErrorDisplayer from "../Components/Utilities/ErrorDisplayer";
import ImgApp from "../ImgSlider";
import {
  forgetPasswordSchema,
  forgetPhoneSchema,
  forgetPinSchema,
  validateWithYup,
} from "../validations/yupSchemas";

function ForgetPassword() {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [pincode, setPincode] = useState("");
  const [password, setPassword] = useState({
    password: "",
    retypedPassword: "",
  });
  const [processing, setProcessing] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errors, setErrors] = useState({
    Message: null,
    Detail: null,
  });
  const [showForms, setshowForms] = useState({
    showPinCode: false,
    showPassword: false,
    showPhoneNumber: true,
  });

  const serverUrl = localStorage.getItem("targetUrl");
  const navigate = useNavigate();

  const handlePhoneNumberChange = (e) => {
    setPhoneNumber(e.target.value);
    setFieldErrors((prev) => ({ ...prev, phoneNumber: "" }));
    setErrors({ Message: null, Detail: null });
  };

  const submitRegistrationRequest = async (e) => {
    e.preventDefault();
    const check = validateWithYup(forgetPhoneSchema, { phoneNumber });
    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      setErrors({ Message: "Validation", Detail: check.firstError });
      return;
    }
    setFieldErrors({});
    setProcessing(true);
    setErrors({ Message: null, Detail: null });
    try {
      const response = await api.post(serverUrl + "forgetRequest/", {
        phoneNumber: check.data.phoneNumber,
      });
      localStorage.removeItem("forgetUniqueId");
      const message = response?.data?.data;
      if (message) {
        setErrors({ Message: "SUCCESS", Detail: message });
      }
      setshowForms({ ...showForms, showPhoneNumber: false, showPinCode: true });
      setProcessing(false);
    } catch (error) {
      setProcessing(false);
      ErrorHandler(error, setErrors);
    }
  };

  const verifyPincode = async (e) => {
    e.preventDefault();
    const check = validateWithYup(forgetPinSchema, { pincode });
    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      setErrors({ Message: "Validation", Detail: check.firstError });
      return;
    }
    setFieldErrors({});
    try {
      setProcessing(true);
      setErrors({ Message: null, Detail: null });
      const response = await api.post(serverUrl + "verifyPin/", {
        phoneNumber: phoneNumber.trim(),
        pincode: check.data.pincode,
      });
      setProcessing(false);
      if (response.data.data === "correctPin") {
        setshowForms({
          ...showForms,
          showPinCode: false,
          showPassword: true,
          showPhoneNumber: false,
        });
        setErrors({ Message: "SUCCESS", Detail: null });
      } else {
        setErrors({ Message: "Wrong Pincode", Detail: "Wrong Pincode" });
      }
    } catch (error) {
      ErrorHandler(error, setErrors);
      setProcessing(false);
    }
  };

  const updatePassword = async (e) => {
    e.preventDefault();
    const check = validateWithYup(forgetPasswordSchema, password);
    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      setErrors({ Message: "Validation", Detail: check.firstError });
      return;
    }
    setFieldErrors({});
    setProcessing(true);
    try {
      const response = await api.post(serverUrl + "updateChangeInpassword/", {
        phoneNumber: phoneNumber.trim(),
        password: check.data,
      });
      if (response.data.data === "passwordChanged") {
        navigate("/login");
        alert("Your password has been changed");
      }
    } catch (error) {
      ErrorHandler(error, setErrors);
    }
    setProcessing(false);
  };

  return (
    <div className={loginCss.loginWrapper}>
      <div className={loginCss.LeftSide}>
        <div className={forgetCss.forgetFormWrapper}>
          {showForms.showPhoneNumber && (
            <form
              noValidate
              onSubmit={submitRegistrationRequest}
              className={forgetCss.forgetForm}
            >
              <h5 className={forgetCss.forgetFormTitle}>
                Password Forget Request Form in Smart Stock Management
              </h5>
              <TextField
                className={forgetCss.phoneNumberInput}
                required
                type="tel"
                value={phoneNumber}
                onChange={handlePhoneNumberChange}
                error={Boolean(fieldErrors.phoneNumber)}
                helperText={fieldErrors.phoneNumber || ""}
                label="Enter Phone Number"
              />
              {errors.Message && <ErrorDisplayer error={errors.Detail} />}
              <div>
                {processing ? (
                  <Button fullWidth disabled>
                    Processing .....
                  </Button>
                ) : (
                  <Button
                    fullWidth
                    className={forgetCss.requestButton}
                    type="submit"
                    variant="contained"
                  >
                    Request Forget
                  </Button>
                )}
              </div>
              <Link className={forgetCss.linkToOthers} to={"/login"}>
                If you have an account, Login here.
              </Link>
              <Link className={forgetCss.linkToOthers} to={"/register"}>
                If you are new, register here.
              </Link>
            </form>
          )}

          {showForms.showPinCode && (
            <form noValidate className={forgetCss.pincodeWrapper} onSubmit={verifyPincode}>
              <p className={forgetCss.pincodeMessage}>
                Your forgotten resetting PIN has been sent to your phone. Please
                check your phone and enter it in the following input field.
              </p>
              <TextField
                className={forgetCss.pincodeInput}
                required
                value={pincode}
                onChange={(e) => {
                  setPincode(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, pincode: "" }));
                }}
                error={Boolean(fieldErrors.pincode)}
                helperText={fieldErrors.pincode || ""}
                type="text"
                inputProps={{ maxLength: 6 }}
                label="Enter Pin Code"
              />
              {errors.Message && <ErrorDisplayer error={errors.Detail} />}
              <div>
                {processing ? (
                  <Button fullWidth disabled>
                    Processing .....
                  </Button>
                ) : (
                  <Button fullWidth variant="contained" color="primary" type="submit">
                    Verify
                  </Button>
                )}
              </div>
            </form>
          )}

          {showForms.showPassword && (
            <form noValidate className={forgetCss.passwordForm} onSubmit={updatePassword}>
              <h3 className={forgetCss.passwordFormTitle}>
                Please Enter Your New Password
              </h3>
              <br />
              <TextField
                className={forgetCss.passwordInput}
                required
                name="password"
                value={password.password}
                onChange={(e) => {
                  setPassword({ ...password, password: e.target.value });
                  setFieldErrors((prev) => ({ ...prev, password: "" }));
                }}
                error={Boolean(fieldErrors.password)}
                helperText={fieldErrors.password || ""}
                type="password"
                label="Enter Password"
              />
              <br />
              <TextField
                className={forgetCss.passwordInput}
                required
                name="retypedPassword"
                value={password.retypedPassword}
                onChange={(e) => {
                  setPassword({ ...password, retypedPassword: e.target.value });
                  setFieldErrors((prev) => ({ ...prev, retypedPassword: "" }));
                }}
                error={Boolean(fieldErrors.retypedPassword)}
                helperText={fieldErrors.retypedPassword || ""}
                type="password"
                label="Re-enter Password"
              />
              <br />
              {errors.Message && <ErrorDisplayer error={errors.Detail} />}
              <Box>
                {processing ? (
                  <Button fullWidth disabled>
                    Processing .....
                  </Button>
                ) : (
                  <Button
                    fullWidth
                    className={forgetCss.updateButton}
                    type="submit"
                    color="primary"
                    variant="contained"
                  >
                    Update
                  </Button>
                )}
              </Box>
            </form>
          )}
        </div>
      </div>
      <div className={loginCss.loginRightSide}>
        <ImgApp />
      </div>
    </div>
  );
}

export default ForgetPassword;
