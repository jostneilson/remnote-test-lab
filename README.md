# Test Lab for RemNote

Track native multiple-choice tests while studying in RemNote's normal **Practice all / from beginning** queue. See your score and review history in the **Current test** sidebar, choose confidence before answering, and let connected agents read the saved results from ordinary RemNote notes.

Test Lab observes native practice. It does not open a separate test player, replace native answer controls, or require a question-bank import.

## Start studying

1. Open an ordinary document containing independent native multiple-choice flashcards.
2. Click **Track this document as a test**, or run **Test Lab: track this document** once. Only designated tests are tracked.
3. Use the document's native **Practice all / from beginning**.
4. Optionally choose **Confident** (green), **Unsure** (amber), or **Guessed** (purple) before answering. A checkmark and “Confidence saved” confirm acknowledgment. No selection stays unknown.
5. Accept RemNote's native rating as usual. The **Current test** sidebar shows the question, native correctness/rating, confidence, timestamp and whether this is its first response or a repeat.

Every review saves automatically. Leaving the queue saves its session end and partial coverage. **Open saved attempt** opens the same ordinary note your connected agent can read.

## Resuming versus starting over

| Action | What happens |
| --- | --- |
| Reload the plugin or reopen an unfinished test on the same device | Continue the same attempt ID, score, snapshots and first-pass results. |
| Leave a partial test, study another document, then return | Resume that test's attempt; add a timestamped session segment and resume count. |
| Answer the same question again in that attempt | Save a repeat. An earlier first-pass mistake stays a mistake. |
| Click **Start new attempt**, or run **Test Lab: start a new attempt** | Start the next numbered attempt with a fresh score, using currently enabled cards. Preserve the prior attempt and link its ID. |
| Run **Test Lab: re-enable this full test** from its document | Prepare a new full retake and re-enable recognised native MC questions. Then launch native Practice all again so RemNote rebuilds the queue. |
| Return after all expected questions have been reviewed and the queue was exited | Begin a new linked attempt when eligible cards remain. |
| Edit question/option content between sessions | Start a new linked snapshot rather than merging different versions of the test. |
| Enter a queue with no recognised or eligible MC cards | Show unavailable/excluded coverage; do not consume an attempt number or claim a completed test. |

Numbering starts with the reliable 0.4 lifecycle. Older active attempts retain their IDs and results and show **Existing attempt**; historical numbers are not guessed. A pause is not an exam failure. Unreviewed and previously disabled cards are never counted wrong.

## Results and confidence

Native **Good/Easy** means rating-based correct; **Forgot** means wrong; **Hard** means partial. Other/missing scores stay unknown. Users can override native ratings, so a Good rating does not prove an exact choice or confidence.

The verified SDK does not expose the exact selected multiple-choice option. `selectedOptionIds` remains null. Explicit confidence is stored independently and resets for the next presentation. Correct-rated cards disable only after their ordinary review and summary notes are safely saved; wrong/Hard cards stay enabled. Disabling a source Rem affects its other appearances too, so use dedicated test documents.

Search **Test Lab — Native Attempts** to read the human-readable overview, initial question/option snapshots, native review records, first-pass results, repeats, partial coverage and timestamps. Agents should follow [the agent guide](https://github.com/jostneilson/remnote-test-lab/blob/main/docs/AGENT-GUIDE.md). Software-check attempts marked as random answers must be excluded from study-performance inference.

## Installation and local development

For a packaged installation, upload `release/Test-Lab-0.4.0.zip` through RemNote **Settings → Plugins → Build → Upload plugin** / the existing plugin's update action. Updating retains the plugin ID and old history. Do not clear storage while reviews are pending. A packaged installation does not need localhost.

For local development, Node.js 24 and Python 3 are used for the release checks:

```sh
git clone https://github.com/jostneilson/remnote-test-lab.git
cd remnote-test-lab
npm ci
npm run dev
```

Set only Test Lab's **Develop from localhost** URL to `http://localhost:8088`. Leave the server running. Reload Test Lab after index changes; keep other plugins on their own ports.

```sh
npm test
npm run check-types
npm run validate:manifest
npm run build
npm run validate
npm run package
```

The official validator expects a Git working directory. Packaging creates a ZIP with the manifest at its root and all native/sandbox widgets. CI runs the same checks and uploads the ZIP as a build artifact. Source publication and a successful build are separate from marketplace approval.

## Reliability, privacy and limits

There is one recorder in the index widget. Confidence and sidebar widgets send commands to it. Native reviews first enter a device-local durable inbox; ordinary notes are saved before card changes. Errors stay visible with **Retry saving**. Restart/retry keeps stable review identities and avoids sequential duplicates.

Unfinished-attempt resume state is device-local. Finished ordinary notes use RemNote's normal sync and can be read by connected agents with access to that knowledge base. New attempt numbering can recover from synced history, but simultaneous tests on multiple devices are not coordinated by a distributed lock. Use one active installation/device per test. Cross-device unfinished resume, cluster/mastery drills, global mixed queues and iPad acceptance are not claimed as verified.

The plugin has no application-level third-party API, paid service, external AI call, tracking or telemetry. Notes remain in your RemNote knowledge base; local inbox/state stays in plugin storage. RemNote handles its normal sync. Permissions are `All / ReadCreateModify` and `KnowledgeBaseInfo / Read`; the plugin has no deletion path or native-code request. See [privacy and permissions](https://github.com/jostneilson/remnote-test-lab/blob/main/docs/PRIVACY.md).

## Release information

0.4.0 is the submission candidate. The previous 0.3.1 native flow has live connector evidence for correct/wrong results and explicit confidence. The 0.4 attempt lifecycle and colours have automated regression coverage; complete the remaining [live smoke check](https://github.com/jostneilson/remnote-test-lab/blob/main/docs/LIVE-SMOKE-TEST.md) before submission. Mobile enablement is configuration, not proof of mobile QA.

[Release preparation](https://github.com/jostneilson/remnote-test-lab/blob/main/docs/RELEASING.md) · [Acceptance evidence](https://github.com/jostneilson/remnote-test-lab/blob/main/docs/ACCEPTANCE.md) · [Changelog](https://github.com/jostneilson/remnote-test-lab/blob/main/docs/CHANGELOG.md) · [Contributing](https://github.com/jostneilson/remnote-test-lab/blob/main/CONTRIBUTING.md) · [MIT license](https://github.com/jostneilson/remnote-test-lab/blob/main/LICENSE)
