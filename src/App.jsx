import { Routes, Route } from 'react-router-dom';
import Layout from '@/layout/Layout';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import Sync from '@/pages/Sync';
import Settings from '@/pages/Settings';
import Titlebar from '@/components/layout/Titlebar';
import { Toaster } from 'sonner';

function App() {
  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-50">
      <Titlebar />
      <div className="flex-1 overflow-hidden relative">
        <Routes>
          <Route path="/" element={<Login />} />
          
          {/* Protected Routes */}
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/sync" element={<Sync />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Routes>
      </div>
      <Toaster position="top-right" richColors />
    </div>
  );
}

export default App;
