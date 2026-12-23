# Borrowed Ink

**Could you still solve it if you took away the tutor’s work?**

Borrowed Ink is a test-prep app that turns the steps you needed help with into a personal quiz. Ask Ink to draw the velocity components, get the problem right, then try the same decision on a different launch with the tutor switched off.

![Borrowed Ink study room with a playable projectile, a question about vertical velocity, and Ink's four-step plan](docs/study-room.png)

[ConstructEd write-up](docs/constructed.md) · [Assisted example](docs/assisted.png) · [Independent check](docs/solo.png) · [Original geometry sketch](docs/concept/index.html)

## Run locally

Use Node 24 and npm. No sign-in, model or API key is required for the lesson flow.

```sh
git clone https://github.com/ShadowKingYT444/ConstructEd.git
cd ConstructEd
npm ci
npm run dev
```

Open the address Vite prints, normally [localhost:5173](http://localhost:5173). Start with the sample AP Physics 1 session, or choose **New session** to set the subject, test date, and skills. The initial date is a sample one week away. On smaller screens the sparkle button opens Ink and the menu opens course navigation.

## Try the full loop in a minute

1. On the first physics question, play or scrub the trajectory. Choose **Show first step**. Ink draws the velocity triangle and saves the decision for a solo check.
2. Choose **11.5 m/s** and check the answer. The app records a correct answer with help. Toggle **Lift tutor ink** to remove the extra lines from the lab.
3. Choose **End session**, then **End & review**. Compare the tutor’s contribution with your own answer. Start solo practice.
4. This time the launch speed and angle have changed. Type the vertical speed yourself. Ink withholds hints and hides numerical playback readouts until you submit.
5. Inspect **Knowledge map** or **Study plan**. A successful unaided attempt gets a return check after 24 hours. A miss goes back into solo practice.

You can also type “Quiz me on what I missed”, “Teach me tangent lines”, or “Show me the formula” into Ink. Ink previews a new session before switching. The bookmark saves a skill for review. In guided practice, A through D select an option and Enter checks it when the study area has focus.

## Scope

There are 144 authored problem variants across 12 skills. Each skill covers four decisions with three forms apiece. Consecutive solo retries rotate through those forms. After three, an item can recur.

| Course | Current unit | Skills |
| --- | --- | --- |
| AP Physics 1 | Projectile motion | Components, flight time, height, range |
| AP Calculus AB | Derivatives | Power rule, slope, tangent lines, turning points |
| Algebra II | Quadratic functions | Leading coefficient, symmetry, vertex, zeros |

Session planning matches a goal or a study guide to these skills, includes prerequisites, and orders review around past evidence. PDF, TXT, Markdown and CSV files are scanned locally for keywords. The reader accepts up to 15 MB, the first 20 PDF pages and up to 80,000 characters. Scans without a text layer need a typed topic. The prototype does not generate new curricula from a file.

## Tutor options

- **Lesson guide** works in the browser. It uses the course material for hints, diagrams, formulas and worked solutions. Plan and quiz commands use local rules.
- **Local AI** adds free-form follow-up questions. With Ollama running on this machine, install `qwen3:0.6b` using `ollama pull qwen3:0.6b`, then refresh. To use another installed model, set the `OLLAMA_MODEL` environment variable before starting Vite.
- **Cloud AI** is optional. Export `OPENAI_API_KEY` in the server shell before starting Vite. It takes precedence over Ollama. Optional variables are `OPENAI_MODEL` and `OPENAI_BASE_URL` for a compatible chat completions service. Keep secrets out of the browser, repository and Vite client variables. In this mode, free-text questions send lesson context and recent messages to that provider.

Click the profile to disable model replies or clear local study data. Model answers can be inaccurate. Grading, hint tracking, the knowledge map and review scheduling run in TypeScript independently of the model. The Vite tutor endpoint accepts only local loopback connections. A static deployment of `dist/` runs the lesson guide without that endpoint.

## Verification

```sh
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

With a browser installed, `npm run check` runs the build and both suites. Tests cover the item bank, numerical answers, prerequisites, practice scheduling, tutor adapter, document import, full guided and solo sessions, desktop and mobile navigation. The next-day browser test advances the test clock.

## Data and design

The browser stores attempts, messages, plan settings and elapsed study time in local storage. Files stay on the device. The timer counts visible, unpaused time in the room. Attention and mastery cannot be inferred from that time. No account, camera, gaze tracking or analytics service is used.

[LearnHarness](https://github.com/amosblomqvist/learnharness) inspired the separation between instruction, persistent concept relationships, and independent practice. This is an original React and TypeScript implementation. See [asset provenance](docs/art.md) for the landscape. Codex assisted with design, implementation, question authoring, testing and documentation.
