"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { TIMEZONE } from "@/lib/utils/date";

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

    // Requerimos importar dynamícamente o tener a toZonedTime configurado.
    // Aunque para no romper la UI client-side, usaremos una aproximación pura con Intl o date-fns-tz.
    // Usaremos Intl nativo si date-fns-tz pesa mucho en el cliente, pero es mejor estandarizar:
    // Creamos una función que saca el año/mes/dia actual de Caracas
    const getCaracasParts = (date: Date) => {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(date);

      const year = parts.find((p) => p.type === "year")?.value;
      const month = parts.find((p) => p.type === "month")?.value;
      const day = parts.find((p) => p.type === "day")?.value;
      return { year: Number(year), month: Number(month) - 1, day: Number(day) };
    };

    const formatDateStr = (y: number, m: number, d: number) => {
      return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    };

    let start = "";
    let end = "";

    const now = new Date();
    const { year: curY, month: curM, day: curD } = getCaracasParts(now);

    const todayStr = formatDateStr(curY, curM, curD);

    if (preset === "today") {
      start = todayStr;
      end = todayStr;
    } else if (preset === "week") {
      const weekAgo = new Date(Date.UTC(curY, curM, curD - 7));
      start = formatDateStr(weekAgo.getUTCFullYear(), weekAgo.getUTCMonth(), weekAgo.getUTCDate());
      end = todayStr;
    } else if (preset === "month") {
      start = formatDateStr(curY, curM, 1);
      // get last day of the month
      const lastDay = new Date(Date.UTC(curY, curM + 1, 0)).getUTCDate();
      end = formatDateStr(curY, curM, lastDay);
    } else if (preset === "lastMonth") {
      const firstDayLastMonth = new Date(Date.UTC(curY, curM - 1, 1));
      const lastDayLastMonth = new Date(Date.UTC(curY, curM, 0));
      start = formatDateStr(
        firstDayLastMonth.getUTCFullYear(),
        firstDayLastMonth.getUTCMonth(),
        firstDayLastMonth.getUTCDate(),
      );
      end = formatDateStr(
        lastDayLastMonth.getUTCFullYear(),
        lastDayLastMonth.getUTCMonth(),
        lastDayLastMonth.getUTCDate(),
      );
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
          <Input
            label="Desde"
            type="date"
            id="start"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            containerClassName="w-auto"
            className="py-1.5 px-3 min-w-[150px]"
          />
          <Input
            label="Hasta"
            type="date"
            id="end"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            containerClassName="w-auto"
            className="py-1.5 px-3 min-w-[150px]"
          />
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
