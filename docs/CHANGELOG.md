# 0.4.0 — Attempt lifecycle and submission preparation

- Green/amber/purple confidence choices with visible selected checkmarks and bounded acknowledgment errors.
- Preserve unfinished attempts across queue exits, other documents and restarts; record session timestamps and resume counts.
- Explicit new attempts/full retakes create linked numbered identities without deleting prior results. Replayed commands do not consume numbers twice.
- Record first/repeat and per-question review number; preserve first-pass mistakes.
- Detect source edits between sessions, recover numbering from ordinary history, preserve unnumbered legacy state and do not count empty/excluded queues as fresh attempts.
- Re-enable recognised MC rems for a full retake even if the SDK no longer enumerates their disabled cards.
- Route late outgoing completions safely and hold incoming events during startup.
- Prepare public-listing manifest, privacy/support/release docs and CI package checks. Submission remains owner-controlled; 0.4 native/device checks are distinct from prior 0.3.1 evidence.

# 0.3.1 — Native confidence delivery and bounded feedback

- Unwrap native `{ message }` broadcasts before dispatching confidence/retry commands. The old listener silently dropped real confidence clicks.
- Release confidence controls after five seconds without an acknowledgment; show a retryable error instead of an infinite spinner. Never label an unacknowledged choice saved.
- Restore an existing native card/presentation and its confidence after local plugin reload, preserving history and first-pass identities.
- Surface startup/save errors in the sidebar rather than silently hiding them.
- Add actual component click/effect tests through the real index/host/tracker with SDK doubles, plus lost-message, rejected-message, stale-choice, reload and duplicate/retry cases. Live native acceptance remains a separate requirement.

# 0.3.0 — Current test sidebar and rich-text recovery

- Add a read-only native-test sidebar with first-pass score, review log, repeat markers, timestamps, confidence and save status.
- Style and share pre-answer confidence controls; acknowledge selection and reset per presentation.
- Avoid whole-test failure when live rich-text atoms fail the installed SDK validator; preserve text and unresolved reference identity.
- Restore the last sidebar attempt after restart; keep native practice as the only question UI.
- Add readable ordinary-note summaries alongside the existing agent-readable v1 snapshots and reviews.
- Preserve capture ordering across asynchronous KB checks and recover interrupted initial note saves.
- Empty/unrecognized card scans show unavailable coverage; entirely disabled tests show excluded coverage, never a spurious complete result.
- Preserve correct-disable only after saving, wrong-enabled behavior, unmarked documents and existing histories.
- New checks cover the reported rich-text error, sidebar rendering, pre-answer controls, retry display, persistence and event ordering. Live 0.3 installation/reviews remain required.

# Changes

## 0.2.0 — native queue rewrite

The primary workflow is now an ordinary RemNote document and RemNote's own Practice all/from beginning. The standalone popup, sidebar launcher and JSON question-bank import have been removed from the active plugin.

Native QueueEnter/LoadCard/CompleteCard/Exit events feed a single writer with a device-local durable inbox. Completed reviews are stored in ordinary searchable RemNote notes before practice flags change. Good/Easy disable, Forgot/Hard keep enabled, missing/administrative ratings preserve state. Explicit confidence is separate and optional; correct ratings disable even when confidence is unsure/guessed.

Attempt snapshots, source/topic identities, per-review records, first-pass versus repeats, partial coverage, weak areas and uncertain correct answers are agent-readable. Added one-time document tracking, full-test re-enable, retry-saving and ordinary history commands. No automatic changes to unmarked documents or legacy 0.1 data.

This version requires live installation/native review acceptance checks; passing automated tests is not a release verification receipt.

## 0.1.x

Initial standalone practice-test prototype. Superseded by the native document workflow in 0.2. Existing data remains in RemNote; no destructive migration is run.
