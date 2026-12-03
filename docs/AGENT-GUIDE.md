# Test Lab: agent interface v1

## Start here when the user requests an adaptive test

Search the user's RemNote knowledge base for **Test Lab — Attempt History**, then read the relevant attempt documents. Read the contents, not just search snippets. An attempt is complete only if it contains the exact note `TestLab attempt complete v1`. A score in an incomplete attempt is not evidence of a finished save. If complete history cannot be found, say so and build a baseline test from verified course sources.

The summary note begins `Attempt summary v1: ` followed by JSON with attemptId, documentId, course, title, timestamps, optional parentAttemptId, total, correct, percent, confidentWrong and review. Each question has a `Record JSON v1: ` child containing the full question snapshot, selectedOptionIds, selectedAnswers, correctAnswers, displayedOptionOrder, correct, skipped, confidence and desiredEnabled. Confidence is `confident`, `unsure`, `guessed` or null for an unrated skip. Native review card status changes are recorded separately; a successful test save does not imply every card update succeeded.

Use `question.id`, `question.remId`, topics, source and the attempt's documentId to distinguish questions. The same question ID can appear in different tests. A parentAttemptId identifies a retry/retake relationship; check question membership and title before comparing percentages. A 100% retry on five mistakes is not the same as 100% on a full 50-question test. Earlier records are snapshots and are not updated when the bank changes. Track correctness and confidence separately.

Prioritize confidently wrong answers as likely misconceptions; then wrong/omitted answers; then guessed or unsure correct answers. Include a smaller mixed sample of confidently correct topics to check retention. Use new applications and plausible distractors rather than only repeating wording. Verify course coverage, answer keys and explanations against the actual notes; these records describe the user's performance, not proof that an AI-authored key is correct. If a key is disputed, resolve it before inferring a knowledge gap. State sample size and avoid claiming mastery from a single correct response.

## Test creation: preferred route

Return a single JSON bank using the example schema below. The user can paste it into Test Lab's import area. No letters are embedded in option text; the interface assigns letters after shuffling. Correct keys refer to stable option IDs. Use `correctOptionIds` with more than one ID for select-all-that-apply.

```json
{
  "schema": "testlab-bank-v1",
  "title": "Course — Topic — Practice 01",
  "course": "Exact course name",
  "questions": [
    {
      "id": "course-topic-001",
      "prompt": "Question text",
      "options": [
        {"id": "o1", "text": "First answer"},
        {"id": "o2", "text": "Second answer"}
      ],
      "correctOptionIds": ["o2"],
      "topics": ["Exact topic"],
      "explanation": "Source-grounded explanation of the answer and misconception.",
      "source": "Actual RemNote source ID/link, lecture/page or other verifiable reference"
    }
  ]
}
```

Use 1–200 questions and 2–12 options each. Question IDs and option IDs within their scope must be unique. No null/missing keys or invented sources. Do not pass remId/metadataSnapshot in an import; the plugin assigns source Rem IDs after creating the cards.

## Direct creation through the RemNote connector

An agent with document-write tools can avoid the JSON-paste step. Create a dedicated new document under the appropriate course; never replace existing study notes. Add a plain note:

`TestLab bank v1: {"schema":"testlab-bank-v1","course":"Exact course name"}`

For each question, create a native **forward** question/answer card at the document's immediate child level. Its front is exactly `prompt`. Its back is the correct option text(s), joined by `; `, followed by two actual newline characters and `explanation` if nonempty. Add a plain child under that card:

`TestLab question v1: {QUESTION_JSON}`

QUESTION_JSON is the exact question object from the format above. Store it as literal plain text; avoid triggering flashcard syntax inside the metadata. After all questions are written, add the plain note `TestLab import complete v1`. Read back the document using the connector and verify hierarchy, prompts, back text, answer keys and metadata. RemNote Markdown parsers can differ in newline behavior; if native back text differs, use JSON import instead of guessing.

The plugin reads immediate question children and their metadata. It intentionally does not infer an answer key from arbitrary outlines, previously imported MC internals, indentation, or the first visible option. Sources and explanations in a bank are agent-supplied and must be verified before use.

## Ask the agent

"Read my completed Test Lab attempts for [course]. Identify confident misconceptions, mistakes, and uncertain correct answers. Use my current course notes and exam coverage to create a new [N]-question Test Lab bank. Target weak concepts with new applications and include some retention checks. Verify all answer keys and sources. Add it as a new test document if you can preserve Test Lab's format exactly; otherwise give me the bank JSON to import. Keep every previous attempt intact."
