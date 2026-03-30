import { useAuditStats } from "@/hooks/use-audits";
import { Layout } from "@/components/Layout";
import { StatusBadge } from "@/components/StatusBadge";
import { getScoreColorStatus } from "@/lib/utils";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell
} from 'recharts';
import { format, parseISO } from "date-fns";
import { tr } from "date-fns/locale";
import { Factory, TrendingUp, AlertTriangle, ShieldCheck, ClipboardCheck } from "lucide-react";

export default function Dashboard() {
  const { data: stats, isLoading, isError } = useAuditStats(30);

  if (isLoading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-600"></div>
        </div>
      </Layout>
    );
  }

  if (isError || !stats) {
    return (
      <Layout>
        <div className="bg-red-50 text-red-600 p-6 rounded-2xl border border-red-200 shadow-sm flex items-center gap-4">
          <AlertTriangle className="w-8 h-8" />
          <div>
            <h3 className="font-bold text-lg">Veri Yüklenemedi</h3>
            <p>İstatistikler alınırken bir sorun oluştu. Lütfen bağlantınızı kontrol edin.</p>
          </div>
        </div>
      </Layout>
    );
  }

  const avgStatus = getScoreColorStatus(stats.avgScore);

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-slate-900">Fabrika Genel Bakış</h1>
        <p className="text-slate-500 mt-1">Son 30 günlük 5S denetim performans raporu</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Total Audits Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex flex-col hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-sky-50 rounded-bl-full -mr-8 -mt-8 z-0"></div>
          <div className="relative z-10 flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500 uppercase tracking-wider mb-1">Toplam Denetim</p>
              <h2 className="text-4xl font-display font-bold text-slate-900">{stats.totalAudits}</h2>
            </div>
            <div className="p-3 bg-sky-100 text-sky-600 rounded-xl">
              <ClipboardCheck className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Avg Score Card */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex flex-col hover:shadow-md transition-shadow relative overflow-hidden">
          <div className={`absolute top-0 right-0 w-32 h-32 ${avgStatus.bg} rounded-bl-full -mr-8 -mt-8 z-0 opacity-50`}></div>
          <div className="relative z-10 flex items-start justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500 uppercase tracking-wider mb-1">Ortalama Skor</p>
              <div className="flex items-baseline gap-2">
                <h2 className={`text-4xl font-display font-bold ${avgStatus.text}`}>%{Math.round(stats.avgScore)}</h2>
              </div>
            </div>
            <div className={`p-3 rounded-xl ${avgStatus.bg} ${avgStatus.text}`}>
              <ShieldCheck className="w-6 h-6" />
            </div>
          </div>
          <div className="relative z-10 mt-4">
            <StatusBadge percentage={stats.avgScore} />
          </div>
        </div>

        {/* Action Needed Card (Mock logic based on low scores) */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex flex-col hover:shadow-md transition-shadow">
          <div className="flex items-start justify-between mb-4">
             <div>
              <p className="text-sm font-medium text-slate-500 uppercase tracking-wider mb-1">Kritik Bölümler</p>
              <h2 className="text-4xl font-display font-bold text-slate-900">
                {stats.departmentStats.filter(d => d.avgScore < 75).length}
              </h2>
            </div>
            <div className="p-3 bg-red-100 text-red-600 rounded-xl">
              <AlertTriangle className="w-6 h-6" />
            </div>
          </div>
          <p className="text-sm text-slate-500">75 puan altındaki bölüm sayısı</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Trend Chart */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col">
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="text-slate-400 w-5 h-5" />
            <h3 className="font-display font-bold text-lg text-slate-800">Skor Trendi (Son 30 Gün)</h3>
          </div>
          <div className="flex-1 min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.trend} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={(val) => format(parseISO(val), "d MMM", { locale: tr })}
                  stroke="#94a3b8" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false}
                />
                <YAxis 
                  domain={[0, 100]} 
                  stroke="#94a3b8" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                  tickFormatter={(val) => `%${val}`}
                />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  labelFormatter={(val) => format(parseISO(val as string), "d MMMM yyyy", { locale: tr })}
                  formatter={(val: number) => [`%${val.toFixed(1)}`, 'Ortalama Skor']}
                />
                <Line 
                  type="monotone" 
                  dataKey="avgScore" 
                  stroke="#0284c7" 
                  strokeWidth={3} 
                  dot={{ r: 4, fill: '#0284c7', strokeWidth: 0 }} 
                  activeDot={{ r: 6, strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department Comparison */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col">
          <div className="flex items-center gap-2 mb-6">
            <Factory className="text-slate-400 w-5 h-5" />
            <h3 className="font-display font-bold text-lg text-slate-800">Bölüm Karşılaştırması</h3>
          </div>
          <div className="flex-1 min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.departmentStats} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis 
                  dataKey="departmentName" 
                  stroke="#94a3b8" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false}
                />
                <YAxis 
                  domain={[0, 100]} 
                  stroke="#94a3b8" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false} 
                  tickFormatter={(val) => `%${val}`}
                />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  cursor={{ fill: '#f8fafc' }}
                  formatter={(val: number) => [`%${val.toFixed(1)}`, 'Ortalama Skor']}
                />
                <Bar dataKey="avgScore" radius={[6, 6, 0, 0]}>
                  {stats.departmentStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.departmentColor || '#94a3b8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Departments List Details */}
      <div className="mt-8">
        <h3 className="text-xl font-display font-bold text-slate-800 mb-4">Bölüm Detayları</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {stats.departmentStats.map((dept) => (
            <div key={dept.departmentId} className="bg-white rounded-xl border border-slate-200 p-5 hover:border-slate-300 transition-colors shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: dept.departmentColor }}></div>
                <h4 className="font-bold text-slate-700">{dept.departmentName}</h4>
              </div>
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Ortalama</p>
                  <StatusBadge percentage={dept.avgScore} />
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500 mb-1">Denetim</p>
                  <p className="font-semibold text-slate-700">{dept.auditCount}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}
