import type { MetricCardData } from "@/types/web3";

const toneClassName: Record<NonNullable<MetricCardData["tone"]>, string> = {
  default: "text-foreground",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

export function MetricCard({ label, value, hint, tone = "default" }: MetricCardData) {
  return (
    <article className="glass-panel rounded-[1.6rem] p-5">
      <p className="section-title">{label}</p>
      <p className={`mt-3 text-3xl font-semibold tracking-tight ${toneClassName[tone]}`}>{value}</p>
      <p className="mt-2 text-sm leading-6 text-muted">{hint}</p>
    </article>
  );
}
