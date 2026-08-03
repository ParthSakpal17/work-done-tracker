import { useMutation } from "@tanstack/react-query";
import { Check, Download, FileJson, Loader2, Printer, Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { AnalysisDetail } from "@/lib/dto";
import { getAnalysisReport } from "@/lib/analyses.functions";
import { buildChecklist } from "@/lib/analysis/checklist";
import { downloadBase64, downloadText, errorMessage, fileSlug } from "@/lib/format";

/** Download / print / share / export actions for the report. */
export function ReportToolbar({ detail }: { detail: AnalysisDetail }) {
  const { analysis } = detail;
  const [copied, setCopied] = useState(false);

  const report = useMutation({
    mutationFn: () => getAnalysisReport({ data: { id: analysis.id } }),
    onSuccess: (file) => {
      downloadBase64(file.base64, file.fileName);
      toast.success("Report downloaded");
    },
    onError: (error) =>
      toast.error("Couldn't build the report", { description: errorMessage(error) }),
  });

  const exportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      analysis,
      checklist: buildChecklist(analysis),
      previous: detail.previous,
      job: detail.job,
      resume: detail.resume ? { ...detail.resume, fileUrl: null } : null,
    };
    downloadText(
      JSON.stringify(payload, null, 2),
      `resumerank-${fileSlug(analysis.jobTitle)}.json`,
    );
    toast.success("Analysis exported as JSON");
  };

  const share = async () => {
    const url = window.location.href;
    const title = `ResumeRank AI — ${analysis.jobTitle} (${analysis.atsScore}/100)`;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Report link copied", { description: "Only you can open it while signed in." });
      window.setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      if ((error as Error)?.name === "AbortError") return;
      toast.error("Couldn't share this report", { description: errorMessage(error) });
    }
  };

  return (
    <>
      <Button variant="outline" onClick={() => window.print()}>
        <Printer className="size-4" aria-hidden="true" />
        Print
      </Button>
      <Button variant="outline" onClick={share}>
        {copied ? (
          <Check className="size-4" aria-hidden="true" />
        ) : (
          <Share2 className="size-4" aria-hidden="true" />
        )}
        Share
      </Button>
      <Button variant="outline" onClick={exportJson}>
        <FileJson className="size-4" aria-hidden="true" />
        Export JSON
      </Button>
      <Button onClick={() => report.mutate()} disabled={report.isPending}>
        {report.isPending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="size-4" aria-hidden="true" />
        )}
        {report.isPending ? "Preparing…" : "Download PDF"}
      </Button>
    </>
  );
}
