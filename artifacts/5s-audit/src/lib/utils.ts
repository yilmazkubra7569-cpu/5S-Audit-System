import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getScoreColorStatus(percentage: number) {
  if (percentage >= 90) return { bg: "bg-emerald-100", text: "text-emerald-700", border: "border-emerald-200", badge: "bg-emerald-500", label: "Mükemmel" };
  if (percentage >= 75) return { bg: "bg-orange-100", text: "text-orange-700", border: "border-orange-200", badge: "bg-orange-500", label: "İyi" };
  if (percentage >= 50) return { bg: "bg-yellow-100", text: "text-yellow-700", border: "border-yellow-200", badge: "bg-yellow-500", label: "Orta" };
  return { bg: "bg-red-100", text: "text-red-700", border: "border-red-200", badge: "bg-red-500", label: "Kritik" };
}

export const CATEGORY_LABELS: Record<string, string> = {
  seiri: "1S: Sınıfla (Seiri)",
  seiton: "2S: Sırala (Seiton)",
  seiso: "3S: Sil Süpür (Seiso)",
  seiketsu: "4S: Standartlaştır (Seiketsu)",
  shitsuke: "5S: Sürdür (Shitsuke)"
};
