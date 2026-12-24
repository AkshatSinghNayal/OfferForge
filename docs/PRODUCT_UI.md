# Workspace UI

The workspace is organized around work rather than promotional cards:

- **Today:** current applications, preparation tasks, and the next deadline. Past deadlines are shown separately for review.
- **Applications:** one role per entry, with stage, next action, deadline, and attached resume. The phone view remains stacked.
- **Resume studio:** choose a version, preview its PDF, compare it with a job, review a saved analysis, and turn gaps into tasks. Deletion requires confirmation and preserves the dialog on failure.
- **Progress:** Overview, Practice detail, and Company preparation views. Scores retain their documented preparation-only interpretation.
- **Practice, Notes, Resources, Company library:** consistent headers, on-demand workflow guidance, and explicit error recovery. Notes/resource search operates instantly on loaded records; the UI discloses the loaded count.

## Shared components

`PageHeader` supplies a title, short description, optional context, and a primary action.
`OverviewSection` groups content with a heading and an optional destination.
`ModuleGuide` keeps first-use instructions available without occupying permanent screen space.
`LoadError` separates failures from legitimate empty results.
`EmptyState` provides a useful first action with no fabricated metrics.
`ResumeWorkspace` owns version selection and delete confirmation while the page retains API mutations.

`frontend/src/styles/product.css` scopes the workspace visual language to `.product-shell` so public auth pages retain their separate design. Existing responsive tables and safe-area handling remain in `index.css`.

## Performance boundaries

No runtime dependencies or new backend calls were added. Today no longer requests streak data. Existing React Query caching and lazy-loaded routes remain. Client-side library search does not issue a request per keystroke. Hidden progress panels do not mount their charts.

These UI changes do not reduce external AI inference time or hosting cold starts. New AI analysis still depends on the configured backend/provider; saved results can be opened without another analysis request.

## Verification

Production build and lint were run (six pre-existing warnings, no new lint errors). Browser checks use a disposable local PostgreSQL database and the seeded demo account, never production data. Checks cover populated routes at 320px/390px, the desktop overview and resume workflow, saved analysis, dialogs, library filtering, and fresh-account states. Live third-party AI generation is outside this UI check.
