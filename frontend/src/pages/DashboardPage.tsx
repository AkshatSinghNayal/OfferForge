import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Plus,
  CalendarDays,
  CheckCheck,
  Code2,
  FileText,
} from "lucide-react";
import {
  differenceInCalendarDays,
  format,
  formatDistanceToNow,
  parseISO,
} from "date-fns";
import { dashboardApi } from "@/api/dashboard";
import { workspaceApi } from "@/api/workspace";
import { Button } from "@/components/ui/button";
import { TaskPlan } from "@/components/workspace/TaskPlan";
import { PageHeader } from "@/components/workspace/PageHeader";
import { OverviewSection } from "@/components/workspace/OverviewSection";

function activityLabel(action: string) {
  const labels: Record<string, string> = {
    resource_added: "Saved a resource",
    resource_created: "Saved a resource",
    note_created: "Added a note",
    dsa_problem_created: "Added a practice problem",
    dsa_solved: "Solved a problem",
    resume_uploaded: "Uploaded a resume",
    resume_job_match_analyzed: "Reviewed a resume match",
    application_created: "Added an application",
    application_updated: "Updated an application",
    preparation_task_completed: "Completed a task",
    checklist_item_completed: "Completed a checklist item",
  };
  return (
    labels[action] ??
    action.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase())
  );
}

export default function DashboardPage() {
  const summary = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: dashboardApi.getSummary,
  });
  const applications = useQuery({
    queryKey: ["applications"],
    queryFn: workspaceApi.applications,
  });
  const tasks = useQuery({
    queryKey: ["preparation-tasks"],
    queryFn: workspaceApi.tasks,
  });
  const active = (applications.data ?? []).filter(
    (a) => !["Closed", "Offer"].includes(a.stage),
  );
  const deadlines = active
    .filter((a) => a.deadline)
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!));
  const pending = (tasks.data ?? []).filter((t) => !t.is_done);
  const overdue = deadlines.filter(
    (a) => differenceInCalendarDays(parseISO(a.deadline!), new Date()) < 0,
  );
  const next = deadlines.find(
    (a) => differenceInCalendarDays(parseISO(a.deadline!), new Date()) >= 0,
  );
  const count = (
    query: { isPending: boolean; isError: boolean },
    value: number,
  ) => (query.isPending || query.isError ? "—" : value);
  return (
    <div className="workspace-page overview-page">
      <PageHeader
        title="Today"
        context={format(new Date(), "EEEE, d MMMM")}
        description="Your applications and preparation, at a glance."
        action={
          <Button asChild>
            <Link to="/applications?new=1">
              <Plus size={16} />
              Add application
            </Link>
          </Button>
        }
      />
      <div className="overview-stats">
        {[
          {
            label: "Active applications",
            value: count(applications, active.length),
            to: "/applications",
          },
          {
            label: "Interviews",
            value: count(
              applications,
              active.filter((a) => a.stage === "Interview").length,
            ),
            to: "/applications",
          },
          {
            label: "Open tasks",
            value: count(tasks, pending.length),
            to: "#preparation",
          },
        ].map((item) => (
          <Link
            key={item.label}
            to={item.to}
            onClick={
              item.to.startsWith("#")
                ? (e) => {
                    e.preventDefault();
                    document
                      .getElementById("preparation")
                      ?.scrollIntoView({ behavior: "instant", block: "start" });
                  }
                : undefined
            }
          >
            <span>{item.label}</span>
            <strong>{item.value}</strong>
            <ArrowUpRight size={14} />
          </Link>
        ))}
      </div>
      {overdue.length > 0 && (
        <Link
          to={`/applications?application=${overdue[0].id}`}
          className="overview-notice"
        >
          <CalendarDays size={16} />
          <span>
            {overdue.length}{" "}
            {overdue.length === 1 ? "application needs" : "applications need"} a
            deadline review.
          </span>
          <span>
            Review <ArrowUpRight size={13} />
          </span>
        </Link>
      )}
      <div className="overview-columns">
        <div className="overview-main">
          <OverviewSection
            title="Applications to follow up"
            action={
              <Link to="/applications">
                View all <ArrowUpRight size={14} />
              </Link>
            }
          >
            {applications.isError ? (
              <div className="overview-empty">
                Applications couldn’t load.
                <Button variant="link" onClick={() => applications.refetch()}>
                  Retry
                </Button>
              </div>
            ) : applications.isPending ? (
              <p className="overview-empty" role="status">
                Loading applications…
              </p>
            ) : active.length ? (
              <div className="overview-roles">
                {[...active]
                  .sort(
                    (a, b) =>
                      Number(b.is_pinned) - Number(a.is_pinned) ||
                      b.updated_at.localeCompare(a.updated_at),
                  )
                  .slice(0, 4)
                  .map((app) => (
                    <Link
                      key={app.id}
                      to={`/applications?application=${app.id}`}
                      className="overview-role"
                    >
                      <span
                        className="overview-company-mark"
                        aria-hidden="true"
                      >
                        {app.company_name.slice(0, 1).toUpperCase()}
                      </span>
                      <div>
                        <strong>{app.company_name}</strong>
                        <p>{app.role}</p>
                        <small>{app.next_action || "Add a next step"}</small>
                      </div>
                      <span className="overview-stage">{app.stage}</span>
                      <ArrowUpRight size={14} />
                    </Link>
                  ))}
              </div>
            ) : (
              <div className="overview-empty">
                <p>No active applications yet.</p>
                <Link to="/applications?new=1">
                  Save your first role <ArrowUpRight size={14} />
                </Link>
              </div>
            )}
          </OverviewSection>
          <div id="preparation" className="overview-tasks">
            <TaskPlan />
          </div>
        </div>
        <aside className="overview-aside">
          <OverviewSection
            title="Next deadline"
            action={
              <Link to="/calendar" aria-label="Open calendar">
                <CalendarDays size={16} />
              </Link>
            }
          >
            {applications.isPending ? (
              <p className="overview-empty">Loading deadline…</p>
            ) : applications.isError ? (
              <p className="overview-empty">Deadline unavailable.</p>
            ) : next ? (
              <Link
                className="overview-deadline"
                to={`/applications?application=${next.id}`}
              >
                <time dateTime={next.deadline!}>
                  <strong>{format(parseISO(next.deadline!), "dd")}</strong>
                  <span>{format(parseISO(next.deadline!), "MMM")}</span>
                </time>
                <div>
                  <strong>{next.company_name}</strong>
                  <p>{next.role}</p>
                  <small>
                    {differenceInCalendarDays(
                      parseISO(next.deadline!),
                      new Date(),
                    ) === 0
                      ? "Due today"
                      : `${differenceInCalendarDays(parseISO(next.deadline!), new Date())} days remaining`}
                  </small>
                </div>
              </Link>
            ) : (
              <p className="overview-empty">No upcoming deadlines.</p>
            )}
          </OverviewSection>
          <OverviewSection title="Preparation tools">
            <div className="overview-tools">
              <Link to="/dsa">
                <Code2 size={17} />
                <span>Practice problems</span>
                <ArrowUpRight size={14} />
              </Link>
              <Link to="/resumes">
                <FileText size={17} />
                <span>Resume review</span>
                <ArrowUpRight size={14} />
              </Link>
              <Link to="/analytics">
                <CheckCheck size={17} />
                <span>Progress & insights</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </OverviewSection>
          <OverviewSection title="Recent activity">
            {summary.isError ? (
              <div className="overview-empty">
                Activity couldn’t load.
                <Button variant="link" onClick={() => summary.refetch()}>
                  Retry
                </Button>
              </div>
            ) : summary.isPending ? (
              <p className="overview-empty">Loading activity…</p>
            ) : summary.data?.recent_activity.length ? (
              <ol className="overview-activity">
                {summary.data.recent_activity.slice(0, 4).map((item) => (
                  <li key={item.id}>
                    <span />
                    <div>
                      <p>{activityLabel(item.action)}</p>
                      <time dateTime={item.created_at}>
                        {formatDistanceToNow(new Date(item.created_at), {
                          addSuffix: true,
                        })}
                      </time>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="overview-empty">
                Your recent work will appear here.
              </p>
            )}
          </OverviewSection>
        </aside>
      </div>
    </div>
  );
}
