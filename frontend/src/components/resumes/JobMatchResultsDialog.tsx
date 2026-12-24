import {
  AddGapTask,
  SaveAnalyzedRole,
} from "@/components/workspace/AnalysisActions";
import type { JobMatchAnalysis } from "@/api/resumes";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Props {
  analysis: JobMatchAnalysis | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}
const labels = {
  matched: "Supported",
  partial: "Partial evidence",
  missing: "Not evidenced",
};

export function JobMatchResultsDialog({ analysis, open, onOpenChange }: Props) {
  if (!analysis) return null;
  const requirements = analysis.requirements.map((item, index) => ({
    item,
    index,
  }));
  const gaps = requirements.filter(({ item }) => item.status !== "matched");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="resume-report flex max-h-[92dvh] max-w-4xl flex-col overflow-hidden p-0">
        <DialogHeader className="report-header">
          <p className="report-kicker">Resume review</p>
          <DialogTitle>{analysis.job_title || "Job comparison"}</DialogTitle>
          <DialogDescription>
            {analysis.company_name || "Role-specific review"} ·{" "}
            {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
              new Date(analysis.created_at),
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="report-scroll">
          <section className="report-summary">
            <div className="report-score">
              <strong>
                {analysis.overall_score}
                <small>%</small>
              </strong>
              <span>Estimated alignment</span>
            </div>
            <div>
              <p>{analysis.summary}</p>
              <span className="report-method">
                AI-assisted review · {analysis.confidence} confidence. Based on
                resume evidence; not a hiring probability.
              </span>
            </div>
          </section>
          <div className="report-counts">
            <span>
              <strong>{requirements.length - gaps.length}</strong> supported
            </span>
            <span>
              <strong>{gaps.length}</strong> to review
            </span>
            <span>
              <strong>{requirements.length}</strong> requirements
            </span>
          </div>
          <Tabs defaultValue="actions" key={analysis.id}>
            <TabsList className="report-tabs" aria-label="Resume report views">
              <TabsTrigger value="actions">Next steps</TabsTrigger>
              <TabsTrigger value="evidence">Requirement evidence</TabsTrigger>
              <TabsTrigger value="breakdown">Score details</TabsTrigger>
            </TabsList>
            <TabsContent value="actions">
              <header className="report-section-heading">
                <h3>Where to focus</h3>
                <p>
                  Review these gaps before your next application. Add useful
                  next steps to your preparation plan.
                </p>
              </header>
              {gaps.length ? (
                gaps.map(({ item, index }, ordinal) => (
                  <article className="report-action" key={index}>
                    <span className="report-number">
                      {String(ordinal + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <div className="report-row-title">
                        <h4>{item.requirement}</h4>
                        <span className={`report-status ${item.status}`}>
                          {labels[item.status]}
                        </span>
                      </div>
                      {item.gap && <p>{item.gap}</p>}
                      <p>
                        {item.recommendation ||
                          "Review the requirement and add relevant evidence if you have it."}
                      </p>
                      <AddGapTask analysisId={analysis.id} index={index} />
                    </div>
                  </article>
                ))
              ) : (
                <p className="report-empty">
                  All assessed requirements have supporting evidence. Review the
                  evidence tab to confirm the assessment.
                </p>
              )}
              {analysis.recommendations.length > 0 && (
                <section className="report-notes">
                  <h3>Additional recommendations</h3>
                  <ul>
                    {analysis.recommendations.map((text, i) => (
                      <li key={i}>{text}</li>
                    ))}
                  </ul>
                </section>
              )}
              <section className="report-save">
                <h3>Keep this role in your pipeline</h3>
                <p>
                  Review the company and role before saving an application with
                  this resume attached.
                </p>
                <SaveAnalyzedRole key={analysis.id} analysis={analysis} />
              </section>
            </TabsContent>
            <TabsContent value="evidence">
              <header className="report-section-heading">
                <h3>What the assessment is based on</h3>
                <p>
                  Missing evidence means it wasn’t found in this resume, not
                  that you lack the skill.
                </p>
              </header>
              {requirements.length ? (
                requirements.map(({ item, index }) => (
                  <article className="report-evidence" key={index}>
                    <div className="report-row-title">
                      <h4>{item.requirement}</h4>
                      <span className={`report-status ${item.status}`}>
                        {labels[item.status]}
                      </span>
                    </div>
                    <small>
                      {item.importance === "required"
                        ? "Required"
                        : "Preferred"}{" "}
                      · {item.category}
                    </small>
                    {item.evidence.length ? (
                      <ul>
                        {item.evidence.map((text, i) => (
                          <li key={i}>{text}</li>
                        ))}
                      </ul>
                    ) : (
                      <p>No supporting evidence identified.</p>
                    )}
                    {item.gap && <p>{item.gap}</p>}
                  </article>
                ))
              ) : (
                <p className="report-empty">
                  No requirement-level evidence was returned.
                </p>
              )}
              {analysis.strengths.length > 0 && (
                <section className="report-notes">
                  <h3>Supported strengths</h3>
                  <ul>
                    {analysis.strengths.map((text, i) => (
                      <li key={i}>{text}</li>
                    ))}
                  </ul>
                </section>
              )}
            </TabsContent>
            <TabsContent value="breakdown">
              <header className="report-section-heading">
                <h3>Alignment by category</h3>
                <p>
                  Use these estimates to guide revision, alongside the
                  requirement evidence.
                </p>
              </header>
              {analysis.breakdown.length ? (
                analysis.breakdown.map((item) => (
                  <div className="report-category" key={item.category}>
                    <div>
                      <h4>{item.label}</h4>
                      <strong>{item.score}%</strong>
                    </div>
                    <div
                      className="report-meter"
                      role="progressbar"
                      aria-label={item.label}
                      aria-valuenow={item.score}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <span
                        style={{
                          width: `${Math.max(0, Math.min(100, item.score))}%`,
                        }}
                      />
                    </div>
                    <p>
                      {item.matched} supported · {item.partial} partial ·{" "}
                      {item.missing} not evidenced
                    </p>
                  </div>
                ))
              ) : (
                <p className="report-empty">
                  No category breakdown was returned.
                </p>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
