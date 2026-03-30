import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetDepartments, 
  useCreateDepartment, 
  useUpdateDepartment, 
  useDeleteDepartment,
  getGetDepartmentsQueryKey
} from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

export function useDepartments() {
  return useGetDepartments();
}

export function useAddDepartment() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useCreateDepartment({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetDepartmentsQueryKey() });
        toast({ title: "Başarılı", description: "Bölüm eklendi." });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Hata", description: err.message || "Bölüm eklenemedi." });
      }
    }
  });
}

export function useEditDepartment() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useUpdateDepartment({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetDepartmentsQueryKey() });
        toast({ title: "Başarılı", description: "Bölüm güncellendi." });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Hata", description: err.message || "Bölüm güncellenemedi." });
      }
    }
  });
}

export function useRemoveDepartment() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useDeleteDepartment({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetDepartmentsQueryKey() });
        toast({ title: "Başarılı", description: "Bölüm silindi." });
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Hata", description: err.message || "Bölüm silinemedi." });
      }
    }
  });
}
