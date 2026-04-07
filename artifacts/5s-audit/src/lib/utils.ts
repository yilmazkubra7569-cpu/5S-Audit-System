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

export const CATEGORIES = ["1s", "2s", "3s", "4s", "5s", "6s"] as const;
export type Category = typeof CATEGORIES[number];

export const CATEGORY_LABELS: Record<string, string> = {
  "1s": "1S – Sınıflandır",
  "2s": "2S – Sırala & Düzenle",
  "3s": "3S – Sil & Temizle",
  "4s": "4S – Standartlaştır",
  "5s": "5S – Sürdür & Disiplin",
  "6s": "6S – Güvenlik",
};

export const CATEGORY_COLORS: Record<string, string> = {
  "1s": "#EF4444",
  "2s": "#F59E0B",
  "3s": "#10B981",
  "4s": "#3B82F6",
  "5s": "#8B5CF6",
  "6s": "#F26522",
};
