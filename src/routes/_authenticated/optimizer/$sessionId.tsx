import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { CardsSkeleton, ErrorState, LoadingState, SuccessState } from "@/components/data-states";
import { OptimizerActions } from "@/components/optimizer/optimizer-actions";
import { OptimizerMetrics } from "@/components/optimizer/optimizer-metrics";
import { RevisionCompare } from "@/components/optimizer/revision-compare";
import { RevisionEditor } from "@/components/optimizer/revision-editor";
import { RevisionHistory } from "@/components/optimizer/revision-history";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useOptimizerWorkspace } from "@/hooks/use-optimizer";
import { optimizationQuery, planUsageQuery } from "@/lib/queries";
import type { OptimizerActionId } from "@/lib/schemas";

const TITLE = "Optimizer workspace — ResumeRank AI";
const DESCRIPTION =
  "Rewrite sections, generate alternative versions, compare revisions side by side and undo anything.";

export const Route = createFileRoute("/_authenticated/optimizer/$sessionId")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OptimizerWorkspacePage,
  pendingComponent: () => (
    <PageShell title="Optimizer" description={DESCRIPTION}>
      <CardsSkeleton count={4} />
    </PageShell>
  ),
  errorComponent: ({ error }) => (
    <PageShell title="Optimizer" description={DESCRIPTION}>
      <ErrorState error={error} />
    </PageShell>
  ),
});

function OptimizerWorkspacePage() {
  const { sessionId } = Route.useParams();
  const detail = useQuery(optimizationQuery(sessionId));
  const plan = useQuery(planUsageQuery);
  const { optimize, save, revert, undo, removeRevision, exportRevision } =
    useOptimizerWorkspace(sessionId);

  const [pendingAction, setPendingAction] = useState<OptimizerActionId | null>(null);
  const [compare, setCompare] = useState<{ left: string; right: string }>({ left: "", right: "" });
  const [selectedId, setSelectedId] = useState("");

  const revisions = detail.data?.revisions ?? [];
  const base = detail.data?.base ?? null;
  const current = detail.data?.current ?? null;

  // Default the diff to original vs current, and follow the current revision.
  useEffect(() => {
    if (!base || !current) return;
    setCompare((previous) =>
      previous.left && previous.right ? previous : { left: base.id, right: current.id },
    );
  }, [base, current]);

  const viewed = useMemo(
    () => revisions.find((revision) => revision.id === selectedId) ?? current,
    [revisions, selectedId, current],
  );

  const leftRevision = revisions.find((revision) => revision.id === compare.left) ?? null;
  const rightRevision = revisions.find((revision) => revision.id === compare.right) ?? null;

  const quotaReached = plan.data?.limit !== null && (plan.data?.remaining ?? 1) <= 0;
  const busy = optimize.isPending || save.isPending || revert.isPending || undo.isPending;
  const currentIndex = revisions.findIndex((revision) => revision.id === current?.id);

  if (detail.isPending) {
    return (
      <PageShell title="Optimizer" description={DESCRIPTION}>
        <LoadingState label="Loading this optimizer session…" />
      </PageShell>
    );
  }

  if (detail.isError || !detail.data || !viewed) {
    return (
      <PageShell title="Optimizer" description={DESCRIPTION}>
        <ErrorState
          title="Couldn't load this session"
          error={detail.error}
          onRetry={() => detail.refetch()}
        />
        <div className="mt-4">
          <Button asChild variant="outline">
            <Link to="/optimizer">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to optimizer
            </Link>
          </Button>
        </div>
      </PageShell>
    );
  }

  const session = detail.data.session;

  return (
    <PageShell
      title={session.title || session.resumeName}
      description={
        session.jobTitle
          ? `Optimising for ${session.jobTitle} · ${session.revisionCount} versions tracked`
          : `${session.revisionCount} versions tracked`
      }
      actions={
        <Button asChild variant="outline" size="sm">
          <Link to="/optimizer">
            <ArrowLeft className="size-4" aria-hidden="true" />
            All sessions
          </Link>
        </Button>
      }
    >
      <div className="space-y-6">
        {quotaReached ? (
          <ErrorState
            title="Monthly limit reached"
            error={`You've used all ${plan.data?.limit} AI runs this month. Upgrade for unlimited optimizations.`}
          />
        ) : null}

        {optimize.isSuccess && optimize.data && optimize.data.created.length > 1 ? (
          <SuccessState
            title={`${optimize.data.created.length} versions generated`}
            description="Each version is in the history below — compare them with A/B and keep the one you prefer."
          />
        ) : null}

        <OptimizerMetrics current={viewed.metrics} base={base?.metrics ?? null} />

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">Viewing v{viewed.version}</Badge>
          {current && viewed.id !== current.id ? (
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => revert.mutate(viewed.id)}>
              Make this the working copy
            </Button>
          ) : null}
          {detail.data.keywords.length > 0 ? (
            <span className="text-xs text-muted-foreground">
              Scoring against {detail.data.keywords.length} target keywords
            </span>
          ) : null}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="min-w-0 space-y-6">
            <RevisionEditor
              revision={viewed}
              canUndo={currentIndex > 0}
              saving={save.isPending}
              undoing={undo.isPending}
              onSave={(content) => save.mutate({ content })}
              onUndo={() => undo.mutate()}
              onExport={() => exportRevision.mutate(viewed.id)}
            />

            <RevisionCompare left={leftRevision} right={rightRevision} />
          </div>

          <div className="space-y-6">
            <OptimizerActions
              disabled={busy || quotaReached}
              pendingAction={optimize.isPending ? pendingAction : null}
              onRun={(input) => {
                setPendingAction(input.action);
                optimize.mutate({
                  action: input.action,
                  fromRevisionId: viewed.id,
                  variants: input.variants,
                  instructions: input.instructions,
                });
              }}
            />

            <RevisionHistory
              revisions={revisions}
              currentId={current?.id ?? null}
              compareIds={compare}
              busy={busy}
              onSelect={(id) => setSelectedId(id)}
              onCompare={(side, id) => setCompare((previous) => ({ ...previous, [side]: id }))}
              onRestore={(id) => revert.mutate(id)}
              onExport={(id) => exportRevision.mutate(id)}
              onDelete={(id) => removeRevision.mutate(id)}
            />
          </div>
        </div>
      </div>
    </PageShell>
  );
}
