import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { ANALYSIS_PHASES } from "@/components/analysis/analysis-progress";
import { getAnalysisReport, runAnalysis } from "@/lib/analyses.functions";
import type { AnalysisRecord } from "@/lib/dto";
import { downloadBase64, errorMessage } from "@/lib/format";

/** Advances the fake-but-honest phase ticker while the server call is in flight. */
const PHASE_MS = 2600;

export type AnalysisRunInput = { resumeId: string; jobDescriptionId: string };

/**
 * Owns the analyze workflow's async state: progress phases, mutation, cache
 * invalidation and the PDF download. The route stays presentational.
 */
export function useRunAnalysis() {
  const queryClient = useQueryClient();
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [result, setResult] = useState<AnalysisRecord | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTicker = useCallback(() => {
    if (timer.current) {
      clearInterval(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => stopTicker, [stopTicker]);

  const run = useMutation({
    mutationFn: async (input: AnalysisRunInput) => {
      setResult(null);
      setPhaseIndex(0);
      stopTicker();
      timer.current = setInterval(() => {
        // Hold on the last real phase until the server responds.
        setPhaseIndex((current) => Math.min(current + 1, ANALYSIS_PHASES.length - 2));
      }, PHASE_MS);
      return runAnalysis({ data: input });
    },
    onSuccess: async (analysis) => {
      stopTicker();
      setPhaseIndex(ANALYSIS_PHASES.length - 1);
      setResult(analysis);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["analyses"] }),
        queryClient.invalidateQueries({ queryKey: ["plan-usage"] }),
      ]);
      queryClient.setQueryData(["analyses", analysis.id], analysis);
      toast.success("Analysis complete", {
        description: `${analysis.jobTitle} scored ${analysis.atsScore}/100.`,
      });
    },
    onError: (error) => {
      stopTicker();
      setPhaseIndex(0);
      toast.error("Analysis failed", { description: errorMessage(error) });
    },
  });

  const report = useMutation({
    mutationFn: (id: string) => getAnalysisReport({ data: { id } }),
    onSuccess: (file) => {
      downloadBase64(file.base64, file.fileName);
      toast.success("Report downloaded");
    },
    onError: (error) =>
      toast.error("Couldn't build the report", { description: errorMessage(error) }),
  });

  const reset = useCallback(() => {
    stopTicker();
    setResult(null);
    setPhaseIndex(0);
    run.reset();
  }, [run, stopTicker]);

  return { run, report, phaseIndex, result, reset };
}
