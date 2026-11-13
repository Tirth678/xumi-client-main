import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type StatusDay = {
  date: string;
  downtime?: number;
  degraded?: number;
  incidents?: Array<{ title: string; minutes: number }>;
};

type Status = "up" | "degraded" | "down" | "none";

interface StatusBarsProps {
  days: StatusDay[];
  label: string;
  current?: Status;
  maxDays?: number;
  minBarWidth?: number;
  compact?: boolean;
  loading?: boolean;
  locale?: string;
  className?: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function toUtcDate(value: string) {
  return new Date(`${value}T00:00:00Z`);
}

function toDateString(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function useStatusToday() {
  const [today, setToday] = useState<string | null>(null);

  useEffect(() => {
    const update = () => setToday(toDateString(new Date()));
    update();

    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return today;
}

export function fillStatusDays(from: string, to: string, entries: StatusDay[] = []) {
  const byDate = new Map(entries.map((entry) => [entry.date, entry]));
  const start = toUtcDate(from).getTime();
  const end = toUtcDate(to).getTime();
  const days: StatusDay[] = [];

  for (let time = start; time <= end; time += DAY_MS) {
    const date = toDateString(new Date(time));
    days.push(byDate.get(date) ?? { date });
  }

  return days;
}

function getStatus(day: StatusDay): Exclude<Status, "none"> {
  if ((day.downtime ?? 0) > 0) return "down";
  if ((day.degraded ?? 0) > 0) return "degraded";
  return "up";
}

function formatMinutes(minutes: number) {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours}h ${remainder}m` : `${hours}h`;
}

export function StatusBars({
  days,
  label,
  current,
  maxDays = 90,
  minBarWidth = 3,
  compact = false,
  loading = false,
  locale,
  className,
}: StatusBarsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [responsiveMaxDays, setResponsiveMaxDays] = useState(maxDays);
  const visibleDays = useMemo(() => days.slice(-Math.min(maxDays, responsiveMaxDays)), [days, maxDays, responsiveMaxDays]);
  const [selectedIndex, setSelectedIndex] = useState(Math.max(visibleDays.length - 1, 0));
  const selectedRef = useRef<HTMLButtonElement>(null);
  const selected = visibleDays[selectedIndex];
  const status = current && current !== "none" ? current : selected ? getStatus(selected) : "none";
  const downtime = visibleDays.reduce((total, day) => total + (day.downtime ?? 0), 0);
  const uptime = visibleDays.length
    ? Math.max(0, 100 - (downtime / (visibleDays.length * 1440)) * 100)
    : 100;
  const dateFormatter = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

  useEffect(() => {
    setSelectedIndex(Math.max(visibleDays.length - 1, 0));
  }, [visibleDays.length]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof ResizeObserver === "undefined") return;

    const updateVisibleDays = () => {
      const width = element.clientWidth;
      const availableDays = Math.floor(width / (minBarWidth + 2));
      const options = [maxDays, 60, 30].filter((option, index, values) => option <= maxDays && values.indexOf(option) === index);
      setResponsiveMaxDays(options.find((option) => option <= availableDays) ?? Math.min(...options));
    };

    updateVisibleDays();
    const observer = new ResizeObserver(updateVisibleDays);
    observer.observe(element);
    return () => observer.disconnect();
  }, [maxDays, minBarWidth]);

  const selectDay = (index: number) => {
    const nextIndex = Math.max(0, Math.min(index, visibleDays.length - 1));
    setSelectedIndex(nextIndex);
    requestAnimationFrame(() => selectedRef.current?.focus());
  };

  if (loading) {
    return <div className={cn("h-40 animate-pulse rounded-2xl bg-secondary", className)} aria-label="Loading service status" />;
  }

  return (
    <div ref={containerRef} className={cn("obsidian-status-bars rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6", className)}>
      {!compact && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-body text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Service status</p>
            <h3 className="mt-1 font-display text-xl font-bold">{label}</h3>
          </div>
          <div className="text-right">
            <p className="font-display text-2xl font-bold">{uptime.toFixed(2)}%</p>
            <p className="font-body text-xs text-muted-foreground">uptime · {status === "up" ? "Operational" : status === "degraded" ? "Degraded" : "Down"}</p>
          </div>
        </div>
      )}

      <div
        className="flex items-end gap-[2px]"
        role="tablist"
        aria-label={`${label} daily status`}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            selectDay(selectedIndex - 1);
          }
          if (event.key === "ArrowRight") {
            event.preventDefault();
            selectDay(selectedIndex + 1);
          }
        }}
      >
        {visibleDays.map((day, index) => {
          const dayStatus = getStatus(day);
          const isSelected = index === selectedIndex;
          return (
            <button
              key={day.date}
              ref={isSelected ? selectedRef : undefined}
              type="button"
              role="tab"
              tabIndex={isSelected ? 0 : -1}
              aria-selected={isSelected}
              aria-label={`${dateFormatter.format(toUtcDate(day.date))}: ${dayStatus}`}
              title={`${dateFormatter.format(toUtcDate(day.date))} · ${dayStatus}`}
              onClick={() => selectDay(index)}
              className={cn(
                "h-10 min-w-0 flex-1 rounded-sm transition-transform hover:scale-y-110 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
                isSelected && "scale-y-110 ring-2 ring-foreground ring-offset-2"
              )}
              style={{
                minWidth: `${minBarWidth}px`,
                backgroundColor: `var(--obsidian-status-${dayStatus}, ${
                  dayStatus === "up" ? "#22c55e" : dayStatus === "degraded" ? "#f59e0b" : "#ef4444"
                })`,
              }}
            />
          );
        })}
      </div>

      {!compact && selected && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 font-body text-sm">
          <div>
            <p className="font-semibold">{dateFormatter.format(toUtcDate(selected.date))}</p>
            <p className="text-muted-foreground">
              {getStatus(selected) === "up" ? "No incidents reported" : `${selected.incidents?.[0]?.title ?? "Service incident"} · ${formatMinutes((selected.downtime ?? selected.degraded) ?? 0)}`}
            </p>
          </div>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold capitalize">{getStatus(selected)}</span>
        </div>
      )}
    </div>
  );
}
