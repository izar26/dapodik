const fs = require('fs');
const path = require('path');
const axios = require('axios');
const { ipcRenderer } = require('electron');

const configPath = path.join(require('@electron/remote').app.getPath('userData'), 'config.json');

const secondServerConfig = {
    url: 'https://siakad.hexanusa.com',
    token: 'lNoD7qFg1LggLIO'
};

const syncTasks = [
    { id: 'sekolah', name: 'Data Sekolah', dapodikEndpoint: 'getSekolah', serverPath: '/api/sync/sekolah' },
    { id: 'rombel', name: 'Rombongan Belajar', dapodikEndpoint: 'getRombonganBelajar', serverPath: '/api/sync/rombel' },
    { id: 'siswa', name: 'Peserta Didik', dapodikEndpoint: 'getPesertaDidik', serverPath: '/api/sync/siswa' },
    { id: 'gtk', name: 'GTK', dapodikEndpoint: 'getGtk', serverPath: '/api/sync/gtk' },
    { id: 'pengguna', name: 'Pengguna', dapodikEndpoint: 'getPengguna', serverPath: '/api/sync/pengguna' },
];

document.addEventListener('DOMContentLoaded', () => {
    
    // --- Ambil semua elemen UI ---
    const backBtn = document.getElementById('backBtn');
    const progressContainer = document.getElementById('progress-container');
    const progressBar = document.getElementById('progress-bar');
    const progressText = document.getElementById('progress-text');
    const progressStatusText = document.getElementById('progress-status-text');
    const progressEtr = document.getElementById('progress-etr');
    const syncAllBtn = document.getElementById('sync-all');
    const taskListContainer = document.getElementById('taskList');

    let allSyncButtons = [syncAllBtn];

    // --- Template HTML untuk setiap tugas ---
    taskListContainer.innerHTML = '';
    syncTasks.forEach(task => {
        const taskElement = document.createElement('div');
        taskElement.className = 'bg-gray-50 p-3 rounded-lg grid grid-cols-12 gap-4 items-center';
        taskElement.innerHTML = `
            <div class="col-span-4 font-semibold text-gray-800">${task.name}</div>
            <div class="col-span-2">
                <span id="status-${task.id}" class="status-badge text-xs font-bold uppercase px-2 py-1 rounded-full bg-gray-200 text-gray-700">Menunggu</span>
            </div>
            <div class="col-span-4 text-sm text-gray-600">
                <span id="details-${task.id}" class="truncate">-</span>
                <div id="progress-mini-container-${task.id}" class="w-full bg-gray-200 rounded-full h-1.5 mt-1 hidden">
                    <div id="progress-mini-bar-${task.id}" class="bg-blue-500 h-1.5 rounded-full transition-all duration-150" style="width: 0%"></div>
                </div>
            </div>
            <div class="col-span-2 text-right">
                <button id="sync-btn-${task.id}" class="sync-item-btn bg-white hover:bg-gray-100 text-gray-800 text-xs font-semibold py-1 px-3 border border-gray-300 rounded shadow">
                    Sync
                </button>
            </div>
        `;
        taskListContainer.appendChild(taskElement);
    });
    
    // --- Kumpulan Helper Functions (Tidak ada perubahan) ---
    function updateTaskStatus(taskId, status, message) {
        const statusElement = document.getElementById(`status-${taskId}`);
        if (!statusElement) return;
        statusElement.classList.remove('bg-gray-200', 'text-gray-700', 'bg-blue-200', 'text-blue-800', 'bg-green-200', 'text-green-800', 'bg-red-200', 'text-red-800');
        if (status === 'processing') statusElement.classList.add('bg-blue-200', 'text-blue-800');
        else if (status === 'success') statusElement.classList.add('bg-green-200', 'text-green-800');
        else if (status === 'error') statusElement.classList.add('bg-red-200', 'text-red-800');
        else statusElement.classList.add('bg-gray-200', 'text-gray-700');
        statusElement.textContent = message;
    }

    function updateProgressBar(percentage, statusMessage = '', etrMessage = '') {
        percentage = Math.min(100, Math.max(0, percentage));
        progressBar.style.width = `${percentage}%`;
        progressText.textContent = `${Math.round(percentage)}%`;
        if (statusMessage) progressStatusText.textContent = statusMessage;
        progressEtr.textContent = etrMessage;
    }

    function updateTaskDetails(taskId, details) {
        const detailsElement = document.getElementById(`details-${taskId}`);
        if (detailsElement) detailsElement.innerHTML = details;
    }
    
    function toggleButtons(disabled) {
        allSyncButtons.forEach(btn => {
            if (btn) {
                btn.disabled = disabled;
                btn.style.opacity = disabled ? 0.6 : 1;
            }
        });
    }

    function resetAllStatuses() {
        syncTasks.forEach(task => {
            updateTaskStatus(task.id, 'waiting', 'Menunggu');
            updateTaskDetails(task.id, '-');
            document.getElementById(`progress-mini-container-${task.id}`).classList.add('hidden');
            document.getElementById(`progress-mini-bar-${task.id}`).style.width = '0%';
        });
        progressContainer.classList.add('hidden');
        updateProgressBar(0, '', '');
    }

    async function axiosWithRetry(axiosConfig, retries = 3) {
        for (let i = 0; i < retries; i++) {
            try {
                const response = await axios(axiosConfig);
                return response;
            } catch (error) {
                console.warn(`Attempt ${i + 1} failed for ${axiosConfig.url}. Retrying...`);
                if (i === retries - 1) throw error;
                await new Promise(res => setTimeout(res, 1500));
            }
        }
    }

    // --- LOGIKA INTI YANG DIMODIFIKASI ---
// GANTIKAN SELURUH FUNGSI LAMA DENGAN VERSI FINAL INI
async function processSingleTask(task, config, onProgressUpdate) {
    const CHUNK_SIZE = 500;
    const RETRIES = 2;
    let secondServerFailures = 0;

    try {
        updateTaskDetails(task.id, 'Mengunduh data...');
        onProgressUpdate(0.1);
        
        const dapodikUrl = `http://localhost:5774/WebService/${task.dapodikEndpoint}?npsn=${config.npsn}`;
        const responseDapodik = await axiosWithRetry({
            method: 'get',
            url: dapodikUrl,
            headers: { 'Authorization': `Bearer ${config.token}` }
        }, RETRIES);
        
        onProgressUpdate(0.5);

        // ================== PERBAIKAN UNTUK DATA SEKOLAH ==================
        let dataRows = responseDapodik.data.rows;
        // Cek jika dataRows ada dan BUKAN sebuah array, maka bungkus menjadi array
        if (dataRows && !Array.isArray(dataRows)) {
            dataRows = [dataRows];
        }
        // ==================================================================

        if (!dataRows || dataRows.length === 0) {
            onProgressUpdate(1.0);
            updateTaskDetails(task.id, 'Tidak ada data baru.');
            return { success: true, message: 'Data Dapodik kosong.', details: 'Tidak ada data baru.' };
        }
        
        const totalChunks = Math.ceil(dataRows.length / CHUNK_SIZE);
        
        for (let i = 0; i < totalChunks; i++) {
            const chunk = dataRows.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
            const chunkRange = `${i * CHUNK_SIZE + 1} - ${Math.min((i + 1) * CHUNK_SIZE, dataRows.length)}`;
            const totalData = dataRows.length;
            
            updateTaskDetails(task.id, `[1/2] Mengirim ${chunkRange} dari ${totalData} ke Server Utama...`);

            const finalServerUrl = `${config.serverUrl}${task.serverPath}`;
            await axiosWithRetry({
                method: 'post',
                url: finalServerUrl,
                data: chunk,
                headers: { 'X-Sync-Token': config.token }
            }, RETRIES);
            
            updateTaskDetails(task.id, `[2/2] Mengirim ${chunkRange} dari ${totalData} ke Server Kedua...`);
            
            try {
                const secondServerUrl = `${secondServerConfig.url}${task.serverPath}`;
                await axiosWithRetry({
                    method: 'post',
                    url: secondServerUrl,
                    data: chunk,
                    headers: { 'X-Sync-Token': secondServerConfig.token }
                }, RETRIES);
            } catch (secondServerError) {
                secondServerFailures++;
                console.error(`[PERINGATAN] Gagal mengirim chunk ${i+1} untuk "${task.name}" ke server kedua. Pesan: ${secondServerError.message}`);
            }
            
            const uploadProgress = (i + 1) / totalChunks;
            onProgressUpdate(0.5 + (uploadProgress * 0.5));
        }
        
        onProgressUpdate(1.0);
        
        let finalDetails = `${dataRows.length} data berhasil dikirim.`;
        if (secondServerFailures > 0) {
            finalDetails += `<br><small class="text-orange-500">Info: ${secondServerFailures} dari ${totalChunks} paket data gagal terkirim ke server kedua.</small>`;
        }

        return { success: true, message: 'Sinkronisasi berhasil', details: finalDetails };

    } catch (err) {
        // ... (blok catch tidak perlu diubah, biarkan seperti yang sudah ada)
        onProgressUpdate(1.0);
        let errorMessage;
        if (err.response) {
            errorMessage = `Error Server: ${err.response.status} (${err.response.statusText || 'Status tidak diketahui'})`;
            if(err.response.data && err.response.data.message) {
                errorMessage = err.response.data.message;
            }
        } else if (err.request) {
            if (err.code === 'ECONNREFUSED') {
                errorMessage = 'Koneksi Ditolak. Pastikan WebService Dapodik sudah berjalan.';
            } else if (err.code === 'ETIMEDOUT') {
                errorMessage = 'Koneksi Timeout. Periksa jaringan lokal atau firewall.';
            } else {
                errorMessage = 'Error Jaringan. Tidak ada respons dari tujuan.';
            }
        } else {
            errorMessage = `Error: ${err.message}`;
        }
        console.error(`Error processing ${task.name}:`, err);
        return { success: false, message: 'Terjadi kesalahan.', details: errorMessage };
    }
}
    
    // ... (Sisa kode dari 'displaySyncSummary' sampai akhir TETAP SAMA)

    function displaySyncSummary(results) {
        let htmlContent = '<div class="text-left space-y-2">';
        let successCount = 0;
        let errorCount = 0;
        results.forEach(res => {
            if (res.success) {
                htmlContent += `<div><strong>${res.name}:</strong> <span class="text-green-600">Berhasil</span><br><small>${res.details || res.message}</small></div>`;
                successCount++;
            } else {
                htmlContent += `<div><strong>${res.name}:</strong> <span class="text-red-600">Gagal</span><br><small>${res.details || res.message}</small></div>`;
                errorCount++;
            }
        });
        htmlContent += '</div>';
        
        let title = 'Sinkronisasi Selesai!';
        let icon = 'success';
        if(errorCount > 0 && successCount > 0) {
            title = 'Selesai dengan beberapa kegagalan';
            icon = 'warning';
        } else if (errorCount > 0 && successCount === 0) {
            title = 'Semua Sinkronisasi Gagal';
            icon = 'error';
        }
        
        Swal.fire({ title, html: htmlContent, icon });
    }

    async function runSync(tasksToRun) {
        toggleButtons(true);
        resetAllStatuses();
        progressContainer.classList.remove('hidden');

        try {
            const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
            let finalResults = [];
            
            const taskQueue = tasksToRun === 'all' ? syncTasks : [tasksToRun];
            const totalTasks = taskQueue.length;
            const progressPerTask = 100 / totalTasks;
            let overallProgress = 0;
            const startTime = Date.now();

            for (let i = 0; i < totalTasks; i++) {
                const task = taskQueue[i];
                const taskIndex = i + 1;
                
                const miniProgressContainer = document.getElementById(`progress-mini-container-${task.id}`);
                const miniProgressBar = document.getElementById(`progress-mini-bar-${task.id}`);
                miniProgressContainer.classList.remove('hidden');

                updateTaskStatus(task.id, 'processing', 'Memproses...');
                
                const onProgressUpdate = (taskInternalProgress) => {
                    const progressForThisTask = taskInternalProgress * progressPerTask;
                    const newOverallProgress = overallProgress + progressForThisTask;
                    
                    const statusMessage = `(${taskIndex}/${totalTasks}) Memproses ${task.name}...`;

                    let etrText = '';
                    const elapsedTime = (Date.now() - startTime) / 1000;
                    if (newOverallProgress > 5 && elapsedTime > 2) {
                        const totalEstimatedTime = (elapsedTime / newOverallProgress) * 100;
                        const remainingTime = Math.round(totalEstimatedTime - elapsedTime);
                        if (remainingTime > 0) {
                            const minutes = Math.floor(remainingTime / 60);
                            const seconds = remainingTime % 60;
                            etrText = `~${minutes}m ${seconds}s`;
                        }
                    }
                    
                    updateProgressBar(newOverallProgress, statusMessage, etrText);
                    miniProgressBar.style.width = `${taskInternalProgress * 100}%`;
                };
                
                const result = await processSingleTask(task, config, onProgressUpdate);
                finalResults.push({ name: task.name, ...result });

                overallProgress += progressPerTask;

                if (result.success) {
                    updateTaskStatus(task.id, 'success', 'Selesai');
                    updateTaskDetails(task.id, result.details);
                    miniProgressBar.classList.remove('bg-blue-500');
                    miniProgressBar.classList.add('bg-green-500');
                } else {
                    updateTaskStatus(task.id, 'error', 'Gagal');
                    updateTaskDetails(task.id, `<span class="text-red-500">${result.details}</span>`);
                    miniProgressBar.classList.remove('bg-blue-500');
                    miniProgressBar.classList.add('bg-red-500');
                }
                
                updateProgressBar(overallProgress, `(${taskIndex}/${totalTasks}) ${task.name} selesai.`);
            }
            
            updateProgressBar(100, "Semua tugas selesai!", "");
            displaySyncSummary(finalResults);
        } catch (err) {
            Swal.fire('Error Fatal', `Tidak dapat membaca konfigurasi atau kesalahan tak terduga: ${err.message}`, 'error');
        } finally {
            toggleButtons(false);
        }
    }

    function showConfirmation(taskOrAll) {
        const isSyncAll = taskOrAll === 'all';
        const taskObject = isSyncAll ? null : taskOrAll;
        const title = isSyncAll ? 'Sinkronkan Semua Data?' : `Sinkronkan ${taskObject.name}?`;
        const text = isSyncAll ? 'Proses ini akan mengirim data ke server utama dan server kedua.' : `Hanya data ${taskObject.name} yang akan disinkronkan.`;
        
        Swal.fire({ title, text, icon: 'question', showCancelButton: true, confirmButtonColor: '#3085d6', cancelButtonColor: '#d33', confirmButtonText: 'Ya, Lanjutkan!', cancelButtonText: 'Batal' })
        .then((result) => {
            if (result.isConfirmed) {
                runSync(isSyncAll ? 'all' : taskObject);
            }
        });
    }

    // --- Pasang Event Listeners ---
    syncTasks.forEach(task => {
        const button = document.getElementById(`sync-btn-${task.id}`);
        if (button) {
            allSyncButtons.push(button);
            button.addEventListener('click', () => showConfirmation(task));
        }
    });

    syncAllBtn.addEventListener('click', () => showConfirmation('all'));
    backBtn.addEventListener('click', () => ipcRenderer.send('navigate', 'pengaturan.html'));
});