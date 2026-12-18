import { WS_URL } from "../../config/env";

function sendRequestViaWS(uniqueId, onMessage) {
  const socket = new WebSocket(WS_URL);
  socket.addEventListener("open", function () {
    socket.send(JSON.stringify({ flag: "sendMyPinViaSMS", uniqueId }));
  });
  socket.addEventListener("message", function (event) {
    // PIN delivery is handled by the SMS gateway, not the browser. Do not log it.
    if (typeof onMessage === "function") onMessage(event.data);
  });
  socket.addEventListener("close", function () {});
  socket.addEventListener("error", function () {});
}

export default sendRequestViaWS;

