import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Layout } from "@/components/Layout";
import { useDepartments, useAddDepartment, useRemoveDepartment } from "@/hooks/use-departments";
import { useQuestions, useAddQuestion, useRemoveQuestion } from "@/hooks/use-questions";
import { CATEGORY_LABELS, CATEGORIES } from "@/lib/utils";
import { Settings as SettingsIcon, Plus, Trash2, Layers, HelpCircle } from "lucide-react";

// Schemas
const deptSchema = z.object({
  name: z.string().min(2, "En az 2 karakter"),
  color: z.string().min(4),
  description: z.string().optional()
});

const questionSchema = z.object({
  departmentId: z.coerce.number().optional().nullable(),
  category: z.enum(["1s", "2s", "3s", "4s", "5s", "6s"]),
  text: z.string().min(5, "Soru metni çok kısa"),
  maxScore: z.coerce.number().min(1),
  orderIndex: z.coerce.number().min(0),
  isGlobal: z.boolean()
});

export default function Settings() {
  const [activeTab, setActiveTab] = useState<"departments" | "questions">("departments");
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<number>(0); // 0 = global

  const { data: departments } = useDepartments();
  const { data: questions } = useQuestions(selectedDeptFilter || undefined);
  
  const addDept = useAddDepartment();
  const removeDept = useRemoveDepartment();
  
  const addQuestion = useAddQuestion();
  const removeQuestion = useRemoveQuestion();

  const deptForm = useForm<z.infer<typeof deptSchema>>({
    resolver: zodResolver(deptSchema),
    defaultValues: { name: "", color: "#0284c7", description: "" }
  });

  const qForm = useForm<z.infer<typeof questionSchema>>({
    resolver: zodResolver(questionSchema),
    defaultValues: { category: "1s", text: "", maxScore: 10, orderIndex: 0, isGlobal: true, departmentId: null }
  });

  const onAddDept = (data: z.infer<typeof deptSchema>) => {
    addDept.mutate({ data }, {
      onSuccess: () => deptForm.reset()
    });
  };

  const onAddQuestion = (data: z.infer<typeof questionSchema>) => {
    addQuestion.mutate({ data }, {
      onSuccess: () => {
        qForm.reset();
        // Keep category same to make adding multiple easier
        qForm.setValue("category", data.category);
        qForm.setValue("isGlobal", data.isGlobal);
        qForm.setValue("departmentId", data.departmentId);
      }
    });
  };

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-slate-900 flex items-center gap-3">
          <SettingsIcon className="w-8 h-8 text-sky-600" /> 
          Sistem Ayarları
        </h1>
        <p className="text-slate-500 mt-1">Bölümleri ve 5S soru havuzunu yönetin.</p>
      </div>

      <div className="flex gap-2 border-b border-slate-200 mb-6">
        <button 
          onClick={() => setActiveTab("departments")}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 ${activeTab === "departments" ? "border-sky-600 text-sky-600" : "border-transparent text-slate-500 hover:text-slate-800"}`}
        >
          <div className="flex items-center gap-2"><Layers className="w-4 h-4"/> Bölümler</div>
        </button>
        <button 
          onClick={() => setActiveTab("questions")}
          className={`px-6 py-3 font-semibold text-sm transition-colors border-b-2 ${activeTab === "questions" ? "border-sky-600 text-sky-600" : "border-transparent text-slate-500 hover:text-slate-800"}`}
        >
          <div className="flex items-center gap-2"><HelpCircle className="w-4 h-4"/> Soru Havuzu</div>
        </button>
      </div>

      {activeTab === "departments" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              <h3 className="font-display font-bold text-lg text-slate-800 mb-4">Yeni Bölüm Ekle</h3>
              <form onSubmit={deptForm.handleSubmit(onAddDept)} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Bölüm Adı</label>
                  <input type="text" {...deptForm.register("name")} className="w-full px-4 py-2 rounded-lg border-2 border-slate-200 focus:border-sky-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Renk</label>
                  <div className="flex gap-2">
                    <input type="color" {...deptForm.register("color")} className="w-12 h-10 rounded border-2 border-slate-200 cursor-pointer" />
                    <input type="text" {...deptForm.register("color")} className="flex-1 px-4 py-2 rounded-lg border-2 border-slate-200 focus:border-sky-500 outline-none font-mono text-sm" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Açıklama (Opsiyonel)</label>
                  <input type="text" {...deptForm.register("description")} className="w-full px-4 py-2 rounded-lg border-2 border-slate-200 focus:border-sky-500 outline-none" />
                </div>
                <button type="submit" disabled={addDept.isPending} className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-bold transition-all disabled:opacity-50">
                  {addDept.isPending ? "Ekleniyor..." : "Ekle"}
                </button>
              </form>
            </div>
          </div>
          
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="px-6 py-4">Bölüm</th>
                    <th className="px-6 py-4">ID</th>
                    <th className="px-6 py-4 text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {departments?.map(d => (
                    <tr key={d.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-4 h-4 rounded-full shadow-inner" style={{ backgroundColor: d.color }}></div>
                          <span className="font-semibold text-slate-800">{d.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500">#{d.id}</td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => { if(confirm("Silmek istediğinize emin misiniz?")) removeDept.mutate({ id: d.id }); }} className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {departments?.length === 0 && (
                    <tr><td colSpan={3} className="px-6 py-8 text-center text-slate-500">Bölüm bulunmuyor.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === "questions" && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          <div className="xl:col-span-1">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sticky top-6">
              <h3 className="font-display font-bold text-lg text-slate-800 mb-4">Yeni Soru Ekle</h3>
              <form onSubmit={qForm.handleSubmit(onAddQuestion)} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Kategori (6S)</label>
                  <select {...qForm.register("category")} className="w-full px-4 py-2 rounded-lg border-2 border-slate-200 focus:border-sky-500 outline-none">
                    {CATEGORIES.map(k => (
                      <option key={k} value={k}>{CATEGORY_LABELS[k]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Soru Metni</label>
                  <textarea {...qForm.register("text")} rows={3} className="w-full px-4 py-2 rounded-lg border-2 border-slate-200 focus:border-sky-500 outline-none resize-none" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Max Puan</label>
                    <input type="number" {...qForm.register("maxScore")} className="w-full px-4 py-2 rounded-lg border-2 border-slate-200 focus:border-sky-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Sıra</label>
                    <input type="number" {...qForm.register("orderIndex")} className="w-full px-4 py-2 rounded-lg border-2 border-slate-200 focus:border-sky-500 outline-none" />
                  </div>
                </div>
                <div>
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer mb-2">
                    <input type="checkbox" {...qForm.register("isGlobal")} className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 border-slate-300" />
                    Tüm Bölümler İçin Geçerli (Global)
                  </label>
                </div>
                {!qForm.watch("isGlobal") && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Özel Bölüm Seçimi</label>
                    <select {...qForm.register("departmentId")} className="w-full px-4 py-2 rounded-lg border-2 border-slate-200 focus:border-sky-500 outline-none">
                      <option value="">Seçiniz...</option>
                      {departments?.map(d => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                
                <button type="submit" disabled={addQuestion.isPending} className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-bold transition-all disabled:opacity-50 mt-2">
                  <Plus className="w-5 h-5 inline mr-1" />
                  {addQuestion.isPending ? "Ekleniyor..." : "Soru Ekle"}
                </button>
              </form>
            </div>
          </div>
          
          <div className="xl:col-span-2">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full">
              <div className="bg-slate-50 p-4 border-b border-slate-200 flex justify-between items-center">
                <h3 className="font-bold text-slate-700">Mevcut Sorular</h3>
                <select 
                  value={selectedDeptFilter} 
                  onChange={e => setSelectedDeptFilter(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-sky-500"
                >
                  <option value={0}>Tüm Global Sorular</option>
                  {departments?.map(d => (
                    <option key={d.id} value={d.id}>{d.name} Özel Soruları</option>
                  ))}
                </select>
              </div>
              <div className="flex-1 overflow-y-auto max-h-[800px] p-0">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="bg-slate-50/50 border-b border-slate-200 text-slate-500 text-xs uppercase sticky top-0 backdrop-blur-sm">
                    <tr>
                      <th className="px-4 py-3 w-24">Kategori</th>
                      <th className="px-4 py-3">Soru</th>
                      <th className="px-4 py-3 w-16 text-center">Puan</th>
                      <th className="px-4 py-3 w-16 text-right">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {questions?.map(q => (
                      <tr key={q.id} className="hover:bg-slate-50 group">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded text-xs font-bold">{CATEGORY_LABELS[q.category] || q.category}</span>
                        </td>
                        <td className="px-4 py-3 text-slate-800 font-medium">{q.text}</td>
                        <td className="px-4 py-3 text-center text-slate-500 font-mono">{q.maxScore}</td>
                        <td className="px-4 py-3 text-right">
                          <button onClick={() => { if(confirm("Soruyu silmek istediğinize emin misiniz?")) removeQuestion.mutate({ id: q.id }); }} className="text-red-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {questions?.length === 0 && (
                      <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-500">Bu görünüm için soru bulunmuyor.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
