import { useState, useMemo, useRef, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { Layout } from "@/components/Layout";
import { useDepartments } from "@/hooks/use-departments";
import { useQuestions } from "@/hooks/use-questions";
import { useAddAudit } from "@/hooks/use-audits";
import { useLocation } from "wouter";
import { CATEGORY_LABELS } from "@/lib/utils";
import { ClipboardCheck, Save, AlertCircle, Camera, X, ImagePlus, Loader2 } from "lucide-react";

const auditFormSchema = z.object({
  departmentId: z.coerce.number().min(1, "Bölüm seçimi zorunludur"),
  auditorName: z.string().min(2, "Denetçi adı en az 2 karakter olmalıdır"),
  auditDate: z.string(),
  notes: z.string().optional(),
  answers: z.array(z.object({
    questionId: z.coerce.number(),
    nonConformityCount: z.coerce.number().min(0, "Negatif olamaz"),
    notes: z.string().optional(),
    photos: z.array(z.string()).default([]),
  }))
});

type AuditFormValues = z.infer<typeof auditFormSchema>;

interface PhotoUploaderProps {
  questionId: number;
  photos: string[];
  onPhotosChange: (photos: string[]) => void;
}

function PhotoUploader({ questionId, photos, onPhotosChange }: PhotoUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrls, setPreviewUrls] = useState<string[]>(photos);

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    setUploading(true);
    const uploaded: string[] = [];

    for (const file of files) {
      try {
        const formData = new FormData();
        formData.append("photo", file);
        const resp = await fetch("/api/uploads", {
          method: "POST",
          body: formData,
        });
        if (resp.ok) {
          const data = await resp.json();
          uploaded.push(data.url);
        }
      } catch {
        // skip failed uploads silently
      }
    }

    const newPhotos = [...photos, ...uploaded];
    setPreviewUrls(newPhotos);
    onPhotosChange(newPhotos);
    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
  }, [photos, onPhotosChange]);

  const removePhoto = useCallback(async (url: string) => {
    const filename = url.split("/").pop();
    try {
      await fetch(`/api/uploads/${filename}`, { method: "DELETE" });
    } catch {
      // ignore
    }
    const newPhotos = photos.filter(p => p !== url);
    setPreviewUrls(newPhotos);
    onPhotosChange(newPhotos);
  }, [photos, onPhotosChange]);

  return (
    <div className="mt-3">
      <div className="flex items-center gap-2 flex-wrap">
        {previewUrls.map((url, i) => (
          <div key={i} className="relative group w-20 h-20 rounded-lg overflow-hidden border-2 border-slate-200 shadow-sm">
            <img src={url} alt={`Fotoğraf ${i + 1}`} className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => removePhoto(url)}
              className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="w-20 h-20 rounded-lg border-2 border-dashed border-slate-300 hover:border-sky-400 hover:bg-sky-50 flex flex-col items-center justify-center gap-1 transition-colors disabled:opacity-50 shrink-0"
        >
          {uploading ? (
            <Loader2 className="w-5 h-5 text-sky-500 animate-spin" />
          ) : (
            <>
              <ImagePlus className="w-5 h-5 text-slate-400" />
              <span className="text-[10px] text-slate-400 font-medium">Ekle</span>
            </>
          )}
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}

export default function NewAudit() {
  const [, setLocation] = useLocation();
  const { data: departments } = useDepartments();
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);

  const { data: questions, isLoading: isLoadingQuestions } = useQuestions(selectedDeptId || undefined);
  const addAudit = useAddAudit();

  const form = useForm<AuditFormValues>({
    resolver: zodResolver(auditFormSchema),
    defaultValues: {
      departmentId: 0,
      auditorName: "",
      auditDate: format(new Date(), "yyyy-MM-dd"),
      notes: "",
      answers: []
    }
  });

  const onSubmit = async (data: AuditFormValues) => {
    addAudit.mutate({ data }, {
      onSuccess: () => {
        setLocation("/history");
      }
    });
  };

  const handleDeptChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = Number(e.target.value);
    setSelectedDeptId(id);
    form.setValue("departmentId", id);
    form.setValue("answers", []);
  };

  const groupedQuestions = useMemo(() => {
    if (!questions) return {};
    return questions.reduce((acc, q) => {
      if (!acc[q.category]) acc[q.category] = [];
      acc[q.category].push(q);
      return acc;
    }, {} as Record<string, typeof questions>);
  }, [questions]);

  useMemo(() => {
    if (questions && form.getValues("answers").length === 0) {
      const initialAnswers = questions.map(q => ({
        questionId: q.id,
        nonConformityCount: 0,
        notes: "",
        photos: [] as string[],
      }));
      form.setValue("answers", initialAnswers);
    }
  }, [questions, form]);

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-slate-900 flex items-center gap-3">
          <ClipboardCheck className="w-8 h-8 text-sky-600" />
          Yeni Denetim
        </h1>
        <p className="text-slate-500 mt-1">Formu doldurarak yeni bir 5S denetim kaydı oluşturun.</p>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        {/* Step 1: Basic Info */}
        <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-slate-200">
          <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 text-slate-600 text-sm">1</span>
            Genel Bilgiler
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Bölüm</label>
              <select
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all"
                value={form.watch("departmentId")}
                onChange={handleDeptChange}
              >
                <option value={0} disabled>Bölüm Seçin...</option>
                {departments?.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
              {form.formState.errors.departmentId && <p className="text-red-500 text-sm mt-1">{form.formState.errors.departmentId.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Denetçi Adı</label>
              <input
                type="text"
                {...form.register("auditorName")}
                placeholder="Örn: Ahmet Yılmaz"
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all"
              />
              {form.formState.errors.auditorName && <p className="text-red-500 text-sm mt-1">{form.formState.errors.auditorName.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Tarih</label>
              <input
                type="date"
                {...form.register("auditDate")}
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all"
              />
            </div>
          </div>
        </div>

        {/* Step 2: Questions */}
        {selectedDeptId && !isLoadingQuestions && questions && questions.length > 0 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
              <span className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 text-slate-600 text-sm">2</span>
              Denetim Soruları
            </h2>

            {Object.entries(groupedQuestions).map(([category, catQuestions]) => (
              <div key={category} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center gap-2">
                  <h3 className="font-display font-bold text-lg text-slate-800">
                    {CATEGORY_LABELS[category] || category}
                  </h3>
                </div>
                <div className="divide-y divide-slate-100">
                  {catQuestions.map((q) => {
                    const answers = form.watch("answers");
                    const answerIndex = answers.findIndex(a => a.questionId === q.id);
                    if (answerIndex === -1) return null;

                    const currentPhotos = form.watch(`answers.${answerIndex}.photos`) ?? [];

                    return (
                      <div key={q.id} className="p-6 hover:bg-slate-50/50 transition-colors">
                        {/* Question Text */}
                        <p className="text-slate-800 font-medium mb-4 leading-relaxed">{q.text}</p>

                        <div className="md:flex gap-6 items-start">
                          {/* Left: Score display + note */}
                          <div className="w-full md:w-64 space-y-3 shrink-0 mb-4 md:mb-0">
                            {/* Auto-computed non-conformity count */}
                            <div className="flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-3 border border-slate-200">
                              <div className="text-center">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Uygunsuzluk</p>
                                <p className={`text-3xl font-black font-mono leading-none mt-1 ${currentPhotos.length > 0 ? "text-red-500" : "text-slate-300"}`}>
                                  {currentPhotos.length}
                                </p>
                                <p className="text-[10px] text-slate-400 mt-1">fotoğraf sayısından</p>
                              </div>
                              <div className="w-px self-stretch bg-slate-200" />
                              <div className="text-center">
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Puan</p>
                                <p className={`text-3xl font-black font-mono leading-none mt-1 ${currentPhotos.length === 0 ? "text-emerald-500" : currentPhotos.length >= 10 ? "text-red-500" : "text-orange-500"}`}>
                                  {Math.max(0, q.maxScore - currentPhotos.length)}
                                </p>
                                <p className="text-[10px] text-slate-400 mt-1">/ {q.maxScore}</p>
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">Açıklama / Not</label>
                              <input
                                type="text"
                                placeholder="Opsiyonel..."
                                {...form.register(`answers.${answerIndex}.notes`)}
                                className="w-full px-4 py-2 rounded-lg border-2 border-slate-200 focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all text-sm"
                              />
                            </div>
                          </div>

                          {/* Right: Photo upload */}
                          <div className="flex-1">
                            <label className="block text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider flex items-center gap-1">
                              <Camera className="w-3.5 h-3.5" />
                              Uygunsuzluk Fotoğrafları
                              <span className="normal-case font-normal text-slate-400 ml-1">— Her fotoğraf 1 uygunsuzluk sayılır</span>
                            </label>
                            <PhotoUploader
                              questionId={q.id}
                              photos={currentPhotos}
                              onPhotosChange={(urls) => {
                                form.setValue(`answers.${answerIndex}.photos`, urls);
                                form.setValue(`answers.${answerIndex}.nonConformityCount`, Math.min(10, urls.length));
                              }}
                            />
                            {currentPhotos.length === 0 && (
                              <p className="text-xs text-slate-400 mt-2">Uygunsuzluk yoksa boş bırakın · Uygunsuzluk varsa fotoğraf çekin</p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Live Score Summary */}
            {(() => {
              const answers = form.watch("answers");
              // Category-based scoring: sum NC per category, then max(0, 10 - catNC)
              const catNC = new Map<string, number>();
              answers.forEach((a, i) => {
                const cat = questions?.[i]?.category ?? "unknown";
                const nc = Number(a.nonConformityCount) || 0;
                catNC.set(cat, (catNC.get(cat) ?? 0) + nc);
              });
              const catScores = Array.from(catNC.entries()).map(([cat, nc]) => ({
                cat,
                score: Math.max(0, 10 - nc),
                nc,
              }));
              const totalRaw = catScores.reduce((s, c) => s + c.score, 0);
              const maxTotal = catNC.size * 10;
              const pct = maxTotal > 0 ? Math.round((totalRaw / maxTotal) * 100) : 0;
              const color = pct >= 90 ? "text-emerald-600 bg-emerald-50 border-emerald-200"
                : pct >= 75 ? "text-orange-500 bg-orange-50 border-orange-200"
                : pct >= 50 ? "text-yellow-600 bg-yellow-50 border-yellow-200"
                : "text-red-600 bg-red-50 border-red-200";
              return (
                <div className={`rounded-2xl p-5 border ${color}`}>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide opacity-70">Anlık Toplam Puan</p>
                      <p className="text-sm mt-0.5 opacity-80">Topla({catScores.map(c => `${CATEGORY_LABELS[c.cat] ?? c.cat}:${c.score}`).join(" + ")}) / {maxTotal} × 100</p>
                    </div>
                    <div className="text-4xl font-black font-mono">{pct} <span className="text-2xl font-bold opacity-70">puan</span></div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {catScores.map(c => (
                      <span key={c.cat} className="text-xs font-bold px-2 py-1 rounded-lg bg-white/50 border border-current opacity-80">
                        {CATEGORY_LABELS[c.cat] ?? c.cat}: {c.score}/10 ({c.nc} kusur)
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* General Notes */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <label className="block text-sm font-semibold text-slate-700 mb-2">Genel Denetim Notları</label>
              <textarea
                {...form.register("notes")}
                rows={3}
                placeholder="Denetimle ilgili genel gözlem ve notlarınız..."
                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10 transition-all resize-none"
              />
            </div>

            <div className="flex justify-end pt-4">
              <button
                type="submit"
                disabled={addAudit.isPending}
                className="flex items-center gap-2 px-8 py-4 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold shadow-lg shadow-sky-600/20 hover:shadow-xl hover:-translate-y-0.5 transition-all active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {addAudit.isPending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Denetimi Kaydet
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {selectedDeptId && questions?.length === 0 && !isLoadingQuestions && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-8 text-center text-amber-800">
            <AlertCircle className="w-12 h-12 mx-auto mb-4 text-amber-500 opacity-50" />
            <h3 className="text-lg font-bold mb-2">Bu bölüm için soru bulunamadı</h3>
            <p>Denetim yapabilmek için önce Ayarlar menüsünden bu bölüme sorular eklemelisiniz.</p>
          </div>
        )}
      </form>
    </Layout>
  );
}
