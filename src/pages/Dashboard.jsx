import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Users, GraduationCap, Building2, ArrowRight, Sun, Moon, CloudSun, Wifi } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState({});
  const [loading, setLoading] = useState(true);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 11) return { text: 'Selamat Pagi', icon: Sun };
    if (hour < 15) return { text: 'Selamat Siang', icon: CloudSun };
    if (hour < 18) return { text: 'Selamat Sore', icon: CloudSun };
    return { text: 'Selamat Malam', icon: Moon };
  };

  const { text: greetingText, icon: GreetingIcon } = getGreeting();

  useEffect(() => {
    // Simulate a brief "check" for perceived smoothness, or just fetch
    // In a real app, this might be an async IPC call
    const loadData = async () => {
        try {
            const conf = await window.electron.readConfig(); // Assuming this can be treated as async or fast sync
            if (conf) {
                setUser(conf);
                // Optional: Show welcome toast only once per session (logic omitted for simplicity)
            }
        } catch (e) {
            console.error(e);
            toast.error("Gagal memuat konfigurasi");
        } finally {
            // Small artificial delay to prevent flash of skeleton if it's TOO fast, 
            // or just set immediately. Let's keep it snappy but smooth.
            setTimeout(() => setLoading(false), 300);
        }
    };
    loadData();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-800 flex items-center gap-2">
            {greetingText}
            <GreetingIcon className="w-6 h-6 text-orange-400" />
          </h2>
          {loading ? (
             <Skeleton className="h-4 w-[300px] mt-1" />
          ) : (
             <p className="text-slate-500">Selamat datang kembali, {user.username?.split('@')[0] || 'Operator'}.</p>
          )}
        </div>
        <Button onClick={() => navigate('/sync')}>
          Mulai Sinkronisasi <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="hover:shadow-lg transition-shadow duration-300">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sekolah</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {loading ? (
                <>
                    <Skeleton className="h-8 w-[100px] mb-1" />
                    <Skeleton className="h-3 w-[80px]" />
                </>
            ) : (
                <>
                    <div className="text-2xl font-bold">{user.npsn || '-'}</div>
                    <p className="text-xs text-muted-foreground">NPSN Terdaftar</p>
                </>
            )}
          </CardContent>
        </Card>
        
        {/* Connection Stats */}
        <Card className="hover:shadow-lg transition-shadow duration-300">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Status Koneksi</CardTitle>
            <Wifi className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            {loading ? (
                <>
                    <Skeleton className="h-8 w-[120px] mb-1" />
                    <Skeleton className="h-3 w-[150px]" />
                </>
            ) : (
                <>
                    <div className="flex items-center gap-2">
                        <div className="relative flex h-3 w-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                        </div>
                        <div className="text-2xl font-bold text-green-600">Terhubung</div>
                    </div>
                    <p className="text-xs text-muted-foreground">Dapodik Localhost:5774</p>
                </>
            )}
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow duration-300">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Versi Aplikasi</CardTitle>
            <span className="text-xs font-mono bg-slate-100 px-2 py-1 rounded">v{window.electron?.getAppVersion ? window.electron.getAppVersion() : '1.0'}</span>
          </CardHeader>
          <CardContent>
             {loading ? (
                <>
                    <Skeleton className="h-8 w-[80px] mb-1" />
                    <Skeleton className="h-3 w-[100px]" />
                </>
            ) : (
                <>
                    <div className="text-2xl font-bold">Latest</div>
                    <p className="text-xs text-muted-foreground">System Up to Date</p>
                </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 hover:shadow-lg transition-shadow duration-300">
          <CardHeader>
            <CardTitle>Aktivitas Terakhir</CardTitle>
          </CardHeader>
          <CardContent>
             {loading ? (
                 <Skeleton className="h-[200px] w-full rounded-lg" />
             ) : (
                 <div className="flex flex-col items-center justify-center h-[200px] text-slate-400 bg-slate-50 rounded-lg border border-dashed">
                    <p>Belum ada riwayat sinkronisasi.</p>
                    <Button variant="link" onClick={() => navigate('/sync')}>Lakukan Sekarang</Button>
                 </div>
             )}
          </CardContent>
        </Card>
        
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Informasi Akun</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
             {loading ? (
                 <div className="space-y-4">
                     <div className="flex justify-between border-b pb-2">
                         <Skeleton className="h-4 w-16" />
                         <Skeleton className="h-4 w-32" />
                     </div>
                     <div className="flex justify-between border-b pb-2">
                         <Skeleton className="h-4 w-16" />
                         <Skeleton className="h-4 w-24" />
                     </div>
                     <Skeleton className="h-10 w-full" />
                 </div>
             ) : (
                 <>
                     <div className="flex justify-between border-b pb-2">
                       <span className="text-sm text-slate-500">Username</span>
                       <span className="text-sm font-medium">{user.username}</span>
                     </div>
                     <div className="flex justify-between border-b pb-2">
                       <span className="text-sm text-slate-500">Token ID</span>
                       <span className="text-sm font-mono bg-slate-100 px-1 rounded">{user.token ? `${user.token.substring(0,8)}...` : '-'}</span>
                     </div>
                     <Button variant="outline" className="w-full" onClick={() => navigate('/settings')}>
                       Kelola Pengaturan
                     </Button>
                 </>
             )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
