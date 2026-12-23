// Original, parameterized item bank. The checker and the drawing share the same inputs.
export type CourseId = 'physics' | 'calculus' | 'algebra'
export type Skill = {
  id: string
  title: string
  goal: string
  requires: string[]
  concept: string
  formula: string
}
export type Course = { id: CourseId; title: string; topic: string; skills: Skill[] }
type Launch = { speed: number; angle: number; g: number }
type Graph = { a: number; b: number; c: number; x: number }
export type Problem = {
  prompt: string
  choices: string[]
  correct: number
  hint: string
  step: string
  solution: string
  why: string[]
  visual: Launch | Graph
}

export const courses: Course[] = [
  {
    id: 'physics',
    title: 'AP Physics 1',
    topic: 'Projectile motion',
    skills: [
      {
        id: 'components',
        title: 'Velocity components',
        requires: [],
        goal: 'Resolve a launch into horizontal and vertical velocities.',
        concept:
          'Picture the launch arrow as the longest side of a right triangle. With the angle measured from the ground, the vertical side is opposite the angle.',
        formula: 'vₓ = v cos θ   ·   vᵧ₀ = v sin θ',
      },
      {
        id: 'flight',
        title: 'Time of flight',
        requires: ['components'],
        goal: 'Use the vertical motion to find how long a flight lasts.',
        concept:
          'Gravity reduces upward velocity by 9.8 m/s every second. With no drag and equal launch and landing heights, the trip down takes as long as the trip up.',
        formula: 't↑ = vᵧ₀ / g   ·   T = 2vᵧ₀ / g',
      },
      {
        id: 'height',
        title: 'Maximum height',
        requires: ['components'],
        goal: 'Find the peak rise from the upward speed at launch.',
        concept:
          'At the peak the upward velocity reaches zero. Compare the initial and final vertical speeds to find the rise, even if the object is still traveling sideways.',
        formula: 'H = vᵧ₀² / (2g)',
      },
      {
        id: 'range',
        title: 'Horizontal range',
        requires: ['components', 'flight'],
        goal: 'Combine horizontal speed and time in the air to predict range.',
        concept:
          'Without air resistance the horizontal speed stays constant. The vertical motion sets how long the object has to move horizontally.',
        formula: 'R = vₓ T = v² sin(2θ) / g',
      },
    ],
  },
  {
    id: 'calculus',
    title: 'AP Calculus AB',
    topic: 'Derivatives',
    skills: [
      {
        id: 'power',
        title: 'Power rule',
        requires: [],
        goal: 'Differentiate a quadratic one term at a time.',
        concept:
          'Bring down each power as a multiplier, then reduce the exponent by one. A constant contributes no change.',
        formula: 'f(x) = ax² + bx + c   →   f′(x) = 2ax + b',
      },
      {
        id: 'slope',
        title: 'Slope at a point',
        requires: ['power'],
        goal: 'Evaluate the derivative at a chosen x-coordinate.',
        concept:
          'The derivative gives the local rate of change. A positive value means the graph is rising as you move to the right.',
        formula: 'm = f′(x₀)',
      },
      {
        id: 'tangent',
        title: 'Tangent line',
        requires: ['slope'],
        goal: 'Build a line from the point of contact and the local slope.',
        concept:
          'A tangent matches both the height and the slope of the curve at the contact point. Away from that point, the curve can bend away.',
        formula: 'y − f(x₀) = f′(x₀)(x − x₀)',
      },
      {
        id: 'turning',
        title: 'Turning points',
        requires: ['slope'],
        goal: 'Use a derivative sign change to classify a turning point.',
        concept:
          'At the vertex of a quadratic the tangent is horizontal. A change from falling to rising marks a minimum. A change from rising to falling marks a maximum.',
        formula: 'f′(x) = 0   →   x = −b / (2a)',
      },
    ],
  },
  {
    id: 'algebra',
    title: 'Algebra II',
    topic: 'Quadratic functions',
    skills: [
      {
        id: 'leading',
        title: 'Leading coefficient',
        requires: [],
        goal: 'Read the opening direction and stretch of a parabola.',
        concept:
          'The coefficient of x² determines which way the graph opens. Larger absolute values make it narrower at a fixed distance above or below the vertex.',
        formula: 'f(x) = ax² + bx + c',
      },
      {
        id: 'axis',
        title: 'Axis of symmetry',
        requires: ['leading'],
        goal: 'Find the line that splits a parabola into mirror images.',
        concept:
          'The vertical line through the vertex is a mirror. Inputs equally far on opposite sides of it have the same output.',
        formula: 'x = −b / (2a)',
      },
      {
        id: 'vertex',
        title: 'Vertex',
        requires: ['axis'],
        goal: 'Locate the turning point and describe how it moves.',
        concept:
          'The vertex lies on the symmetry line. Substitute its x-coordinate into the original function to find its y-coordinate.',
        formula: 'f(x) = a(x − h)² + k   →   (h, k)',
      },
      {
        id: 'zeros',
        title: 'Zeros',
        requires: ['vertex'],
        goal: 'Find the inputs where a parabola crosses the x-axis.',
        concept:
          'The output is zero at each x-intercept. Real roots lie equally far from the axis of symmetry.',
        formula: 'a(x − h)² + k = 0   →   (x − h)² = −k / a',
      },
    ],
  },
]

// Keep each misconception attached to its choice during the permutation.
type Option = [string, string]
function question(visual: Problem['visual'], skill: number, variant: number) {
  return (
    prompt: string,
    hint: string,
    step: string,
    solution: string,
    answer: string,
    wrong1: Option,
    wrong2: Option,
    wrong3: Option,
  ): Problem => {
    const options: Option[] = [[answer, solution], wrong1, wrong2, wrong3]
    const offset = (variant * 3 + Math.floor(variant / 4) + skill + 2) % 4
    const order = [2, 0, 3, 1].map((i) => (i + offset) % 4)
    return {
      prompt,
      hint,
      step,
      solution,
      visual,
      correct: order.indexOf(0),
      choices: order.map((i) => options[i]![0]),
      why: order.map((i) => options[i]![1]),
    }
  }
}

const launches: [number, number, string][] = [
  [20, 35, 'A ball'],
  [24, 60, 'A puck'],
  [18, 40, 'A stone'],
  [14, 30, 'A tennis ball'],
  [22, 55, 'A golf ball'],
  [16, 25, 'A dart'],
  [26, 50, 'A discus'],
  [12, 65, 'A baseball'],
  [25, 38, 'A rock'],
  [19, 53, 'A coin'],
  [21, 32, 'A softball'],
  [15, 42, 'A beanbag'],
]
const num = (n: number) => String(n).replace('-', '−')
const unit = (n: number, u: string, digits = 1) => n.toFixed(digits).replace('-', '−') + ' ' + u
const velocity = (n: number) => unit(n, 'm/s')
const seconds = (n: number) => unit(n, 's', 2)
const metres = (n: number) => unit(n, 'm')

function physics(skill: number, v: number): Problem {
  const [speed, angle, object] = launches[v]!
  const g = 9.8
  const q = question({ speed, angle, g }, skill, v)
  const setup = `${object} launches at ${speed} m/s, ${angle}° above horizontal. `
  const mode = Math.floor(v / 3)
  // Vary the scaling law, so repeating a verbal answer cannot pass the next check.
  const scale = [2, 0.5, 3][v % 3]!
  const factorText = (n: number) => n + '× the original'
  const change = ['doubles', 'halves', 'triples'][v % 3]!
  const vx = speed * Math.cos((angle * Math.PI) / 180)
  const vy = speed * Math.sin((angle * Math.PI) / 180)
  const peak = vy / g
  const sin = `${speed} sin ${angle}°`
  const cos = `${speed} cos ${angle}°`
  const up = 'The vertical component is opposite the launch angle.'
  const across = 'The horizontal component is adjacent to the launch angle.'
  const horizontal: Option = [
    velocity(vx),
    'That gives the sideways speed. Look at the side opposite the angle.',
  ]
  const full: Option = [
    velocity(speed),
    'That is the length of the full launch arrow. We need just one component.',
  ]
  const zero: Option = ['0 m/s', 'At the peak only the vertical velocity is zero.']

  if (skill === 0) {
    if (mode === 0)
      return q(
        setup + 'What is its initial vertical velocity?',
        'Where is the vertical side relative to the launch angle?',
        'Use the opposite side of the velocity triangle. Multiply the launch speed by sin θ.',
        `${up} The upward component is ${sin} ≈ ${velocity(vy)}.`,
        velocity(vy),
        horizontal,
        full,
        [
          velocity(speed * Math.tan((angle * Math.PI) / 180)),
          'Tangent compares the two legs. The given speed is the hypotenuse.',
        ],
      )
    if (mode === 1)
      return q(
        setup + 'What is its horizontal speed at the peak?',
        'Which component changes under gravity alone?',
        'The horizontal speed stays constant. Use the adjacent side, v cos θ.',
        `${across} With no drag it remains ${cos} ≈ ${velocity(vx)}.`,
        velocity(vx),
        [velocity(vy), 'That was its vertical speed at launch. Gravity changes that component.'],
        zero,
        full,
      )
    if (mode === 2)
      return q(
        setup + 'At launch height on the way down, what is vᵧ? Take up as positive.',
        'Compare the directions of motion at launch and landing.',
        'At the same height, the vertical speed is unchanged in magnitude. Reverse the sign of v sin θ.',
        `The object returns downward, so vᵧ = −${sin} ≈ ${velocity(-vy)}.`,
        velocity(-vy),
        [velocity(vy), 'That is the initial upward component. The object is descending now.'],
        zero,
        [velocity(-vx), 'You reversed the horizontal component. Reverse the vertical one instead.'],
      )
    return q(
      setup + 'Which expression gives the initial horizontal speed?',
      'Which side of the launch triangle lies along the ground?',
      'The ratio of adjacent side to hypotenuse is cosine. Multiply that ratio by the full speed.',
      `${across} Its length is ${cos} ≈ ${velocity(vx)}.`,
      cos,
      [sin, 'Sine gives the opposite side, which points upward.'],
      [
        `${speed} tan ${angle}°`,
        'Tangent compares vertical and horizontal speeds, omitting the full launch speed.',
      ],
      [
        `${speed} ÷ cos ${angle}°`,
        'Dividing by cosine would make the component longer than the full launch arrow.',
      ],
    )
  }

  if (skill === 1) {
    if (mode === 2)
      return q(
        setup + `On level ground, if upward speed ${change}, what is the new flight time?`,
        'How does gravity change the upward speed each second?',
        `Write T = 2vᵧ₀ / g and multiply vᵧ₀ by ${scale}.`,
        `Gravity changes the speed by the same amount per second. Multiplying upward speed by ${scale} multiplies both ascent time and descent time by ${scale}.`,
        factorText(scale),
        ['Unchanged', 'Changing the vertical component changes time in the air.'],
        [
          factorText(scale ** 2),
          'The square of vertical speed determines peak height. Flight time varies linearly.',
        ],
        [
          scale === 3 ? '⅓ of the original' : factorText(1 / scale),
          'Upward speed and flight time increase or decrease together.',
        ],
      )
    const whole = mode === 0
    const duration = whole ? 2 * peak : peak
    const ask = whole
      ? 'How long until it returns to launch height?'
      : mode === 1
        ? 'How long does it take to reach the peak?'
        : 'How long from the peak back to launch height?'
    return q(
      setup + ask,
      'How fast is the object moving vertically at its highest point?',
      `Divide the initial upward speed v sin θ by g to find the ascent time. ${whole ? 'Double it for the round trip.' : 'The ascent and descent take equal time.'}`,
      `Time to peak = (${sin}) / 9.8 ≈ ${seconds(peak)}. ${whole ? 'The full flight takes about ' + seconds(duration) + '.' : 'Each half of this flight takes that long.'}`,
      seconds(duration),
      [
        seconds(whole ? peak : 2 * peak),
        whole
          ? 'That covers the ascent only. Include the way down.'
          : 'That covers the whole flight. The question asks about half.',
      ],
      [
        seconds(((whole ? 2 : 1) * vx) / g),
        'You used the sideways speed. Only the vertical component sets the time.',
      ],
      [
        seconds(whole ? (2 * speed) / g : peak / 2),
        whole
          ? 'That would work for a launch straight up. First isolate the upward component.'
          : 'The time to peak already covers one half. No further split is needed.',
      ],
    )
  }

  if (skill === 2) {
    if (mode === 1)
      return q(
        setup + 'Which initial speed belongs in H = u² / (2g) for maximum rise?',
        'Imagine launching straight up with the same vertical motion. How would the rise change?',
        'Use only the initial upward speed, v sin θ. The horizontal motion does not affect the rise.',
        `The upward speed ${sin} ≈ ${velocity(vy)} is the part that gravity brings to zero.`,
        velocity(vy),
        horizontal,
        full,
        ['0 m/s', 'That is the upward speed at the peak. The formula needs the launch value.'],
      )
    if (mode === 2)
      return q(
        setup + `If only the upward speed ${change}, what is the new maximum rise?`,
        'Does maximum rise grow linearly with the upward speed?',
        `Compare vᵧ₀² / (2g) with (${scale} vᵧ₀)² / (2g).`,
        `The ascent time and average upward speed both change by a factor of ${scale}. Their product changes by a factor of ${scale ** 2}.`,
        factorText(scale ** 2),
        [factorText(scale), 'Check how the average upward speed and the ascent time both change.'],
        ['Unchanged', 'The initial upward speed sets how high the object can climb.'],
        [
          scale === 3 ? '⅓ of the original' : factorText(1 / scale),
          'Upward speed and peak height increase or decrease together.',
        ],
      )
    const expression = mode === 3
    const rise = (vy * vy) / (2 * g)
    return q(
      setup +
        (expression
          ? 'Which expression gives maximum rise in metres?'
          : 'How high above launch does it rise?'),
      'Which component reaches zero at the peak?',
      'Set final vertical speed to zero in vᵧ² = vᵧ₀² − 2gH. Use vᵧ₀ = v sin θ.',
      `At the peak vᵧ = 0, so H = (${sin})² / 19.6 ≈ ${metres(rise)}.`,
      expression ? `(${sin})² / 19.6` : metres(rise),
      [
        expression ? `(${cos})² / 19.6` : metres((vx * vx) / (2 * g)),
        'Cosine selects the sideways component. Gravity acts vertically.',
      ],
      [
        expression ? `${speed}² / 19.6` : metres((speed * speed) / (2 * g)),
        'This treats the full launch speed as upward speed.',
      ],
      [
        expression ? `(${sin})² / 9.8` : metres(2 * rise),
        'The vertical equation contains 2g. Check the denominator.',
      ],
    )
  }

  if (mode === 2)
    return q(
      setup + 'Which other launch angle gives the same range at this speed on level ground?',
      'What happens if the two components trade values?',
      'Range is 2vₓvᵧ₀ / g. Find the angle that swaps sine and cosine.',
      `Complementary angles trade the two speeds. At ${90 - angle}° their product is unchanged.`,
      90 - angle + '°',
      [angle + 8 + '°', 'The new angle and launch angle must add to 90°.'],
      [
        angle - 8 + '°',
        'The horizontal and vertical components need to swap. Try the complementary angle.',
      ],
      ['90°', 'Straight up leaves no horizontal motion.'],
    )
  if (mode === 3)
    return q(
      setup + `On level ground, if speed ${change} at the same angle, what is the new range?`,
      'Which two factors determine horizontal distance?',
      `Use R = vₓ T. Multiply each launch component by ${scale} and check what happens to flight time.`,
      `Horizontal speed and flight time both change by a factor of ${scale}. Their product changes by a factor of ${scale ** 2}.`,
      factorText(scale ** 2),
      [factorText(scale), 'This counts only one of the two factors that change.'],
      ['Unchanged', 'The angle stays fixed but both components of speed change.'],
      [
        factorText(scale ** 3),
        'Only two factors scale with speed, horizontal speed and time in the air.',
      ],
    )
  const total = mode === 0
  const duration = (total ? 2 : 1) * peak
  return q(
    setup +
      (total
        ? 'How far horizontally before it returns to launch height?'
        : 'How far horizontally has it gone at the peak?'),
    'Which speed stays constant while the object is in the air?',
    `Use v cos θ for horizontal speed. Multiply it by ${total ? 'the full flight time, 2v sin θ / g.' : 'time to peak, v sin θ / g.'}`,
    `R = (${cos}) × (${total ? '2 × ' : ''}${sin} / 9.8) ≈ ${metres(vx * duration)}.`,
    metres(vx * duration),
    [
      metres(vx * duration * (total ? 0.5 : 2)),
      total
        ? 'That is the distance at the peak. Include the descent.'
        : 'That is the full range. Stop the clock at the peak.',
    ],
    [metres(speed * duration), 'Use horizontal speed in distance = speed × time.'],
    [
      metres(vy * duration),
      'The vertical launch speed helps find time. Horizontal speed sets distance per second.',
    ],
  )
}

// Build each curve from its vertex x, half-spacing of roots, and a marked x.
// This keeps the exercise, graph and worked solution numerically consistent.
const graphs: [number, number, number, number][] = [
  [1, 2, 3, 1],
  [-1, -2, 3, -3],
  [2, 1, 2, 2],
  [-2, -1, 2, -4],
  [1, -1, 3, -2],
  [-1, 1, 3, 3],
  [2, -2, 1, -4],
  [-2, 2, 1, 4],
  [-1, 3, 2, 2],
  [1, -3, 2, -2],
  [-1, 2, 3, 4],
  [1, 1, 2, -2],
]
const coeff = (a: number) => (a === -1 ? '−' : a === 1 ? '' : num(a))
const plus = (n: number) => (n === 0 ? '' : (n < 0 ? ' − ' : ' + ') + Math.abs(n))
const line = (m: number, q: number) => coeff(m) + 'x' + plus(q)
const point = (x: number, y: number) => `(${num(x)}, ${num(y)})`
const factor = (root: number) => '(x' + plus(-root) + ')'

function curve(skill: number, v: number) {
  const [a, h, r, x] = graphs[v]!
  const k = -a * r * r
  const b = -2 * a * h
  const c = a * h * h + k
  const y = a * x * x + b * x + c
  const m = 2 * a * x + b
  const q = question({ a, b, c, x }, skill, v)
  const f = `f(x) = ${coeff(a)}x²${plus(b)}x${plus(c)}`
  return { a, h, r, x, k, b, c, y, m, q, f }
}

function calculus(skill: number, v: number): Problem {
  const { a, h, x, k, b, y, m, q, f } = curve(skill, v)
  const mode = Math.floor(v / 3)
  const df = line(2 * a, b)
  const where = `x = ${num(x)}`
  const intro = f + '. '
  const rate = `f′(x) = ${df}, so f′(${num(x)}) = ${num(m)}.`

  if (skill === 0) {
    if (mode === 1)
      return q(
        intro + 'What does the quadratic term alone contribute to f′(x)?',
        'What happens to the power of x when you differentiate?',
        'Bring the 2 down as a multiplier and lower the exponent by one.',
        `The derivative of ${coeff(a)}x² is ${coeff(2 * a)}x. The coefficient doubles and one x remains.`,
        coeff(2 * a) + 'x',
        [coeff(a) + 'x', 'The old exponent also multiplies the coefficient.'],
        [coeff(2 * a) + 'x²', 'The exponent drops by one.'],
        [num(2 * a), 'That is the second derivative. After one step x remains.'],
      )
    if (mode === 3)
      return q(
        intro + 'Which constant term appears in f′(x)?',
        'Which term has a constant, nonzero rate of change?',
        'Differentiate bx and c separately. Only the linear term contributes a nonzero constant.',
        `The rate of change of ${coeff(b)}x is ${num(b)}. The original constant drops out.`,
        num(b),
        [coeff(b) + 'x', 'The linear term loses its x when differentiated.'],
        ['0', 'Only the original constant has zero derivative. The linear term contributes a constant.'],
        [num(-b), 'The coefficient of x keeps its sign when differentiated.'],
      )
    return q(
      intro +
        (mode === 0
          ? 'What is f′(x)?'
          : 'The graph shifts up 3 units. What is the derivative of the shifted function?'),
      'What happens to a constant when you differentiate it?',
      'Apply the power rule to each term. The derivative of ax² is 2ax and the derivative of bx is b.',
      `The quadratic term gives ${coeff(2 * a)}x. The linear term gives ${num(b)}. Constants contribute zero, so the derivative is ${df}.`,
      df,
      [line(a, b), 'Multiply the coefficient of x² by its exponent.'],
      [coeff(2 * a) + 'x', 'The linear term contributes its coefficient to the derivative.'],
      [line(2 * a, -b), 'Keep the sign of the coefficient of x.'],
    )
  }

  if (skill === 1) {
    if (mode === 1) {
      const describe = (slope: number) =>
        (slope > 0 ? 'Rising at ' : 'Falling at ') + Math.abs(slope) + ' per unit'
      return q(
        intro + `How is the curve changing at ${where}?`,
        'Which sign of the slope means the curve is falling?',
        'Evaluate 2ax + b at the given x. Use its sign for direction and its magnitude for steepness.',
        `${rate} The graph is ${describe(m).toLowerCase()} of x.`,
        describe(m),
        [describe(-m), 'Check the sign of the slope.'],
        [
          describe(2 * m),
          'Differentiate the quadratic term once, then add the slope of the linear term.',
        ],
        ['Flat', 'The marked point lies away from the vertex, where the slope is zero.'],
      )
    }
    if (mode === 2)
      return q(
        intro + `At what x does the tangent have slope ${num(m)}?`,
        'Which function gives a slope as its output?',
        `Set the derivative 2ax + b equal to ${num(m)} and solve for x.`,
        `Solve ${df} = ${num(m)}. Subtracting the constant and dividing by ${num(2 * a)} gives ${where}.`,
        num(x),
        [num(h), 'At the vertex the slope is zero.'],
        [num(2 * h - x), 'That point has the opposite slope on the other side of the vertex.'],
        [num(2 * x - h), 'That point is twice as far from the vertex as needed.'],
      )
    return q(
      intro +
        (mode === 0
          ? `Find the slope at ${where}.`
          : `After a 2-unit upward shift, what is the slope at ${where}?`),
      'Which value describes how fast the graph changes at a point?',
      `Differentiate first, then substitute ${num(x)} into 2ax + b. A constant shift leaves slopes unchanged.`,
      rate,
      num(m),
      [num(-m), 'Check the sign of the slope on this side of the vertex.'],
      ['0', 'Only the vertex has a horizontal tangent on this curve.'],
      [
        num(2 * m),
        'Apply the power rule only to the quadratic term before adding the linear coefficient.',
      ],
    )
  }

  if (skill === 2) {
    const intercept = y - m * x
    const tangent = line(m, intercept)
    const pivot = point(x, y)
    const setup = `The tangent passes through ${pivot} with slope ${num(m)}. `
    if (mode === 2)
      return q(
        intro + `Which point must lie on the tangent at ${where}?`,
        'What do the curve and its tangent share where they touch?',
        `Substitute ${num(x)} into the original function to find the contact point.`,
        `At ${where}, f(x) = ${num(y)}. The curve and its tangent share ${pivot}.`,
        pivot,
        [point(x, 0), 'The point of contact is away from the x-axis.'],
        [point(0, y), 'Keep the specified x-coordinate.'],
        [point(x, -y), 'Check the sign when evaluating the original function.'],
      )
    if (mode === 3)
      return q(
        intro + `The tangent touches at ${where}. What is its y-value one unit to the right?`,
        'How much does a line rise over a horizontal step of one?',
        'Evaluate f and f′ at the contact point. Add one slope increment to the starting height.',
        setup + `One step right gives y = ${num(y)}${plus(m)} = ${num(y + m)}.`,
        num(y + m),
        [num(y - m), 'This takes one step left along the line.'],
        [num(y), 'This is the starting height. Include one unit of horizontal movement.'],
        [num(y + m + a), 'This follows the curve. The tangent keeps its original slope.'],
      )
    const findIntercept = mode === 1
    const ans = (t: number) => (findIntercept ? num(t) : 'y = ' + line(m, t))
    return q(
      intro +
        (findIntercept
          ? `What is the y-intercept of the tangent at ${where}?`
          : `Which line is tangent at ${where}?`),
      'What two facts fix the line at its point of contact?',
      'Find the slope f′(x₀) and the height f(x₀). In y = mx + b, the intercept is b = f(x₀) − mx₀.',
      setup + `The intercept is ${num(intercept)}, so y = ${tangent}.`,
      ans(intercept),
      [ans(y), 'The contact point is away from x = 0. Its height need not be the intercept.'],
      [ans(y + m * x), 'To isolate the intercept, subtract slope times x from the height.'],
      [
        findIntercept ? num(y - 2 * m * x) : 'y = ' + line(-m, intercept),
        findIntercept
          ? 'Subtract slope times x only once.'
          : 'Check the sign of the derivative at contact.',
      ],
    )
  }

  const minimum = a > 0
  const turn = minimum ? 'minimum' : 'maximum'
  const critical = `Setting ${df} = 0 gives x = ${num(h)}.`
  if (mode === 0)
    return q(
      intro + 'At what x does the tangent become horizontal?',
      'What slope would make the tangent horizontal?',
      'Set the derivative 2ax + b equal to zero and solve for x.',
      critical,
      num(h),
      [num(-h), 'Remember to move the constant across the equals sign.'],
      [num(2 * h), 'The derivative of ax² has a factor of two.'],
      ['0', 'The derivative must be zero. The x-coordinate can be nonzero.'],
    )
  if (mode === 1)
    return q(
      intro + `What happens at x = ${num(h)}?`,
      'How does the slope change as you pass the vertex?',
      'Test the sign of 2ax + b on either side of the point. A change from negative to positive marks a minimum.',
      `${critical} The slope changes from ${minimum ? 'negative to positive' : 'positive to negative'}, giving a ${turn}.`,
      minimum ? 'A minimum' : 'A maximum',
      [minimum ? 'A maximum' : 'A minimum', 'Check which way the curve turns as x increases.'],
      ['A vertical tangent', 'The slope exists everywhere on a quadratic.'],
      ['An inflection point', 'The second derivative is constant, so concavity never changes.'],
    )
  if (mode === 2) {
    const direction = (right: boolean, value: number) => 'x ' + (right ? '> ' : '< ') + num(value)
    return q(
      intro + 'On which interval is the derivative positive?',
      'On which side of the vertex is the curve rising?',
      'Solve 2ax + b > 0. Reverse the inequality when dividing by a negative number.',
      `${critical} The derivative is positive for ${direction(minimum, h)}.`,
      direction(minimum, h),
      [direction(!minimum, h), 'That is where the curve is falling.'],
      [direction(minimum, -h), 'Check the sign of the x-coordinate where the slope vanishes.'],
      ['All real numbers', 'The slope changes sign once at the vertex.'],
    )
  }
  return q(
    intro + `What is the ${turn} value of f?`,
    'The derivative locates the turning point. Which function gives its height?',
    'Solve f′(x) = 0 and substitute the resulting x into f(x).',
    `${critical} At that point f(${num(h)}) = ${num(k)}, the ${turn} value.`,
    num(k),
    [num(-k), 'Check the sign of the height relative to the x-axis.'],
    ['0', 'The derivative is zero there. Evaluate the original function for the height.'],
    [num(2 * k), 'Recheck the original function at the stationary point.'],
  )
}

function algebra(skill: number, v: number): Problem {
  const { a, h, r, x, k, c, q, f } = curve(skill, v)
  const intro = f + '. '
  const mode = Math.floor(v / 3)
  const axis = `The symmetry line is x = −b / (2a) = ${num(h)}.`
  const vertex = `${axis} Evaluating f there gives ${num(k)}, so the vertex is ${point(h, k)}.`
  const midpoint = 'Find the axis x = −b / (2a), using the signed coefficients of x² and x.'

  if (skill === 0) {
    if (mode === 0)
      return q(
        intro + 'What is the leading coefficient?',
        'Which term has the greatest power of x?',
        'Read the number multiplying x², including its sign. An unwritten coefficient has magnitude one.',
        `The highest-power term is ${coeff(a)}x². Its multiplier is ${num(a)}.`,
        num(a),
        [num(-a), 'Read the sign attached to the highest-power term.'],
        [num(2 * a), 'The exponent tells you the power. Read the coefficient in front of x².'],
        ['0', 'A zero coefficient would remove the quadratic term.'],
      )
    if (mode === 1) {
      const up = a > 0
      return q(
        intro + 'Which description fits this parabola?',
        'What happens to the sign of the leading term when x is large and negative?',
        'Check the sign of the x² coefficient. Positive means both ends rise, and negative means both fall.',
        `The leading coefficient is ${num(a)}, so the ends ${up ? 'rise and the vertex is a minimum' : 'fall and the vertex is a maximum'}.`,
        up ? 'Opens up, minimum' : 'Opens down, maximum',
        [up ? 'Opens down, maximum' : 'Opens up, minimum', 'Check the sign of the coefficient of x².'],
        ['Opens up, maximum', 'An upward-opening parabola has a lowest point.'],
        ['Opens down, minimum', 'A downward-opening parabola has a highest point.'],
      )
    }
    if (mode === 2)
      return q(
        intro + 'Only the x² coefficient doubles. What changes about the shape?',
        'What controls how quickly the branches move away from the vertex?',
        'Compare absolute values of the leading coefficient. For a fixed horizontal step from the vertex, the rise in magnitude scales with |a|.',
        `The magnitude increases from ${Math.abs(a)} to ${Math.abs(2 * a)}. The parabola gets narrower and keeps its opening direction.`,
        'It gets narrower',
        ['It gets wider', 'A wider parabola would have a smaller |a|.'],
        ['It flips vertically', 'Doubling keeps the sign of the leading coefficient.'],
        ['Its width stays the same', 'The stretch changes when |a| changes.'],
      )
    return q(
      intro + 'For inputs spaced 1 apart, what is the constant second difference?',
      'Compare the jumps from f(0) to f(1) and from f(1) to f(2).',
      'Compute f(2) − 2f(1) + f(0). The constant and linear terms cancel.',
      `With unit spacing, the second difference is 2a. Here 2 × (${num(a)}) = ${num(2 * a)}.`,
      num(2 * a),
      [num(a), 'The quadratic coefficient contributes twice in the second difference.'],
      [num(-2 * a), 'Take the later first difference minus the earlier one.'],
      ['0', 'A linear function has zero second difference. The x² term contributes here.'],
    )
  }

  if (skill === 1) {
    if (mode === 0)
      return q(
        intro + 'Which line is its axis of symmetry?',
        'Where would you fold the parabola so its two halves line up?',
        midpoint,
        axis,
        'x = ' + num(h),
        ['x = ' + num(-h), 'Check the negative sign in front of b.'],
        ['x = ' + num(2 * h), 'Include the factor of two in the denominator.'],
        ['x = 0', 'A nonzero linear term shifts the axis away from the y-axis.'],
      )
    if (mode === 1)
      return q(
        intro + `Which other x has the same output as x = ${num(x)}?`,
        'Where would the marked point land if you folded the curve in half?',
        'Find the axis x = h using −b / (2a). Reflect the given x across it using 2h − x.',
        `${axis} Move the same distance to the other side. The matching input is ${num(2 * h - x)}.`,
        num(2 * h - x),
        [num(x), 'That is the given input. Find its mirror image.'],
        [num(h), 'This gives the axis, halfway between the two inputs.'],
        [num(2 * x - h), 'This moves farther from the axis on the same side.'],
      )
    if (mode === 2)
      return q(
        intro + 'Shift the graph right 2 units. Where is its new axis of symmetry?',
        'Which coordinate changes during a horizontal translation?',
        'Find −b / (2a) for the original graph. Add the horizontal shift to that coordinate.',
        `${axis} Moving right 2 puts the new axis at x = ${num(h + 2)}.`,
        'x = ' + num(h + 2),
        ['x = ' + num(h - 2), 'This moves the axis left.'],
        ['x = ' + num(h), 'That is the original axis.'],
        ['x = ' + num(h + 4), 'The axis moves the same distance as the entire graph.'],
      )
    const pair = (i: number, j: number) => num(i) + ' and ' + num(j)
    return q(
      intro + 'Which pair of inputs has equal outputs?',
      'What do two points at the same height have in common?',
      'Compute x = −b / (2a). Look for two inputs whose average is that value.',
      `${axis} Both ${pair(h - 2, h + 2)} are 2 units from it on opposite sides.`,
      pair(h - 2, h + 2),
      [pair(h - 1, h + 2), 'These are different distances from the symmetry line.'],
      [pair(h, h + 1), 'One input is at the vertex, which has a unique height.'],
      [pair(h - 2, h - 1), 'Both inputs are on the same side of the axis.'],
    )
  }

  if (skill === 2) {
    if (mode === 0)
      return q(
        intro + 'Where is the vertex?',
        'Which point on the graph lies on its axis of symmetry?',
        'Find h = −b / (2a), then substitute h into f to obtain the y-coordinate.',
        vertex,
        point(h, k),
        [point(-h, k), 'Check the sign of the symmetry coordinate.'],
        [point(h, -k), 'That has the correct x. Check the sign of f at that location.'],
        [point(0, c), 'That is the y-intercept. Look for the turning point.'],
      )
    if (mode === 1)
      return q(
        intro + 'What is the y-coordinate of the vertex?',
        'How can you get the height once you locate the axis?',
        'Set x = −b / (2a), then evaluate the original function at that x.',
        vertex,
        num(k),
        [num(c), 'That is the value at x = 0. The vertex has a different input.'],
        [num(-k), 'Check the sign when evaluating the squared term and the linear term.'],
        ['0', 'The vertex lies away from the x-axis.'],
      )
    if (mode === 2) {
      const form = (u: number, w: number) => coeff(a) + factor(u) + '²' + plus(w)
      return q(
        intro + 'Which expression gives the same function in vertex form?',
        'What x would make the squared part vanish?',
        'Find the vertex (h, k), then put it into a(x − h)² + k.',
        `${vertex} This gives ${form(h, k)}.`,
        form(h, k),
        [form(-h, k), 'The bracket must vanish at the x-coordinate of the vertex.'],
        [form(h, -k), 'The constant outside the square equals the vertex height, including its sign.'],
        [form(h, 0), 'This omits the vertical shift.'],
      )
    }
    return q(
      intro + 'After moving the graph up 3 units, where is the vertex?',
      'Which coordinate stays fixed during a vertical shift?',
      'Locate the original vertex with h = −b / (2a) and k = f(h). Add 3 only to its height.',
      `${vertex} The new vertex is ${point(h, k + 3)}.`,
      point(h, k + 3),
      [point(h, k - 3), 'That moves the graph down.'],
      [point(h + 3, k), 'That translates the vertex to the right.'],
      [point(h - 3, k), 'That translates the vertex to the left.'],
    )
  }

  const roots = (u: number, w: number) => num(u - w) + ' and ' + num(u + w)
  const solution = `At zero height, ${factor(h)}² = ${r * r}. Moving ${r} either way from ${num(h)} gives ${roots(h, r)}.`
  const isolate =
    'Write the function as a(x − h)² + k. Set the output to zero and solve (x − h)² = −k / a.'
  if (mode === 0)
    return q(
      intro + 'What are its zeros?',
      'Where does the curve meet the horizontal axis?',
      isolate,
      solution,
      roots(h, r),
      [roots(-h, r), 'The midpoint of the two roots should be −b / (2a).'],
      [roots(h, 2 * r), 'The roots are too far from the axis. Check the square root of −k / a.'],
      [roots(h, 0), 'The vertex is away from the x-axis, so there are two distinct roots.'],
    )
  if (mode === 1) {
    const form = (u: number, w: number) => coeff(a) + factor(u - w) + factor(u + w)
    return q(
      intro + 'Which expression shows its factored form?',
      'For a root at x = p, which factor would become zero there?',
      'Find the two roots p and q, then write a(x − p)(x − q) with the original leading coefficient.',
      `${solution} Those roots give ${form(h, r)}.`,
      form(h, r),
      [form(-h, r), 'The signs inside the brackets are opposite to the signs of their roots.'],
      [form(h, 2 * r), 'The factors would produce roots twice as far from the axis.'],
      [form(h, 0), 'A repeated factor would touch the x-axis only once.'],
    )
  }
  if (mode === 2)
    return q(
      intro + 'Which input makes f(x) zero?',
      'What is the output at an x-intercept?',
      'Set the expression equal to zero. You can also substitute each proposed input and check the result.',
      solution,
      num(h - r),
      ['0', 'At x = 0 the function equals its nonzero constant term.'],
      [num(h), 'This is the symmetry coordinate, halfway between the two zeros.'],
      [num(h + 3 * r), 'This input lies beyond the rightmost root.'],
    )
  return q(
    intro + 'How far apart are the two zeros?',
    'What is the distance from the symmetry line to either root?',
    'Solve (x − h)² = −k / a in vertex form. Double the distance of one root from the axis.',
    `${solution} The distance between them is ${2 * r}.`,
    num(2 * r),
    [num(r), 'That is the distance from a single root to the axis.'],
    [num(4 * r), 'Count the distance from the axis exactly twice.'],
    ['0', 'The graph crosses the x-axis at two distinct points.'],
  )
}

export function problemFor(courseId: CourseId, skillIndex: number, variant: number): Problem {
  if (
    !Number.isInteger(skillIndex) ||
    skillIndex < 0 ||
    skillIndex >= 4 ||
    !Number.isInteger(variant) ||
    variant < 0
  )
    throw new RangeError('Invalid skill or variant')
  // Three parallel forms per move cover guided work, solo practice, and a delayed check.
  const item = variant % launches.length
  if (courseId === 'physics') return physics(skillIndex, item)
  if (courseId === 'calculus') return calculus(skillIndex, item)
  if (courseId === 'algebra') return algebra(skillIndex, item)
  throw new RangeError('Invalid course')
}

// Labels describe a single decision rather than the whole skill. A solo check
// stays in that decision's group until the student moves on to new guided work.
const decisions: Record<CourseId, string[][]> = {
  physics: [
    [
      'Find the vertical launch speed',
      'Find horizontal speed at the peak',
      'Sign the landing velocity',
      'Choose the horizontal component',
    ],
    [
      'Find total time in the air',
      'Time the ascent',
      'Scale flight time with upward speed',
      'Time the descent',
    ],
    [
      'Calculate maximum rise',
      'Select the speed for peak height',
      'Scale peak height with upward speed',
      'Set up the height equation',
    ],
    [
      'Find range on level ground',
      'Find distance to the peak',
      'Match complementary launches',
      'Scale range with launch speed',
    ],
  ],
  calculus: [
    [
      'Differentiate a quadratic',
      'Differentiate the squared term',
      'Differentiate after a vertical shift',
      'Identify the constant in the derivative',
    ],
    [
      'Evaluate a slope',
      'Interpret the slope sign and size',
      'Recover x from the slope',
      'Compare slopes after a shift',
    ],
    [
      'Build the tangent equation',
      'Find the tangent intercept',
      'Locate the contact point',
      'Use the tangent to estimate a change',
    ],
    [
      'Find the horizontal tangent',
      'Classify the turn',
      'Locate a positive derivative',
      'Evaluate the extreme value',
    ],
  ],
  algebra: [
    [
      'Read the leading coefficient',
      'Predict the opening direction',
      'Compare widths',
      'Find the second difference',
    ],
    ['Locate the symmetry line', 'Reflect a point', 'Translate the symmetry line', 'Pair equal outputs'],
    ['Find the vertex', 'Evaluate the vertex height', 'Rewrite in vertex form', 'Translate the vertex'],
    ['Find both roots', 'Match the factored form', 'Test a root', 'Find the distance between roots'],
  ],
}

export function decisionLabel(courseId: CourseId, skillIndex: number, variant: number): string {
  return decisions[courseId][skillIndex]![Math.floor((variant % 12) / 3)]!
}

export function nextVariant(variant: number, sameDecision: boolean): number {
  const first = Math.floor((variant % 12) / 3) * 3
  return sameDecision ? first + ((variant + 1) % 3) : (first + 3) % 12
}
