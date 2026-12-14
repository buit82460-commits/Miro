import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  HistoryService,
  type HistoryClaimInput,
  type HistoryMutateInput,
} from "@/lib/services/history.service";

// History/coord — BE sở hữu state; FE invalidate sau claim/mutate.
export function useHistoryDay(date?: string, limit?: number) {
  return useQuery({
    queryKey: ["history", "day", date ?? "", limit ?? ""],
    queryFn: () => HistoryService.getDay(date, limit),
  });
}

export function useHistoryTask(id?: string) {
  return useQuery({
    queryKey: ["history", "task", id ?? ""],
    queryFn: () => HistoryService.getTask(id!),
    enabled: !!id,
  });
}

export function useClaimTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: HistoryClaimInput) => HistoryService.claim(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["history"] }),
  });
}

export function useMutateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: string; input: HistoryMutateInput }) =>
      HistoryService.mutate(args.id, args.input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["history"] }),
  });
}
