import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetQuestions, 
  useCreateQuestion, 
  useUpdateQuestion, 
  useDeleteQuestion,
  getGetQuestionsQueryKey
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

export function useQuestions(departmentId?: number) {
  return useGetQuestions(departmentId ? { departmentId } : undefined);
}

export function useAddQuestion() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useCreateQuestion({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/questions"] });
        toast({ title: "Başarılı", description: "Soru eklendi." });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Hata", description: err.message || "Soru eklenemedi." });
      }
    }
  });
}

export function useEditQuestion() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useUpdateQuestion({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/questions"] });
        toast({ title: "Başarılı", description: "Soru güncellendi." });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Hata", description: err.message || "Soru güncellenemedi." });
      }
    }
  });
}

export function useRemoveQuestion() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useDeleteQuestion({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/questions"] });
        toast({ title: "Başarılı", description: "Soru silindi." });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Hata", description: err.message || "Soru silinemedi." });
      }
    }
  });
}
