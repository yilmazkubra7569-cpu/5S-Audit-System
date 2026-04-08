import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetAudits, 
  useGetAudit,
  useCreateAudit, 
  useDeleteAudit,
  useGetAuditStats,
  getGetAuditsQueryKey,
  getGetAuditStatsQueryKey
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

export function useAudits(params?: { departmentId?: number; startDate?: string; endDate?: string }) {
  return useGetAudits(params);
}

export function useAudit(id: number) {
  return useGetAudit(id, { query: { enabled: !!id } });
}

export function useAuditStats(days: number = 30) {
  return useGetAuditStats({ days });
}

export function useAddAudit() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useCreateAudit({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/audits"] });
        queryClient.invalidateQueries({ queryKey: ["/api/audits/stats/summary"] });
        toast({ title: "Başarılı", description: "Denetim başarıyla kaydedildi." });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Hata", description: err.message || "Denetim kaydedilemedi." });
      }
    }
  });
}

export function useUpdateAudit() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const mutate = async ({ id, data }: { id: number; data: any }) => {
    const res = await fetch(`/api/audits/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Güncelleme başarısız");
    }
    return res.json();
  };

  return {
    mutate: async (args: { id: number; data: any }, callbacks?: { onSuccess?: () => void; onError?: (e: any) => void }) => {
      try {
        const result = await mutate(args);
        queryClient.invalidateQueries({ queryKey: ["/api/audits"] });
        queryClient.invalidateQueries({ queryKey: [`/api/audits/${args.id}`] });
        queryClient.invalidateQueries({ queryKey: ["/api/audits/stats/summary"] });
        toast({ title: "Başarılı", description: "Denetim başarıyla güncellendi." });
        callbacks?.onSuccess?.();
        return result;
      } catch (err: any) {
        toast({ variant: "destructive", title: "Hata", description: err.message || "Güncelleme başarısız." });
        callbacks?.onError?.(err);
      }
    },
    isPending: false,
  };
}

export function useRemoveAudit() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useDeleteAudit({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/audits"] });
        queryClient.invalidateQueries({ queryKey: ["/api/audits/stats/summary"] });
        toast({ title: "Başarılı", description: "Denetim silindi." });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Hata", description: err.message || "Denetim silinemedi." });
      }
    }
  });
}
