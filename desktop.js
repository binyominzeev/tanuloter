"use strict";

const { app, BrowserWindow, dialog, protocol } = require("electron");
const path = require("node:path");
const { getResource } = require("./server");

protocol.registerSchemesAsPrivileged([
  { scheme: "tanuloter", privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 850,
    minWidth: 700,
    minHeight: 550,
    title: "Tanulótér",
    backgroundColor: "#f7f8f3",
    icon: path.join(__dirname, "icon.svg"),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (url !== "tanuloter://app/") event.preventDefault();
  });
  mainWindow.loadURL("tanuloter://app/").catch((error) => {
    dialog.showErrorBox("Nem sikerült elindítani a Tanulóteret", error.message);
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    protocol.handle("tanuloter", async (request) => {
      const url = new URL(request.url);
      if (url.hostname !== "app" || request.method !== "GET") {
        return new Response("Not found", { status: 404 });
      }
      try {
        const resource = await getResource(url.pathname);
        return new Response(resource.body, {
          status: resource.status,
          headers: { "Content-Type": resource.type, "Cache-Control": "no-store" },
        });
      } catch (error) {
        console.error(error);
        return new Response("Nem sikerült betölteni a helyi tartalmat.", { status: 500 });
      }
    });
    createWindow();
  }).catch((error) => {
    dialog.showErrorBox("Nem sikerült elindítani a Tanulóteret", error.message);
    app.quit();
  });
  app.on("window-all-closed", () => app.quit());
}
