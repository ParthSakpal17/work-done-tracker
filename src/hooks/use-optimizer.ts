import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import type { OptimizationDetail, OptimizeResult } from "@/lib/dto";
import { downloadText, errorMessage } from "@/lib/format";
import {
  createOptimization,
  deleteOptimization,
  deleteOptimizationRevision,
  exportOptimizationRevision,
  renameOptimization,
  revertOptimizationRevision,
  runOptimization,
  saveOptimizationRevision,
  undoOptimization,
} from "@/lib/optimizer.functions";
import { OPTIMIZER_KEY } from "@/lib/queries";
import type { CreateOptimizationInput, OptimizerActionId } from "@/lib/schemas";

/** Cache maintenance shared by every optimizer mutation. */
function useOptimizerCache() {
  const queryClient = useQueryClient();

  const refresh = useCallback(
    async (sessionId?: string) => {
      await queryClient.invalidateQueries({ queryKey: [OPTIMIZER_KEY] });
      await queryClient.invalidateQueries({ queryKey: ["plan-usage"] });
      if (sessionId) {
        await queryClient.invalidateQueries({ queryKey: [OPTIMIZER_KEY, "detail", sessionId] });
      }
    },
    [queryClient],
  );

  const seedDetail = useCallback(
    (detail: OptimizationDetail) => {
      queryClient.setQueryData([OPTIMIZER_KEY, "detail", detail.session.id], detail);
    },
    [queryClient],
  );

  return { refresh, seedDetail };
}

/** Owns creating optimizer sessions from the list page. */
export function useCreateOptimization(onCreated?: (detail: OptimizationDetail) => void) {
  const { refresh, seedDetail } = useOptimizerCache();

  return useMutation({
    mutationFn: (input: CreateOptimizationInput) => createOptimization({ data: input }),
    onSuccess: async (detail) => {
      seedDetail(detail);
      await refresh();
      toast.success("Optimizer session ready", {
        description: `${detail.session.resumeName} loaded as v1.`,
      });
      onCreated?.(detail);
    },
    onError: (error) =>
      toast.error("Couldn't start the optimizer", { description: errorMessage(error) }),
  });
}

export function useDeleteOptimization() {
  const { refresh } = useOptimizerCache();

  return useMutation({
    mutationFn: (id: string) => deleteOptimization({ data: { id } }),
    onSuccess: async () => {
      await refresh();
      toast.success("Session deleted");
    },
    onError: (error) => toast.error("Couldn't delete", { description: errorMessage(error) }),
  });
}

export function useRenameOptimization() {
  const { refresh } = useOptimizerCache();

  return useMutation({
    mutationFn: (input: { id: string; title: string }) => renameOptimization({ data: input }),
    onSuccess: async (session) => {
      await refresh(session.id);
      toast.success("Renamed");
    },
    onError: (error) => toast.error("Couldn't rename", { description: errorMessage(error) }),
  });
}

/**
 * Everything the optimizer workspace mutates: AI actions, manual saves, undo,
 * revert, revision deletes and text export.
 */
export function useOptimizerWorkspace(sessionId: string) {
  const { refresh } = useOptimizerCache();
  const [lastRun, setLastRun] = useState<OptimizeResult | null>(null);

  const optimize = useMutation({
    mutationFn: (input: {
      action: OptimizerActionId;
      fromRevisionId?: string;
      variants?: number;
      instructions?: string;
    }) =>
      runOptimization({
        data: {
          sessionId,
          action: input.action,
          fromRevisionId: input.fromRevisionId ?? "",
          variants: input.variants ?? 1,
          instructions: input.instructions ?? "",
        },
      }),
    onSuccess: async (result) => {
      setLastRun(result);
      await refresh(sessionId);
      const count = result.created.length;
      toast.success(count > 1 ? `${count} versions generated` : "New version generated", {
        description: `Now on v${result.current.version} · score ${result.current.metrics.optimizationScore}/100.`,
      });
    },
    onError: (error) =>
      toast.error("Optimization failed", { description: errorMessage(error) }),
  });

  const save = useMutation({
    mutationFn: (input: { content: string; label?: string }) =>
      saveOptimizationRevision({
        data: { sessionId, content: input.content, label: input.label ?? "Manual edit" },
      }),
    onSuccess: async (result) => {
      await refresh(sessionId);
      toast.success(`Saved as v${result.current.version}`);
    },
    onError: (error) => toast.error("Couldn't save", { description: errorMessage(error) }),
  });

  const revert = useMutation({
    mutationFn: (revisionId: string) =>
      revertOptimizationRevision({ data: { sessionId, revisionId } }),
    onSuccess: async (result) => {
      await refresh(sessionId);
      toast.success(`Restored as v${result.current.version}`);
    },
    onError: (error) => toast.error("Couldn't restore", { description: errorMessage(error) }),
  });

  const undo = useMutation({
    mutationFn: () => undoOptimization({ data: { id: sessionId } }),
    onSuccess: async (result) => {
      await refresh(sessionId);
      toast.success(`Undone — now on v${result.current.version}`);
    },
    onError: (error) => toast.error("Nothing to undo", { description: errorMessage(error) }),
  });

  const removeRevision = useMutation({
    mutationFn: (revisionId: string) =>
      deleteOptimizationRevision({ data: { sessionId, revisionId } }),
    onSuccess: async () => {
      await refresh(sessionId);
      toast.success("Revision deleted");
    },
    onError: (error) =>
      toast.error("Couldn't delete revision", { description: errorMessage(error) }),
  });

  const exportRevision = useMutation({
    mutationFn: (revisionId: string) =>
      exportOptimizationRevision({ data: { sessionId, revisionId } }),
    onSuccess: (file) => {
      downloadText(file.text, file.fileName, "text/plain");
      toast.success("Downloaded");
    },
    onError: (error) => toast.error("Couldn't export", { description: errorMessage(error) }),
  });

  return { optimize, save, revert, undo, removeRevision, exportRevision, lastRun };
}
