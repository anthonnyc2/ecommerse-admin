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
    <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button 
          onClick={() => setPreset('today')} 
          className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${currentPreset === 'today' ? 'bg-black text-white' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-600'}`}
        >
          Hoy
        </button>
        <button 
          onClick={() => setPreset('week')} 
          className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${currentPreset === 'week' ? 'bg-black text-white' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-600'}`}
        >
          7 días
        </button>
        <button 
          onClick={() => setPreset('month')} 
          className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${currentPreset === 'month' ? 'bg-black text-white' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-600'}`}
        >
          Mes
        </button>
        <button 
          onClick={() => setPreset('lastMonth')} 
          className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${currentPreset === 'lastMonth' ? 'bg-black text-white' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-600'}`}
        >
          Mes Pasado
        </button>
        <button 
          onClick={() => setPreset('all')} 
          className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${currentPreset === 'all' ? 'bg-black text-white' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-600'}`}
        >
          Todo
        </button>
        <button 
          onClick={() => setPreset('custom')} 
          className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${isCustom ? 'bg-black text-white' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-600'}`}
        >
          Personalizado
        </button>
      </div>

      {isCustom && (
        <div className="flex flex-wrap items-end gap-4 pt-2 border-t border-neutral-100">
          <div className="flex flex-col gap-1">
            <label htmlFor="start" className="text-[10px] font-bold uppercase text-neutral-500">Desde</label>
            <input
              type="date"
              id="start"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-md border-neutral-300 text-sm focus:ring-black focus:border-black"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="end" className="text-[10px] font-bold uppercase text-neutral-500">Hasta</label>
            <input
              type="date"
              id="end"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-md border-neutral-300 text-sm focus:ring-black focus:border-black"
            />
          </div>
          <button
            onClick={applyFilters}
            className="px-4 py-2 bg-black text-white text-sm font-semibold rounded-md hover:bg-neutral-800 transition-colors"
          >
            Filtrar
          </button>
        </div>
      )}
    </div>
  );
}
