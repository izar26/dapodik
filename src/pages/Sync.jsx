import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RefreshCw, CheckCircle, XCircle, Clock, Play } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Sync() {
  const [tasks, setTasks] = useState([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [globalProgress, setGlobalProgress] = useState(0);

  useEffect(() => {
    // Load tasks definition
    const initialTasks = window.electron.sync.getTasks().map(t => ({
      ...t,
      status: 'idle', // idle, processing, success, error
      progress: 0,
      details: '-'
    }));
    setTasks(initialTasks);
  }, []);

  const runTask = async (taskId) => {
    // Update UI to processing
    setTasks(prev => prev.map(t => 
      t.id === taskId ? { ...t, status: 'processing', progress: 0, details: 'Memulai...' } : t
    ));

    // Execute via Preload
    const result = await window.electron.sync.runTask(taskId, (prog, msg) => {
       setTasks(prev => prev.map(t => 
         t.id === taskId ? { ...t, progress: prog * 100, details: msg || t.details } : t
       ));
    });

    // Update Result
    setTasks(prev => prev.map(t => 
      t.id === taskId ? { 
        ...t, 
        status: result.success ? 'success' : 'error', 
        progress: 100,
        details: result.details || result.message
      } : t
    ));

    return result.success;
  };

  const handleSyncAll = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    setGlobalProgress(0);

    // Reset all
    setTasks(prev => prev.map(t => ({ ...t, status: 'idle', progress: 0, details: '-' })));

    let completed = 0;
    for (const task of tasks) {
        await runTask(task.id);
        completed++;
        setGlobalProgress((completed / tasks.length) * 100);
    }

    setIsSyncing(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-800">Sinkronisasi Data</h2>
          <p className="text-slate-500">Kirim data Dapodik lokal ke server pusat.</p>
        </div>
        <Button onClick={handleSyncAll} disabled={isSyncing} size="lg">
          {isSyncing ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
          {isSyncing ? 'Sedang Memproses...' : 'Mulai Sinkronisasi Semua'}
        </Button>
      </div>

      {isSyncing && (
        <div className="w-full bg-slate-200 rounded-full h-2.5 mb-6">
          <div className="bg-primary h-2.5 rounded-full transition-all duration-300" style={{ width: `${globalProgress}%` }}></div>
        </div>
      )}

      <div className="grid gap-4">
        {tasks.map((task) => (
          <Card key={task.id} className={cn("transition-colors", task.status === 'processing' ? "border-primary shadow-md" : "")}>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="min-w-[40px] flex justify-center">
                {task.status === 'idle' && <Clock className="text-slate-300" />}
                {task.status === 'processing' && <RefreshCw className="text-primary animate-spin" />}
                {task.status === 'success' && <CheckCircle className="text-green-500" />}
                {task.status === 'error' && <XCircle className="text-red-500" />}
              </div>
              
              <div className="flex-1">
                 <div className="flex justify-between mb-1">
                    <h3 className="font-semibold text-slate-800">{task.name}</h3>
                    <span className={cn(
                      "text-xs font-bold px-2 py-0.5 rounded-full uppercase",
                      task.status === 'idle' && "bg-slate-100 text-slate-500",
                      task.status === 'processing' && "bg-blue-100 text-blue-700",
                      task.status === 'success' && "bg-green-100 text-green-700",
                      task.status === 'error' && "bg-red-100 text-red-700",
                    )}>
                      {task.status}
                    </span>
                 </div>
                 
                 <div className="w-full bg-slate-100 rounded-full h-1.5 mb-2">
                    <div 
                      className={cn("h-1.5 rounded-full transition-all duration-300", 
                        task.status === 'error' ? "bg-red-500" : "bg-primary"
                      )} 
                      style={{ width: `${task.progress}%` }}
                    ></div>
                 </div>
                 
                 <p className="text-xs text-slate-500 truncate" dangerouslySetInnerHTML={{ __html: task.details }} />
              </div>

              <Button 
                variant="ghost" 
                size="sm" 
                disabled={isSyncing || task.status === 'processing'}
                onClick={() => runTask(task.id)}
              >
                Sync
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
