import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function Settings() {
  const [config, setConfig] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const data = window.electron.readConfig();
    setConfig(data);
  }, []);

  const handleReset = () => {
    setIsDeleting(true);
    // Mimic API delay
    setTimeout(() => {
        const success = window.electron.resetConfig();
        if (success) {
            toast.success("Konfigurasi berhasil dihapus", {
                description: "Aplikasi akan dimuat ulang..."
            });
            setTimeout(() => window.electron.reload(), 1500);
        } else {
            setIsDeleting(false);
            toast.error("Gagal menghapus konfigurasi");
        }
    }, 800);
  };

  if (!config) return (
      <div className="flex items-center justify-center h-full">
          <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-slate-800">Pengaturan</h2>
        <p className="text-slate-500">Informasi akun dan konfigurasi aplikasi.</p>
      </div>

      <Card className="hover:shadow-md transition-all duration-300">
        <CardHeader>
          <CardTitle>Profil Operator</CardTitle>
          <CardDescription>Data yang diambil dari Dapodik Lokal.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid w-full items-center gap-1.5">
            <Label>NPSN Sekolah</Label>
            <Input disabled value={config.npsn || ''} className="bg-slate-50" />
          </div>
          <div className="grid w-full items-center gap-1.5">
            <Label>Username Dapodik</Label>
            <Input disabled value={config.username || ''} className="bg-slate-50" />
          </div>
          <div className="grid w-full items-center gap-1.5">
            <Label>Token Registrasi</Label>
            <Input disabled value={config.token || ''} className="font-mono bg-slate-50" />
          </div>
        </CardContent>
      </Card>

      <Card className="border-red-200 bg-red-50/50 hover:bg-red-50 transition-colors">
        <CardHeader>
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <CardTitle className="text-red-700">Zona Bahaya</CardTitle>
          </div>
          <CardDescription className="text-red-600/80">
            Tindakan di bawah ini akan menghapus sesi lokal Anda. Anda perlu login ulang untuk mengakses fitur sinkronisasi.
          </CardDescription>
        </CardHeader>
        <CardContent>
           {!isDeleting ? (
               <Button variant="destructive" onClick={() => {
                   toast("Apakah anda yakin?", {
                       action: {
                           label: "Ya, Hapus",
                           onClick: handleReset
                       },
                       cancel: {
                           label: "Batal",
                           onClick: () => {}
                       },
                       description: "Data konfigurasi akan dihapus permanen.",
                       duration: 5000,
                   })
               }}>
                 Reset Konfigurasi & Logout
               </Button>
           ) : (
               <Button variant="destructive" disabled>
                   <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                   Sedang Menghapus...
               </Button>
           )}
        </CardContent>
      </Card>
    </div>
  );
}
