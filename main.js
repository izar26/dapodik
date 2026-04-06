// main.js

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const remote = require('@electron/remote/main');

let win; 

function createWindow() {
  win = new BrowserWindow({
    width: 1000,
    height: 750,
    frame: false, // Custom Titlebar
    titleBarStyle: 'hidden', // Required for MacOS traffic lights handling if we were on mac, but good practice
    webPreferences: {
      sandbox: false, // REQUIRED for fs/require in preload
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    }
  });

  // Aktifkan modul @electron/remote untuk window ini
  remote.enable(win.webContents);

  // Load hasil build React (Production)
  // Untuk Development, Anda bisa ganti ini ke win.loadURL('http://localhost:5173')
  const indexPath = path.join(__dirname, 'dist', 'index.html');
  win.loadFile(indexPath);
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

// Window Controls
ipcMain.on('app-minimize', () => {
  if (win) win.minimize();
});

ipcMain.on('app-maximize', () => {
  if (win) {
    if (win.isMaximized()) {
      win.unmaximize();
    } else {
      win.maximize();
    }
  }
});

ipcMain.on('app-quit', () => {
  app.quit();
});