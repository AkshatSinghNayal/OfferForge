import { useState } from "react";
import { FileText, ArrowUpRight, Trash2, Check } from "lucide-react";
import { format } from "date-fns";
import type { ResumeWithScore } from "@/api/resumes";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

type Props = {
  items: ResumeWithScore[];
  onPreview: (id: string) => void;
  onAnalyze: (resume: ResumeWithScore) => void;
  onHistory: (id: string) => void;
  onActivate: (id: string) => void;
  onDelete: (id: string) => Promise<unknown>;
  previewPending: boolean;
  historyPending: boolean;
  activatePending: boolean;
  deletePending: boolean;
};

export function ResumeWorkspace(props: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ResumeWithScore | null>(
    null,
  );
  const selected =
    props.items.find((r) => r.id === selectedId) ??
    props.items.find((r) => r.is_active) ??
    props.items[0];
  if (!selected) return null;
  const hasMatch =
    selected.latest_match_score !== null &&
    selected.latest_match_score !== undefined;
  return (
    <div className="resume-workspace">
      <aside className="resume-version-list" aria-label="Resume versions">
        <header>
          <h2>Versions</h2>
          <span>{props.items.length}</span>
        </header>
        {props.items.map((resume) => (
          <button
            key={resume.id}
            type="button"
            className={resume.id === selected.id ? "selected" : ""}
            aria-pressed={resume.id === selected.id}
            onClick={() => setSelectedId(resume.id)}
          >
            <FileText size={16} />
            <span>
              <strong>{resume.version_label}</strong>
              <small>{format(new Date(resume.created_at), "d MMM yyyy")}</small>
            </span>
            {resume.is_active && (
              <Check size={14} aria-label="Active version" />
            )}
          </button>
        ))}
      </aside>
      <section className="resume-editor" aria-label="Selected resume">
        <header>
          <div>
            <p>{selected.is_active ? "Active resume" : "Saved version"}</p>
            <h2>{selected.version_label}</h2>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={props.previewPending}
            onClick={() => props.onPreview(selected.id)}
          >
            <FileText size={14} />
            {props.previewPending ? "Opening…" : "View PDF"}
          </Button>
        </header>
        <div className="resume-analysis-section">
          <div className="resume-section-number">01</div>
          <div>
            <h3>Compare with a job</h3>
            <p>
              See where your experience matches a role and which requirements
              need stronger evidence.
            </p>
            <Button onClick={() => props.onAnalyze(selected)}>
              Compare with a job <ArrowUpRight size={14} />
            </Button>
          </div>
        </div>
        <div className="resume-analysis-section">
          <div className="resume-section-number">02</div>
          <div>
            <h3>Review your latest result</h3>
            {hasMatch ? (
              <>
                <p>
                  {selected.latest_job_title || "Latest job comparison"} ·{" "}
                  <strong>{selected.latest_match_score}% match</strong>
                </p>
                <p>
                  Review the evidence and turn missing requirements into
                  preparation tasks.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={props.historyPending}
                  onClick={() => props.onHistory(selected.id)}
                >
                  {props.historyPending
                    ? "Loading result…"
                    : "Open saved analysis"}
                </Button>
              </>
            ) : (
              <p>
                No comparison yet for this version. Add a job description above
                to get a role-specific review.
              </p>
            )}
          </div>
        </div>
        <footer>
          <div>
            <strong>Version settings</strong>
            <p>
              {selected.is_active
                ? "This is your current resume for preparation tracking."
                : "Make this your current resume when it is ready."}
            </p>
          </div>
          <div>
            {!selected.is_active && (
              <Button
                variant="outline"
                size="sm"
                disabled={props.activatePending}
                onClick={() => props.onActivate(selected.id)}
              >
                {props.activatePending ? "Updating…" : "Set active"}
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDeleteTarget(selected)}
            >
              <Trash2 size={14} />
              Delete
            </Button>
          </div>
        </footer>
      </section>
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !props.deletePending) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this resume?</DialogTitle>
            <DialogDescription>
              “{deleteTarget?.version_label}” and its saved analyses will be
              removed. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              disabled={props.deletePending}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={props.deletePending}
              onClick={async () => {
                if (!deleteTarget) return;
                try {
                  await props.onDelete(deleteTarget.id);
                  setDeleteTarget(null);
                } catch {
                  /* Parent mutation displays the error; preserve the dialog for retry. */
                }
              }}
            >
              {props.deletePending ? "Deleting…" : "Delete resume"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
