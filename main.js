// main.js

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const remote = require('@electron/remote/main');

let win; 

function createWindow() {
  win = new BrowserWindow({
    width: 1000,
    height: 750,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    }
  });

  // Aktifkan modul @electron/remote untuk window ini
  remote.enable(win.webContents);

  win.loadFile('renderer/index.html');
}

app.whenReady().then(() => {
  // Panggil initialize() CUKUP SEKALI DI SINI, sebelum membuat window
  remote.initialize(); 
  
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Listener untuk menangani navigasi halaman
ipcMain.on('navigate', (event, page) => {
  if (win) {
    win.loadFile(path.join(__dirname, 'renderer', page));
  }
});