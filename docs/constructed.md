# Borrowed Ink · ConstructEd 2026

## Inspiration

A student might enter every number in a physics solution and still rely on a tutor for the one decision the exam will demand. If a tutor says “use sine,” a correct calculation shows that the student could follow the suggestion. Could they choose sine themselves tomorrow?

A [field experiment in high school mathematics](https://pmc.ncbi.nlm.nih.gov/articles/PMC12232635/) found that unrestricted GPT assistance improved supported practice performance while the same group scored 17% below the control group once support was removed. A more carefully guided tutor largely mitigated that disadvantage. This finding motivated our decision to measure performance after assistance ends.

## What it does

Borrowed Ink is a study room for students preparing for math and physics tests. A student can bring a review sheet, pick a test date, and choose the skills to work on. Ink orders those skills using prerequisite relationships, missed attempts, and previous requests for help.

![Ink adds the velocity triangle to the problem and explains which side to use](assisted.png)

When Ink supplies a step, the student can lift its markings from the diagram. A correct answer still counts as correct, with the help attached. The app turns that specific decision into another problem. A student who needed help identifying the vertical component sees a new angle and launch speed, with no hints. A student who needed help finding time of flight practices timing instead.

![A new solo problem asks the student to supply a number without hints](solo.png)

The independent check uses numerical entry where possible. After an unaided success, Ink schedules a new check after a day. Success on the same decision at least a day apart moves the next check out to three days. The map shows which skills still need an attempt, which received support, and which have been demonstrated without in-app help.

## How we built it

The [first sketch](concept/index.html) showed two fictional geometry students with identical work. Removing tutor ink erased a construction line for one student and an equation for the other. That contrast shaped the product.

The running app combines an original question bank, a prerequisite graph, browser-local records and an optional small language model. The same mathematical inputs drive each diagram and its answer checker. Ink can respond to a study request by proposing an actual sequence of practice problems. Students can inspect the plan before starting.

The hardest design issue was tracking what a hint actually supplies. The prototype records the task's mathematical decision whenever a student takes help before submitting. This conservative rule can overcount assistance. A future version should let learners distinguish a clarification about wording from a tutor supplying the method. Another challenge was that a simulation could accidentally display the answer. During independent practice, time and point readouts switch to progress and the extra guidance disappears.

## Evaluation plan

The automated checks establish software behavior. We have not yet measured learning outcomes with students.

For a small exploratory pilot, give volunteers the same initial problems and available hints. For those who take a hint, record which decision it addressed. Within each type of help, assign learners to targeted solo practice or equal-time ordinary practice in the same unit. Reserve an unseen item for the next day. Ask both groups to solve the same delayed problem and explain their choice of method before feedback.

The primary measure is how many students both select the right method and solve the delayed item unaided. Score method choice and arithmetic separately, accommodate alternative methods and report the number who return. Keep first attempts separate from retries. With a small sample, report counts, usability barriers and student explanations. A larger trial would be needed for a reliable estimate of learning impact.

The next product test is whether a tutor can use one student's last assisted decision to choose a better warm-up at the start of the next lesson.

## AI disclosure

Codex assisted with ideation, implementation, test creation and documentation. The built-in image generator created the [simulation backdrop](art.md). Equations and trajectories are rendered by code. Optional language models handle student follow-up questions. A separate deterministic checker grades responses.
