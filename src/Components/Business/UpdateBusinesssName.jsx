import api from "../../api/client.js";
import $ from "jquery";
let serverAddress = localStorage.getItem("targetUrl");
let UpdateBusinesssName = async (
  targetBusinessId,
  setShowProgressBar,
  setcreatedBusiness,
  createdBusiness
) => {
  let businessId = "businessName_" + targetBusinessId,
    businessname = $("#" + businessId).val();
  setShowProgressBar(true);
  let updateRes = await api.put(
    `${serverAddress}business/updateBusinessName`,
    {
      businessname,
      targetBusinessId,
    },
    {
      headers: {
        "x-access-token": localStorage.getItem("storeToken"),
      },
    }
  );
  setShowProgressBar(false);
  let data = updateRes.data.data;
  if (data == "reservedByOtherBusiness") {
    alert(
      "This name is reserved by another company. So please try to use another name to remove naming conflicts. Thankyou"
    );
    return "reservedByOtherBusiness";
  } else if (data == "update is successfull") {
    alert(data);
    $("#businessWrapper_" + targetBusinessId).hide();
    $("#openEditWrapper" + targetBusinessId).show();
    $("#businessNameH2_" + targetBusinessId).text(businessname);
    return "update is successfull";
  }
};
export default UpdateBusinesssName;
