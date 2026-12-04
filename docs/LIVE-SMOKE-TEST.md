# Test Lab live acceptance check

Status for 0.1.2: **NOT RUN**. Automated SDK mocks and successful builds do not satisfy this checklist.

Observed on 0.1.1: launcher and test pane visibly loaded; the pane caused repeated Cannot parse window string / Too many routing changes errors beside Documents & Folders. The synthetic demo import created three native question cards, their metadata and the completion marker; this was read back through the RemNote connector. Scoring and attempt saving have not yet been verified live.

Use the synthetic demo bank, not real study notes, for the first live test. Record platform, app version, plugin version and source commit alongside actual results.

- [ ] Desktop: plugin loads and registers its sidebar button and command.
- [ ] Command and right-sidebar launcher open one modal with optional document ID and no pane-layout/routing errors.
- [ ] Demo JSON import creates a separate bank document and three forward review cards with matching metadata.
- [ ] Question/option order remains stable within a resumed attempt; keys remain tied to IDs.
- [ ] Submit one correct confident answer, one correct unsure answer and one wrong confident answer. Confirm exact total score and confidence categories.
- [ ] Native card arrows show only the confident correct answer disabled. Other two remain enabled.
- [ ] Result document has a completion marker and three readable response records with snapshots, selected/correct answers, confidence, topic and original Rem ID.
- [ ] Read the result through the RemNote agent connector, confirming all three records are accessible.
- [ ] Retry misses/uncertain answers; verify a distinct attempt and parent ID, with earlier score intact.
- [ ] Retake full test includes the disabled question; answer it wrongly and confirm it becomes enabled.
- [ ] Close/reopen during an unfinished attempt on the same device and confirm answers/confidence restore.
- [ ] Simulate a recoverable save failure and retry; confirm no duplicate completed attempts.
- [ ] Edit a source question/answer during a test; confirm the source card is left unchanged and the issue is recorded.
- [ ] iPad: plugin loads, controls fit and are touch-usable, confidence buttons work, submission is readable and native card states match.
- [ ] iPad/desktop: completed attempts appear through normal RemNote sync. Unfinished drafts remain device-local as documented.

Only submit the unlisted candidate after these checks have evidence. Keep a failed check visible with its observed behavior and repair/retest it.
