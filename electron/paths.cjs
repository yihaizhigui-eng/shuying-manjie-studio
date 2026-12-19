const path = require("path");
const os = require("os");

const DESKTOP_APP_NAME = "shuying-manjie-community";

function getDesktopUserDataDir() {
  const appData =
    process.env.APPDATA ||
    (process.env.USERPROFILE ? path.join(process.env.USERPROFILE, "AppData", "Roaming") : "") ||
    path.join(os.homedir(), "AppData", "Roaming");
  return path.join(appData, DESKTOP_APP_NAME);
}

module.exports = { DESKTOP_APP_NAME, getDesktopUserDataDir };
