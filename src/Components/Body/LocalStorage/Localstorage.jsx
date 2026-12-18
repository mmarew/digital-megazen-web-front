let myEnv = import.meta.env;
function Localstorage() {
  let setLocalStorage = (targetItem, targetValue) => {
      localStorage.setItem(targetItem, targetValue);
    },
    getLocalStorage = (targetItem) => {
      return localStorage.getItem(targetItem);
    };

  // Keep these keys for legacy modules that have not been migrated yet.
  setLocalStorage("targetUrl", myEnv.VITE_APP_targetUrl);
  setLocalStorage("targetWSUrl", myEnv.VITE_APP_targetWSUrl);
  return [setLocalStorage, getLocalStorage];
}
export default Localstorage;
