import React, { useEffect, useState } from "react";
import loginCss from "../CSS/Login.module.css";
import api from "../api/client.js";
import { Button, LinearProgress, TextField, Box } from "@mui/material";
import { Link, useNavigate } from "react-router-dom";
import ImgApp from "../ImgSlider";
import Localstorage from "../Components/Body/LocalStorage/Localstorage";
import VerifyLogin from "./VerifyLogin";
import DecodeJWT from "../Components/Utilities/DecodeJWT";
import ErrorHandler from "../Components/Utilities/ErrorHandler";
import { loginSchema, validateWithYup } from "../validations/yupSchemas";

function Login() {
  const serverAddress = localStorage.getItem("targetUrl");
  const Navigate = useNavigate();
  const [loginErrors, setloginErrors] = useState({ Message: "", Detail: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [loginForm, setloginForm] = useState({ phoneNumber: "", Password: "" });
  const [Process, setProcess] = useState(false);

  const submitForm = async (e) => {
    e.preventDefault();
    const check = validateWithYup(loginSchema, loginForm);
    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      setloginErrors({ Message: "Validation", Detail: check.firstError });
      return;
    }
    setFieldErrors({});
    try {
      setProcess(true);
      const response = await api.post(serverAddress + "Login/", check.data);
      setProcess(false);
      if (response.data === "Not Registered Phone Number") {
        return setloginErrors({ Message: response.data, Detail: response.data });
      }

      const { token, data } = response.data;
      setloginErrors({ Message: "", Detail: "" });
      if (data === "login successfully.") {
        const { usersFullName } = DecodeJWT(token);
        localStorage.setItem("ownersName", usersFullName);
        localStorage.setItem("storeToken", token);
        Navigate("/Business");
      } else {
        setloginErrors({ Message: data, Detail: data });
      }
    } catch (error) {
      setProcess(false);
      ErrorHandler(error, setloginErrors);
    }
  };

  const handleFormData = (e) => {
    const { name, value } = e.target;
    setloginErrors({ Message: "", Detail: "" });
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    setloginForm((prev) => ({ ...prev, [name]: value }));
  };

  useEffect(() => {
    Localstorage();
    setProcess(true);
    VerifyLogin()
      .then((response) => {
        if (response?.data === "alreadyConnected") {
          Navigate("/");
        }
        setProcess(false);
      })
      .catch((error) => {
        setProcess(false);
        ErrorHandler(error, setloginErrors);
      });
  }, []);

  return (
    <div className={loginCss.loginWrapper}>
      <div className={loginCss.LeftSide}>
        <div className={loginCss.gladMessage}>Glad to see you back</div>
        <div className={loginCss.greetingToLogin}>
          Login to your account to see how your shops are doing?
        </div>

        {loginErrors.Message && (
          <div className={loginCss.authErrorText}>{loginErrors.Detail}</div>
        )}
        <form noValidate className={loginCss.authFormColumn} onSubmit={submitForm}>
          <TextField
            fullWidth
            required
            name="phoneNumber"
            value={loginForm.phoneNumber}
            onChange={handleFormData}
            error={Boolean(fieldErrors.phoneNumber)}
            helperText={fieldErrors.phoneNumber || ""}
            type="text"
            label="Phone number"
          />
          <br />

          <TextField
            fullWidth
            required
            name="Password"
            value={loginForm.Password}
            onChange={handleFormData}
            error={Boolean(fieldErrors.Password)}
            helperText={fieldErrors.Password || ""}
            type="password"
            label="Password"
          />
          <Box className={loginCss.authLinksRow}>
            <Link className={loginCss.passwordForgotten} to={"/forgetPaassword"}>
              Forgot Password?
            </Link>
            <Link className={loginCss.passwordForgotten} to={"/help"}>
              Need Help?
            </Link>
          </Box>
          {Process ? (
            <LinearProgress id="LinearProgress" />
          ) : (
            <Button fullWidth variant="contained" color="primary" type="submit">
              Login
            </Button>
          )}
          <div className={loginCss.signupRegister}>
            <div className={loginCss.titleTohaveAccount}>
              <span> Don&apos;t have an account? </span>
              <Link to="/register" className={loginCss.RegisterTex}>
                &nbsp; Register.
              </Link>
            </div>
          </div>
        </form>
      </div>
      <div className={loginCss.loginRightSide}>
        <ImgApp />
      </div>
    </div>
  );
}

export default Login;
