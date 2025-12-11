// renderer/pengaturan.js

// 1. Pastikan semua modul yang dibutuhkan sudah di-import di atas
const fs = require('fs');
const path = require('path');
const { ipcRenderer } = require('electron');
const bcrypt = require('bcryptjs');
const { app, dialog } = require('@electron/remote'); // Ambil 'dialog' juga di sini

const configPath = path.join(app.getPath('userData'), 'config.json');

// 2. Bungkus semua kode di dalam event listener ini
document.addEventListener('DOMContentLoaded', () => {

  // 3. Deklarasikan semua elemen setelah halaman dimuat
  const npsnEl = document.getElementById('npsn');
  const tokenEl = document.getElementById('token');
  const usernameEl = document.getElementById('username');
  const serverUrlEl = document.getElementById('serverUrl');
  const saveBtn = document.getElementById('saveBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  const statusEl = document.getElementById('status');
  const goToSyncBtn = document.getElementById('goToSyncBtn');
  const newPasswordEl = document.getElementById('newPassword');
  const confirmPasswordEl = document.getElementById('confirmPassword');
  
  // --- MULAI FUNGSI-FUNGSI ---

  function loadConfig() {
    try {
      if (fs.existsSync(configPath)) {
        const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        npsnEl.value = config.npsn || '';
        tokenEl.value = config.token || '';
        usernameEl.value = config.username || '';
        serverUrlEl.value = config.serverUrl || '';
        newPasswordEl.value = '';
        confirmPasswordEl.value = '';
      }
    } catch (error) {
      statusEl.textContent = '❌ Gagal memuat konfigurasi: ' + error.message;
    }
  }

  saveBtn.addEventListener('click', () => {
    // ... (kode saveBtn Anda dari sebelumnya, tidak perlu diubah)
    statusEl.textContent = ''; 
    const buttonText = saveBtn.querySelector('.btn-text');
    const spinner = saveBtn.querySelector('.spinner');
    saveBtn.disabled = true;
    buttonText.textContent = 'Menyimpan...';
    spinner.classList.remove('hidden');

    setTimeout(() => {
      try {
        const newPassword = newPasswordEl.value;
        const confirmPassword = confirmPasswordEl.value;
        const currentConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        
        const newConfig = {
          npsn: npsnEl.value.trim(), token: tokenEl.value.trim(), username: usernameEl.value.trim(),
          serverUrl: serverUrlEl.value.trim(), password: currentConfig.password
        };

        if (newPassword.length > 0) {
          if (newPassword !== confirmPassword) {
            statusEl.textContent = '❌ Konfirmasi password baru tidak cocok!';
            statusEl.style.color = 'red';
            return;
          }
          newConfig.password = bcrypt.hashSync(newPassword, 10);
        }

        fs.writeFileSync(configPath, JSON.stringify(newConfig, null, 2));
        statusEl.textContent = '✅ Konfigurasi berhasil disimpan!';
        statusEl.style.color = 'green';
        newPasswordEl.value = '';
        confirmPasswordEl.value = '';

      } catch (error) {
        statusEl.textContent = '❌ Gagal menyimpan konfigurasi: ' + error.message;
        statusEl.style.color = 'red';
      } finally {
        saveBtn.disabled = false;
        buttonText.textContent = 'Simpan Perubahan';
        spinner.classList.add('hidden');
      }
    }, 500);
  });
  
  logoutBtn.addEventListener('click', () => {
    // ... (kode logoutBtn Anda dengan SweetAlert2, tidak perlu diubah)
    Swal.fire({
      title: 'Anda yakin ingin logout?',
      text: "Semua konfigurasi akan dihapus dan Anda harus setup ulang!",
      icon: 'warning', showCancelButton: true, confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33', confirmButtonText: 'Ya, Logout!', cancelButtonText: 'Batal'
    }).then((result) => {
      if (result.isConfirmed) {
        try {
          if (fs.existsSync(configPath)) { fs.unlinkSync(configPath); }
          ipcRenderer.send('navigate', 'index.html');
        } catch (error) { statusEl.textContent = '❌ Gagal melakukan logout: ' + error.message; }
      }
    });
  });
  
  // Ini adalah listener yang sebelumnya tidak berfungsi
  goToSyncBtn.addEventListener('click', () => {
    ipcRenderer.send('navigate', 'sinkronisasi.html');
  });

  // Panggil fungsi load di akhir
  loadConfig();
});