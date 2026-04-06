const { contextBridge, ipcRenderer } = require('electron');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const bcrypt = require('bcryptjs');
const remote = require('@electron/remote');

// --- Setup Path ---
const userDataPath = remote.app.getPath('userData');
const configPath = path.join(userDataPath, 'config.json');

// --- Performance Helper ---
// Fungsi ini memberi jeda 0ms ke Event Loop, membiarkan UI React me-render frame
// sebelum lanjut ke proses berat berikutnya. Mencegah "Not Responding".
const yieldToMain = () => new Promise(resolve => setTimeout(resolve, 0));

// --- Error Helper ---
const translateError = (error) => {
  const msg = error.message || '';
  if (msg.includes('Network Error')) return "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.";
  if (msg.includes('ECONNREFUSED')) return "Gagal menghubungi server tujuan. Pastikan server aktif.";
  if (msg.includes('ETIMEDOUT')) return "Koneksi waktu habis (timeout). Sinyal mungkin lemah.";
  if (msg.includes('404')) return "Alamat URL tidak ditemukan (404).";
  if (msg.includes('500')) return "Terjadi kesalahan internal pada server (500).";
  if (msg.includes('401') || msg.includes('403')) return "Akses ditolak. Token atau password mungkin salah.";
  
  // Axios response handling
  if (error.response) {
      if (error.response.status === 404) return "Data atau alamat tidak ditemukan di server.";
      if (error.response.status >= 500) return "Server mengalami gangguan internal.";
      if (error.response.data && error.response.data.message) return error.response.data.message;
  }

  return msg || "Terjadi kesalahan yang tidak diketahui.";
};

// --- API Definition ---
const electronAPI = {
  // 1. Config Management
  configExists: () => fs.existsSync(configPath),
  
  readConfig: () => {
    try {
      if (fs.existsSync(configPath)) {
        return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      }
    } catch (e) {
      console.error("Config Read Error:", e);
    }
    return null;
  },
  
  saveConfig: (data) => {
    try {
      fs.writeFileSync(configPath, JSON.stringify(data, null, 2));
      return true;
    } catch (e) {
      console.error("Config Save Error:", e);
      throw e;
    }
  },
  
  resetConfig: () => {
    try {
        if(fs.existsSync(configPath)) fs.unlinkSync(configPath);
        return true;
    } catch (e) {
        return false;
    }
  },

  // 2. Auth & Business Logic
  checkNpsn: async (npsn, token, serverUrl) => {
    try {
      const res = await axios.get(`http://localhost:5774/WebService/getPengguna?npsn=${npsn}`, { 
        headers: { Authorization: `Bearer ${token}` } 
      });

      if (!res.data || !Array.isArray(res.data.rows)) {
        throw new Error("Format respons Dapodik tidak valid (rows missing).");
      }

      const operator = res.data.rows.find(u => u.peran_id_str === 'Operator Sekolah');
      
      if (!operator || !operator.username || !operator.password) {
        throw new Error("Operator Sekolah tidak ditemukan di Dapodik Lokal.");
      }

      // Pastikan URL tidak diakhiri slash agar konsisten
      const cleanUrl = serverUrl ? serverUrl.replace(/\/$/, "") : "";

      return {
        success: true,
        data: {
          npsn, 
          token,
          username: operator.username.split('@')[0],
          password: operator.password,
          serverUrl: cleanUrl
        }
      };
    } catch (error) {
      return { success: false, message: translateError(error) };
    }
  },

  verifyLogin: (inputUsername, inputPassword) => {
    try {
      if (!fs.existsSync(configPath)) return { success: false, message: "Konfigurasi hilang." };
      const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      
      if (inputUsername === config.username && bcrypt.compareSync(inputPassword, config.password)) {
        return { success: true };
      }
      return { success: false, message: "Username atau Password salah." };
    } catch (e) {
      return { success: false, message: "Error sistem saat login." };
    }
  },

  // 3. Synchronization Module (Optimized)
  sync: {
    getTasks: () => [
        { id: 'sekolah', name: 'Data Sekolah', dapodikEndpoint: 'getSekolah', serverPath: '/api/sync/sekolah' },
        { id: 'rombel', name: 'Rombongan Belajar', dapodikEndpoint: 'getRombonganBelajar', serverPath: '/api/sync/rombel' },
        { id: 'siswa', name: 'Peserta Didik', dapodikEndpoint: 'getPesertaDidik', serverPath: '/api/sync/siswa' },
        { id: 'gtk', name: 'GTK', dapodikEndpoint: 'getGtk', serverPath: '/api/sync/gtk' },
        { id: 'pengguna', name: 'Pengguna', dapodikEndpoint: 'getPengguna', serverPath: '/api/sync/pengguna' },
    ],

    runTask: async (taskId, onProgress) => {
      // Definisi ulang task di scope ini (atau bisa dipindah ke variabel luar)
      const tasksDefs = [
          { id: 'sekolah', name: 'Data Sekolah', dapodikEndpoint: 'getSekolah', serverPath: '/api/sync/sekolah' },
          { id: 'rombel', name: 'Rombongan Belajar', dapodikEndpoint: 'getRombonganBelajar', serverPath: '/api/sync/rombel' },
          { id: 'siswa', name: 'Peserta Didik', dapodikEndpoint: 'getPesertaDidik', serverPath: '/api/sync/siswa' },
          { id: 'gtk', name: 'GTK', dapodikEndpoint: 'getGtk', serverPath: '/api/sync/gtk' },
          { id: 'pengguna', name: 'Pengguna', dapodikEndpoint: 'getPengguna', serverPath: '/api/sync/pengguna' },
      ];
      
      const task = tasksDefs.find(t => t.id === taskId);
      if (!task) return { success: false, message: 'Tugas tidak valid.' };

      // Helper: Axios Retry
      async function axiosWithRetry(axiosConfig, retries = 3) {
          for (let i = 0; i < retries; i++) {
              try {
                  return await axios(axiosConfig);
              } catch (error) {
                  if (i === retries - 1) throw error;
                  await new Promise(res => setTimeout(res, 1000));
              }
          }
      }

      const secondServerConfig = {
          url: 'https://siakad.hexanusa.com',
          token: 'lNoD7qFg1LggLIO'
      };
      
      const CHUNK_SIZE = 200; // Perkecil chunk agar UI update lebih sering
      const RETRIES = 2;
      let secondServerFailures = 0;

      try {
        if (!fs.existsSync(configPath)) throw new Error("Konfigurasi belum diset.");
        const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

        onProgress(0.05, 'Menghubungkan Dapodik...');
        await yieldToMain(); // Unblock UI

        const dapodikUrl = `http://localhost:5774/WebService/${task.dapodikEndpoint}?npsn=${config.npsn}`;
        const responseDapodik = await axiosWithRetry({
            method: 'get',
            url: dapodikUrl,
            headers: { 'Authorization': `Bearer ${config.token}` }
        }, RETRIES);
        
        onProgress(0.2, 'Menganalisis data...');
        await yieldToMain();

        let dataRows = responseDapodik.data.rows;
        if (dataRows && !Array.isArray(dataRows)) dataRows = [dataRows]; // Safety Check

        if (!dataRows || dataRows.length === 0) {
            onProgress(1.0, 'Selesai (Data Kosong)');
            return { success: true, message: 'Data Dapodik kosong.', details: 'Tidak ada data untuk dikirim.' };
        }
        
        const totalChunks = Math.ceil(dataRows.length / CHUNK_SIZE);
        
        for (let i = 0; i < totalChunks; i++) {
            const chunk = dataRows.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
            const chunkInfo = `${(i * CHUNK_SIZE) + 1}-${Math.min((i + 1) * CHUNK_SIZE, dataRows.length)}`;
            
            // Update UI & Unblock
            onProgress(0.2 + ((i / totalChunks) * 0.7), `Mengirim ${chunkInfo} dari ${dataRows.length}...`);
            await yieldToMain(); 

            // Server 1
            const finalServerUrl = `${config.serverUrl}${task.serverPath}`;
            await axiosWithRetry({
                method: 'post',
                url: finalServerUrl,
                data: chunk,
                headers: { 'X-Sync-Token': config.token }
            }, RETRIES);
            
            // Server 2 (Backup)
            try {
                const secondServerUrl = `${secondServerConfig.url}${task.serverPath}`;
                await axiosWithRetry({
                    method: 'post',
                    url: secondServerUrl,
                    data: chunk,
                    headers: { 'X-Sync-Token': secondServerConfig.token }
                }, RETRIES);
            } catch (e) {
                secondServerFailures++;
                console.warn(`Backup server fail (chunk ${i}):`, e.message);
            }
        }
        
        onProgress(1.0, 'Selesai');
        
        let details = `${dataRows.length} data berhasil diproses.`;
        if (secondServerFailures > 0) details += ` (Server backup gagal: ${secondServerFailures} paket).`;

        return { success: true, message: 'Sinkronisasi Berhasil', details };

      } catch (err) {
        console.error("Sync Task Error:", err);
        return { success: false, message: 'Gagal', details: translateError(err) };
      }
    }
  },

  // 4. Utils
  getAppVersion: () => require('electron').remote?.app.getVersion() || '1.0.0', // Fallback if remote fails, or pass via ipcMain
  quit: () => ipcRenderer.send('app-quit'),
  minimize: () => ipcRenderer.send('app-minimize'),
  maximize: () => ipcRenderer.send('app-maximize'),
  reload: () => location.reload(), // Penting untuk Settings page
};

// --- EXPOSE SECURE API ---
// Karena contextIsolation: true, kita WAJIB pakai contextBridge
contextBridge.exposeInMainWorld('electron', electronAPI);