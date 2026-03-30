import { useState, useMemo } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { Layout } from "@/components/Layout";
import { useDepartments } from "@/hooks/use-departments";
import { useQuestions } from "@/hooks/use-questions";
import { useAddAudit } from "@/hooks/use-audits";
import { useLocation } from "wouter";
import { CATEGORY_LABELS } from "@/lib/utils";
import { ClipboardCheck, Save, ChevronRight, AlertCircle } from "lucide-react";

const auditFormSchema = z.object({
  departmentId: z.coerce.number().min(1, "Bölüm seçimi zorunludur"),
  auditorName: z.string().min(2, "Denetçi adı en az 2 karakter olmalıdır"),
  auditDate: z.string(),
  notes: z.string().optional(),
  answers: z.array(z.object({
    questionId: z.coerce.number(),
    nonConformityCount: z.coerce.number().min(0, "Negatif olamaz"),
    notes: z.string().optional(),
  }))
});

type AuditFormValues = z.infer<typeof auditFormSchema>;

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
    form.setValue("answers", []); // Reset answers when dept changes
  };

  // Group questions by category
  const groupedQuestions = useMemo(() => {
    if (!questions) return {};
    return questions.reduce((acc, q) => {
      if (!acc[q.category]) acc[q.category] = [];
      acc[q.category].push(q);
      return acc;
    }, {} as Record<string, typeof questions>);
  }, [questions]);

  // Pre-fill answers array when questions load
  useMemo(() => {
    if (questions && form.getValues("answers").length === 0) {
      const initialAnswers = questions.map(q => ({
        questionId: q.id,
        nonConformityCount: 0,
        notes: ""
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
              {form.formState.errors.auditDate && <p className="text-red-500 text-sm mt-1">{form.formState.errors.auditDate.message}</p>}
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
                <div className="bg-slate-50 px-6 py-4 border-b border-slate-200">
                  <h3 className="font-display font-bold text-lg text-slate-800">
                    {CATEGORY_LABELS[category] || category}
                  </h3>
                </div>
                <div className="divide-y divide-slate-100">
                  {catQuestions.map((q, idx) => {
                    const answerIndex = form.getValues("answers").findIndex(a => a.questionId === q.id);
                    if (answerIndex === -1) return null;

                    return (
                      <div key={q.id} className="p-6 md:flex gap-6 items-start hover:bg-slate-50/50 transition-colors">
                        <div className="flex-1 mb-4 md:mb-0">
                          <p className="text-slate-800 font-medium mb-2">{q.text}</p>
                          <div className="flex items-center gap-2 text-sm text-slate-500">
                            <span className="px-2 py-1 bg-slate-100 rounded text-slate-600 font-medium">Max Puan: {q.maxScore}</span>
                            <span>(Her uygunsuzluk -2 puan)</span>
                          </div>
                        </div>
                        
                        <div className="w-full md:w-64 space-y-4 shrink-0">
                          <div>
                            <label className="block text-xs font-semibold text-slate-500 mb-1 uppercase tracking-wider">Uygunsuzluk Sayısı</label>
                            <input 
                              type="number"
                              min="0"
                              {...form.register(`answers.${answerIndex}.nonConformityCount`)}
                              className="w-full px-4 py-2 rounded-lg border-2 border-slate-200 focus:border-red-400 focus:ring-4 focus:ring-red-400/10 transition-all font-mono text-lg"
                            />
                            {form.formState.errors.answers?.[answerIndex]?.nonConformityCount && (
                              <p className="text-red-500 text-xs mt-1">{form.formState.errors.answers[answerIndex]?.nonConformityCount?.message}</p>
                            )}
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
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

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
                  <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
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
