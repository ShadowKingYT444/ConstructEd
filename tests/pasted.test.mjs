// Pasted answers. They were written for this test in the styles chatbots use, and are not copied from a chatbot or from the app.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { falseSum, readAnswer, readGuide } from '../src/bring.ts'
import { judgeLine } from '../src/check.ts'
import { build, starters } from '../src/pages.ts'

/** A number is a page the app starts with. A text is a homework question. */
const page = (q) => build(typeof q === 'number' ? starters[q] : readGuide(q)[0].ref)
const wrong = (p, text) => readAnswer(p, text).lines.filter((l) => l.mark.status === 'no').map((l) => l.text)
const steps = (p, text) => readAnswer(p, text).lines.flatMap((l) => (l.mark.status === 'ok' ? [l.mark.move, ...(l.mark.also ?? [])] : []))

// [question, right answer]
const right = [
  [0, `To find the area, split the isosceles triangle in half with its height.\n\n**Step 1 – Drop the altitude.** It meets the base at its midpoint, so each half of the base is 10 ÷ 2 = 5 cm.\n\n**Step 2 – Pythagoras.** \nh² + 5² = 13²\nh² = 169 − 25 = 144\nh = 12 cm\n\n**Step 3 – Area.**\nArea = ½ × base × height = ½ × 10 × 12 = **60 cm²**`],
  [0, `Since two sides are equal (13 cm each), this is an isosceles triangle with base 10 cm.\nThe height splits the base into two 5 cm pieces. By the Pythagorean theorem, the height is √(13² − 5²) = √144 = 12 cm.\nTherefore the area is (10 × 12)/2 = 60 square centimetres.`],
  [0, `You can use Heron's formula.\n\ns = (13 + 13 + 10)/2 = 18\n\nA = √(s(s−a)(s−b)(s−c)) = √(18 · 5 · 5 · 8) = √3600 = 60\n\nThe area is 60 cm².`],
  [0, `Let me solve this step by step.\n\n1. Half of the base: \\(\\frac{10}{2} = 5\\)\n2. Height: \\(h = \\sqrt{13^2 - 5^2} = \\sqrt{169 - 25} = \\sqrt{144} = 12\\)\n3. Area: \\(A = \\frac{1}{2} \\cdot 10 \\cdot 12 = 60\\)\n\n\\[\\boxed{60 \\text{ cm}^2}\\]`],
  [0, `Great question! 😊 Draw a line from the top corner straight down to the 10 cm side. It cuts that side into two equal parts of 5 cm. Now you have a right triangle with hypotenuse 13 and one leg 5, so the other leg is 12 because 5² + 12² = 25 + 144 = 169 = 13². The area is then 0.5 × 10 × 12 = 60 cm².`],
  [1, `Expand the left side: 3x − 12 = x + 6\nSubtract x from both sides: 2x − 12 = 6\nAdd 12 to both sides: 2x = 18\nDivide both sides by 2: x = 9\n\nCheck: 3(9 − 4) = 15 and 9 + 6 = 15 ✓`],
  [1, `First, distribute the 3 to get 3x - 12 = x + 6. Next, move the x terms to one side and the numbers to the other, which gives 3x - x = 6 + 12, so 2x = 18. Finally, dividing by 2 gives x = 9. To verify, plug x = 9 back in: 3(9-4) = 3(5) = 15 and 9+6 = 15. Both sides match!`],
  [1, `\\begin{align*}\n3(x-4) &= x+6 \\\\\n3x - 12 &= x + 6 \\\\\n2x &= 18 \\\\\nx &= 9\n\\end{align*}`],
  [1, `| Step | Equation |\n|---|---|\n| Expand | 3x − 12 = x + 6 |\n| Collect x | 2x = 18 |\n| Divide | x = 9 |`],
  [2, `Using the Pythagorean theorem a² + b² = c², where c is the hypotenuse:\n\n5² + x² = 13²\n25 + x² = 169\nx² = 144\nx = 12\n\nThe other short side is **12 cm**. (This is the well-known 5-12-13 triangle.)`],
  [2, `Let the unknown leg be x. Then x² = 13² − 5² = 169 − 25 = 144, so x = √144 = 12 cm. We take only the positive root because a length can't be negative.`],
  [3, `7 − 2x > 1\n\nSubtract 7 from both sides:\n−2x > −6\n\nDivide both sides by −2 (remember to flip the inequality sign!):\nx < 3\n\nSo x can be any number less than 3. In interval notation: (−∞, 3)`],
  [3, `Subtracting 7 from both sides gives -2x > 1 - 7 = -6. When you divide by a negative number you must reverse the sign, so x < 3. For example x = 2 works because 7 - 2(2) = 3 > 1, but x = 4 does not because 7 - 2(4) = -1.`],
  [4, `**Slope:**\nm = (y₂ − y₁)/(x₂ − x₁) = (8 − 2)/(3 − 1) = 6/2 = 3\n\n**y-intercept:** substitute (1, 2):\n2 = 3(1) + b\nb = 2 − 3 = −1\n\n**Equation:** y = 3x − 1`],
  [4, `The slope is the rise over the run: rise = 8 - 2 = 6 and run = 3 - 1 = 2, so m = 6/2 = 3. Using point-slope form, y - 2 = 3(x - 1), which simplifies to y = 3x - 3 + 2 = 3x - 1.`],
  [5, `Add the two equations to eliminate y:\n(2x + y) + (x − y) = 11 + 1\n3x = 12\nx = 4\n\nSubstitute x = 4 into the second equation:\n4 − y = 1\ny = 3\n\n**Solution: (4, 3)**`],
  [5, `From the second equation, x = y + 1. Substituting into the first: 2(y + 1) + y = 11, so 2y + 2 + y = 11, 3y + 2 = 11, 3y = 9 and y = 3. Then x = 3 + 1 = 4.`],
  [6, `If the jacket is 20% off, you pay 80% of the original price.\n\n0.80 × p = 48\np = 48 ÷ 0.80\np = 60\n\nThe original price was **$60**.\n\nCheck: 20% of $60 = $12, and $60 − $12 = $48 ✓`],
  [6, `After a 20% discount, the sale price is 100% - 20% = 80% of the original. So $48 = 0.8p, which means p = 48/0.8 = $60. A common mistake is to add 20% of 48, which would give $57.60, but that's not right because the discount was taken from the original price.`],
  [7, `The vertical component of the velocity is v_y = 20 sin(35°) ≈ 11.47 m/s.\n\nTime to reach the top: t_up = v_y / g = 11.47 / 9.8 ≈ 1.17 s\n\nTotal time in the air: T = 2 × 1.17 ≈ 2.34 s`],
  [7, `**Given:** v₀ = 20 m/s, θ = 35°, g = 9.8 m/s²\n\n**Vertical velocity:** v₀y = v₀ sin θ = 20 × 0.5736 = 11.47 m/s\n\n**Time of flight:** t = 2v₀y / g = 2(11.47) / 9.8 = 2.34 s`],
  [7, `For level ground, the time of flight is given by T = (2 v₀ sin θ)/g. Plugging in, T = (2 × 20 × sin 35°)/9.8 = 22.94/9.8 ≈ 2.34 seconds.`],
  [7, `Use y = v₀y t − ½ g t². At landing y = 0, so 0 = 11.47t − 4.9t². Factor out t: t(11.47 − 4.9t) = 0. So t = 0 (launch) or t = 11.47/4.9 = 2.34 s.`],
  [8, `First, move everything to one side: x² − 5x + 6 = 0\n\nFactor: (x − 2)(x − 3) = 0\n\nSo x − 2 = 0 or x − 3 = 0\n\nx = 2 or x = 3`],
  [8, `Subtract 4 from both sides to get x^2 - 5x + 6 = 0. Here a = 1, b = -5 and c = 6. The quadratic formula gives x = (5 ± √(25 − 24))/2 = (5 ± 1)/2, so x = 3 or x = 2.`],
  [8, `\\[x^2 - 5x + 10 = 4 \\implies x^2 - 5x + 6 = 0\\]\nThe discriminant is \\(\\Delta = (-5)^2 - 4(1)(6) = 25 - 24 = 1\\).\n\\[x_1 = \\frac{5 + 1}{2} = 3, \\quad x_2 = \\frac{5 - 1}{2} = 2\\]`],
  [9, `The ladder is the hypotenuse and the wall height is opposite the 65° angle, so use sine:\n\nsin(65°) = h / 5\nh = 5 × sin(65°)\nh = 5 × 0.9063\nh ≈ 4.53 m`],
  [9, `Since sine = opposite/hypotenuse, sin 65° = h/5. Multiply both sides by 5: h = 5 sin 65° ≈ 5(0.906) = 4.53. So the ladder reaches about 4.53 m up the wall.`],
  [10, `1. Differentiate: dy/dx = 2x − 4\n2. Slope at x = 3: m = 2(3) − 4 = 2\n3. Point on the curve: y = 3² − 4(3) + 3 = 9 − 12 + 3 = 0, so the point is (3, 0)\n4. Tangent line: y − 0 = 2(x − 3)\n\n**y = 2x − 6**`],
  [10, `The derivative of x² − 4x + 3 is 2x − 4. At x = 3 the slope is 2·3 − 4 = 2 and the y-value is 0. Using y = mx + b with m = 2: 0 = 2(3) + b, so b = −6. The tangent line is y = 2x − 6.`],
  [11, `The least common denominator of 4 and 5 is 20.\n\n3/4 = 15/20\n2/5 = 8/20\n\n15/20 + 8/20 = 23/20 = 1 3/20`],
  [11, `To add fractions you need the same denominator. Multiply 3/4 by 5/5 to get 15/20 and multiply 2/5 by 4/4 to get 8/20. Adding them gives (15 + 8)/20 = 23/20, which is 1.15 as a decimal.`],
  [12, `Use FOIL:\n- First: x · x = x²\n- Outer: x · (−3) = −3x\n- Inner: 4 · x = 4x\n- Last: 4 · (−3) = −12\n\nCombine: x² − 3x + 4x − 12 = x² + x − 12`],
  [12, `(x + 4)(x − 3) = x(x − 3) + 4(x − 3) = x² − 3x + 4x − 12 = x² + x − 12`],
  [13, `We're looking for two numbers that multiply to 10 and add to 7. Those are 5 and 2, since 5 × 2 = 10 and 5 + 2 = 7.\n\nTherefore x² + 7x + 10 = (x + 5)(x + 2).`],
  [13, `x² + 7x + 10\n= x² + 5x + 2x + 10\n= x(x + 5) + 2(x + 5)\n= (x + 5)(x + 2)`],
  [14, `25% of $40 is 0.25 × 40 = $10. Subtract the discount: $40 − $10 = $30. The sale price is $30.`],
  [14, `Because the item is 25% off, you pay 75% of the price: 0.75 × $40 = $30.`],
  [15, `The radius is half the diameter: r = 10/2 = 5 cm.\n\nA = πr² = π(5)² = 25π ≈ 78.54 cm²`],
  [15, `Area = π × r × r. Here r = 5 cm because the diameter is 10 cm. So the area is 3.14 × 5 × 5 = 78.5 cm² (using π ≈ 3.14).`],
  [16, `speed = distance ÷ time\n= 150 km ÷ 2.5 h\n= 60 km/h`],
  [16, `Use v = d/t. Substituting the values, v = 150/2.5 = 60 km/h. That means the trip covers 60 km every hour.`],
  [17, `Using the power rule:\ny' = 6x² − 10x + 4\n\nAt x = 2:\ny'(2) = 6(4) − 10(2) + 4 = 24 − 20 + 4 = 8`],
  [17, `Differentiate each term: d/dx(2x³) = 6x², d/dx(−5x²) = −10x, d/dx(4x) = 4 and d/dx(−7) = 0. So dy/dx = 6x² − 10x + 4. Now substitute x = 2: 6(2)² − 10(2) + 4 = 24 − 20 + 4 = 8.`],
  ['Solve 5x - 7 = 2x + 8', `Take 2x away from both sides: 3x − 7 = 8. Add 7 to both sides: 3x = 15. Then x = 15/3 = 5.`],
  ['Solve (x+1)/3 = 4', `Multiply both sides by 3:\nx + 1 = 12\n\nSubtract 1:\nx = 11`],
  ['Find the perimeter of a rectangle 7 cm by 4 cm', `Perimeter = 2(length + width) = 2(7 + 4) = 2 × 11 = 22 cm`],
  ['What is 15% of 80?', `15% means 15/100 = 0.15. So 0.15 × 80 = 12.`],
  ['A price rises from $50 to $60. What is the percent increase?', `The increase is $60 − $50 = $10. As a percentage of the original price: 10/50 × 100% = 20%.`],
  ['A ball leaves the ground at 18 m/s at 50°. How long is it in the air?', `Resolve the velocity: vertical part = 18 × sin 50° = 13.79 m/s. At the highest point the vertical speed is 0, so time up = 13.79 ÷ 9.8 = 1.41 s. The way down takes just as long, so total time = 2 × 1.41 = 2.81 s.`],
]
// [answer, true text, false text]
const slips = [
  [0, 'h² = 169 − 25 = 144', 'h² = 169 − 25 = 134'], [0, '= **60 cm²**', '= **65 cm²**'], [1, '√144 = 12 cm', '√144 = 14 cm'], [2, '√3600 = 60', '√3600 = 66'], [3, '\\sqrt{144} = 12', '\\sqrt{144} = 13'],
  [5, '2x = 18', '2x = 16'], [5, 'Divide both sides by 2: x = 9', 'Divide both sides by 2: x = 8'], [6, 'gives x = 9', 'gives x = 7'], [7, '2x &= 18', '2x &= 14'], [8, '3x − 12 = x + 6', '3x − 4 = x + 6'],
  [9, 'x² = 144', 'x² = 194'], [10, '√144 = 12 cm', '√144 = 11 cm'], [11, 'x < 3\n', 'x > 3\n'], [12, 'so x < 3.', 'so x > 3.'], [13, '6/2 = 3', '6/2 = 4'], [13, 'y = 3x − 1', 'y = 3x + 1'], [14, '= 3x - 1.', '= 3x - 5.'],
  [15, '3x = 12', '3x = 10'], [15, '\ny = 3\n', '\ny = 5\n'], [16, '3y = 9', '3y = 13'], [17, 'p = 60\n', 'p = 58\n'], [18, '48/0.8 = $60', '48/0.8 = $57.60'],
  [19, '9.8 ≈ 1.17 s', '9.8 ≈ 1.71 s'], [20, '9.8 = 2.34 s', '9.8 = 1.17 s'], [21, '≈ 2.34 seconds', '≈ 4.08 seconds'], [23, '(x − 2)(x − 3) = 0', '(x + 2)(x + 3) = 0'], [24, 'so x = 3 or x = 2', 'so x = 3 or x = 1'], [25, '= 25 - 24 = 1', '= 25 - 24 = 2'],
  [26, 'h ≈ 4.53 m', 'h ≈ 2.11 m'], [27, '= 4.53.', '= 5.43.'], [28, '= 2(3) − 4 = 2', '= 2(3) − 4 = 3'], [28, 'y = 2x − 6', 'y = 2x + 6'], [29, 'so b = −6', 'so b = 6'], [30, '= 23/20 = 1 3/20', '= 23/40'], [30, '3/4 = 15/20', '3/4 = 12/20'], [31, '= 23/20', '= 23/25'],
  [32, '= x² + x − 12', '= x² − x − 12'], [34, '(x + 5)(x + 2)', '(x + 5)(x + 3)'], [35, '= (x + 5)(x + 2)', '= (x + 10)(x + 1)'], [36, '$40 − $10 = $30', '$40 − $10 = $35'], [37, '0.75 × $40 = $30', '0.75 × $40 = $32'],
  [38, '= 25π', '= 10π'], [39, '= 78.5 cm²', '= 314 cm²'], [40, '= 60 km/h', '= 375 km/h'], [41, '150/2.5 = 60', '150/2.5 = 6'], [42, "y' = 6x² − 10x + 4", "y' = 6x − 10x + 4"], [42, '− 20 + 4 = 8', '− 20 + 4 = 12'], [43, 'dy/dx = 6x² − 10x + 4', 'dy/dx = 6x² − 5x + 4'],
  [44, '3x = 15', '3x = 1'], [45, 'x = 11', 'x = 13'], [46, '2 × 11 = 22', '2 × 11 = 28'], [47, '0.15 × 80 = 12', '0.15 × 80 = 120'], [48, '× 100% = 20%', '× 100% = 16.7%'], [49, '= 13.79 m/s', '= 11.57 m/s'],
]
// [question, right answer, true text, false text]
const more = [
  ['Solve 2x + 5 = 17', `Start by isolating the variable term. Subtracting 5 from each side leaves 2x = 12. Halving both sides then gives x = 6.\n\n✅ Quick check: 2(6) + 5 = 17.`, 'leaves 2x = 12', 'leaves 2x = 22'],
  ['Solve 9 - 4x = 1', `We have 9 − 4x = 1.\n→ −4x = 1 − 9 = −8\n→ x = −8 / −4 = 2`, '= 2', '= -2'],
  ['Solve x/4 + 3 = 5', `1) x/4 = 5 - 3 = 2\n2) x = 2 * 4 = 8`, '= 8', '= 6'],
  ['Solve 0.5x + 1.5 = 4', `0.5x = 4 − 1.5 = 2.5, hence x = 2.5 ÷ 0.5 = 5. You could also double everything first: x + 3 = 8, so x = 5.`, 'x + 3 = 8', 'x + 3 = 4'],
  ['Solve 5 - 3x ≤ 14', `Subtract 5: -3x ≤ 9. Now divide by -3. Because we are dividing by a negative, ≤ becomes ≥, so x ≥ -3.`, 'so x ≥ -3', 'so x ≤ -3'],
  ['Solve 2x + 3 > 11', `2x + 3 > 11\n2x > 8\nx > 4\n\nAny number bigger than 4 works, e.g. x = 5: 2·5 + 3 = 13 > 11.`, 'x > 4\n', 'x > 7\n'],
  ['Solve 3x + 2y = 16 and x - y = 2', `Multiply the second equation by 2: 2x − 2y = 4.\nAdd it to the first: 5x = 20, so x = 4.\nPut x = 4 in x − y = 2: y = 4 − 2 = 2.\nSolution: x = 4, y = 2.`, '5x = 20', '5x = 18'],
  ['Solve y = 2x + 1 and x + y = 10', `Because y is already isolated, substitute: x + (2x + 1) = 10. That is 3x + 1 = 10, 3x = 9, x = 3. Then y = 2(3) + 1 = 7.`, 'y = 2(3) + 1 = 7', 'y = 2(3) + 1 = 8'],
  ['Find the slope of the line through (2, 5) and (6, 13)', `Slope formula: m = (y2 - y1) / (x2 - x1)\nm = (13 - 5) / (6 - 2)\nm = 8 / 4\nm = 2`, 'm = 2', 'm = 4'],
  ['Find the equation of the line through (0, 4) and (2, 10)', `The line crosses the y-axis at (0, 4), so b = 4. The slope is (10 − 4)/(2 − 0) = 3. That gives y = 3x + 4.`, 'y = 3x + 4', 'y = 4x + 3'],
  ['Solve x^2 + 2x - 15 = 0', `Look for two numbers whose product is −15 and whose sum is 2: 5 and −3.\n(x + 5)(x − 3) = 0\nx + 5 = 0 → x = −5\nx − 3 = 0 → x = 3`, '(x + 5)(x − 3) = 0', '(x − 5)(x − 3) = 0'],
  ['Solve x^2 = 49', `Take the square root of both sides, and don't forget both signs: x = ±√49 = ±7. So x = 7 or x = -7.`, '= ±7', '= ±9'],
  ['Solve 2x^2 - 18 = 0', `2x² = 18\nx² = 9\nx = ±3`, 'x² = 9', 'x² = 6'],
  ['Solve x^2 - 6x + 7 = 0', `This one doesn't factor nicely, so complete the square.\nx² − 6x = −7\nx² − 6x + 9 = 2\n(x − 3)² = 2\nx − 3 = ±√2\nx = 3 ± √2 ≈ 4.41 or 1.59`, '(x − 3)² = 2', '(x − 3)² = 4'],
  ['A right triangle has hypotenuse 25 cm and one leg 7 cm. Find the other leg.', `By Pythagoras, leg² = 25² − 7² = 625 − 49 = 576. The square root of 576 is 24, so the missing leg is 24 cm.`, '= 576', '= 574'],
  ['Two sides of a triangle are 17 cm and the third is 16 cm. Find its area.', `Cut the triangle down the middle. Each half has a base of 16/2 = 8 cm and a hypotenuse of 17 cm. So the height is √(17² − 8²) = √(289 − 64) = √225 = 15 cm. Area = 16 × 15 / 2 = 120 cm².`, '√225 = 15', '√225 = 25'],
  ['A coat costs $60 after 25% off. What was the original price?', `Let P be the original price. A 25% discount means you pay 75%, so 0.75P = 60 and P = 60/0.75 = 80. The coat originally cost $80.`, '0.75P = 60', '0.25P = 60'],
  ['Find the equation of the tangent to y = x^2 at x = 3', `f'(x) = 2x, so the slope at x = 3 is f'(3) = 6. The point of tangency is (3, 9). Then y − 9 = 6(x − 3), i.e. y = 6x − 9.`, "f'(3) = 6", "f'(3) = 9"],
  ['Differentiate y = 3x^4 - 2x', `Apply the power rule term by term:\n• The derivative of 3x⁴ is 12x³\n• The derivative of −2x is −2\n\nSo dy/dx = 12x³ − 2.`, 'dy/dx = 12x³ − 2', 'dy/dx = 12x⁴ − 2'],
  ['Work out 5/6 - 1/4', `LCD of 6 and 4 = 12.\n5/6 = 10/12\n1/4 = 3/12\n10/12 − 3/12 = 7/12`, '1/4 = 3/12', '1/4 = 4/12'],
  ['Work out 2/3 ÷ 4/5', `Keep, change, flip: 2/3 ÷ 4/5 = 2/3 × 5/4 = 10/12 = 5/6.`, '= 5/6', '= 4/6'],
  ['Expand (2x + 1)(x - 5)', `2x·x + 2x·(−5) + 1·x + 1·(−5)\n= 2x² − 10x + x − 5\n= 2x² − 9x − 5`, '= 2x² − 9x − 5', '= 2x² + 9x − 5'],
  ['Factor 2x^2 + 7x + 3', `Multiply a and c: 2 × 3 = 6. Two numbers that multiply to 6 and add up to 7 are 6 and 1. Split the middle term: 2x² + 6x + x + 3 = 2x(x + 3) + 1(x + 3) = (2x + 1)(x + 3).`, '(2x + 1)(x + 3)', '(2x + 3)(x + 1)'],
  ['Find the area of a circle with radius 7 cm', `Area = πr²\n= π × 7²\n= 49π\n≈ 153.94 cm²`, '= 49π', '= 14π'],
  ['Find the circumference of a circle with radius 4 cm', `C = 2πr = 2 × π × 4 = 8π ≈ 25.13 cm`, '8π ≈ 25.13', '8π ≈ 12.57'],
  ['Find the area of a rectangle 8 m by 3.5 m', `Multiply the length by the width: 8 m × 3.5 m = 28 m².`, '= 28 m²', '= 23 m²'],
  ['Find the volume of a cylinder with radius 3 cm and height 10 cm', `V = πr²h = π × 3² × 10 = 90π ≈ 282.7 cm³`, '= 90π', '= 60π'],
  ['A block has a mass of 540 g and a volume of 200 cm³. Find its density.', `Density is mass per unit volume:\n\nρ = m/V = 540 g / 200 cm³ = 2.7 g/cm³`, '= 2.7 g', '= 27 g'],
  ['A 1200 kg car accelerates at 2.5 m/s². Find the force.', `Newton's second law says F = ma. F = 1200 × 2.5 = 3000 N.`, '= 3000 N', '= 300 N'],
  ['A current of 3 A flows through a 4 Ω resistor. Find the voltage.', `Ohm's law: V = I × R = 3 A × 4 Ω = 12 V`, '= 12 V', '= 7 V'],
  ['A car travels 180 km in 2 hours 15 minutes. Find its average speed.', `Convert the time first: 15 minutes = 0.25 h, so t = 2.25 h.\nv = 180/2.25 = 80 km/h`, '180/2.25 = 80', '180/2.25 = 85'],
  ['Find 35% of 80', `35% as a decimal is 0.35. Multiply: 0.35 × 80 = 28.`, '= 28', '= 45'],
  ['Increase 80 by 15%', `15% of 80 is 12 (0.15 × 80 = 12). Add it on: 80 + 12 = 92. Or in one step: 80 × 1.15 = 92.`, '80 × 1.15 = 92', '80 × 1.15 = 95'],
  ['A phone costs $400 and is 15% off. What is the sale price?', `Discount = 15% × $400 = $60\nSale price = $400 − $60 = $340`, '= $340', '= $385'],
  ['A 6 m ladder leans on a wall at 70° to the ground. How high does it reach?', `Picture a right triangle: the ladder (6 m) is the hypotenuse and the height is the side opposite the 70° angle.\n\nheight = 6 × sin(70°) = 6 × 0.9397 ≈ 5.64 m`, '≈ 5.64 m', '≈ 2.05 m'],
  ['A ball leaves the ground at 25 m/s at 40°. How long is it in the air?', `Step 1: v_y = v·sin(θ) = 25·sin(40°) ≈ 16.07 m/s\nStep 2: t = 2·v_y/g = 2·16.07/9.8 ≈ 3.28 s\n\nSo the ball is in the air for about 3.3 seconds.`, '≈ 3.28 s', '≈ 1.64 s'],
  ['Solve 4(x+3) = 2x+20', `Dividing everything by 2 first keeps the numbers small: 2(x + 3) = x + 10. Then 2x + 6 = x + 10, so x = 4.`, '2x + 6 = x + 10', '2x + 3 = x + 10'],
  ['Solve 3(2x - 1) = 15', `Divide by 3 → 2x − 1 = 5 → 2x = 6 → x = 3 🎉`, '2x = 6', '2x = 4'],
  ['Find the perimeter of a rectangle 7 cm by 4 cm', `Add up all four sides: 7 + 4 + 7 + 4 = 22 cm. Equivalently, P = 2l + 2w = 14 + 8 = 22 cm.`, '14 + 8 = 22', '14 + 8 = 24'],
  ['A price falls from $80 to $60. What is the percent decrease?', `Change = 80 − 60 = 20\nPercent decrease = (change ÷ original) × 100 = (20 ÷ 80) × 100 = 25%`, '= 25%', '= 33%'],
  [0, `Think of the triangle as two right triangles glued together. Each has hypotenuse 13 and a short leg of 5 (half of 10). The other leg is √(169 - 25) = 12, which is the height. Multiply half the base by the height: 5 × 12 = 60 square cm.`, '5 × 12 = 60', '5 × 12 = 65'],
  [0, `**Answer: 60 cm²**\n\nHere's why:\n\n- Height h satisfies h² = 13² − (10/2)² = 169 − 25 = 144 → h = 12\n- Area = (base · height)/2 = (10 · 12)/2 = 60`, '144 → h = 12', '144 → h = 14'],
  [0, `Another way is trigonometry. The base angle θ has cos θ = 5/13, so sin θ = 12/13. The area is ½·10·13·sin θ = 65 · 12/13 = 60 cm².`, '= 60 cm²', '= 62 cm²'],
  [1, `Rewrite: 3·x − 3·4 = x + 6, that is 3x − 12 = x + 6. Bring x over: 2x − 12 = 6. Bring 12 over: 2x = 18. So x is 9.`, '2x = 18', '2x = 6'],
  [1, `x = 9.\n\nExplanation: multiply out the bracket (3x − 12), take x from both sides (2x − 12 = 6), add 12 (2x = 18) and halve (x = 9).`, '(2x = 18)', '(2x = 12)'],
  [2, `13² = 169 and 5² = 25. The difference is 169 − 25 = 144, and √144 = 12. So x = 12 cm.`, 'So x = 12 cm', 'So x = 8 cm'],
  [3, `Move 7 across: −2x > 1 − 7, so −2x > −6. Multiply by −1 and flip: 2x < 6. Halve: x < 3.`, '2x < 6', '2x > 6'],
  [4, `Rise: 8 − 2 = 6. Run: 3 − 1 = 2. Slope: 6 ÷ 2 = 3. Now find b from y = mx + b using (3, 8): 8 = 3·3 + b, so 8 = 9 + b and b = −1. Final equation: y = 3x − 1.`, 'b = −1', 'b = 1'],
  [5, `Rearrange the second equation to get y = x − 1. Substitute into 2x + y = 11: 2x + x − 1 = 11, 3x = 12, x = 4. Finally y = 4 − 1 = 3.`, '3x = 12', '3x = 11'],
  [6, `Let p be the price before the sale. p − 0.20p = 48, so 0.80p = 48. Dividing, p = 48/0.80 = 60. The jacket was $60 before the sale. As a check, 60 × 0.8 = 48.`, 'p = 48/0.80 = 60', 'p = 48 × 1.2 = 57.6'],
  [6, `80% → $48\n10% → $6\n100% → $60\n\nSo p = $60.`, 'So p = $60', 'So p = $64'],
  [7, `Only the vertical motion matters. The initial vertical speed is 20·sin 35° = 11.47 m/s. Gravity reduces it by 9.8 m/s every second, so it reaches zero after 11.47/9.8 = 1.17 s. The ball needs the same time to fall back, giving a total of 2 · 1.17 = 2.34 s.`, '11.47/9.8 = 1.17', '11.47/9.8 = 1.71'],
  [7, `t = 2·v·sin(θ)/g\nt = 2·20·sin(35°)/9.8\nt = 40·0.574/9.8\nt ≈ 2.34 s`, '≈ 2.34 s', '≈ 3.34 s'],
  [8, `Bring the 4 over: x² − 5x + 6 = 0. Two numbers with sum 5 and product 6 are 2 and 3, so (x − 2)(x − 3) = 0 and the solutions are x = 2 and x = 3.`, 'x² − 5x + 6 = 0', 'x² − 5x + 14 = 0'],
  [9, `SOH-CAH-TOA: we know the hypotenuse (5 m) and want the opposite side, so SOH: sin 65° = h/5. Then h = 5·sin 65° = 4.53 m (rounded to 2 decimal places).`, '= 4.53 m', '= 4.35 m'],
  [10, `y' = 2x − 4 → at x = 3: m = 2.\ny(3) = 9 − 12 + 3 = 0.\nLine through (3, 0) with slope 2: y = 2(x − 3) = 2x − 6.`, 'm = 2.', 'm = 3.'],
  [11, `3/4 + 2/5 = (3·5 + 2·4)/20 = (15 + 8)/20 = 23/20 ≈ 1.15`, '= 23/20 ≈', '= 25/20 ≈'],
  [12, `Multiply each term in the first bracket by each term in the second: x² − 3x + 4x − 12. The middle terms combine to +x, so the answer is x² + x − 12.`, 'x² − 3x + 4x − 12.', 'x² − 3x + 4x + 12.'],
  [13, `Factor pairs of 10: 1 × 10 (sum 11) and 2 × 5 (sum 7). We need the sum 7, so the answer is (x + 2)(x + 5). Expanding gives x² + 5x + 2x + 10 = x² + 7x + 10 ✔`, '(x + 2)(x + 5)', '(x + 2)(x + 6)'],
  [14, `Discount: 0.25 · 40 = 10 dollars. New price: 40 − 10 = 30 dollars.`, '40 − 10 = 30', '40 − 10 = 35'],
  [15, `r = d/2 = 5 cm\nA = πr² = 3.14159 × 25 ≈ 78.54 cm²`, '≈ 78.54', '≈ 87.54'],
  [16, `Average speed is total distance over total time, so 150 ÷ 2.5 = 60. The speed is 60 km/h.`, '150 ÷ 2.5 = 60', '150 ÷ 2.5 = 70'],
  [17, `dy/dx = 3·2x² − 2·5x + 4 = 6x² − 10x + 4. When x = 2 this equals 6·4 − 20 + 4 = 8, so the slope is 8.`, '= 6x² − 10x + 4', '= 6x² − 7x + 4'],
  ['Solve 7x - 3 = 4x + 9', `Get the x's together: 7x − 4x = 3x. Get the numbers together: 9 + 3 = 12. So 3x = 12 and x = 4.`, '3x = 12', '3x = 6'],
  ['Solve x^2 - 9 = 0', `This is a difference of squares: x² − 9 = (x − 3)(x + 3) = 0. Therefore x = 3 or x = −3.`, 'x = 3 or x = −3', 'x = 3 or x = −9'],
  ['Solve x + y = 7 and x - y = 1', `Adding gives 2x = 8, so x = 4. Since x + y = 7, y = 3.`, '2x = 8', '2x = 6'],
  ['A ball leaves the ground at 30 m/s at 60°. How long is it in the air?', `Vertical speed: 30 × sin 60° = 30 × 0.866 = 25.98 m/s. Time of flight: 2 × 25.98 / 9.8 = 5.30 s.`, '9.8 = 5.30', '9.8 = 2.65'],
  ['Work out 7/8 - 1/3', `Common denominator 24: 7/8 = 21/24 and 1/3 = 8/24. So 21/24 − 8/24 = 13/24.`, '= 13/24', '= 15/24'],
  ['A shirt costs $36 after 10% off. What was the original price?', `You paid 90% of the price. 36 ÷ 0.9 = 40, so the shirt cost $40 originally.`, '36 ÷ 0.9 = 40', '36 ÷ 0.9 = 39.6'],
  ['Find the area of a triangle with base 9 cm and height 6 cm', `Half of base times height: 9 × 6 = 54, and 54 ÷ 2 = 27. The area is 27 cm².`, '54 ÷ 2 = 27', '54 ÷ 2 = 28'],
]

test('no line of a right answer is called wrong, and its last step is seen', () => {
  for (const [q, text] of [...right, ...more]) {
    const p = page(q)
    assert.deepEqual(wrong(p, text), [], text)
    assert.ok(steps(p, text).includes(p.moves.at(-1).id), text)
  }
})

test('one false line in a right answer is caught', () => {
  for (const [q, text, from, to] of [...slips.map(([i, from, to]) => [...right[i], from, to]), ...more]) {
    assert.ok(text.includes(from), from)
    assert.ok(wrong(page(q), text.replace(from, to)).length > 0, `${to} in ${text}`)
  }
})

test('a sum of plain numbers is checked in any sentence', () => {
  for (const t of ['√3600 = 60', '5 × 0.906 = 4.53', '3.14 × 5 × 5 = 78.5', '100% - 20% = 80%', '10/50 × 100 = 20%', '150 km ÷ 2.5 h = 60 km/h', 'π × 7² = 49π', 'x = 5', 'the total is 5']) assert.equal(falseSum(t), undefined, t)
  for (const t of ['√3600 = 66', '169 - 25 = 145', '18 × sin 50° = 11.57', '150 km ÷ 2.5 h = 375 km/h', 'π × 7² = 14π']) assert.match(falseSum(t) ?? '', / is not /, t)
})

test('units and percent signs in a right line do no harm', () => {
  const lines = {
    'Find the area of a rectangle 8 m by 3.5 m': ['A = 8 m × 3.5 m = 28 m²', '8 m × 3.5 m = 28', 'the area is 28 m²'],
    'A price falls from $80 to $60. What is the percent decrease?': ['20/80 × 100 = 25%', '20/80 = 25%', '20 ÷ 80 = 0.25 = 25%', '100% - 75% = 25%'],
    'A car travels 180 km in 2 hours 15 minutes. Find its average speed.': ['180 km / 2.25 h = 80 km/h', '1.3333 × 60 = 80'],
    'A right triangle has hypotenuse 25 cm and one leg 7 cm. Find the other leg.': ['leg² = 25² − 7²', 'the other leg is 24'],
  }
  for (const [q, all] of Object.entries(lines)) for (const l of all) assert.match(judgeLine(page(q), l).status, /ok|work/, `${q}: ${l}`)
  assert.match(judgeLine(page('Find the area of a rectangle 8 m by 3.5 m'), 'A = 28 cm²').note, /28 cm² is 0\.0028 m²/)
})

test('two ± signs, one term at a time, and the start of a flight', () => {
  const quadratic = page(8), curve = page(17), flight = page(7)
  assert.equal(judgeLine(quadratic, 'x = (5 ± √(25 − 24))/2 = (5 ± 1)/2').status, 'ok')
  assert.equal(judgeLine(quadratic, 'x = (5 ± √1)/2 = (5 ± 1)/2 = 3 or 2').move, 'roots')
  assert.equal(judgeLine(quadratic, 'x = (5 ± √1)/2 = (5 ± 2)/2').status, 'no')
  assert.equal(judgeLine(curve, 'd/dx(2x³) = 6x²').status, 'work')
  assert.equal(judgeLine(curve, 'd/dx(2x³) = 6x').status, 'no')
  assert.equal(judgeLine(curve, '6(2)² − 10(2) + 4 = 8').move, 'value')
  assert.equal(judgeLine(curve, '4 + 4 = 8').status, 'work')
  assert.equal(judgeLine(flight, 't = 0').status, 'work')
  for (const l of ['v₀y = 11.47', 'v0y = 11.47', 'vy = 11.47']) assert.equal(judgeLine(flight, l).move, 'part')
  assert.equal(judgeLine(flight, '2 × 1.17 = 2.34').move, 'total')
})

test('a typed unit is read in the unit of the homework', () => {
  const judge = (q, l) => judgeLine(page(q), l).status
  for (const u of ['m', 'ft', 'in', 'mm', 'km', 'cm', 'inches', 'feet', 'meters', 'yards', 'miles']) {
    const jobs = [
      [`Find the area of a rectangle with length 8 ${u} and width 3 ${u}`, [`A = 8 ${u} × 3 ${u} = 24 ${u}²`, `A = 24 square ${u}`], [`A = 11 ${u}²`]],
      [`Two sides of a triangle are 13 ${u} and the third is 10 ${u}. Find its area.`, [`h = 12 ${u}`, `h² = (13 ${u})² - (5 ${u})²`, `A = 1/2 × 10 ${u} × 12 ${u} = 60 ${u}²`], [`h = 13 ${u}`, `A = 65 ${u}²`]],
      [`A right triangle has legs 6 ${u} and 8 ${u}. Find the hypotenuse.`, [`c = 10 ${u}`, `c² = (6 ${u})² + (8 ${u})²`], [`c = 14 ${u}`, `c = 100 ${u}`]],
    ]
    for (const [q, right, wrong] of jobs) {
      for (const l of right) assert.match(judge(q, l), /ok|work/, `${q} ${l}`)
      for (const l of wrong) assert.equal(judge(q, l), 'no', `${q} ${l}`)
    }
  }
  // 144 in = 12 ft, and 0.12 m = 12 cm
  assert.equal(judge('Two sides of a triangle are 13 ft and the third is 10 ft. Find its area.', 'h = 144 in'), 'ok')
  assert.equal(judge(0, 'h = 0.12 m'), 'ok')
  assert.equal(judge(0, 'h = 12 m'), 'no')
})
