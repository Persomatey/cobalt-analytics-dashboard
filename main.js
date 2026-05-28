const { app, BrowserWindow } = require("electron");
const path = require("path");

// Start your Express server
require("./server.js");

function createWindow()
{
    const win = new BrowserWindow({
        width: 1280,
        height: 720,
        webPreferences:
        {
            nodeIntegration: false
        }
    });

    win.loadURL("http://127.0.0.1:5000");
}

app.whenReady().then(createWindow);