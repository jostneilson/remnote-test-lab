# Live acceptance checklist

Status: automated checks are separate from live verification. No box below is checked merely because an SDK double passed.

Use a clearly synthetic native MC document with exactly three independent cards and the direct marker `TestLab native test v1`. Preserve all course documents, old attempts, other plugins and their data.

1. Install/reload 0.4.0. Confirm the former Test Lab launcher/modal is gone. The **Current test** right-sidebar tab must be present. The marked document strip must show three native MC cards. This checks `hasPowerup('mc')` and getCards against real data.
2. Use the document's **native Practice all/from beginning**. Deliberately answer Q1 correctly and accept Good, Q2 incorrectly and accept Forgot, Q3 correctly and accept Good. Optionally select confidence before accepting each native rating.
3. Confirm Q1/Q3 practice flags disabled, Q2 enabled. Native card presentation and answer controls must remain RemNote's own. Confirm another unmarked document's cards are unaffected.
4. Read `Test Lab — Native Attempts` through the connected RemNote tools. Verify three first-pass responses, score source, actual prompt/options and topic paths, explicit/null confidence, source IDs/timestamps, firstPassCorrect=2, reviewedDistinct=3 and complete coverage. If RemNote repeats Q2, its eventual correct result may disable it; verify the FIRST error survives and totalReviews grows.
5. Reopen/restart RemNote. Read the same attempt again; no duplicate review IDs or loss. Re-practice the document; previously correct cards should be excluded until explicitly re-enabled.
6. Use **Test Lab: re-enable this full test**, begin again, answer one card then leave. Read a new partial attempt with the two unreviewed card IDs, without labelling them wrong. Old attempt remains unchanged.
7. Test native event duplicates/reordering and an ordinary-note write failure in the SDK harness. The rated card must never be confused with the next card. Failed saving must not disable a card, and retry/restart must yield one record. If safely reproducible in a separate live test KB, validate live failure recovery too.
8. Verify packaged install works without localhost; on the intended iPad verify plugin availability, native events, confidence placement, ordinary-note sync and card flags. Desktop success does not prove iPad support.
9. Have an agent read the stored progress and propose a follow-up test based on actual weak areas. Verify it cites the existing question/topic history rather than inventing results.

Only call the workflow fully functional after real native review, practice flag readback, ordinary-note connector readback and the intended device have evidence. If app control or installation is blocked, report the exact action needed and keep the completion heartbeat active.


0.3 additional checks: the screenshot-reported richText.toString error must disappear on the marked formatted test document. Before submitting a synthetic answer, select Unsure and wait for the highlighted button/acknowledgment. Verify that same confidence in the sidebar and ordinary review note, and unknown on an unanswered confidence selection. Confirm the sidebar keeps first-pass mistakes when a later repeat is correct, shows partial exit and restores the saved attempt after reload. Do not answer the user's actual course questions on their behalf for QA.


0.3.1 acceptance: on an actual native question, select Unsure, observe selected highlight plus “Confidence saved for this question”, then accept the native rating. Through the RemNote connector read the resulting review and confirm confidence=unsure, the correct card/question identity, native score/outcome and unchanged selectedOptionIds=null. Verify a second card resets confidence to unknown. Test a synthetic Good and Forgot for actual practice flags. Reload Test Lab while a native card is displayed and verify the same presentation/confidence restores without duplicate reviews. A localhost manifest reporting 0.3.1 proves what is served, not what RemNote has loaded.


0.4 lifecycle acceptance on a synthetic marked test:

1. Choose coloured confidence and accept one Good and one Forgot. Verify actual practice flags and the ordinary saved review notes.
2. Leave before the remaining question. Re-enter: same attempt ID/number, same first-pass results, resumed count +1, two session segments, no duplicate review. Answer the previously wrong question again; it is a repeat, not a new first pass.
3. Start a new attempt deliberately. Confirm a new ID, next number and previousAttemptId, with the prior notes intact. A retry of the same command must not create another attempt.
4. From the source document prepare Full retake, then start native Practice all again. Confirm previously correct recognised MC questions are included, a fresh numbered score exists and old history remains.
5. Verify reload, a different document then return, and partial/unreviewed coverage. Read all results back through the connector. Treat legacy numbering as unknown and exclude random software-check attempts from study analytics.
