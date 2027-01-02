import api from "../api/client.js";
import React, { useEffect, useState } from "react";
import registerCss from "../CSS/Register.module.css";
import loginCss from "../CSS/Login.module.css";
import {
  Button,
  LinearProgress,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import { ConsumeableContext } from "../Components/Body/UserContext/UserContext";
import ImgApp from "../ImgSlider";
import ErrorHandler from "../Components/Utilities/ErrorHandler";
import VerifyLogin from "./VerifyLogin";
import { registerSchema, validateWithYup } from "../validations/yupSchemas";

function Register() {
  const [registrationStatus, setRegistrationStatus] = useState("");
  const [Errors, setErrors] = useState({ Message: "", Detail: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [Processing, setProcessing] = useState(false);
  const serverUrl = localStorage.getItem("targetUrl");
  const navigate = useNavigate();
  const [RegisterForm, setRegisterForm] = useState({
    fullName: "",
    registerPhone: "",
    registerPassword: "",
    retypePasswod: "",
  });
  const { setownersName } = ConsumeableContext();

  const handleRegistrationChange = (e) => {
    const { name, value } = e.target;
    setRegisterForm((prev) => ({ ...prev, [name]: value }));
    setErrors({ Detail: "", Message: "" });
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleRegistrationSubmit = async (e) => {
    e.preventDefault();
    setRegistrationStatus("");
    setErrors({ Detail: "", Message: "" });

    const check = validateWithYup(registerSchema, RegisterForm);
    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      setErrors({ Detail: check.firstError, Message: "Validation" });
      return;
    }
    setFieldErrors({});

    try {
      setProcessing(true);
      const { fullName, registerPhone, registerPassword } = check.data;
      const response = await api.post(serverUrl + "RegisterUsers/", {
        fullName,
        registerPhone,
        registerPassword,
      });
      setProcessing(false);
      const { data, token } = response.data;
      if (data === "Data is inserted successfully.") {
        setRegistrationStatus("Success");
        setownersName(fullName);
        localStorage.setItem("storeToken", token);
        localStorage.setItem("ownersName", fullName);
      } else {
        localStorage.setItem("ownersName", fullName);
        setownersName(fullName);
        navigate("/login");
      }
    } catch (error) {
      setProcessing(false);
      ErrorHandler(error, setErrors);
    }
  };

  useEffect(() => {
    const verify = async () => {
      const responces = await VerifyLogin();
      if (responces?.data === "alreadyConnected") {
        navigate("/");
      }
    };
    verify();
  }, []);

  return (
    <div className={loginCss.loginWrapper}>
      {registrationStatus === "Success" ? (
        <Paper className={registerCss.successPaper}>
          <Typography variant="body1">
            You are registered successfully. Thank you for registering.
          </Typography>
          <Button variant="contained" onClick={() => navigate("/")}>
            Continue
          </Button>
        </Paper>
      ) : (
        <div className={loginCss.LeftSide}>
          <div className={registerCss.titleCreateAccount}>
            Create an account
          </div>
          <div className={registerCss.subTitleCreateAccount}>
            By creating an account you can administer your shops or other&apos;s shop
          </div>
          <form
            noValidate
            className={registerCss.userRegistrationForm}
            onSubmit={handleRegistrationSubmit}
          >
            {Errors.Detail && (
              <div className={registerCss.errorText}>{Errors.Detail}</div>
            )}

            <LinearProgress id="LinearProgress2" />
            <TextField
              fullWidth
              required
              name="fullName"
              value={RegisterForm.fullName}
              onChange={handleRegistrationChange}
              error={Boolean(fieldErrors.fullName)}
              helperText={fieldErrors.fullName || ""}
              type="text"
              label="Full Name"
            />

            <TextField
              fullWidth
              required
              name="registerPhone"
              value={RegisterForm.registerPhone}
              onChange={handleRegistrationChange}
              error={Boolean(fieldErrors.registerPhone)}
              helperText={fieldErrors.registerPhone || ""}
              type="tel"
              label="Phone number"
            />

            <TextField
              fullWidth
              required
              name="registerPassword"
              value={RegisterForm.registerPassword}
              onChange={handleRegistrationChange}
              error={Boolean(fieldErrors.registerPassword)}
              helperText={fieldErrors.registerPassword || ""}
              type="password"
              label="Password"
            />

            <TextField
              fullWidth
              required
              name="retypePasswod"
              value={RegisterForm.retypePasswod}
              onChange={handleRegistrationChange}
              error={Boolean(fieldErrors.retypePasswod)}
              helperText={fieldErrors.retypePasswod || ""}
              type="password"
              label="Retype Password"
            />

            <div>
              <span>Already have an account? </span>
              <span
                className={registerCss.loginSwitchLink}
                onClick={() => navigate("/login")}
              >
                Login here
              </span>
            </div>

            {!Processing ? (
              <Button
                fullWidth
                variant="contained"
                name="submitButton"
                type="submit"
                color="primary"
              >
                Register
              </Button>
            ) : (
              <Button disabled>Processing</Button>
            )}
          </form>
        </div>
      )}
      <div className={loginCss.loginRightSide}>
        <ImgApp />
      </div>
    </div>
  );
}

export default Register;
