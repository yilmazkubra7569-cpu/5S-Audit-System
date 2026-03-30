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
