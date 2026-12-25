import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Head from "next/head";
import type { Match } from "../lib/bsm";
import { parseDate, dayKey, formatDate, formatTime } from "../lib/bsm";
import DaySelector from "../components/DaySelector";

const MapView = dynamic(() => import("../components/MapView"), { ssr: false });

// Matches from earlier seasons stay in the database but are not shown.
const FIRST_VISIBLE_SEASON = 2027;

type MatchWithLeague = Match & { leagueName: string; leagueId: string };

function getDayKey(dateStr: string): string {
  return dayKey(parseDate(dateStr));
}

function findNextMatchDay(days: string[]): string | null {
  const now = new Date();
  const today = dayKey(now);
  return days.find((d) => getDayKey(d) === today || parseDate(d) >= now) ?? null;
}

export default function HomePage() {
  const [matches, setMatches] = useState<MatchWithLeague[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/matches")
      .then((r) => {
        if (!r.ok) throw new Error("API error");
        const headerValue = r.headers.get("X-Last-Updated");
        if (headerValue) setLastUpdated(headerValue);
        return r.json();
      })
      .then((allMatches: MatchWithLeague[]) => {
        const data = allMatches.filter((m) => Number(getDayKey(m.time).slice(-4)) >= FIRST_VISIBLE_SEASON);
        setMatches(data);
        setLoading(false);

        // Build sorted unique days
        const dayMap = new Map<string, string>();
        for (const m of data) {
          const key = getDayKey(m.time);
          if (!dayMap.has(key)) dayMap.set(key, m.time);
        }
        const sortedDays = Array.from(dayMap.entries())
          .sort(([, a], [, b]) => parseDate(a).getTime() - parseDate(b).getTime())
          .map(([, time]) => time);

        setSelectedDay(findNextMatchDay(sortedDays) ?? sortedDays[sortedDays.length - 1] ?? null);
      })
      .catch((err) => {
        console.error(err);
        setError("Fehler beim Laden der Spieldaten. Bitte später erneut versuchen.");
        setLoading(false);
      });
  }, []);

  // Sorted unique days (representative time per day key) and match counts,
  // computed in a single pass over `matches` and only recomputed when the
  // match list itself changes (not on every day-selection re-render).
  const { sortedDays, matchCountByDay } = useMemo(() => {
    const dayRepByKey = new Map<string, string>();
    const countByKey = new Map<string, number>();
    for (const m of matches) {
      const key = getDayKey(m.time);
      if (!dayRepByKey.has(key)) dayRepByKey.set(key, m.time);
      countByKey.set(key, (countByKey.get(key) ?? 0) + 1);
    }
    const sortedDays = Array.from(dayRepByKey.entries())
      .sort(([, a], [, b]) => parseDate(a).getTime() - parseDate(b).getTime())
      .map(([, time]) => time);
    const matchCountByDay: Record<string, number> = {};
    dayRepByKey.forEach((rep, key) => {
      matchCountByDay[rep] = countByKey.get(key) ?? 0;
    });
    return { sortedDays, matchCountByDay };
  }, [matches]);

  const nextDay = useMemo(() => findNextMatchDay(sortedDays), [sortedDays]);

  return (
    <>
      <Head>
        <title>Umpire Map – Spielorte Übersicht</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div style={{
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        backgroundColor: "#0f172a",
      }}>
        {/* Header */}
        <header style={{
          padding: "16px 20px 12px",
          backgroundColor: "#0f172a",
          borderBottom: "1px solid #1e293b",
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
        }}>
          <div>
            <h1 style={{ fontSize: "20px", fontWeight: 800, color: "#f1f5f9", letterSpacing: "-0.5px" }}>
              ⚾ UMPIRE MAP
            </h1>
            <p style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
              Spielorte{selectedDay && ` Saison ${getDayKey(selectedDay).slice(-4)}`}
            </p>
            {lastUpdated && (
              <p style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                Aktualisiert: {formatDate(lastUpdated)} {formatTime(lastUpdated)} Uhr
              </p>
            )}
          </div>
          {nextDay && (
            <button
              onClick={() => setSelectedDay(nextDay)}
              aria-pressed={nextDay === selectedDay}
              style={{
                flexShrink: 0,
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #3b82f6",
                cursor: "pointer",
                textAlign: "left",
                fontFamily: "inherit",
                backgroundColor: nextDay === selectedDay ? "#2563eb" : "transparent",
                color: "#ffffff",
              }}
            >
              <span style={{ display: "block", fontSize: "11px", color: nextDay === selectedDay ? "#dbeafe" : "#93c5fd" }}>
                Nächster Spieltag
              </span>
              <span style={{ display: "block", fontSize: "13px", fontWeight: 700, whiteSpace: "nowrap" }}>
                {formatDate(nextDay)}
              </span>
              <span style={{ display: "block", fontSize: "11px", color: nextDay === selectedDay ? "#dbeafe" : "#94a3b8" }}>
                {matchCountByDay[nextDay]} {matchCountByDay[nextDay] === 1 ? "Spiel" : "Spiele"}
              </span>
            </button>
          )}
        </header>

        {/* Day Selector */}
        {!loading && !error && sortedDays.length > 0 && (
          <DaySelector
            days={sortedDays}
            selectedDay={selectedDay}
            nextDay={nextDay}
            matchCountByDay={matchCountByDay}
            onSelect={setSelectedDay}
          />
        )}

        {/* Main content */}
        <main style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {loading && (
            <div style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#64748b",
              fontSize: "15px",
            }}>
              Lade Spiele...
            </div>
          )}

          {error && (
            <div style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "20px",
              textAlign: "center",
              color: "#ef4444",
              fontSize: "14px",
            }}>
              {error}
            </div>
          )}

          {!loading && !error && !selectedDay && (
            <div style={{
              flex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#64748b",
              fontSize: "14px",
            }}>
              Keine Spiele für diesen Tag gefunden.
            </div>
          )}

          {!loading && !error && selectedDay && (
            <MapView matches={matches} selectedDay={selectedDay} />
          )}
        </main>
      </div>
    </>
  );
}
