import api from "../../api/client.js";
let serverAddress = localStorage.getItem("targetUrl");

let token = localStorage.getItem("storeToken");
let RemoveMyEmployeersBusiness = async (
  BusinessID,
  ownerId,
  BusinessName,
  getBusiness
) => {
  let responce = await api.post(`${serverAddress}removeEmployeersBusiness/`, {
    token,
    BusinessID,
    ownerId,
    BusinessName,
  });
  return responce;
};
export { RemoveMyEmployeersBusiness };
