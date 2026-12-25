import React, { useEffect, useMemo, useRef } from "react";
import { parseDate, dayKey, monthKey } from "../lib/bsm";

interface Props {
  days: string[];
  selectedDay: string | null;
  nextDay: string | null;
  matchCountByDay: Record<string, number>;
  onSelect: (day: string) => void;
}

// Blue is left out on purpose: it marks the selected day.
const MONTHS = [
  { name: "Jan", color: "#94a3b8" },
  { name: "Feb", color: "#c084fc" },
  { name: "Mär", color: "#2dd4bf" },
  { name: "Apr", color: "#4ade80" },
  { name: "Mai", color: "#fb923c" },
  { name: "Jun", color: "#f472b6" },
  { name: "Jul", color: "#facc15" },
  { name: "Aug", color: "#f87171" },
  { name: "Sep", color: "#a3e635" },
  { name: "Okt", color: "#d6a06c" },
  { name: "Nov", color: "#e879f9" },
  { name: "Dez", color: "#fda4af" },
];

const rowStyle: React.CSSProperties = {
  display: "flex",
  gap: "8px",
  overflowX: "auto",
  padding: "10px 16px",
  scrollbarWidth: "thin",
  scrollbarColor: "#334155 #0f172a",
};

const buttonStyle: React.CSSProperties = {
  flexShrink: 0,
  borderRadius: "8px",
  cursor: "pointer",
  fontFamily: "inherit",
  fontSize: "13px",
  whiteSpace: "nowrap",
  transition: "background-color 0.15s, color 0.15s",
};

function getMonthKey(day: string): string {
  return monthKey(parseDate(day));
}

function getMonth(key: string) {
  const [month, year] = key.split(".");
  const { name, color } = MONTHS[Number(month) - 1];
  return { label: `${name} ${year}`, color };
}

function formatDayLabel(day: string): string {
  const date = parseDate(day);
  const weekday = date.toLocaleDateString("de-DE", { weekday: "short", timeZone: "Europe/Berlin" });
  return `${weekday}, ${dayKey(date).slice(0, 3)}`;
}

export default function DaySelector({ days, selectedDay, nextDay, matchCountByDay, onSelect }: Props) {
  const activeDayRef = useRef<HTMLButtonElement>(null);
  const activeMonthRef = useRef<HTMLButtonElement>(null);

  const daysByMonth = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const day of days) {
      const key = getMonthKey(day);
      const list = map.get(key);
      if (list) list.push(day);
      else map.set(key, [day]);
    }
    return map;
  }, [days]);

  useEffect(() => {
    activeMonthRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
    activeDayRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [selectedDay]);

  const activeMonth = selectedDay ? getMonthKey(selectedDay) : null;
  const activeColor = activeMonth ? getMonth(activeMonth).color : "#334155";

  function selectMonth(monthDays: string[]) {
    onSelect(nextDay && monthDays.includes(nextDay) ? nextDay : monthDays[0]);
  }

  return (
    <div style={{ flexShrink: 0, backgroundColor: "#0f172a", borderBottom: "1px solid #1e293b" }}>
      <div style={rowStyle}>
        {Array.from(daysByMonth.entries()).map(([key, monthDays]) => {
          const isActive = key === activeMonth;
          const { label, color } = getMonth(key);
          return (
            <button
              key={key}
              ref={isActive ? activeMonthRef : undefined}
              onClick={() => selectMonth(monthDays)}
              aria-pressed={isActive}
              title={`${monthDays.length} ${monthDays.length === 1 ? "Spieltag" : "Spieltage"}`}
              style={{
                ...buttonStyle,
                padding: "6px 14px",
                fontWeight: 700,
                border: `1px solid ${color}${isActive ? "" : "55"}`,
                backgroundColor: isActive ? color : `${color}22`,
                color: isActive ? "#0f172a" : color,
              }}
            >
              {label} ({monthDays.length})
            </button>
          );
        })}
      </div>

      <div style={{ ...rowStyle, backgroundColor: `${activeColor}1a`, borderTop: `2px solid ${activeColor}` }}>
        {(activeMonth ? daysByMonth.get(activeMonth) ?? [] : []).map((day) => {
          const isActive = day === selectedDay;
          return (
            <button
              key={day}
              ref={isActive ? activeDayRef : undefined}
              onClick={() => onSelect(day)}
              aria-pressed={isActive}
              style={{
                ...buttonStyle,
                padding: "8px 14px",
                fontWeight: isActive ? 700 : 500,
                border: "none",
                backgroundColor: isActive ? "#2563eb" : `${activeColor}26`,
                color: isActive ? "#ffffff" : "#e2e8f0",
              }}
            >
              {formatDayLabel(day)}
              <span style={{
                marginLeft: "6px",
                padding: "2px 6px",
                borderRadius: "10px",
                fontSize: "11px",
                backgroundColor: isActive ? "rgba(255,255,255,0.2)" : "#0f172a80",
                color: isActive ? "#ffffff" : "#cbd5e1",
              }}>
                {matchCountByDay[day] ?? 0}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
