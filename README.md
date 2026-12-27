# CodeYatra — JavaScript & TypeScript Journey

A local-first, interactive Angular learning application for anyone preparing for JavaScript and TypeScript technical interviews. Learn a concept with diagrams and runnable examples, practice independently in the code lab, then revise interview questions. No employer data is required; all example records are fictional everyday subjects.

## Your daily mentor (v0.4)

The Today page is the main learning workspace. **Start today’s learning** uses imported historical checkpoints, recent sample-output results, previous sessions and mentor feedback. The mentor chooses a saved lesson or produces a new structured lesson in the appropriate curriculum module. Study stages: 10 minutes revision, 15 minutes learning, 25 minutes coding, 10 minutes interview practice. Lessons 1–7 stay confirmed complete; later matching output and stage check-offs remain self-reported evidence, not automatic mastery.

Ask CodeYatra within the study session. Your questions, feedback and revision suggestions are stored in SQLite. The next day's plan receives bounded recent learning context, not the original ChatGPT website conversation or all raw drafts. Stage completion is self-reported and never automatically proves mastery. A saved online plan can be reopened without another paid request. Offline preview uses a saved checkpoint, does not call an AI model, and disables live mentor chat. The independent code lab works without AI.

The Responses API returns validated structured lesson content, never automatically executes generated code or installs styles. Requests require confirmation. Relevant learning context and explicitly submitted messages go to the online API. Use only fictional examples; never include employer or confidential information. Export progress downloads a private JSON summary without credentials or source code drafts.

## What is included

- A permanent ordered master curriculum in `data/curriculum.json`, independent of the generated lesson library. It covers fundamentals, array methods, modern JavaScript, advanced functions, TypeScript, OOP, asynchronous JavaScript, advanced concepts and progressive coding challenges. Every topic has a stable ID, prerequisites, order, difficulty, lesson availability and evidence-based status.
- A reusable offline study library for all 89 non-challenge curriculum topics. It is generated deterministically from `server/study-library.mjs`, exposed separately as `studyMaterials`, and remains available without Codex, Ollama or a paid API. Coding challenges are intentionally excluded from this library phase.
- The sidebar expands every curriculum category, including planned topics without lesson content. Next New Topic follows the curriculum queue and the current checkpoint (Spread operator → Rest parameters); it never chooses an unrelated saved lesson such as an already demonstrated filter/reduce topic.
- 29 starter lessons, each with detailed theory, syntax, TypeScript notes, common mistakes and two distinct runnable visual examples (58 total). A separate exercise appears at the bottom of each tutorial. Empty modules are planned topics; they grow as you add lessons.
- Four independent coding approaches: traditional JavaScript, modern JavaScript, traditional TypeScript and modern TypeScript.
- Every applicable topic now presents four worked examples before practice—Traditional JS, Modern JS, Traditional TS and Modern TS—using the same demonstration scenario for direct comparison. Each includes requirements, runnable code, value trace, expected output, reasoning, type notes and mistakes. The independent exercise uses different data and keeps four reference solutions independently hidden.
- TypeScript compilation and isolated browser execution; compare the sample output with the expected result. A passing sample is not proof of mastery.
- Study-library tutorials include beginner and technical explanations, syntax, use cases, visual value traces, four comparable worked approaches, independent exercises with different data, progressive hints, hidden reference solutions, interview questions with hidden answers and revision summaries. Study content is available but never counted as completed learning.
- Hidden reference solutions, hints, locally saved drafts, AI feedback, and a daily 60-minute study plan.
- A personal competency dashboard that groups the ordered roadmap by category, shows the next new topic and five upcoming topics, and derives Not started, Introduced, Needs practice, Developing, Comfortable and Mastered evidence states. Historical imported evidence is shown separately from locally submitted coding evidence.
- Run Code is experimentation only. Submit Practice is the explicit action that records an independent attempt, schedules revision after failure and contributes distinct approach evidence to topic confidence. Re-running the same solution does not create new competency evidence.
- Separate actions for Next New Topic, Revise Previous Topic and Continue Pending Practice. Revision-due items remain in their own queue and do not reset new-learning progression. Missing lesson content opens the Codex prompt/import workflow and is linked to its curriculum topic only after a validated import.
- Canonical topic progress is stored in SQLite by stable curriculum topic ID. The four learner-facing statuses are Not started, Theory done, Practiced and Mastered. Historical lesson statuses remain preserved as migration evidence, daily time completion is separate, and Mastered requires explicit learner confirmation.
- A dedicated Coding Challenges module with Basic, Easy, Medium and Hard original problems, JavaScript/TypeScript editors, multiple visible tests, hidden edge cases, saved attempts/mistakes/mastery, Codex challenge generation and Ollama hints.
- AI-generated lessons and visual examples are saved in local SQLite. Review their accuracy before relying on them. Failed local runs are retained as mistake records and schedule revision reminders at 1, 3, 7, 14 and 30 days.
- Ollama UX suggestions: preview a safe layout, palette and spacing combination, apply it to the current lesson or discard it. No model-generated CSS, HTML or code is automatically installed.

## Requirements

- Node.js 22.13 or later (Node 24 recommended).
- npm.
- Optional: Ollama and a locally installed language model. No ChatGPT account or API key is needed for the built-in curriculum and code execution.
- Optional: ChatGPT desktop/web for manual example import, Ollama for local additions and feedback, or OpenAI API credentials for the optional online mentor.
- Codex is the new-topic and next-challenge authoring workflow; no paid ChatGPT API is required.

## Start locally

From the project directory:

```bash
npm ci
npm start
```

Open **http://127.0.0.1:4317**. A release archive includes the compiled Angular application, so you can also start without rebuilding:

```bash
node --env-file-if-exists=.env server/index.mjs
```

For development, use two terminals: `npm run server` and `npm run dev`. Run automated checks with `npm test`.

## Use Ollama without API charges

Install Ollama for your operating system from https://ollama.com. Start it locally and choose a model appropriate for your hardware. The default is `gpt-oss:20b`; smaller installed models can be configured instead.

```bash
ollama list
ollama pull gpt-oss:20b
cp .env.example .env
```

Set `OLLAMA_MODEL` in .env to the exact installed model name. If the Ollama service is not already running, start it with `ollama serve`. Restart the journey server after changing .env. The status header indicates whether the configured model is available and whether the app is making an AI request.

- **New topic:** Use Next New Topic or click a planned curriculum item. CodeYatra prepares the complete prompt for Codex; paste the validated JSON response back into the local app. Ollama remains available for local examples, explanations and coding feedback.
- **Offline library:** Open any topic in the expandable master curriculum. Topics marked “Available · not completed” use the local study library immediately. Personal drafts, attempts, reviews, mistakes and revision records remain separate from the reusable content.
- **Another example:** Choose Ollama, request a deeper or different explanation, and the result is saved to the current lesson.
- **Improve UX:** Ask Ollama for a visual style recommendation. Preview it, apply it, discard it, or reset it later.
- **Teaching preferences:** Save instructions about explanations, visual detail and learning needs. The app uses these instructions in future prompts. This is prompt personalization, not fine-tuning model weights.
- **Code suggestions:** Ask Ollama for hints in the code lab. The browser runner, not the model, executes the code. Use Run + Ollama review to execute the program and send the observed output or compiler errors, together with the submitted code, to the local model for targeted hints. Run only works without Ollama.

## Coding Challenges workflow

Open **Challenges** to work through the original problem library. Challenges are grouped into Basic, Easy, Medium and Hard; the initial sequence emphasizes arrays, strings, objects, loops and functions. Choose JavaScript or TypeScript, run all visible and hidden tests locally, and submit the result. Reference approaches remain hidden until after an attempt and include traditional/modern explanations plus time and space complexity. Failed challenges are stored as mistakes and may return during revision; the app never advances difficulty automatically.

Challenge editors start with comments and hints only. They do not contain a function body, `return 0`, empty result, or any other answer-shaped code.

Use **Generate next challenge with Codex** when you want a new challenge. CodeYatra prepares a prompt using the saved concept checkpoint, challenge attempts, mistakes and weaknesses. Give that prompt to Codex, paste Codex's JSON response back into CodeYatra, and save it locally. Ollama can provide progressive hints and explain errors without giving the complete solution.

## Optional ChatGPT

### Desktop or web app — manual workflow, no separate API request

In **Another example**, select **ChatGPT desktop · copy & import**. Prepare and copy the prompt, paste it into your own ChatGPT app, then paste the returned JSON in the import field. It is validated, stored locally and displayed using Angular components. This workflow uses your normal ChatGPT access and its limits. The local app does not control the desktop app or automatically send it messages.

### Direct online API — optional mentor (optional setup)

1. Visit https://platform.openai.com/api-keys and create a project API key. Configure API billing/credits for the project.
2. Copy `.env.example` to `.env` only if the file does not already exist. Open the local .env in your editor and set `OPENAI_API_KEY` and `OPENAI_MODEL` to the key and a supported model available to your API project (for example, `gpt-6.2-sol` if available).
3. Restart the local server. The header reports whether the key and model name are configured, not whether billing or the key has been verified. Click **Start today’s learning**, then confirm the request. Live API calls may incur charges.

API billing is separate from ChatGPT subscriptions. Never put an API key in browser code, Git, a screenshot or a prompt. The app does not import or control an existing ChatGPT website or desktop conversation. It starts a separate API-backed mentor that uses the saved local history.

## Upgrade from v0.1 through v0.4 (downloaded release)

Stop the running server (Ctrl+C), then enter the existing project directory. Make a backup of `data/journey.sqlite` and your `data/history.json` (if present) while the server is stopped. Extract the release archive over that directory using:

```bash
unzip -o ~/Downloads/CodeYatra_JS_TS_Journey_v0.5.zip -d ..
npm start
```

Existing v0.2, v0.3 and v0.4 records, including generated lessons, examples, drafts and review history, remain in the same database. For a v0.1 database, the old lesson catalog, drafts and reviews are archived in a dated SQLite backup before replacing the active catalog; historical run records remain. This avoids silently rewriting old exercise answers to fit revised sample data. A matching run from an older exercise is not proof of mastery of a new exercise. No runtime database or credentials are included in the release.

## Create a complete lesson with Codex (primary lesson workflow; no app API request)

Open the project in VS Code with the Codex extension. Use New topic > Codex / ChatGPT import to prepare a structured prompt, then import the JSON reply. Or let Codex operate the local bridge while the server runs:

```bash
npm run lesson -- prompt "Operators" "Arithmetic operators"
npm run lesson -- import "Operators" /absolute/path/to/lesson.json
```

Choose any module and a distinct new topic; existing titles cannot be overwritten through the importer. The app saves validated imports into SQLite and the library. Refresh the browser to see CLI-imported lessons. This workflow does not make a separate OpenAI API request from the learning app; Codex uses its own configured access. The optional API-backed daily mentor remains available. See AGENTS.md for the local coding assistant's curriculum-authoring instructions.

For v0.5 upgrades, built-in tutorial explanations and additional worked examples are added in place where missing. Old exercise inputs, custom examples, drafts, mentor sessions and attempts remain intact. Newly added reference topics are not claimed as previously completed.

## Future Git collaboration and learning from the source

- `src/app/`: Angular components, lab logic and UI.
- `src/styles.scss`: SCSS styling and controlled visual presets.
- `server/index.mjs`: local server, AI requests, validation and SQLite.
- `server/mentor.mjs`: daily plans, local mentor conversations, stage progress and bounded AI context.
- `data/lessons.json`: neutral starter curriculum.
- `data/history.example.json`: generic initial learning plan.

A fresh Git clone uses the generic history template. An optional personal `data/history.json` overrides it; that file, runtime SQLite databases, backups, API configuration, generated build output and dependencies are ignored by Git. Before sharing, inspect `git status` and `git diff --cached` to ensure nothing personal is staged. No personal lesson history should be published.

Optional: use a coding assistant in VS Code to understand and improve the source. Review changes and run the tests before committing. Ollama UX suggestions are automatically limited to supported presets; use reviewed source changes for new components or SCSS features.

Git hosting and licensing have not yet been selected. Do not publish until the owner confirms the repository and license.
