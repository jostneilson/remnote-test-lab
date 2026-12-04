# Agent guide — native tests and progress

Create ordinary native multiple-choice documents. Never require a Test Lab question player, modal, document-ID entry or JSON bank import.

## Create a designated test

Use one direct child bullet exactly `TestLab native test v1`, topic headings and independent native MC questions. Put the correct source choice first; RemNote shuffles choices in native practice.

```markdown
- TestLab native test v1
- Arithmetic — synthetic example
  - Which number is even? >>A)
    - 4
    - 3
    - 7
    - 9
```

Read created content back. The document strip must identify SDK-recognised MC cards; an arrow in a plain export alone is not enough. The user uses the document's normal Practice all/from beginning. Actual academic questions must come from the user's sources; synthetic arithmetic is for software QA.

## Read real progress first

Search **Test Lab — Native Attempts**, then read actual attempt children through the RemNote connector. Follow returned Rem IDs if truncated. The sidebar/session cache and prior assistant status are not proof of saved ordinary notes.

Records remain ordinary searchable bullets:

- `testlab-native-snapshot-v1`: initial source document, card/rem IDs, question and option wording, topic path and initial enabled state.
- `testlab-native-attempt-v1`: identity, document, start/last session-end time, attemptNumber, previousAttemptId, numberingBasis, startReason, resumeCount, timestamped sessions, status, expected/excluded/unreviewed cards, first-pass correct/wrong/Hard/unknown, distinct coverage, total reviews, weakAreas and uncertainCorrect.
- `testlab-native-review-v1`: immutable native review, attempt-prefixed ID, card/question snapshot, native score/source, correctness, explicit/null confidence, time, pass (first/repeat), questionReviewNumber and optional attemptNumber. Older records can omit added fields.
- `testlab-native-attempt-context-v1`: contextual annotations keyed to attemptId. If `excludeFromStudyAnalytics: true` (for example, random software-check answers), exclude the whole attempt from learning/performance inference. Preserve it as software evidence.

A human-readable overview accompanies the machine-readable records. No user data is exported to an agent by the plugin itself; a connected agent reads normal notes with the user's granted access.

## Attempt identity and grading rules

An unfinished same-device test resumes across leaving/re-entering the queue, document switches and plugin restarts. Same attempt ID means the same first-pass score. Sessions and resumeCount describe interruptions, not new tests. Repeating a wrong question within it never erases the first-pass mistake.

Explicit **Start new attempt** creates the next numbered identity using enabled cards. **Re-enable this full test** prepares a new full retake; the user then relaunches native Practice all to include all recognised MC cards. Previous results remain linked and intact. A changed source snapshot starts a new linked attempt instead of merging different question versions. Empty/unrecognised/excluded queues do not consume numbers.

Numbering began in 0.4. Older live state keeps its original ID, score and snapshots with null attemptNumber/legacy-unassigned basis rather than an invented ordinal. Do not retroactively merge historical attempts by timing or title. New numbers recover from ordinary saved summaries after local state loss, but unfinished cross-device resume and simultaneous devices are not guaranteed.

Native Good/Easy = correct; Forgot = wrong; Hard = partial; other/missing/admin scores = unknown. The user can override a rating. `selectedOptionIds` is null, and native Good never proves confidence. Only explicit Confident/Unsure/Guessed is recorded; null means unknown. Do not infer a selected distractor.

Coverage partial means some expected cards are unreviewed, not wrong. Coverage unavailable means no native cards were recognised; excluded means all recognised cards were initially disabled. Neither is a perfect/completed test. Some pre-0.4 zero-card historical summaries say complete; inspect counts and ignore them as performance evidence. Status paused and endedAt indicate a saved queue segment; inspect sessions and status rather than treating every interruption as a new test.

## Design future questions

Group by source document/topicPath and persistent source/card identities. Compare FIRST responses across genuine attempts. Inspect explicit confident errors and unsure/guessed correct answers. Respect context exclusions. Propose questions that test observed weak concepts with varied wording/application and some broad transfer coverage; do not infer unsupported exam coverage. Preserve the original source tests and histories. Do not mass re-enable cards unless the user wants a full retake.

## Implementation continuation

The native index owns one NativeHost writer. Widgets use session state and broadcast commands. Native MessageBroadcast arrives as `{ message }`; unwrap it before dispatch. Confidence acknowledgment follows tracker persistence; the timeout is an honest error, never a direct second-writer fallback. Completion uses event.cardId, because the next card can load first. New-attempt request IDs deduplicate replay/retry.

Read AGENTS.md and the current private/Obsidian handoff when available. SDK/React interaction tests are not native QA. Follow LIVE-SMOKE-TEST.md, retain old state keys/record schemas, and document actual source/build/live evidence separately.
