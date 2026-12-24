# Borrowed Ink

**Every hint is a loan. Pay it back by doing that step alone.**

You work a maths or physics problem on one sheet of paper. What you write is blue. Any step someone else writes for you is red. Then you take the red away, and the lines that were built on it fall down. To get that step back you do it alone, on a new problem, with no help.

![The page after the red line is taken away: the lines built on it have fallen](docs/lifted.png)

## Run it

Node 22.13 or later. No account, key, model or server.

```sh
npm ci
npm run dev
```

`npm run build` writes a static site to `dist/`. `vercel.json` tells Vercel to do the same.

## The loop in 30 seconds

1. Pick **Area of a triangle** and press **Draw it for me**. The height appears in red and step 1 is on loan.
2. Write `h^2 + 5^2 = 13^2` and `h = 12`. Each line is checked and stays blue.
3. Press **Take the red line away**. The red line leaves the page and your own lines fall, because they stood on it. A line that never used the red one stays.
4. Press **Do line 1 alone**. The triangle has new sides and is turned. Draw the line that helps.
5. Tape your answer into the first page. The gap is filled with your ink, and the step comes back tomorrow with other numbers.

## What it does

| | |
| --- | --- |
| **Your own work** | Draw on the figure by dragging or with two taps. Write lines in any order and form: `13² − 5² = h²`, `h = √144` and `A = 0.5 · 10 · 12 = 60` are all read. A right answer with nothing under it waits until one line shows where it comes from. |
| **When a line is wrong** | It names the slip, or tries your own number in the problem: “with x = 5 the problem says 3 = 11”. It never says what the right line is, so this is free. |
| **Help on one step** | A hint is free, and so is what a school word means. You can also type a question. “I don’t get it” gets a smaller question first, and the idea if that didn’t help. Being told the idea, or having the line written, is recorded on that exact step. If you were told the idea and wrote the line yourself, both facts stay visible: your ink, red underline. |
| **Any helper** | Paste a chatbot's answer: every line is checked, wrong lines are left out, and the rest goes on your page in red. Reading a pasted answer, closing it and typing the line yourself still counts as borrowed. A step the answer skips goes on your card too, because the answer leans on it. A complete other method, such as Heron's formula, is paid back with a whole new problem. Or pass the pen to a person sitting next to you. |
| **On your own** | One borrowed step, new numbers, no help. The question does not name the step. A miss explains the error and shows the step, then gives you another problem. |
| **The loan card** | Every borrowed step, each attempt at it alone, and the date it comes back: 1, 3, 7 and 21 days after each success. It comes back in another setting where it can, so a kite string takes the place of the ladder. A miss puts it back on loan. |
| **Your homework** | Type a problem, or drop in a PDF, a Word file, slides, text or a photo. Everything is read in the browser and nothing is uploaded. A photo is shown next to what was read, so you can fix a misread power. An instruction such as “Factor each expression” counts for every question under it. It lists the problems it can check and gives a reason for each one it can't. |
| **Notes in any subject** | Drop in biology, history or vocabulary notes. You write each point from memory, and your notes appear with your words in blue and the ones you missed in red. Take the red words away and put them back yourself. It notices when opposites have swapped places (“from low to high” for “from high to low”), when a “not” is missing, and when one letter changes the word (nitrite, nitrate). It compares words with your own notes and never claims to know if the notes are true. |
| **Threads** | Every problem is a thread with its lines, your questions and its checks. Search, rename, pin and delete them, with undo. |
| **Checks for understanding** | Twenty-six figures you can move, two of them in 3D. You say what you expect, move the figure to meet a target, and the code measures what you made. |
| **Exam prep** | Set a date and tick the topics. Each day gets a short list: borrowed steps first, then topics that come back after a gap. Practice tests mix problems with new numbers and missing words from your notes, and give no help, and a question you miss opens as a thread. It only counts what you did. It never predicts a grade. |
| **For a tutor** | A link holds the whole page with both inks. The tutor sees who wrote each line and can take the red away too. No server is involved. |

Thirty-nine kinds of problem:

- **Algebra:** linear equations, inequalities, pairs of equations, the equation of a line, quadratics, equations with a root, an absolute value or x at the bottom of a fraction, expanding and simplifying, exponents, factoring, putting a number into an expression or a function.
- **Word problems:** a number riddle, consecutive numbers, a fixed price plus a rate, two trains, sharing, the sides of a rectangle. Writing the equation is a step of its own, and a wrong one is answered with the story told back in the student's own number.
- **Geometry:** triangle area from three sides, the missing side of a right triangle, ladder trigonometry.
- **Calculus:** derivatives of powers, tangent lines.
- **Numbers:** fractions, simplest form, a fraction of a number, square roots, order of operations, the mean, a percent of a number, percent change, prices before and after a change, simple interest, the probability of one pick or one roll.
- **Physics:** time in the air.
- **One rule with numbers in it:** areas, perimeters, volumes, the surface of a cube, the third angle of a triangle, speed, acceleration, a dropped ball, momentum, kinetic energy, density, force and voltage.

Equations and expressions can be your own, in any letter, with brackets or fractions. Other full methods count too, such as Heron's formula or completing the square.

## How it decides

No language model is used. [`math.ts`](src/math.ts) parses a typed line and puts the page's real values into it, so a line is right when it is true, whatever its form. [`pages.ts`](src/pages.ts) holds each kind of problem with its steps, what each step rests on, and the usual mistakes. [`prove.ts`](src/prove.ts) shows why a false line cannot be right. [`mistakes.ts`](src/mistakes.ts) names a mistake only when the student's line is exactly what that mistake gives. [`check.ts`](src/check.ts) finds which step a line takes and measures a drawn line by its angle, end points and length. [`book.ts`](src/book.ts) records who wrote what and works out what falls. The question box answers from the page or says that it will not guess.

## Tests

```sh
npm run check
```

This builds the app, runs the maths tests, then plays the full loop, the files, the checks and the exam plan in Chrome at 390 and 1440 px. The tutor's lines on more than 1,000 generated problems go through the same code that checks students, and thousands of lines taken from a different problem have to be refused.

## Limits

- It checks the kinds of problem above, with one letter in an expression. Anything else is turned down with a reason, never guessed. Triangle area needs two equal sides, and pairs of equations need whole numbers.
- It sees what happens on the page. Help taken elsewhere is only recorded if you paste it or pass the pen.
- It has not been tested with students yet, so it makes no claim about learning gains. The [ConstructEd write-up](docs/constructed.md) has the evidence behind the idea and the plan to test it.
- Threads are saved in this browser only.
- Photos have to be printed text. Handwriting is not read reliably.

Built with AI assistance for code, tests and text. Fonts: Libre Franklin, Besley, Mynerve and Caveat, all under the Open Font License.
