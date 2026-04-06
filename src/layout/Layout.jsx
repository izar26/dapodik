import React, { useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, RefreshCw, Settings, LogOut, Database, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [config, setConfig] = useState(null);

  useEffect(() => {
    // Load user info for sidebar
    const conf = window.electron.readConfig();
    setConfig(conf);
  }, []);

  const handleLogout = () => {
    // Simple navigation to login, real app might clear session
    navigate('/');
  };

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
    { icon: RefreshCw, label: 'Sinkronisasi', path: '/sync' },
    { icon: Settings, label: 'Pengaturan', path: '/settings' },
  ];

  return (
    <div className="flex h-full bg-slate-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col shadow-sm z-10">
          <div className="p-6 border-b border-slate-100 flex items-center space-x-3">
            <div className="bg-primary/10 p-2 rounded-lg">
              <Database className="w-6 h-6 text-primary" />
            </div>
            <span className="font-bold text-lg text-slate-800">Dapodik Bridge</span>
          </div>

          <nav className="flex-1 p-4 space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => cn(
                  "flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all",
                  isActive 
                    ? "bg-primary text-white shadow-md shadow-blue-200" 
                    : "text-slate-600 hover:bg-slate-50 hover:text-primary"
                )}
              >
                <item.icon className="w-5 h-5" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="p-4 border-t border-slate-100 bg-slate-50/50">
            <div className="flex items-center space-x-3 mb-4 px-2">
              <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center">
                <User className="w-4 h-4 text-slate-500" />
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-semibold text-slate-700 truncate">{config?.username || 'Operator'}</p>
                <p className="text-xs text-slate-500 truncate">{config?.npsn || 'NPSN'}</p>
              </div>
            </div>
            <Button variant="outline" className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50 border-red-100" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Keluar
            </Button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col h-full overflow-hidden relative">
          {/* Header */}
          <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shadow-sm shrink-0">
             <h1 className="text-xl font-bold text-slate-800">
               {navItems.find(i => i.path === location.pathname)?.label || 'Aplikasi'}
             </h1>
             <div className="text-sm text-slate-500">
               v{window.electron?.getAppVersion ? window.electron.getAppVersion() : '1.0.0'}
             </div>
          </header>

          {/* Content Scrollable Area */}
          <div className="flex-1 overflow-y-auto p-8 bg-slate-50/50">
            <div className="max-w-6xl mx-auto page-transition">
              <Outlet />
            </div>
          </div>
        </main>
    </div>
  );
}
