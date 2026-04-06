import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, School, KeyRound, User, Globe } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('loading'); // loading, setup, login
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Setup Form State
  const [npsn, setNpsn] = useState('');
  const [token, setToken] = useState('');
  const [serverUrl, setServerUrl] = useState('');

  // Login Form State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = () => {
    if (window.electron.configExists()) {
      setMode('login');
      // Auto-fill username if available from config for better UX
      const conf = window.electron.readConfig();
      if (conf?.username) setUsername(conf.username);
    } else {
      setMode('setup');
    }
  };

  const handleNpsnSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await window.electron.checkNpsn(npsn, token, serverUrl);
      
      if (result.success) {
        window.electron.saveConfig(result.data);
        // After save, switch to login or direct dashboard? 
        // Old app went to settings. Let's go to Dashboard directly for better UX, or Login to confirm.
        // Let's go to dashboard directly as we just verified credentials implicitly via token.
        navigate('/dashboard'); 
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError('Terjadi kesalahan sistem.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Simulate small delay for UX
    await new Promise(r => setTimeout(r, 500));

    const result = window.electron.verifyLogin(username, password);
    
    setLoading(false);
    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.message);
    }
  };

  if (mode === 'loading') return null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <Card className="w-full max-w-md shadow-lg border-t-4 border-t-primary">
        <CardHeader className="text-center">
          <div className="mx-auto bg-primary/10 p-3 rounded-full w-fit mb-2">
            <School className="w-8 h-8 text-primary" />
          </div>
          <CardTitle className="text-2xl font-bold text-slate-800">
            {mode === 'setup' ? 'Registrasi Aplikasi' : 'Login Operator'}
          </CardTitle>
          <CardDescription>
            {mode === 'setup' 
              ? 'Masukkan NPSN dan Token untuk menghubungkan data Dapodik.'
              : 'Silakan login menggunakan akun Operator Sekolah.'}
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-md border border-red-200 flex items-center">
              <span className="font-bold mr-2">!</span> {error}
            </div>
          )}

          {mode === 'setup' ? (
            <form onSubmit={handleNpsnSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="npsn">NPSN Sekolah</Label>
                <Input 
                  id="npsn" 
                  placeholder="Contoh: 20501234" 
                  value={npsn}
                  onChange={(e) => setNpsn(e.target.value)}
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="token">Token Registrasi</Label>
                <Input 
                  id="token" 
                  placeholder="Token dari Dapodik Lokal" 
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="serverUrl">URL Server Tujuan</Label>
                <div className="relative">
                   <Globe className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
                   <Input 
                    id="serverUrl" 
                    className="pl-10"
                    placeholder="https://domain-tujuan.com" 
                    value={serverUrl}
                    onChange={(e) => setServerUrl(e.target.value)}
                    disabled={loading}
                    required
                  />
                </div>
                <p className="text-[0.8rem] text-slate-500">Masukkan domain tujuan sinkronisasi (contoh: https://api.sekolah.id).</p>
              </div>
              <Button className="w-full mt-4" type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {loading ? 'Memeriksa...' : 'Verifikasi & Simpan'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
               <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
                  <Input 
                    id="username" 
                    className="pl-10"
                    placeholder="email@sekolah.data" 
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={loading} // Readonly if strict
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
                  <Input 
                    id="password" 
                    type="password"
                    className="pl-10"
                    placeholder="Password Dapodik" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                  />
                </div>
              </div>
              <Button className="w-full mt-4" type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {loading ? 'Masuk...' : 'Masuk Aplikasi'}
              </Button>
            </form>
          )}
        </CardContent>
        <CardFooter className="justify-center">
          {mode === 'login' && (
             <Button variant="link" className="text-xs text-slate-400" onClick={() => setMode('setup')}>
               Reset Konfigurasi (Setup Ulang)
             </Button>
          )}
           {mode === 'setup' && window.electron.configExists() && (
             <Button variant="link" className="text-xs text-slate-400" onClick={() => setMode('login')}>
               Kembali ke Login
             </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
