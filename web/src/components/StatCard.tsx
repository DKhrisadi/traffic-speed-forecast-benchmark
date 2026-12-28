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
    <div className="surface-card rounded-xl px-5 py-5 flex flex-col justify-between min-h-[116px]">
      <span className="text-[13px] leading-5 text-[#a1a1a6] font-normal">{label}</span>
      <div className="mt-3 font-mono text-[30px] leading-none font-medium tracking-[-0.02em] text-[#ededed] tabular-nums">
        {value}
      </div>
      <div className={`mt-3 font-mono text-[12px] leading-4 tabular-nums ${deltaColor}`}>
        {delta}
      </div>
    </div>
  );
}
