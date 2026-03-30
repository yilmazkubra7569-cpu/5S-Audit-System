import { useParams, Link } from "wouter";
import { useAudit } from "@/hooks/use-audits";
import { Layout } from "@/components/Layout";
import { StatusBadge } from "@/components/StatusBadge";
import { CATEGORY_LABELS, getScoreColorStatus } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { tr } from "date-fns/locale";
import { ArrowLeft, Calendar, User, Factory, ClipboardList, Info } from "lucide-react";

export default function AuditDetail() {
  const params = useParams();
  const id = Number(params.id);
  const { data: audit, isLoading, isError } = useAudit(id);

  if (isLoading) {
    return <Layout><div className="p-12 text-center">Yükleniyor...</div></Layout>;
  }

  if (isError || !audit) {
    return <Layout><div className="p-12 text-center text-red-500">Denetim bulunamadı.</div></Layout>;
  }

  const status = getScoreColorStatus(audit.scorePercentage);

  return (
    <Layout>
      <div className="mb-6">
        <Link href="/history" className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 font-medium transition-colors">
          <ArrowLeft className="w-4 h-4" /> Listeye Dön
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Info */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <h2 className="text-xl font-display font-bold text-slate-900 mb-6">Denetim Özeti</h2>
            
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-slate-700">
                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                  <Factory className="w-5 h-5 text-slate-500" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Bölüm</p>
                  <p className="font-bold">{audit.departmentName}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 text-slate-700">
                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5 text-slate-500" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Tarih</p>
                  <p className="font-bold">{format(parseISO(audit.auditDate), "d MMMM yyyy", { locale: tr })}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-slate-700">
                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                  <User className="w-5 h-5 text-slate-500" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">Denetçi</p>
                  <p className="font-bold">{audit.auditorName}</p>
                </div>
              </div>
            </div>

            <div className={`mt-8 p-6 rounded-2xl ${status.bg} border ${status.border} text-center`}>
              <p className={`text-sm font-bold uppercase tracking-widest ${status.text} mb-2`}>Toplam Skor</p>
              <h1 className={`text-5xl font-display font-black ${status.text}`}>%{Math.round(audit.scorePercentage)}</h1>
              <p className={`text-sm mt-2 ${status.text} opacity-80 font-medium`}>{audit.totalScore} / {audit.maxTotalScore} Puan</p>
            </div>
          </div>

          {audit.notes && (
            <div className="bg-slate-800 rounded-2xl shadow-sm border border-slate-700 p-6 text-slate-200">
              <div className="flex items-center gap-2 mb-3 text-slate-400">
                <Info className="w-5 h-5" />
                <h3 className="font-bold text-white">Denetçi Notları</h3>
              </div>
              <p className="text-sm leading-relaxed">{audit.notes}</p>
            </div>
          )}
        </div>

        {/* Right Column: Answers */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-2xl font-display font-bold text-slate-900 flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-sky-600" />
            Soru Detayları
          </h2>

          <div className="space-y-4">
            {audit.answers.map((answer, index) => {
              const hasNotes = !!answer.notes;
              const hasNC = answer.nonConformityCount > 0;
              
              return (
                <div key={index} className={cn(
                  "bg-white rounded-xl shadow-sm border p-5 transition-all",
                  hasNC ? "border-orange-200 shadow-orange-100/50" : "border-slate-200"
                )}>
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-3">
                    <div className="flex-1">
                      <span className="text-xs font-bold px-2 py-1 bg-slate-100 text-slate-600 rounded mb-2 inline-block">Soru ID: {answer.questionId}</span>
                      <p className="text-slate-800 font-medium leading-snug">
                        (Soru metni listelemeden geliyor - tam metin api yapısına göre eklenebilir. Şu an yanıtlar gösteriliyor)
                      </p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0 bg-slate-50 px-4 py-2 rounded-lg border border-slate-100">
                      <div className="text-center">
                        <p className="text-[10px] uppercase text-slate-400 font-bold">Uygunsuzluk</p>
                        <p className={cn("text-xl font-bold font-mono", hasNC ? "text-orange-600" : "text-emerald-600")}>
                          {answer.nonConformityCount}
                        </p>
                      </div>
                      <div className="w-px h-8 bg-slate-200"></div>
                      <div className="text-center">
                        <p className="text-[10px] uppercase text-slate-400 font-bold">Puan</p>
                        <p className="text-xl font-bold text-slate-800 font-mono">
                          {answer.score}<span className="text-sm text-slate-400">/{answer.maxScore}</span>
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  {hasNotes && (
                    <div className="mt-3 bg-amber-50/50 text-amber-800 text-sm p-3 rounded-lg border border-amber-100/50">
                      <strong>Not:</strong> {answer.notes}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </Layout>
  );
}
