# Test Lab — agent entry point

Read README.md, docs/AGENT-GUIDE.md, docs/ACCEPTANCE.md and the newest relevant private handoff if supplied. An owner-local HANDOFF.md or Obsidian handoff may describe changes ahead of GitHub; inspect actual source/version before editing. Private notes, user screenshots, actual course questions and actual attempt IDs must never be published in this repository.

Native RemNote Practice all/from beginning is the only question player. The Current test sidebar is an observer. Do not add a test modal, separate player, JSON question importer, scheduler or second background writer. One NativeHost owns the durable inbox and state writes.

Only direct-marker documents (`TestLab native test v1`) are tracked. Native Good/Easy = correct, Forgot = wrong, Hard = partial; unknown stays unknown. Save ordinary review/snapshot/summary notes before changing card practice state. Preserve first-pass errors, prior history and unrelated cards. Exact clicked options stay null. Confidence comes only from explicit choice.

An unfinished same-device attempt resumes across queue exits, document switches and plugin restarts. Explicit New attempt or Full retake creates a linked numbered attempt. Do not infer intent from elapsed time or fabricate historical numbers for legacy attempts. Read tests/attempts.test.cjs before changing lifecycle rules. Respect attempt-context annotations that exclude random software tests from performance inference.

Run `npm test`, `npm run check-types`, `npm run validate:manifest`, `npm run build`, `npm run validate`, `npm run package`. Interaction/SDK-double tests are not live evidence. Consult docs/LIVE-SMOKE-TEST.md and keep docs/ACCEPTANCE.md truthful. Preserve source snapshots and pending inboxes during upgrades; do not uninstall or clear storage to fix a save problem.

After meaningful work, update affected public docs and the owner's existing private/Obsidian handoff when available. Record actual checks, package hashes, source commit, live results, limitations and next actions. Use the active host's filesystem permissions; never bypass them through UI or another process. Check for active work before starting another writer.

GitHub source updates require user authorization. Marketplace submission and its final confirmation belong to the owner unless explicitly delegated. Do not publish private handoffs, use paid services, delete histories or make unrelated changes.
