import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  format,
  parseISO,
  startOfDay,
  differenceInCalendarDays,
} from "date-fns";
import { ArrowUpRight, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { PageHeader } from "@/components/workspace/PageHeader";
import { LoadError } from "@/components/workspace/LoadError";
import { Button } from "@/components/ui/button";
import { workspaceApi } from "@/api/workspace";

export default function CalendarPage() {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(() => startOfDay(new Date()));
  const [view, setView] = useState<"day" | "month">("day");
  const query = useQuery({
    queryKey: ["applications"],
    queryFn: workspaceApi.applications,
  });
  const deadlines = (query.data ?? [])
    .filter((a) => a.deadline && !["Closed", "Offer"].includes(a.stage))
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!));
  const monthItems = deadlines.filter((a) =>
    isSameMonth(parseISO(a.deadline!), month),
  );
  const items =
    view === "day"
      ? monthItems.filter((a) => isSameDay(parseISO(a.deadline!), selected))
      : monthItems;
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month)),
    end: endOfWeek(endOfMonth(month)),
  });
  const moveMonth = (direction: number) => {
    const next = direction > 0 ? addMonths(month, 1) : subMonths(month, 1);
    setMonth(next);
    setSelected(next);
    setView("month");
  };
  return (
    <div className="workspace-page calendar-workspace">
      <PageHeader
        title="Calendar"
        description="Application deadlines, with the next step always in reach."
        action={
          <Button asChild>
            <Link to="/applications?new=1">
              <Plus size={16} />
              Add application
            </Link>
          </Button>
        }
      />
      {query.isError ? (
        <LoadError name="deadlines" retry={() => void query.refetch()} />
      ) : (
        <>
          <div className="calendar-toolbar">
            <div>
              <h2 aria-live="polite">{format(month, "MMMM yyyy")}</h2>
              <span>
                {query.isPending
                  ? "Loading deadlines…"
                  : `${monthItems.length} active ${monthItems.length === 1 ? "deadline" : "deadlines"} this month`}
              </span>
            </div>
            <div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setMonth(startOfMonth(new Date()));
                  setSelected(startOfDay(new Date()));
                  setView("day");
                }}
              >
                Today
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Previous month"
                onClick={() => moveMonth(-1)}
              >
                <ChevronLeft size={17} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Next month"
                onClick={() => moveMonth(1)}
              >
                <ChevronRight size={17} />
              </Button>
            </div>
          </div>
          <div className="calendar-layout">
            <section
              className="calendar-month"
              aria-label={format(month, "MMMM yyyy")}
              aria-busy={query.isPending}
            >
              <div className="calendar-weekdays">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                  (day) => (
                    <span key={day}>{day}</span>
                  ),
                )}
              </div>
              <div className="calendar-days">
                {days.map((day) => {
                  const events = deadlines.filter(
                    (a) => a.deadline === format(day, "yyyy-MM-dd"),
                  );
                  return (
                    <button
                      key={format(day, "yyyy-MM-dd")}
                      type="button"
                      className={`calendar-day ${isSameMonth(day, month) ? "" : "outside"} ${isSameDay(day, selected) && view === "day" ? "selected" : ""}`}
                      aria-current={isToday(day) ? "date" : undefined}
                      aria-pressed={view === "day" && isSameDay(day, selected)}
                      aria-label={`${format(day, "EEEE, MMMM d, yyyy")}${query.isPending ? ", loading deadlines" : `, ${events.length} ${events.length === 1 ? "deadline" : "deadlines"}`}`}
                      onClick={() => {
                        setSelected(day);
                        setMonth(startOfMonth(day));
                        setView("day");
                      }}
                    >
                      <span className={isToday(day) ? "today" : ""}>
                        {format(day, "d")}
                      </span>
                      {events.slice(0, 2).map((app) => (
                        <span key={app.id} className="calendar-event">
                          {app.company_name}
                        </span>
                      ))}
                      {events.length > 2 && (
                        <small className="calendar-more">
                          +{events.length - 2} more
                        </small>
                      )}
                      {events.length > 0 && (
                        <span className="calendar-dot" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="calendar-legend">
                <span />
                Application deadline · Select a day to review its agenda
              </p>
            </section>
            <section className="calendar-agenda" aria-label="Deadline agenda">
              <div
                className="calendar-agenda-tabs"
                role="group"
                aria-label="Agenda view"
              >
                <button
                  aria-pressed={view === "day"}
                  onClick={() => setView("day")}
                >
                  Selected day
                </button>
                <button
                  aria-pressed={view === "month"}
                  onClick={() => setView("month")}
                >
                  Whole month
                </button>
              </div>
              <h2>
                {view === "day"
                  ? format(selected, "EEEE, d MMMM")
                  : format(month, "MMMM") + " agenda"}
              </h2>
              <p className="calendar-agenda-description">
                {view === "day"
                  ? "Applications due on this date."
                  : "All active application deadlines this month."}
              </p>
              {query.isPending ? (
                <p role="status" className="calendar-empty">
                  Loading your agenda…
                </p>
              ) : items.length ? (
                <div>
                  {items.map((app) => {
                    const distance = differenceInCalendarDays(
                      parseISO(app.deadline!),
                      new Date(),
                    );
                    return (
                      <Link
                        key={app.id}
                        to={`/applications?application=${app.id}`}
                        className="calendar-agenda-item"
                      >
                        <div>
                          <strong>{app.company_name}</strong>
                          <ArrowUpRight size={14} />
                        </div>
                        <p>{app.role}</p>
                        <span>
                          {app.stage} ·{" "}
                          {format(parseISO(app.deadline!), "d MMM")}
                          {distance < 0
                            ? " · Overdue"
                            : distance === 0
                              ? " · Today"
                              : ""}
                        </span>
                        <p className="calendar-next-action">
                          {app.next_action ||
                            "Review application and set a next step"}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="calendar-empty">
                  <h3>
                    No deadlines {view === "day" ? "on this day" : "this month"}
                  </h3>
                  <p>Add a deadline to an active application to see it here.</p>
                  <Link to="/applications">
                    Manage applications <ArrowUpRight size={14} />
                  </Link>
                </div>
              )}
              <p className="calendar-agenda-footnote">
                Offer and closed applications are excluded.
              </p>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
