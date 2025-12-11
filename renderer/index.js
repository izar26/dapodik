const { ipcRenderer } = require('electron');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { app } = require('@electron/remote');

// --- Path Konfigurasi ---
const configPath = path.join(app.getPath('userData'), 'config.json');

// --- Elemen-elemen Halaman ---
const statusEl = document.getElementById('status');
const npsnForm = document.getElementById('npsn-login-form');
const npsnInput = document.getElementById('npsn');
const tokenInput = document.getElementById('token');
const npsnLoginBtn = document.getElementById('npsnLoginBtn');
const userPassForm = document.getElementById('user-pass-login-form');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const userPassLoginBtn = document.getElementById('userPassLoginBtn');

// --- Logika Startup ---
document.addEventListener('DOMContentLoaded', () => {
  if (fs.existsSync(configPath)) {
    userPassForm.style.display = 'block';
  } else {
    npsnForm.style.display = 'block';
  }
});

// --- Event Listener untuk Tombol Login NPSN & Token (DIPERBARUI) ---
npsnLoginBtn.addEventListener('click', async () => {
  const npsn = npsnInput.value.trim();
  const token = tokenInput.value.trim();
  const buttonText = npsnLoginBtn.querySelector('.btn-text');
  const spinner = npsnLoginBtn.querySelector('.spinner');

  if (!npsn || !token) {
    statusEl.textContent = "❌ NPSN dan Token wajib diisi.";
    return;
  }

  statusEl.textContent = "";
  npsnLoginBtn.disabled = true;
  buttonText.textContent = 'Memeriksa...';
  spinner.classList.remove('hidden');

  try {
    const res = await axios.get(`http://localhost:5774/WebService/getPengguna?npsn=${npsn}`, { headers: { Authorization: `Bearer ${token}` } });

    if (!res.data || !Array.isArray(res.data.rows)) {
      console.error("Struktur respons dari Dapodik tidak valid:", res.data);
      throw new Error("Respons dari Dapodik tidak valid atau kosong.");
    }

    const operator = res.data.rows.find(u => u.peran_id_str === 'Operator Sekolah');
    
    // PENGECEKAN BARU: Pastikan operator dan datanya lengkap sebelum menulis file
    if (!operator || !operator.username || !operator.password) {
      console.error("Data operator tidak lengkap:", operator);
      throw new Error("Data operator sekolah tidak ditemukan atau tidak lengkap.");
    }
    
    const config = { 
      npsn, token,
      username: operator.username.split('@')[0],
      password: operator.password,
      serverUrl: ""
    };

    // Hanya tulis file jika semua data valid
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));

    ipcRenderer.send('navigate', 'pengaturan.html');

  } catch (err) {
    statusEl.textContent = "❌ Gagal: " + err.message;
  } finally {
    npsnLoginBtn.disabled = false;
    buttonText.textContent = 'Simpan & Lanjutkan';
    spinner.classList.add('hidden');
  }
});

// --- Event Listener untuk Tombol Login Username & Password (DIPERBARUI) ---
userPassLoginBtn.addEventListener('click', () => {
  const username = usernameInput.value.trim();
  const password = passwordInput.value;
  const buttonText = userPassLoginBtn.querySelector('.btn-text');
  const spinner = userPassLoginBtn.querySelector('.spinner');

  if (!username || !password) {
    statusEl.textContent = "❌ Username dan Password wajib diisi.";
    return;
  }
  
  statusEl.textContent = "";
  userPassLoginBtn.disabled = true;
  buttonText.textContent = 'Loading...';
  spinner.classList.remove('hidden');

  // Dihilangkan setTimeout untuk menyederhanakan dan menghindari macet
  try {
    const configData = fs.readFileSync(configPath, 'utf-8');
    const config = JSON.parse(configData); // Error akan terjadi di sini jika file kosong/rusak

    if (username === config.username && bcrypt.compareSync(password, config.password)) {
      ipcRenderer.send('navigate', 'pengaturan.html');
    } else {
      statusEl.textContent = "❌ Username atau Password salah.";
    }
  } catch (error) {
    statusEl.textContent = "❌ Gagal membaca file konfigurasi. Silakan setup awal lagi.";
    // Sarankan untuk hapus file jika rusak
    console.error("Gagal membaca atau parse config.json:", error);
  } finally {
    userPassLoginBtn.disabled = false;
    buttonText.textContent = 'Login';
    spinner.classList.add('hidden');
  }
});