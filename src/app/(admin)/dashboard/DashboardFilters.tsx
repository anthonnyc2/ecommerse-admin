"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

export default function DashboardFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [startDate, setStartDate] = useState(searchParams.get("start") || "");
  const [endDate, setEndDate] = useState(searchParams.get("end") || "");
  const [isCustom, setIsCustom] = useState(() => {
    const start = searchParams.get("start");
    const end = searchParams.get("end");
    return !!(start || end) && !searchParams.get("preset");
  });

  // Track the last seen search params to detect external changes (e.g. back button)
  const [prevStart, setPrevStart] = useState(searchParams.get("start"));
  const [prevEnd, setPrevEnd] = useState(searchParams.get("end"));

  if (searchParams.get("start") !== prevStart || searchParams.get("end") !== prevEnd) {
    setPrevStart(searchParams.get("start"));
    setPrevEnd(searchParams.get("end"));
    const newStart = searchParams.get("start") || "";
    const newEnd = searchParams.get("end") || "";
    setStartDate(newStart);
    setEndDate(newEnd);

    // Si no hay parámetros, resetear a no-custom
    if (!newStart && !newEnd) {
      setIsCustom(false);
    }
  }

  const applyFilters = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("preset"); // Remove preset if manually filtering
    if (startDate) params.set("start", startDate);
    else params.delete("start");

    if (endDate) params.set("end", endDate);
    else params.delete("end");

    router.push(`/dashboard?${params.toString()}`);
  };

  const setPreset = (preset: "today" | "week" | "month" | "lastMonth" | "all" | "custom") => {
    if (preset === "custom") {
      setIsCustom(true);
      return;
    }

    setIsCustom(false);
    const now = new Date();
    const formatDate = (date: Date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    let start = "";
    let end = "";

    const todayStr = formatDate(now);

    if (preset === "today") {
      start = todayStr;
      end = todayStr;
    } else if (preset === "week") {
      const weekAgo = new Date();
      weekAgo.setDate(now.getDate() - 7);
      start = formatDate(weekAgo);
      end = todayStr;
    } else if (preset === "month") {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      start = formatDate(monthStart);
      end = formatDate(monthEnd);
    } else if (preset === "lastMonth") {
      const firstDayLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastDayLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      start = formatDate(firstDayLastMonth);
      end = formatDate(lastDayLastMonth);
    }

    setStartDate(start);
    setEndDate(end);

    const params = new URLSearchParams();
    if (preset !== "all") {
      if (start) params.set("start", start);
      if (end) params.set("end", end);
      params.set("preset", preset);
    }
    router.push(`/dashboard?${params.toString()}`);
  };

  const getPreset = () => {
    const preset = searchParams.get("preset");
    if (preset) return preset;
    if (isCustom) return "custom";
    if (!searchParams.get("start") && !searchParams.get("end")) return "month";
    return "";
  };
  const currentPreset = getPreset();

  return (
    <div className="bg-card p-4 rounded-xl border border-card-border shadow-sm space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          onClick={() => setPreset("today")}
          variant={currentPreset === "today" ? "primary" : "outline"}
          tracking="normal"
          size="sm"
          isUppercase={false}
          className="text-xs font-medium"
        >
          Hoy
        </Button>
        <Button
          onClick={() => setPreset("week")}
          variant={currentPreset === "week" ? "primary" : "outline"}
          tracking="normal"
          size="sm"
          isUppercase={false}
          className="text-xs font-medium"
        >
          7 días
        </Button>
        <Button
          onClick={() => setPreset("month")}
          variant={currentPreset === "month" ? "primary" : "outline"}
          tracking="normal"
          size="sm"
          isUppercase={false}
          className="text-xs font-medium"
        >
          Mes
        </Button>
        <Button
          onClick={() => setPreset("lastMonth")}
          tracking="normal"
          variant={currentPreset === "lastMonth" ? "primary" : "outline"}
          size="sm"
          isUppercase={false}
          className="text-xs font-medium"
        >
          Mes Pasado
        </Button>
        <Button
          onClick={() => setPreset("all")}
          variant={currentPreset === "all" ? "primary" : "outline"}
          tracking="normal"
          size="sm"
          isUppercase={false}
          className="text-xs font-medium"
        >
          Todo
        </Button>
        <Button
          onClick={() => setPreset("custom")}
          variant={isCustom ? "primary" : "outline"}
          tracking="normal"
          size="sm"
          isUppercase={false}
          className="text-xs font-medium"
        >
          Personalizado
        </Button>
      </div>

      {isCustom && (
        <div className="flex flex-wrap items-end gap-4 pt-2 border-t border-card-border">
          <div className="flex flex-col gap-1">
            <label htmlFor="start" className="text-[10px] font-bold uppercase text-muted">
              Desde
            </label>
            <input
              type="date"
              id="start"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="rounded-md border-card-border bg-neutral-50 dark:bg-neutral-900 text-foreground text-sm focus:ring-foreground focus:border-foreground"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="end" className="text-[10px] font-bold uppercase text-muted">
              Hasta
            </label>
            <input
              type="date"
              id="end"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="rounded-md border-card-border bg-neutral-50 dark:bg-neutral-900 text-foreground text-sm focus:ring-foreground focus:border-foreground"
            />
          </div>
          <Button
            onClick={applyFilters}
            variant="primary"
            size="sm"
            isUppercase={false}
            tracking="normal"
          >
            Filtrar
          </Button>
        </div>
      )}
    </div>
  );
}
