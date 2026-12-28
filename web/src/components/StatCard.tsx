interface StatCardProps {
  label: string;
  value: string;
  delta: string;
  deltaTone?: "neutral" | "positive" | "negative" | "accent";
}

export function StatCard({ label, value, delta, deltaTone = "neutral" }: StatCardProps) {
  const deltaColor =
    deltaTone === "positive"
      ? "text-[#15803d]"
      : deltaTone === "negative"
        ? "text-[#b91c1c]"
        : deltaTone === "accent"
          ? "text-[#b84314]"
          : "text-[#7b7266]";

  return (
    <div className="space-y-1.5">
      <span className="text-[12.5px] text-[#7b7266]">{label}</span>
      <div className="font-display text-[32px] leading-none font-medium tracking-[-0.02em] text-[#1f1b16] tabular-nums">
        {value}
      </div>
      <div className={`font-mono text-[11.5px] leading-4 tabular-nums ${deltaColor}`}>{delta}</div>
    </div>
  );
}
