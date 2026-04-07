import { useParams, Link } from "wouter";
import { useAudit } from "@/hooks/use-audits";
import { Layout } from "@/components/Layout";
import { StatusBadge } from "@/components/StatusBadge";
import { CATEGORY_LABELS, getScoreColorStatus, cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { tr } from "date-fns/locale";
import { ArrowLeft, Calendar, User, Factory, ClipboardList, Info, Camera, ZoomIn, X, FileText, Sheet } from "lucide-react";
import { useState } from "react";

function PhotoLightbox({ photos, onClose, initialIndex }: { photos: string[]; onClose: () => void; initialIndex: number }) {
  const [current, setCurrent] = useState(initialIndex);
  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4" onClick={onClose}>
      <div className="relative max-w-4xl w-full" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute -top-12 right-0 text-white hover:text-slate-300 flex items-center gap-1">
          <X className="w-5 h-5" /> Kapat
        </button>
        <img src={photos[current]} alt={`Fotoğraf ${current + 1}`} className="w-full max-h-[80vh] object-contain rounded-xl" />
        {photos.length > 1 && (
          <div className="flex justify-center gap-2 mt-4">
            {photos.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={cn("w-2.5 h-2.5 rounded-full transition-colors", i === current ? "bg-white" : "bg-white/30")}
              />
            ))}
          </div>
        )}
        {photos.length > 1 && (
          <div className="flex justify-between mt-3">
            <button
              onClick={() => setCurrent(c => Math.max(0, c - 1))}
              disabled={current === 0}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg disabled:opacity-30 transition-colors text-sm"
            >
              ← Önceki
            </button>
            <span className="text-white/50 text-sm self-center">{current + 1} / {photos.length}</span>
            <button
              onClick={() => setCurrent(c => Math.min(photos.length - 1, c + 1))}
              disabled={current === photos.length - 1}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg disabled:opacity-30 transition-colors text-sm"
            >
              Sonraki →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AuditDetail() {
  const params = useParams();
  const id = Number(params.id);
  const { data: audit, isLoading, isError } = useAudit(id);
  const [lightbox, setLightbox] = useState<{ photos: string[]; index: number } | null>(null);

  if (isLoading) {
    return <Layout><div className="p-12 text-center">Yükleniyor...</div></Layout>;
  }

  if (isError || !audit) {
    return <Layout><div className="p-12 text-center text-red-500">Denetim bulunamadı.</div></Layout>;
  }

  const status = getScoreColorStatus(audit.scorePercentage);

  return (
    <Layout>
      {lightbox && (
        <PhotoLightbox
          photos={lightbox.photos}
          initialIndex={lightbox.index}
          onClose={() => setLightbox(null)}
        />
      )}

      <div className="mb-6 flex items-center justify-between gap-4 flex-wrap">
        <Link href="/history" className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 font-medium transition-colors">
          <ArrowLeft className="w-4 h-4" /> Listeye Dön
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider mr-1">Dışa Aktar:</span>
          <a
            href={`/api/audits/${id}/export/docx`}
            download
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold text-white transition-all hover:opacity-90 active:scale-95"
            style={{ backgroundColor: "#2B5797" }}
          >
            <FileText className="w-4 h-4" />
            Word
          </a>
          <a
            href={`/api/audits/${id}/export/xlsx`}
            download
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold text-white transition-all hover:opacity-90 active:scale-95"
            style={{ backgroundColor: "#217346" }}
          >
            <Sheet className="w-4 h-4" />
            Excel
          </a>
        </div>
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
              <p className={`text-sm font-bold uppercase tracking-widest ${status.text} mb-2`}>Toplam Puan</p>
              <h1 className={`text-5xl font-display font-black ${status.text}`}>{Math.round(audit.scorePercentage)}</h1>
              <p className={`text-sm mt-2 ${status.text} opacity-80 font-medium`}>Ham Skor: {audit.totalScore} / {audit.maxTotalScore} · Başarı Oranı: %{Math.round(audit.scorePercentage)}</p>
              <div className="mt-3">
                <StatusBadge percentage={audit.scorePercentage} />
              </div>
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
            {audit.answers.map((answer: any, index: number) => {
              const hasNotes = !!answer.notes;
              const hasNC = answer.nonConformityCount > 0;
              let photos: string[] = [];
              try {
                photos = answer.photos ? (typeof answer.photos === "string" ? JSON.parse(answer.photos) : answer.photos) : [];
              } catch { photos = []; }

              return (
                <div key={index} className={cn(
                  "bg-white rounded-xl shadow-sm border p-5 transition-all",
                  hasNC ? "border-orange-200 shadow-orange-50" : "border-slate-200"
                )}>
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-3">
                    <div className="flex-1">
                      {answer.questionCategory && (
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-sky-100 text-sky-700 rounded mb-2 inline-block uppercase tracking-wide">
                          {CATEGORY_LABELS[answer.questionCategory] || answer.questionCategory}
                        </span>
                      )}
                      <p className="text-slate-800 font-medium leading-snug mt-1">
                        {answer.questionText || `Soru #${answer.questionId}`}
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
                    <div className="mt-3 bg-amber-50 text-amber-800 text-sm p-3 rounded-lg border border-amber-100">
                      <strong>Not:</strong> {answer.notes}
                    </div>
                  )}

                  {/* Photos */}
                  {photos.length > 0 && (
                    <div className="mt-3">
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1">
                        <Camera className="w-3.5 h-3.5" />
                        Uygunsuzluk Fotoğrafları ({photos.length})
                      </p>
                      <div className="flex gap-2 flex-wrap">
                        {photos.map((url, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setLightbox({ photos, index: i })}
                            className="relative w-20 h-20 rounded-lg overflow-hidden border-2 border-slate-200 hover:border-sky-400 shadow-sm group transition-all"
                          >
                            <img src={url} alt={`Fotoğraf ${i + 1}`} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <ZoomIn className="w-5 h-5 text-white" />
                            </div>
                          </button>
                        ))}
                      </div>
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
