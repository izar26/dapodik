import React from 'react';
import { Minus, X, Square } from 'lucide-react';

export default function Titlebar() {
  const handleMinimize = () => {
    window.electron.minimize();
  };

  const handleMaximize = () => {
    window.electron.maximize();
  };

  const handleQuit = () => {
    window.electron.quit();
  };

  return (
    <div className="h-8 bg-white border-b border-slate-200 flex items-center justify-between select-none relative z-50" style={{ WebkitAppRegion: 'drag' }}>
      <div className="px-4 text-xs font-medium text-slate-500 flex items-center gap-2">
         <span className="font-bold text-slate-700">Dapodik Bridge</span>
      </div>
      
      <div className="flex items-center h-8" style={{ WebkitAppRegion: 'no-drag' }}>
        <button 
          onClick={handleMinimize}
          className="h-8 w-12 hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-colors flex items-center justify-center focus:outline-none"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button 
          onClick={handleMaximize}
          className="h-8 w-12 hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-colors flex items-center justify-center focus:outline-none"
        >
          <Square className="w-3 h-3" />
        </button>
        <button 
          onClick={handleQuit}
          className="h-8 w-12 hover:bg-red-500 hover:text-white text-slate-500 transition-colors flex items-center justify-center focus:outline-none"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
