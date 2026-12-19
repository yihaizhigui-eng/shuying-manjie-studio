const path = require("node:path");
const { app, BrowserWindow, protocol, shell, session } = require("electron");
const { registerDesktopIpc } = require("./desktop-ipc.cjs");
const { getDesktopUserDataDir } = require("./paths.cjs");

const userDataDir = getDesktopUserDataDir();
const localOrigin = "http://127.0.0.1:3100";
app.setPath("userData", userDataDir);
protocol.registerSchemesAsPrivileged([{
  scheme: "shuying-media",
  privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
}]);

let main;
async function createWindow() {
  main = new BrowserWindow({
    width: 1450, height: 950, minWidth: 1024, minHeight: 650,
    autoHideMenuBar: true, backgroundColor: "#0C0C0D",
    webPreferences: { preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  main.webContents.setWindowOpenHandler(({ url }) => {
    if (new URL(url).protocol === "https:") void shell.openExternal(url);
    return { action: "deny" };
  });
  main.webContents.on("will-navigate", (event, url) => {
    if (new URL(url).origin !== localOrigin) event.preventDefault();
  });
  main.on("closed", () => { main = null; });
  await main.loadURL(localOrigin);
}
app.whenReady().then(async () => {
  session.defaultSession.setPermissionRequestHandler((_wc, _name, callback) => callback(false));
  registerDesktopIpc({
    getMainWindow: () => main, userDataDir, resourcesPath: process.resourcesPath,
    logFilePath: "", appRoot: path.resolve(__dirname, ".."),
    relaunch: () => { app.relaunch(); app.quit(); },
  });
  await createWindow();
  app.on("activate", () => { if (!main) void createWindow(); });
});
app.on("window-all-closed", () => app.quit());
