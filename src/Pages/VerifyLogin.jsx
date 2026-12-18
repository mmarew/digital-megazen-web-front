import api from "../api/client.js";
import DecodeJWT from "../Components/Utilities/DecodeJWT";
import { ConsumeableContext } from "../Components/Body/UserContext/UserContext";
async function VerifyLogin() {
  let serverAddress = localStorage.getItem("targetUrl");
  let savedToken = localStorage.getItem("storeToken");
  if (
    !savedToken ||
    savedToken == "undefined" ||
    savedToken == "null" ||
    savedToken == ""
  ) {
    return null;
  }
  let response = await api.post(serverAddress + "Login/verifyLogin/", {
    token: savedToken,
  });

  let { token, data } = response.data;
  if (data == "alreadyConnected") {
    let { usersFullName } = DecodeJWT(token);
    localStorage.setItem("ownersName", usersFullName);
    localStorage.setItem("storeToken", token);
  }
  return response.data;
}

export default VerifyLogin;
