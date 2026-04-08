import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  ClipboardCheck, 
  History, 
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/new-audit", label: "Yeni Denetim", icon: ClipboardCheck },
  { href: "/history", label: "Denetim Geçmişi", icon: History },
  { href: "/settings", label: "Ayarlar", icon: Settings },
];

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-screen flex flex-col md:flex-row font-sans" style={{ backgroundColor: "#F5F5F5" }}>
      {/* Sidebar */}
      <aside className="w-full md:w-64 text-white flex flex-col shrink-0 sticky top-0 md:h-screen z-20 shadow-2xl" style={{ backgroundColor: "#1C1C1C" }}>
        {/* Logo area */}
        <div className="px-4 pt-5 pb-4 flex flex-col items-center border-b" style={{ borderColor: "#2D2D2D" }}>
          {/* Official Putzmeister logo on white card */}
          <div className="w-full rounded-2xl px-5 py-4 flex flex-col items-center justify-center shadow-inner" style={{ backgroundColor: "#FFFFFF" }}>
            <img
              src="/putzmeister-logo.png"
              alt="Putzmeister"
              className="h-16 w-auto object-contain"
            />
            <div className="mt-2 w-full h-px" style={{ backgroundColor: "#E5E5E5" }} />
            <p className="text-xs font-bold tracking-widest uppercase mt-2" style={{ color: "#F26522", letterSpacing: "0.12em" }}>
              Beton Pompa A.Ş.
            </p>
          </div>
          <div className="flex items-center gap-2 mt-4 w-full justify-center">
            <div className="h-px flex-1" style={{ backgroundColor: "#2D2D2D" }} />
            <p className="text-xs font-bold tracking-widest uppercase px-2 whitespace-nowrap" style={{ color: "#8A8A8A" }}>6S Denetim Sistemi</p>
            <div className="h-px flex-1" style={{ backgroundColor: "#2D2D2D" }} />
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-150 group font-semibold text-sm",
                  isActive 
                    ? "text-white" 
                    : "hover:text-white"
                )}
                style={isActive ? { backgroundColor: "#F26522" } : { color: "#8A8A8A" }}
                onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLElement).style.backgroundColor = "#2D2D2D"; }}
                onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLElement).style.backgroundColor = "transparent"; }}
              >
                <item.icon className={cn("w-5 h-5 shrink-0", isActive ? "text-white" : "")} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        
        <div className="p-4 mt-auto border-t" style={{ borderColor: "#2D2D2D" }}>
          <div className="rounded-lg p-3" style={{ backgroundColor: "#2D2D2D" }}>
            <p className="text-xs mb-1.5 font-semibold uppercase tracking-wider" style={{ color: "#8A8A8A" }}>Sistem Durumu</p>
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-400">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Aktif & Çalışıyor
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 relative">
        {/* Orange top accent bar */}
        <div className="h-1 w-full" style={{ backgroundColor: "#F26522" }} />
        
        <div className="flex-1 p-4 md:p-8 overflow-x-hidden">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
