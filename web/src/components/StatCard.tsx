interface StatCardProps {
  label: string;
  value: string;
  delta: string;
  deltaTone?: "neutral" | "positive" | "negative" | "accent";
}

export function StatCard({ label, value, delta, deltaTone = "neutral" }: StatCardProps) {
  const deltaColor =
    deltaTone === "positive"
      ? "text-[#4cc38a]"
      : deltaTone === "negative"
        ? "text-[#e5484d]"
        : deltaTone === "accent"
          ? "text-[#e5a024]"
          : "text-[#85858b]";

  return (
    <div className="space-y-1.5">
      <span className="text-[12.5px] text-[#85858b]">{label}</span>
      <div className="font-display text-[32px] leading-none font-medium tracking-[-0.02em] text-[#ededed] tabular-nums">
        {value}
      </div>
      <div className={`font-mono text-[11.5px] leading-4 tabular-nums ${deltaColor}`}>{delta}</div>
    </div>
  );
}
