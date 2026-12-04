# Existing project review

Reviewed December 3, 2026 (America/Regina). These are implementation references, not installed dependencies or proof that Test Lab works live. The code in this rewrite is our own implementation; no substantial third-party code or assets were copied.

| Project / source | Useful evidence | Decision |
| --- | --- | --- |
| [Incremental RemNote](https://github.com/hugomarins/incremental-remnote), [native queue findings](https://github.com/hugomarins/incremental-remnote/blob/main/findings/QUEUE_AND_PRACTICE.md), [event source](https://github.com/hugomarins/incremental-remnote/blob/main/src/register/events.ts) | Real native QueueEnter subQueueId, rated cardId, missing score readback, duplicate events, next-card load before completion, id-less loads and cluster/drill limitations. Session tracking source also handles late QueueEnter. | Use these findings to build regression tests. Preserve native cards/queue; do not replace the user's scheduler or require a large incremental-reading suite. |
| [RemNote Statistics Plugin](https://github.com/Justtolook/RemNote-Statistics-Plugin) | Native repetition-history analytics, retention and review-time displays; device-sensitive queue button placement. README and index registration reviewed. | Useful optional visual analytics. Its described dashboard does not establish per-test first-pass agent notes or the requested auto-disable rule. Do not require installation as a dependency. |
| [Official RemNote plugins](https://github.com/remnoteio/remnote-official-plugins), [event documentation](https://plugins.remnote.com/advanced/events), installed SDK 0.0.46 declarations | Supported widget/event APIs and native integration conventions. | Use supported SDK calls, compact native widget locations, and one persistent index writer. No custom scheduler, global DOM hooks or private app modules. |
| [Official flashcard documentation](https://help.remnote.com/en/articles/6025481-creating-flashcards) | Native MC cards randomize answers and select Forgot/Good based on the choice; the user can change the final rating. | Native rating is the result source. Do not infer clicked option or confidence. |

Specific inspected blob SHAs:

- Incremental RemNote events.ts: `838b95654ed1080d2a358e6339c7c09e0e2ad575`
- queue_session.ts: `e63cd047885235ba9df8d3059fd02a968560b9d8`
- QUEUE_AND_PRACTICE.md: `0c6213ef20f323ed929a661009911fc60261787d`
- Statistics README: `6e9dd743e0f18d19de800150acc374a468970280`
- Statistics index.tsx: `64b8a4cc45f75a717d98c98b174586e0dc550ef6`

Regression checks cover next-load-before-complete, id-less load signals, duplicate loads and completions, late queue entry, stale versus fresh history, and persistence/restart. Native cluster and mastery drill behavior is explicitly outside the independent-MC document test scope until tested.
