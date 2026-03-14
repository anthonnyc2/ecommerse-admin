'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

export default function DashboardFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [startDate, setStartDate] = useState(searchParams.get('start') || '');
  const [endDate, setEndDate] = useState(searchParams.get('end') || '');
  const [isCustom, setIsCustom] = useState(() => {
    const start = searchParams.get('start');
    const end = searchParams.get('end');
    return !!(start || end) && !searchParams.get('preset');
  });

  // Track the last seen search params to detect external changes (e.g. back button)
  const [prevStart, setPrevStart] = useState(searchParams.get('start'));
  const [prevEnd, setPrevEnd] = useState(searchParams.get('end'));

  if (searchParams.get('start') !== prevStart || searchParams.get('end') !== prevEnd) {
    setPrevStart(searchParams.get('start'));
    setPrevEnd(searchParams.get('end'));
    const newStart = searchParams.get('start') || '';
    const newEnd = searchParams.get('end') || '';
    setStartDate(newStart);
    setEndDate(newEnd);
    
    // Si no hay parámetros, resetear a no-custom
    if (!newStart && !newEnd) {
      setIsCustom(false);
    }
  }

  const applyFilters = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('preset'); // Remove preset if manually filtering
    if (startDate) params.set('start', startDate);
    else params.delete('start');
    
    if (endDate) params.set('end', endDate);
    else params.delete('end');

    router.push(`/dashboard?${params.toString()}`);
  };

  const setPreset = (preset: 'today' | 'week' | 'month' | 'lastMonth' | 'all' | 'custom') => {
    if (preset === 'custom') {
      setIsCustom(true);
      return;
    }

    setIsCustom(false);
    const now = new Date();
    const formatDate = (date: Date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    let start = '';
    let end = '';

    const todayStr = formatDate(now);

    if (preset === 'today') {
      start = todayStr;
      end = todayStr;
    } else if (preset === 'week') {
      const weekAgo = new Date();
      weekAgo.setDate(now.getDate() - 7);
      start = formatDate(weekAgo);
      end = todayStr;
    } else if (preset === 'month') {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      start = formatDate(monthStart);
      end = formatDate(monthEnd);
    } else if (preset === 'lastMonth') {
      const firstDayLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastDayLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      start = formatDate(firstDayLastMonth);
      end = formatDate(lastDayLastMonth);
    }

    setStartDate(start);
    setEndDate(end);
    
    const params = new URLSearchParams();
    if (preset !== 'all') {
      if (start) params.set('start', start);
      if (end) params.set('end', end);
      params.set('preset', preset);
    }
    router.push(`/dashboard?${params.toString()}`);
  };

  const currentPreset = searchParams.get('preset') || (isCustom ? 'custom' : (!searchParams.get('start') && !searchParams.get('end') ? 'month' : ''));

  return (
    <div className="bg-card p-4 rounded-xl border border-card-border shadow-sm space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button 
          onClick={() => setPreset('today')} 
          className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${currentPreset === 'today' ? 'bg-foreground text-background shadow-md' : 'bg-neutral-50 dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-muted hover:text-foreground border border-card-border'}`}
        >
          Hoy
        </button>
        <button 
          onClick={() => setPreset('week')} 
          className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${currentPreset === 'week' ? 'bg-foreground text-background shadow-md' : 'bg-neutral-50 dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-muted hover:text-foreground border border-card-border'}`}
        >
          7 días
        </button>
        <button 
          onClick={() => setPreset('month')} 
          className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${currentPreset === 'month' ? 'bg-foreground text-background shadow-md' : 'bg-neutral-50 dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-muted hover:text-foreground border border-card-border'}`}
        >
          Mes
        </button>
        <button 
          onClick={() => setPreset('lastMonth')} 
          className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${currentPreset === 'lastMonth' ? 'bg-foreground text-background shadow-md' : 'bg-neutral-50 dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-muted hover:text-foreground border border-card-border'}`}
        >
          Mes Pasado
        </button>
        <button 
          onClick={() => setPreset('all')} 
          className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${currentPreset === 'all' ? 'bg-foreground text-background shadow-md' : 'bg-neutral-50 dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-muted hover:text-foreground border border-card-border'}`}
        >
          Todo
        </button>
        <button 
          onClick={() => setPreset('custom')} 
          className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${isCustom ? 'bg-foreground text-background shadow-md' : 'bg-neutral-50 dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-muted hover:text-foreground border border-card-border'}`}
        >
          Personalizado
        </button>
      </div>

      {isCustom && (
        <div className="flex flex-wrap items-end gap-4 pt-2 border-t border-card-border">
          <div className="flex flex-col gap-1">
            <label htmlFor="start" className="text-[10px] font-bold uppercase text-muted">Desde</label>
            <input
              type="date"
              id="start"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-md border-card-border bg-neutral-50 dark:bg-neutral-900 text-foreground text-sm focus:ring-foreground focus:border-foreground"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="end" className="text-[10px] font-bold uppercase text-muted">Hasta</label>
            <input
              type="date"
              id="end"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-md border-card-border bg-neutral-50 dark:bg-neutral-900 text-foreground text-sm focus:ring-foreground focus:border-foreground"
            />
          </div>
          <button
            onClick={applyFilters}
            className="px-4 py-2 bg-foreground text-background text-sm font-semibold rounded-md hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
          >
            Filtrar
          </button>
        </div>
      )}
    </div>
  );
}
