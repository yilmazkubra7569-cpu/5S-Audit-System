import { useState } from "react";
import { Link } from "wouter";
import { useAudits, useRemoveAudit } from "@/hooks/use-audits";
import { useDepartments } from "@/hooks/use-departments";
import { Layout } from "@/components/Layout";
import { StatusBadge } from "@/components/StatusBadge";
import { format, parseISO } from "date-fns";
import { tr } from "date-fns/locale";
import { History, Eye, Trash2, Calendar, User, Factory, Search } from "lucide-react";

export default function AuditHistory() {
  const [filterDept, setFilterDept] = useState<string>("");
  const { data: audits, isLoading } = useAudits({ 
    departmentId: filterDept ? Number(filterDept) : undefined 
  });
  const { data: departments } = useDepartments();
  const deleteAudit = useRemoveAudit();

  const handleDelete = (id: number) => {
    if(confirm("Bu denetimi silmek istediğinize emin misiniz?")) {
      deleteAudit.mutate({ id });
    }
  }

  return (
    <Layout>
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-slate-900 flex items-center gap-3">
            <History className="w-8 h-8 text-sky-600" /> 
            Denetim Geçmişi
          </h1>
          <p className="text-slate-500 mt-1">Geçmiş denetimleri görüntüleyin ve filtreleyin.</p>
        </div>
        
        <div className="flex items-center gap-3 bg-white p-2 rounded-xl shadow-sm border border-slate-200">
          <Search className="w-5 h-5 text-slate-400 ml-2" />
          <select 
            value={filterDept} 
            onChange={e => setFilterDept(e.target.value)}
            className="bg-transparent border-none text-sm font-medium text-slate-700 focus:ring-0 py-1 pr-8 cursor-pointer"
          >
            <option value="">Tüm Bölümler</option>
            {departments?.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-600 mx-auto mb-4"></div>
            Yükleniyor...
          </div>
        ) : !audits || audits.length === 0 ? (
          <div className="p-16 text-center text-slate-500">
            <History className="w-16 h-16 mx-auto mb-4 text-slate-300" />
            <p className="text-lg font-medium text-slate-600">Henüz denetim bulunmuyor.</p>
            <Link href="/new-audit" className="inline-block mt-4 text-sky-600 font-semibold hover:underline">İlk denetimi oluştur</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-xs font-semibold">
                  <th className="px-6 py-4">Tarih</th>
                  <th className="px-6 py-4">Bölüm</th>
                  <th className="px-6 py-4">Denetçi</th>
                  <th className="px-6 py-4">Skor</th>
                  <th className="px-6 py-4 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {audits.map((audit) => (
                  <tr key={audit.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-slate-700 font-medium">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        {format(parseISO(audit.auditDate), "d MMMM yyyy", { locale: tr })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: audit.departmentColor }}></div>
                        <span className="font-semibold text-slate-800">{audit.departmentName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-slate-600">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-slate-400" />
                        {audit.auditorName}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <StatusBadge percentage={audit.scorePercentage} />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right space-x-2">
                      <Link 
                        href={`/history/${audit.id}`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-sky-50 text-sky-600 hover:bg-sky-100 transition-colors"
                        title="Detay"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      <button 
                        onClick={() => handleDelete(audit.id)}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                        title="Sil"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
