# Test Lab

Full practice tests inside RemNote, with confidence ratings and an agent-readable attempt history.

## What it does

- Presents single-answer and select-all-that-apply questions with shuffled options.
- Hides answers until the whole test is submitted.
- Requires Confident, Unsure, or Guessed for every answered question; skips remain unrated.
- Saves a device-local draft on each answer/navigation change; resumes after reopening.
- Saves every submitted question, answer key, selected answer, confidence, correctness, topic, explanation, source and option order as ordinary RemNote notes.
- Disables confidently correct review cards. Keeps incorrect, skipped, unsure and guessed cards enabled. A wrong answer on a later attempt re-enables the card.
- Offers review of misses/uncertain answers and full retakes, even when native review cards are disabled.
- Preserves earlier attempt snapshots when the bank changes.

## Status

Version 0.1.2 is a development candidate. SDK types, 38 automated logic/repository/activation tests, the official RemNote validator and a production bundle are checked. Version 0.1.1 exposed the launcher and successfully imported the demo bank, but its split-pane view triggered repeated routing errors beside Documents & Folders. Version 0.1.2 opens the same test interface in a modal without changing the pane layout. Live verification of this change and iPad testing remain outstanding. Track actual acceptance evidence in `docs/LIVE-SMOKE-TEST.md`.

This is a separate plugin, with ID `test_lab_jn`. It does not change PokéRem or its storage. Test Lab does not create synthetic native spaced-repetition history: test scores/confidence live in its normal RemNote documents. Native review cards use a forward question/answer format, while the plugin provides the multiple-choice test interface.

## Run

Node 18+ and npm are needed. Install the locked dependencies with `npm ci`, then run:

```sh
npm run check-types
npm test
npm run build
npm run validate
npm run dev
```

The dev server uses **port 8088**, reserving 8080 for other plugins such as Agent Bridge. In RemNote's development-plugin workflow, set **Test Lab's URL to `http://localhost:8088`**. Leave other plugins' URLs unchanged. If an existing Test Lab development entry still points at 8080, update its URL and reload that plugin. Its index registers a **Test Lab** tab in the **right sidebar**, with an **Open Test Lab** button, and a **Test Lab: take a practice test** command. Open a test document, then run that command; the source document ID is passed into a modal test window. You can also paste a document ID manually. Keep the server running while using a development installation.

Source repository: https://github.com/jostneilson/remnote-test-lab . The official CLI's `npm run validate` expects the project to be inside Git; clone the repository before running it. After validation, type checks, tests and build, `npm run package` creates `release/Test-Lab-0.1.2-unlisted-candidate.zip` with the manifest at its root. Python 3 is required for ZIP packaging. RemNote marketplace/unlisted submission requires RemNote approval. No plugin is submitted by these scripts; source publication does not mean the plugin is installed or marketplace-approved.

## First test

1. Open Test Lab.
2. Expand **Import a test from your agent**.
3. Paste `examples/demo-bank.json`.
4. Import, then start the test.
5. Pick answers and confidence, finish, and submit.
6. Open the saved attempt and check every response.
7. Check the native question arrows: confidently correct cards should be disabled; the rest should remain enabled.
8. Close/reopen RemNote and verify the attempt still exists. Repeat the live check on iPad after installation there.

The demo contains synthetic software-check questions, not course material. Importing creates a new top-level document and a native forward review card for each question. Original notes are not overwritten. An interrupted import leaves its partial document intact; do not treat it as a full bank. Delete/retry it manually if desired. Existing arbitrary RemNote multiple-choice banks need explicit conversion to the format below; they are not automatically parsed.

## Agents and new tests

Read `docs/AGENT-GUIDE.md` for the input format, direct RemNote creation contract, result lookup, interpretation and adaptive-test instructions. Compatible agents need normal read/search access to the same knowledge base. No extra AI API or background agent is required to take tests or record results. An agent only designs a new test when you ask it to.

Each question must have a stable ID and its own source Rem. Metadata lives in a plain child note beginning `TestLab question v1: `. Keep the prompt, native answer, and metadata consistent; the loader rejects a changed prompt or answer to avoid silently grading stale keys. Do not put multiple independent questions under a single native card.

## Reliability and limits

Submission stores a frozen draft locally, writes the ordinary RemNote attempt document, then writes its completion marker last. Only then does it apply card changes. Failed saves can be retried using the same attempt ID. Agent readers must ignore attempts without the completion marker. Card failures are surfaced in the UI and written in `Card policy run v1` records. The saved score is independent of card-update success.

Drafts are device-local, not cross-device. Finished notes use RemNote's normal sync; visibility to other devices/agents depends on that sync completing. Keep a test on one device at a time. Avoid running Test Lab in two panes for the same draft or submitting the same draft concurrently from different clients: there is no distributed lock. Idempotency handles sequential retries, not simultaneous writes. A device-local pending result is not agent-visible until saved to normal notes.

Card enablement is a property of the native source Rem: disabling it also disables its appearances elsewhere. Only the dedicated imported bank cards are targeted. The plugin requests `All / ReadCreateModify` to read selected banks, create result notes and toggle cards, plus `KnowledgeBaseInfo / Read` to keep attempts scoped to the correct knowledge base. It does not request deletion permission; it has no deletion paths, paid APIs, telemetry, server, or outgoing network requests in its application code.

Version 0.1 is text-only: no diagrams, rich image questions, essay grading, countdown enforcement, or automatic external agent execution. A timer shows elapsed wall-clock time including breaks. Question and answer shuffling do not rely on memorizing letter positions; the stored key uses stable option IDs.

## SDK references

- https://plugins.remnote.com/advanced/widgets
- https://plugins.remnote.com/api/classes/Rem
- https://plugins.remnote.com/api/classes/WindowNamespace
- https://plugins.remnote.com/advanced/manifest
- https://plugins.remnote.com/advanced/unlisted_plugins

## Project files

- `src/model.ts`: validated bank format, exact-set grading, confidence policy and attempt snapshots.
- `src/repository.ts`: RemNote import/load, agent-readable results, retry-safe sequential persistence and card updates.
- `src/widgets/`: command registration and responsive test interface.
- `tests/`: automated grading and mocked SDK persistence/integrity tests.
- `docs/AGENT-GUIDE.md`: instructions for agents creating/adapting tests.
- `HANDOFF.md`: observed checks, limitations and next steps.

## Recovering the 0.1.1 routing error

Close the old middle Test Lab pane with its top-right X. Update to 0.1.2, restart the development server on 8088, and reload Test Lab from RemNote’s plugin manager. Reopen it with the right-sidebar launcher: the test now appears in a modal. The footer identifies v0.1.2. You do not need to uninstall the plugin or re-import an existing complete bank. A failed optional source-document lookup no longer blocks opening the import screen. The modal does not close on an outside click; use Close test after queued draft writes finish.
