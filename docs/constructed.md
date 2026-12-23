# Borrowed Ink · ConstructEd 2026

## The problem

A finished page of homework hides who made each decision. A student who was told "draw the height" can do every sum after it correctly, get full marks, and still not know where to start in the exam. The student often does not notice either.

In a [field experiment in high school maths](https://pmc.ncbi.nlm.nih.gov/articles/PMC12232635/), students with unrestricted GPT access did better during practice, then scored 17% lower than the control group once it was taken away. A version with safeguards largely removed that harm. So help is not the problem. Help that nobody accounts for is.

## The idea

Treat every hint as a loan. Borrowed steps are written in red on the student's own page. Lift the red ink, and every line that rested on it falls. The student pays the step back by doing only that step, alone, on a new problem. The rest of that problem is already worked out for them. Later the step comes back in a different setting, because knowing it in one kind of question is not yet knowing it.

Showing the rest of the problem follows research on worked examples. [Renkl, Atkinson and Große](https://eric.ed.gov/?id=EJ732331) found that students learned most about the steps that had been removed from an example. Here, the step that is removed is the one that student borrowed.

## What is new

Other tools count hints or adjust a skill score. Borrowed Ink shows authorship on the work itself, uses the logic of the solution to show what depended on the help, and picks the next task from the exact step. It also works with help from anywhere: a chatbot answer can be pasted, checked and marked as borrowed line by line, and any step it skips is charged too.

We do not claim to be the first to track help. [Aristotle](https://www.heyaristotle.com/blog/funneling-vs-focusing) and [MATHia](https://support.carnegielearning.com/help-center/math/educators/mathia/mathia-faqs/article/when-and-why-do-skills-move/) both do so in their own way.

## What we built

A static web app that works like a chat app, with threads, search and files, but with its own maths reader, a stroke checker for drawn lines, and a dependency graph for each kind of problem. It covers twenty-three kinds of problem from algebra, word problems, geometry, calculus, probability, percents and physics, and students can type their own equations. The same numbers feed the figure, the tutor's line and the check. A wrong line is answered with a reason or with the student's own number tried in the problem, and never with the right line. No model grades anything, and nothing leaves the browser.

The hardest part was deciding what counts as help. An earlier version marked the whole question as assisted after any chat message, even "ok thanks". Now a question from the tutor is free, small talk is free, and only an idea or a written line is a loan, on one step.

### Getting ready for a test

A student sets a date and ticks topics, or drops in a study guide and lets the app tick them. Each day gets a short list. Borrowed steps come first, topics return after a gap, and practice tests mix new problems with missing words from the student's notes. A [review of ten study techniques](https://scholars.duke.edu/publication/954654) gave only two of them its highest rating: testing yourself, and spreading practice out. The plan is built from those two.

The same red and blue work for any subject. The student writes a point from memory, and their notes appear with the words they had in blue and the words they missed in red. Then the red is lifted and they put those words back. Code compares words, not meaning, and the page says so. It does catch opposites that swapped places, a missing "not", and near misses such as nitrite for nitrate.

### Checking for understanding

Twenty-three figures can be moved, two of them in 3D. The student says what they expect first, then moves the figure to meet a target, and code measures the result.

## How we would test it

We have software tests and no student results yet.

**Question.** After the same assisted lesson, does the student make the borrowed decision alone on a new problem the next day?

**Design.** Give volunteers the same problems and the same help. For each kind of borrowed step, assign them to pay the step back or to spend equal time on ordinary practice. The next day, everyone gets one unseen problem on a blank page. Score the borrowed decision before any feedback, and score the arithmetic separately.

**Report.** Counts for each group, how many came back, and first attempts apart from retries. With a handful of volunteers we would report individual cases and usability problems, not an effect.

The app already records what the study needs: which step was borrowed, how, and every later attempt at it with its date.

## AI use

Coding agents helped with design, code, tests and writing. The running app uses no model.
