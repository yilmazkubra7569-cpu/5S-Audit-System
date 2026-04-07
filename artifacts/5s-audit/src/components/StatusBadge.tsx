import { getScoreColorStatus } from "@/lib/utils";
import { cn } from "@/lib/utils";

export function StatusBadge({ percentage, className }: { percentage: number, className?: string }) {
  const status = getScoreColorStatus(percentage);
  
  return (
    <div className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border shadow-sm", status.bg, status.text, status.border, className)}>
      <span className={cn("w-1.5 h-1.5 rounded-full mr-1.5", status.badge)} />
      {status.label} ({Math.round(percentage)} puan)
    </div>
  );
}
