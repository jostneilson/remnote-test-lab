# Contributing

Use the lockfile (`npm ci`) and the commands in README.md. Node.js 24 and Python 3 are the release environment. Tests are Node tests with SDK doubles and React render/interaction harnesses; no actual knowledge-base writes occur during `npm test`.

Keep one index writer. Prefer regression tests for concrete event/persistence failures. Cover first pass, repeated ratings, queue exits/re-entry, source changes, duplicate/replayed commands, save errors, knowledge-base changes and old-state migration when touching tracking.

Never publish real course notes, account/knowledge-base IDs, user screenshots, private handoffs, credentials or raw study history. Use the synthetic arithmetic example for examples and QA. Preserve MIT attribution.

Before proposing a release, run every check in README.md, inspect the ZIP, update docs/CHANGELOG.md and record actual evidence in docs/ACCEPTANCE.md. Use docs/LIVE-SMOKE-TEST.md for native checks; do not turn a mocked result into a live checkmark. New mobile/platform support needs evidence on that platform.
