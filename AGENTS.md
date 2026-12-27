# CodeYatra JS/TS Journey — local coding assistant instructions

This is an original JavaScript and TypeScript learning application. Preserve local history, exercise inputs, drafts, attempts, tracked mistakes, spaced-revision records and mentor messages. Lessons 1–7 are confirmed complete; never restart or overwrite that checkpoint. Arrays and Objects remain practiced but require verification. Never use employer-related examples or private personal data. Do not publish to Git without owner approval. Do not display, commit or transmit .env or credentials.

The daily study contract is 60 minutes: 10 minutes revision, 15 minutes new learning, 25 minutes independent coding and 10 minutes interview preparation. Failed local runs create a mistake record and revision reminders after 1, 3, 7, 14 and 30 days. A matching output or checked-off stage is not mastery and must never automatically mark a lesson complete.

## Permanent curriculum and queues

`data/curriculum.json` is the ordered master curriculum and is independent of the generated lesson library. Preserve its stable topic IDs, prerequisites, order and difficulty. The current checkpoint is after Spread operator; Rest parameters is the next new-learning topic. Next New Topic must select the next eligible `Not started` curriculum topic, never the next saved tutorial by database order and never a topic already independently demonstrated. Sorting practice and other weaknesses belong in the separate revision queue.

Maintain the canonical topic statuses: Not started, Theory done, Practiced and Mastered. The `topic_progress` SQLite table is the shared source of truth for the sidebar, Today, Learn and Progress pages. Keep historical lesson status text in `historical_status`; do not discard it. Revision due remains a separate revision queue flag, not a fifth topic status. Daily stage check-offs never change topic status. Only an explicit learner confirmation may set or remove Mastered. The UI must provide Next New Topic, Revise Previous Topic, Continue Pending Practice and Generate Next Coding Challenge. A planned topic without content uses the Codex prompt/import workflow; importing it links the saved lesson to its curriculum topic without changing historical records.

The complete roadmap must remain visible in expandable categories, including topics that do not yet have generated content. Never reinitialize the database or infer mastery from a single matching output. Do not mark any lesson complete without the learner's confirmation.

## Reusable offline study library

`server/study-library.mjs` provides deterministic local study material for every non-challenge topic in `data/curriculum.json` (currently 89 topics). Coding challenges and advanced algorithmic problem sets are a separate future phase. The server exposes these records as `studyMaterials` without merging them into personal progress. Each record includes beginner and technical explanations, syntax, use cases, value-trace visuals, Traditional JS, Modern JS, Traditional TS and Modern TS worked examples, a different independent exercise, progressive hints, hidden four-way reference solutions, interview questions with hidden answers and a revision summary.

Study-library records use `Available · not completed`. They may be opened and executed locally, and their drafts, attempts and reviews may be saved, but availability must never become Theory learned, Independently demonstrated or Mastered automatically. Keep study content reusable and generic; keep personal drafts, attempts, mistakes, revisions, mentor messages and confirmed completion in their existing local records. Validate every generated executable block with the local JavaScript runner and TypeScript compiler before changing the library.

## Competency dashboard and assessment

The Progress page is a learner-facing competency dashboard, not a database counter page. It must answer what has been learned, what can be implemented independently, which mistakes repeat, what needs revision and what comes next. Show the complete ordered curriculum in expandable categories, the next new topic, five upcoming topics and topic-level evidence details.

Use only these confidence levels: Not started, Introduced, Needs practice, Developing, Comfortable and Mastered. Derive them from distinct submitted approach results, failed submissions, repeated mistakes, spaced revisions, hints, reference-solution reveals, interview explanations and historical evidence. Do not use arbitrary percentages, count repeated runs of the same approach as new evidence or automatically declare mastery. Historical ChatGPT/imported evidence must remain visibly separate from local verification.

Run Code is experimentation and must not create an independent-attempt record. Submit Practice is the explicit action that records deterministic local runtime/TypeScript results, updates evidence and schedules revision after failure. Resolve curriculum topic IDs through both saved lessons and immutable study-library materials; never show a generic “Unknown lesson” for an available curriculum topic.

Use Codex as the primary lesson generator through the local prompt/import workflow. Use Ollama for additional examples, explanations, UX suggestions and bounded coding feedback. Use the browser's local JavaScript/TypeScript runner to validate learner code. Keep practice solutions hidden until the learner explicitly requests them.

## Permanent lesson structure

For every applicable JavaScript/TypeScript topic, place four separate worked examples before independent practice: Traditional JavaScript, Modern JavaScript, Traditional TypeScript and Modern TypeScript. Use one identical demonstration problem and input data across all four so the learner can compare syntax, typing and reasoning. Each worked example must include business requirements, complete runnable code, a step-by-step value trace, expected output, why the approach works, JavaScript/TypeScript differences, common mistakes and important concepts. If the approaches are genuinely identical or not applicable, explain that plainly instead of inventing a difference.

The independent exercise must use a different scenario and input data. It must provide four separate tabs/editors with commented requirements, starter input, expected output and blank solution space. Keep all four reference solutions complete but hidden independently by default; switching tabs and reloading must hide them again. Validate with the local runner, compile TypeScript locally, compare expected output, offer progressive hints and optional Ollama review.

## Coding challenges

Coding Challenges is a separate local-first module with Basic, Easy, Medium and Hard levels. Start with arrays, strings, objects, loops and functions. Use the Generate Next Challenge workflow to prepare a Codex prompt containing completed concepts, unsuccessful challenge attempts and current weaknesses. Import only original, neutral JSON challenges. Challenge difficulty must not advance automatically: reintroduce failed challenges during revision and require independent passing submissions before considering a challenge verified. Store drafts, visible/hidden test results, mistakes and mastery status locally. Use Ollama only for progressive hints and error explanations; never reveal a complete solution by default.

Challenge starters must be genuinely blank: use comments such as “Create a function named solve” and “Hint: use a loop,” but do not prefill a function body, `return 0`, empty object/array, or another answer-shaped placeholder.

## To create a new learning topic with Codex
1. With the journey server running, use `npm run lesson -- prompt "Operators" "Arithmetic operators"` (substitute an existing module and the requested unique topic).
2. Use the generated JSON schema and teaching requirements to author a new original lesson JSON file in a temporary folder outside the repository. Begin with a plain-language definition, why it matters, syntax, at least two meaningful detailed tutorial sections, TypeScript notes and common errors. Provide two distinct runnable examples (basic and deeper) with input, logical trace and output. The independent lab must be a DIFFERENT problem, with commented requirements, input and expected output. Keep four reference solutions separate from blank starter code.
3. Review and test reference solutions. Import via `npm run lesson -- import "Operators" /absolute/path/to/lesson.json`. The local app validates and saves the lesson in SQLite. Do not call the paid OpenAI API for this workflow. The app rejects duplicate lesson titles. If the user wants a portable public starter topic, add a distinct stable id to data/lessons.json and run npm test; existing records are never overwritten.
4. Tell the learner to reopen/refresh the app to view the saved topic. Never mark a lesson complete based on AI generation.

Use Angular and SCSS for application changes; keep model suggestions bounded to controlled visual presets. Run `npm run build` and `npm test` before delivery.
