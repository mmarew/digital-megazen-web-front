import React from "react";
import ReactDOM from "react-dom/client";
import createCache from "@emotion/cache";
import { CacheProvider } from "@emotion/react";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import App from "./App";
import UserContext from "./Components/Body/UserContext/UserContext";
import Localstorage from "./Components/Body/LocalStorage/Localstorage";
import "./config/env";

const cspNonce = document
  .querySelector('meta[name="csp-nonce"]')
  ?.getAttribute("content");

const muiCache = createCache({
  key: "mui",
  ...(cspNonce && cspNonce !== "__CSP_NONCE__" ? { nonce: cspNonce } : {}),
});

const root = ReactDOM.createRoot(document.getElementById("root"));

Localstorage();
root.render(
  <CacheProvider value={muiCache}>
    <UserContext>
      <App />
    </UserContext>
  </CacheProvider>
);
