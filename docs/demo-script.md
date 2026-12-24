# Demo script

Just under three minutes. If your limit is shorter, leave out scenes 5 and 7. Everything on screen is live, so nothing needs to be faked or edited in. `scripts/screens.mjs` plays these scenes in this order in one window.

**Before you record**

- Open the app in a new private window at 1440 × 900, so there are no threads yet.
- Have a photo of a worksheet and some notes from another subject ready. `e2e/files/photo.png` and `e2e/files/biology.txt` work.
- Have this text on your clipboard for scene 6:

```
4x + 12 = 2x + 20
2x = 8
x = 6
```

| Time | Do this | Say this |
| --- | --- | --- |
| **1. 0:00** | Open the app and start talking right away. After two seconds the red line lifts by itself and the blue lines fall. **Put it back** and **Take the red line away** play it again. | "Red is a step somebody gave me. Blue is what I wrote. Take the help away, and my own work falls down. That's what happens to me on a test." |
| **2. 0:14** | Press **Area of a triangle**, then **Draw it for me**. The panel on the right shows which of the three stages you are in. Type `h^2 + 5^2 = 13^2`, Enter. `h = 12`, Enter. `A = 60`, Enter. | "So here's a real problem. I got help with one line and did the rest myself. It's all correct." |
| **3. 0:34** | Press **Take the red line away**. Let the lines fall and say nothing for two seconds. | "And this is my page without the help." |
| **4. 0:44** | Press **Do line 1 alone**. Draw a slanted line on purpose, read the feedback, press **Try another one** and draw the height. Press **Tape it into my page**. | "To get the step back I do it alone, on a new triangle. If I'm wrong, it measures my line and tells me why. If I'm right, the step is mine." |
| **5. 1:08** | Press **New problem**, type `A ball is kicked at 18 m/s at 50°. How long is it in the air?`, Enter. Press **Check my understanding**, pick an answer, move **Upward speed** and turn the picture. | "Getting it right isn't the same as getting it. So it asks what I expect first, then lets me try it. The code measures what I built." |
| **6. 1:28** | Press **New problem**, type `4(x + 3) = 2x + 20`, Enter. Open **Got help somewhere else?**, press **Paste an answer from a chatbot**, paste, then **Leave out 1 wrong line and put the rest in red**. | "This came from a chatbot, and one line is wrong. It finds that line, and the rest goes on my page in red, because I didn't write it." |
| **7. 1:46** | Press **New problem** and drop in the photo. Press **Use these 5 problems**. | "I can start from a photo of my homework. It's read right here in the browser, and nothing gets uploaded." |
| **8. 2:00** | Press **New problem** and drop in the biology notes. Press **Learn these notes**. Type `water moves through a membrane from low to high concentration`, Enter. Then press **Take the red words away**. | "It isn't only maths. I write what I remember, and the words I missed show up in red. It even noticed I had high and low the wrong way round. Then the red goes, and I put those words back myself." |
| **9. 2:24** | Press **Exam prep**, pick a date five days away and press **Make my plan**. Press **6 questions** to show the practice test. | "I tell it when my test is. Borrowed steps come first, topics come back after a gap, and practice tests use new numbers with no help." |
| **10. 2:42** | Press **Loan card**. | "In one school study, students who practised with plain ChatGPT-style help scored 17 percent lower once it was gone. Help is fine. You just have to pay it back. This is Borrowed Ink." |

**30 second version:** scenes 1, 3 and 4. After scene 1 press **See the full example**, then **Take the red line away**, then **Do line 1 alone**. Type the line and press **Tape it into my page**.

**If a judge asks**

- *Can I just ask it something?* Yes. Type `i don't get it` under a step and it asks a smaller question. Ask again and it offers to explain the idea.
- *Can it do word problems?* Yes, six common kinds. Type `Two trains are 300 miles apart and travel toward each other at 60 mph and 40 mph. When do they meet?` and answer `60t - 40t = 300` on purpose. It says what that equation would mean in the story.
- *Does AI grade this?* No. The code puts the real numbers into your line and sees if it's true. There's no language model in the app.
- *What does it say when I'm wrong?* Type `x = 5` for `3(x - 4) = x + 6`. It answers "with x = 5 the problem says 3 = 11". That's free, because it doesn't give the step away.
- *What if I do it a different way?* Any true line counts. Try `A = sqrt(18*5*5*8) = 60` on the first triangle.
- *How does it mark biology?* It doesn't decide what's true. It compares my words with my own notes, and it says so on the page. Order and "not" are checked too, and I can tap a word if I said it another way.
- *Does it improve grades?* We haven't tested that with students yet. The write-up has the plan.

The study in scene 10 is [this field experiment](https://pmc.ncbi.nlm.nih.gov/articles/PMC12232635/).
