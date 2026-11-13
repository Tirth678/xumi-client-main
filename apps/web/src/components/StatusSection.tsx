import ScrollReveal from "@/components/ScrollReveal";
import { fillStatusDays, StatusBars, useStatusToday } from "@/components/StatusBars";

const incidents = [
  { date: "2026-08-19", downtime: 23, incidents: [{ title: "Routine maintenance", minutes: 23 }] },
  { date: "2026-09-21", degraded: 6, incidents: [{ title: "Elevated response times", minutes: 6 }] },
];

export default function StatusSection() {
  const today = useStatusToday();
  const days = today ? fillStatusDays("2026-08-01", today, incidents) : [];

  return (
    <section id="status" className="bg-background pb-8 pt-16 md:pb-12 md:pt-24">
      <ScrollReveal className="container mx-auto px-4">
        <div className="mx-auto max-w-3xl">
          <div className="mb-8 text-center">
            <p className="font-body text-[11px] font-bold uppercase tracking-[0.2em] text-accent">Always on</p>
            <h2 className="mt-2 font-display text-3xl font-bold md:text-5xl">
              XUMI <span className="text-brand">service status</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl font-body text-muted-foreground">
              Follow the health of the RoboCraft service at a glance. We keep this page updated as XUMI gets ready for launch.
            </p>
          </div>
          <StatusBars label="RoboCraft services" days={days} maxDays={90} loading={!today} />
        </div>
      </ScrollReveal>
    </section>
  );
}
