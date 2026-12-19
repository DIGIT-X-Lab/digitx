// SVG puppet in the same coordinates as the Arc desktop icon. All times are seconds.
function kepler() {
  const clips = [
    ['splash', 'Launch', 3.6, 1.64],
    ['idle', 'Idle', 5.6, 2.61],
    ['listen', 'Listening', 3.2, 1.62],
    ['think', 'Thinking', 4.4, 2.16],
    ['search', 'Literature search', 4, 1.28],
    ['run', 'Experiment', 4.8, 1.52],
    ['write', 'Writing', 4, 1.4],
    ['surprise', 'Unexpected result', 3, 1.04],
    ['doubt', 'Sceptical', 3.6, 1.76],
    ['fail', 'Failed experiment', 3.6, 3.32],
    ['retry', 'Retrying', 3.6, 1.81],
    ['find', 'Discovery', 4.8, 3.12],
    ['success', 'Success', 2.4, 1],
    ['wait', 'Awaiting approval', 4, 1.9],
    ['sleep', 'Sleeping', 5.6, 3.32],
    ['wake', 'Welcome back', 4.8, 1.05],
  ].map(([id, label, duration, poster]) => ({ id, label, duration, poster }))
  const { sin, cos, PI, max, min, abs, round } = Math
  const clamp = (v) => min(1, max(0, v))
  const ease = (v) => clamp(v) ** 2 * (3 - 2 * clamp(v))
  const mix = (a, b, u) => a + (b - a) * u
  const lerp = (a, b, u) => a.map((v, i) => mix(v, b[i], u))
  const n = (v) => round(v * 100) / 100
  const xy = (x, y) => n(x) + ' ' + n(y)
  const tr = (x, y) => 'translate(' + xy(x, y) + ') '
  const turn = (a) => 'rotate(' + n(a) + ') '
  const sc = (x, y = x) => 'scale(' + xy(x, y) + ') '
  const g = (tx, s) => '<g transform="' + tx + '">' + s + '</g>'
  const path = (d, c = 'black', w = 0, k = 'white') =>
    '<path d="' +
    d +
    '" fill="' +
    c +
    '"' +
    (w
      ? ' stroke="' + k + '" stroke-width="' + n(w) + '" stroke-linecap="round" stroke-linejoin="round"'
      : '') +
    '/>'
  const line = (d, w, k = 'white') => path(d, 'none', w, k)
  const planet = (x, y, r) =>
    '<circle cx="' +
    n(x) +
    '" cy="' +
    n(y) +
    '" r="' +
    n(r + 5) +
    '" fill="black" stroke="white" stroke-width="10"/>'
  const shell = 'M-102 5C-102-39-62-71 0-71C62-71 102-39 102 5C102 48 78 66 35 66H-35C-78 66-102 48-102 5Z'
  const inside = 'M-112 103C-172 149 -139 191 -63 188C32 184 108 136 142 84'
  const outside = 'C122 158 15 209 -75 211C-177 213 -192 145 -112 103'
  const ring =
    line('M-144 151C-152 176 -119 191 -63 188C32 184 108 136 142 84', 14) + path(inside + outside + 'Z')
  const clear =
    path('M-122 151L116 120L112 147C44 206 -40 220 -114 202Z', 'white') + line('M142 84' + outside, 24)
  const cubic = (t, a, b, c, d) =>
    a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3
  // Two cubics trace the visible rim. The third passes behind the head.
  function orbit(phase) {
    const u = ((phase % 1) + 1) % 1
    if (u < 0.39) return [cubic(u / 0.39, 142, 115, 23, -69), cubic(u / 0.39, 84, 147, 197, 199), false]
    if (u < 0.68)
      return [
        cubic((u - 0.39) / 0.29, -69, -158, -182, -112),
        cubic((u - 0.39) / 0.29, 199, 202, 147, 103),
        false,
      ]
    const v = (u - 0.68) / 0.32
    return [cubic(v, -112, -38, 169, 142), cubic(v, 103, 54, 21, 84), u < 0.93]
  }
  // Reveal the tapered collar along the same cubics the dot follows.
  function traceRing(progress) {
    if (progress >= 0.68) return ring
    if (progress <= 0) return ''
    const insideEdge = [],
      outsideEdge = []
    const steps = Math.ceil(90 * progress)
    for (let i = 0; i <= steps; i++) {
      const phase = (progress * i) / steps
      const u = phase < 0.39 ? phase / 0.39 : (phase - 0.39) / 0.29
      if (phase < 0.39) {
        insideEdge.push(xy(cubic(u, 142, 108, 32, -63), cubic(u, 84, 136, 184, 188)))
        outsideEdge.push(xy(cubic(u, 142, 122, 15, -75), cubic(u, 84, 158, 209, 211)))
      } else {
        insideEdge.push(xy(cubic(u, -63, -139, -172, -112), cubic(u, 188, 191, 149, 103)))
        outsideEdge.push(xy(cubic(u, -75, -177, -192, -112), cubic(u, 211, 213, 145, 103)))
      }
    }
    return path('M' + insideEdge.concat(outsideEdge.reverse()).join('L') + 'Z')
  }
  // Each contour has the same four cubic spans so a mitten stays attached at the elbow.
  const down = [
    67, 148, 112, 186, 129, 248, 137, 277, 124, 290, 103, 290, 101, 290, 99, 290, 97, 290, 82, 265, 68, 241,
    53, 216,
  ]
  const hold = [
    64, 148, 108, 175, 123, 225, 137, 271, 93, 288, 42, 276, 12, 269, 14, 225, 49, 226, 76, 227, 81, 244,
    56, 211,
  ]
  const fold = [
    67, 148, 112, 182, 121, 227, 131, 274, 83, 283, -7, 268, -48, 261, -40, 216, -7, 219, 28, 222, 72, 232,
    58, 208,
  ]
  const palm = [
    68, 147, 100, 167, 122, 208, 139, 245, 101, 263, 52, 253, 17, 245, 23, 199, 54, 200, 76, 201, 81, 211,
    58, 195,
  ]
  const open = [
    61, 148, 96, 175, 135, 200, 158, 215, 173, 207, 181, 231, 189, 257, 157, 273, 135, 261, 90, 241, 88,
    232, 53, 216,
  ]
  const up = [
    58, 148, 81, 169, 109, 174, 134, 178, 146, 153, 154, 134, 168, 101, 219, 120, 207, 158, 183, 231, 120,
    262, 53, 216,
  ]
  // The pen and the ink sample the same stroke in stage coordinates.
  const strokes = [
    [101, 305, 115, 286, 120, 283, 115, 299],
    [115, 299, 111, 314, 129, 288, 127, 301],
    [127, 301, 124, 315, 142, 286, 145, 296],
    [145, 296, 150, 312, 153, 307, 161, 297],
    [161, 297, 169, 285, 161, 311, 171, 302],
    [171, 302, 177, 298, 183, 294, 192, 293],
  ]
  function inkPoint(progress) {
    const i = min(strokes.length - 1, Math.floor(progress))
    const [x0, y0, x1, y1, x2, y2, x3, y3] = strokes[i]
    return [cubic(progress - i, x0, x1, x2, x3), cubic(progress - i, y0, y1, y2, y3)]
  }
  function inkTrail(from, to) {
    if (to <= from) return ''
    let d = 'M' + xy(...inkPoint(from))
    for (let i = Math.floor(from * 16) + 1; i < to * 16; i++) d += 'L' + xy(...inkPoint(i / 16))
    d += 'L' + xy(...inkPoint(to))
    return line(d, 6, 'black')
  }
  const tipLength = 66
  function fountainPen({ x, y, angle, morph, grip }) {
    // At zero length the two round ends make the original 19-unit planet.
    const w = mix(19, 13, morph)
    const top = -86 * morph
    const end = 35 * morph
    const tip = mix(19, tipLength, morph)
    const r = 0.552285 * w
    const shoulder = mix(r, 7, morph)
    const taper = mix(r, 0, morph)
    const outline = [
      'M',
      -w,
      top,
      'C',
      -w,
      top - r,
      -r,
      top - w,
      0,
      top - w,
      'C',
      r,
      top - w,
      w,
      top - r,
      w,
      top,
      'L',
      w,
      end,
      'C',
      w,
      end + shoulder,
      taper,
      tip,
      0,
      tip,
      'C',
      -taper,
      tip,
      -w,
      end + shoulder,
      -w,
      end,
      'Z',
    ]
      .map((k) => (typeof k === 'number' ? n(k) : k))
      .join(' ')
    const detail = ease((morph - 0.62) / 0.38)
    const band = detail ? line('M-14 -73H14', 6 * detail) + line('M-14 30H14', 5 * detail) : ''
    const nib = detail
      ? g(tr(0, 44) + sc(detail), '<circle r="3.6" fill="white"/>' + line('M0 0V15', 2.4))
      : ''
    const barrel = g(tr(x, y) + turn(angle), path(outline, 'black', 18) + path(outline) + band + nib)
    const hand = grip
      ? g(
          tr(x - 35 * (1 - grip), y) + sc(grip),
          path('M-38 -19C-9 -28 23 -28 23 -5C23 14 3 26 -35 19Z') +
            line('M-14 -23C6 -27 23 -23 23 -5C23 15 3 25 -17 23', 7),
        )
      : ''
    return barrel + hand
  }
  // Each object starts at the same circle. Interpolate the cubic handles as well
  // as the endpoints, mirroring the right edge to keep the silhouette balanced.
  function unfold(amount, top, segments, radius = 19) {
    const step = PI / segments.length
    const handle = ((radius * 4) / 3) * Math.tan(step / 4)
    const start = mix(-radius, top, amount)
    const points = [[0, start]]
    for (const [i, target] of segments.entries()) {
      const a = i * step,
        b = a + step
      const circle = [
        radius * sin(a) + handle * cos(a),
        -radius * cos(a) + handle * sin(a),
        radius * sin(b) - handle * cos(b),
        -radius * cos(b) - handle * sin(b),
        radius * sin(b),
        -radius * cos(b),
      ]
      const seg = lerp(circle, target, amount)
      for (let j = 0; j < 6; j += 2) points.push([seg[j], seg[j + 1]])
    }
    const left = points
      .slice(0, -1)
      .reverse()
      .map(([x, y]) => [-x, y])
    return (
      'M0 ' +
      n(start) +
      'C' +
      points
        .slice(1)
        .concat(left)
        .map((pt) => xy(...pt))
        .join(' ') +
      'Z'
    )
  }
  const disc = (x, y, r, c = 'black') =>
    '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" fill="' + c + '"/>'
  const solid = (d, border = 8) => path(d, 'black', border * 2) + path(d)
  const stroke = (d, width) => line(d, width + 14) + line(d, width, 'black')
  const dark = (d, w) => line(d, w, 'black')
  function thumb(side, x, y, strength) {
    if (!strength) return ''
    return g(
      tr(side * x, y) + sc(side * strength, strength),
      solid('M10 -18C-3 -19 -15 -10 -15 2C-15 17 2 21 15 16Q27 11 25 0Q24 -14 10 -18Z', 6),
    )
  }
  // Wrist coordinates drive both the handle and the arm holding it.
  function reachTo(x, y, a) {
    return lerp(
      down,
      [
        63,
        148,
        91,
        178,
        x - 32,
        y - 17,
        x - 14,
        y - 28,
        x + 17,
        y - 24,
        x + 18,
        y,
        x + 19,
        y + 26,
        x - 11,
        y + 34,
        x - 37,
        y + 24,
        x - 63,
        y + 16,
        77,
        237,
        53,
        216,
      ],
      a,
    )
  }
  function journal(m, leaf, focus) {
    const d = unfold(m, -33, [
      [16, -45, 52, -52, 78, -46],
      [85, -45, 88, -42, 88, -34],
      [88, -14, 88, 10, 88, 28],
      [88, 35, 86, 40, 78, 39],
      [48, 35, 24, 39, 0, 50],
    ])
    const detail = ease((m - 0.45) / 0.55)
    let pages = ''
    if (detail) {
      const lines = [0, 1, 2]
        .map((j) => line('M16 ' + (-17 + j * 17) + 'q23 -8 ' + (j === 2 ? 36 : 55) + ' -6', 6))
        .join('')
      pages = g(sc(detail), line('M0 -33V49', 6) + lines + g(sc(-1, 1), lines))
      // The leading edge lifts, passes through vertical, then flattens on the left.
      if (leaf > 0 && leaf < 1) {
        const lift = sin(PI * leaf),
          edge = 84 * cos(PI * leaf),
          curve = 22 * lift
        const paper =
          'M0 -32Q' +
          xy(edge * 0.5 + curve, -55 - 39 * lift) +
          ' ' +
          xy(edge, -44 - 30 * lift) +
          'l0 79Q' +
          xy(edge * 0.5 + curve, 30 - 30 * lift) +
          ' 0 46Z'
        pages += path(paper, 'black', 5 * lift)
        // Let the printed lines turn with the sheet and disappear when edge-on.
        const tilt = cos(PI * leaf)
        for (let j = 0; j < 3; j++) {
          const base = -17 + 17 * j
          const at = (v) =>
            xy(
              v * edge + 2 * curve * v * (1 - v),
              base - 6 * v - 10 * v * (1 - v) - lift * (30 * v + 28 * v * (1 - v)),
            )
          pages += line(
            'M' + at(0.19) + 'Q' + at(j === 2 ? 0.4 : 0.51) + ' ' + at(j === 2 ? 0.62 : 0.85),
            6 * abs(tilt),
          )
        }
      }
      if (focus)
        pages += g(
          tr(16, 8),
          line('M0 0q' + xy(24 * focus, -7 * focus) + ' ' + xy(53 * focus, -6 * focus), 3),
        )
    }
    return (
      solid(d) +
      pages +
      thumb(-1, 18 + 63 * m, 18, detail) +
      thumb(1, 18 + 63 * m, 18 - 5 * sin(PI * leaf), detail)
    )
  }
  function experiment(m, angle, t) {
    const d = unfold(m, -76, [
      [14, -76, 24, -79, 24, -69],
      [24, -64, 21, -62, 17, -61],
      [17, -52, 17, -41, 17, -34],
      [31, -9, 45, 11, 54, 31],
      [62, 46, 54, 56, 40, 56],
      [28, 56, 14, 56, 0, 56],
    ])
    const detail = ease((m - 0.48) / 0.52)
    let inside = ''
    if (detail) {
      const surface = 29 * Math.tan((angle * PI) / 180)
      const ripple = 5 * sin(7 * t)
      // Counter-rotate the meniscus as the glass tilts, with a delayed ripple.
      const level =
        'M-7 -61H7V-31L' +
        xy(28 - surface * 0.6, 5 - surface) +
        'Q0 ' +
        n(6 + ripple) +
        ' ' +
        xy(-28 - surface * 0.6, 5 + surface) +
        'L-7 -31Z'
      inside = g(sc(detail), path(level, 'white') + disc(-17, 30, 5, 'white') + disc(-4, 20, 3, 'white'))
      // Bubbles get smaller on the way up the neck and drift just beyond the rim.
      for (let j = 0; j < 3; j++) {
        const f = (t * 0.88 + j / 3) % 1
        const y = -82 - 44 * f
        inside += disc((6 * sin(8 * f + j * 2) + j * 6 - 7) * detail, y, detail * (4 + j) * sin(PI * f))
      }
    }
    return solid(d) + inside
  }
  function lens(x, y, m, angle, grip) {
    const r = mix(19, 46, m)
    const inside = 36 * m
    const rim = (inside + r) / 2
    const len = 107 * m
    const handle = 'M0 ' + n(r * 0.93) + 'V' + n(r + len)
    const loop = (w, c) =>
      '<circle r="' + n(rim) + '" fill="none" stroke="' + c + '" stroke-width="' + n(w) + '"/>'
    return g(
      tr(x, y) + turn(angle),
      stroke(handle, 19 * ease(m / 0.34)) +
        loop(r - inside + 14, 'white') +
        loop(r - inside, 'black') +
        g(tr(0, r + len - 17) + sc(grip), solid('M-19 -13C-4 -29 22 -21 22 -2C22 23 -6 22 -19 14Z', 6)),
    )
  }
  function sound(m, t) {
    // All five bars start inside the same dot. Pauses between syllables leave room for the nod.
    const spacing = 20 * m
    const width = mix(38, 13, m)
    const voices = [-2, -1, 0, 1, 2].map((i) => {
      const v = t - 0.047 * i
      const syllable = (at, length) => Math.exp(-((v - at) ** 2) / length ** 2)
      const syllables =
        syllable(0.61, 0.13) +
        0.67 * syllable(0.96, 0.14) +
        0.9 * syllable(1.63, 0.18) +
        0.58 * syllable(2.07, 0.12) +
        0.36 * syllable(2.39, 0.11)
      const height = m * (3 + (1 - abs(i) * 0.32) * (8 + 34 * syllables))
      return 'M' + xy(spacing * i, -height) + 'v' + n(height * 2)
    })
    return line(voices.join(''), width + 13) + dark(voices.join(''), width)
  }
  function thoughts(m, t) {
    const dots = [-1, 0, 1].map((i) => {
      const offset = t - 0.95 - 0.62 * (i + 1)
      const rise = Math.exp(-((offset / 0.24) ** 2))
      return [i * 36 * m, -12 * rise * m, mix(19, 10.5 + 4 * rise, m)]
    })
    return (
      dots.map(([x, y, r]) => disc(x, y, r + 6, 'white')).join('') + dots.map((pt) => disc(...pt)).join('')
    )
  }
  function outlier(m, spike) {
    // One measurement leaves the trend. Its neighbours stay put.
    const anchors = [
      [-53, 9],
      [-21, 3],
      [8, 1 - 60 * spike],
      [40, -6],
    ]
    const pts = anchors.map(([x, y]) => [x * m, y * m])
    const chart = 'M' + pts.map((pt) => xy(...pt)).join('L')
    const r = mix(19, 8, m)
    let ink = ''
    for (const [w, c] of [
      [7, 'white'],
      [0, 'black'],
    ]) {
      ink += line(chart, 6 * m + 2 * w, c)
      pts.forEach(([x, y], i) => {
        ink += disc(x, y, r + w + (i === 2 ? 4 * spike : 0), c)
      })
    }
    return ink
  }
  function fracture(r, split) {
    const z = 'L' + xy(-0.19 * r, -0.13 * r) + 'L' + xy(0.21 * r, 0.11 * r) + 'L0 ' + n(r)
    const half = (side) =>
      'M0 ' + n(-r) + z + 'A' + xy(r, r) + ' 0 0 ' + (side > 0 ? 0 : 1) + ' 0 ' + n(-r) + 'Z'
    return (
      [-1, 1]
        .map((side) => g(tr(side * 10 * split, 0) + turn(side * 10 * split), path(half(side), 'black', 14)))
        .join('') +
      [-1, 1]
        .map((side) => g(tr(side * 10 * split, 0) + turn(side * 10 * split), path(half(side))))
        .join('')
    )
  }
  function bulb(m, r, light) {
    const d = unfold(
      m,
      -55,
      [
        [22, -55, 40, -39, 40, -16],
        [40, 5, 21, 11, 19, 29],
        [19, 34, 19, 41, 17, 45],
        [13, 50, 5, 51, 0, 51],
      ],
      r,
    )
    const f = ease((m - 0.35) / 0.65)
    const filament = f
      ? g(sc(f), line('M-20 27H20M-19 39H19', 6) + line('M0 25V-1M-12 -14L0 -1L12 -14', 6))
      : ''
    let gleam = ''
    if (light > 0)
      for (const a of [-68, -35, 0, 35, 68]) {
        const ray = 'M0 -51v' + n(-16 * light)
        gleam += g(tr(0, -16) + turn(a), line(ray, 12 * light) + dark(ray, 6 * light))
      }
    return solid(d) + filament + gleam
  }
  function request(m, r) {
    const d = unfold(
      m,
      -55,
      [
        [18, -55, 32, -55, 36, -55],
        [42, -55, 44, -52, 44, -46],
        [44, -25, 44, 23, 44, 46],
        [44, 52, 42, 55, 36, 55],
        [32, 55, 18, 55, 0, 55],
      ],
      r,
    )
    const f = ease((m - 0.38) / 0.62)
    const lines = f
      ? g(sc(f), line('M-26 -34H25M-26 -17H10', 6) + line('M-26 10H-4V32H-26ZM9 26H26', 5.5))
      : ''
    return solid(d) + lines + thumb(-1, 46 * m, 5, 0.67 * f) + thumb(1, 46 * m, 5, 0.67 * f)
  }
  function moon(r, m) {
    // A circular cutout slides off the right edge at dawn.
    const cut = r * (2.03 - 1.27 * m)
    const ix = cut / 2,
      iy = Math.sqrt(max(0, r * r - ix * ix))
    if (!iy) return planet(0, 0, r)
    const arc = xy(r, r)
    const d =
      'M' + xy(ix, -iy) + 'A' + arc + ' 0 1 0 ' + xy(ix, iy) + 'A' + arc + ' 0 0 1 ' + xy(ix, -iy) + 'Z'
    return g(turn(-39), disc(0, 0, r + 7, 'white') + solid(d))
  }

  const arms = (l = down, r = down) => ({ l, r })
  const both = (a) => arms(a, a)
  const rest = () => ({
    ...both(down),
    lean: 0,
    tilt: -11,
    sink: 0,
    lift: 0,
    hx: 0,
    hy: 0,
    look: 0,
    gaze: 0,
    shut: 0,
    joy: 0,
    wide: 0,
    doubt: 0,
    squint: 0,
    phase: 0,
    ball: null,
    radius: 19,
    seat: 0,
    scale: 1,
    ring: 1,
    headSize: 1,
  })
  function pose(id, t) {
    const p = rest()
    const u = (a, b) => clamp((t - a) / (b - a))
    const s = (a, b) => ease(u(a, b))
    const beat = (a, b, c, d) => s(a, b) - s(c, d)
    const pulse = (a, b, c) => beat(a, b, b, c)
    const blink = (...times) => max(0, ...times.map((a) => beat(a - 0.078, a, a + 0.026, a + 0.119)))
    const arc = (a, b) => 4 * u(a, b) * (1 - u(a, b))
    const wave = (period, offset = 0) => sin(((t - offset) * 2 * PI) / period)
    const follow = (amount = 1) => {
      const [x, y] = p.ball || orbit(p.phase)
      p.look = amount * clamp(abs(x) / 85) * Math.sign(x)
      p.gaze = amount * min(1, max(-1, (y - 103) / 84))
    }
    const catchAt = (a, b, x, y, loft = 0) => {
      const v = u(a, b)
      return [mix(142, x, v ** 2.25) + loft * arc(a, b), mix(84, y, v * v) + 20 * arc(a, b)]
    }
    const toss = (a, b, x, y, height) => {
      const v = u(a, b)
      return [mix(x, 142, v) + min(126, height * 1.35) * arc(a, b), mix(y, 84, v) - height * arc(a, b)]
    }
    const hug = (v) => Object.assign(p, both(lerp(down, hold, v)))
    const offer = (v, h) => Object.assign(p, both(lerp(lerp(down, hold, v), palm, h)))
    switch (id) {
      case 'splash': {
        p.phase = s(0.19, 1.72)
        p.ring = 0.52 + 0.48 * s(0.12, 1.14)
        const [x, y] = orbit(p.phase)
        const travel = s(0, 0.52)
        p.ball = [x * p.ring * travel, 156 + (y - 156) * p.ring * travel]
        p.radius = 19 * (0.37 + 0.63 * s(0, 0.25)) + 6 * pulse(0.17, 0.31, 0.52)
        p.thread = traceRing(p.phase)
        p.scale = s(0.93, 1.76) + 0.043 * pulse(1.47, 1.76, 1.94)
        p.sink = 10 * pulse(1.64, 1.88, 2.1) + 8 * pulse(2.42, 2.59, 2.83)
        p.tilt += 13 * beat(1.27, 1.85, 2.14, 2.53)
        p.shut = 1 - s(1.59, 1.8) + blink(2.55)
        p.joy = beat(2.62, 2.76, 3.05, 3.28)
        follow(beat(1.3, 1.7, 2.09, 2.32))
        break
      }
      case 'idle': {
        p.sink = 2.6 * wave(2.8)
        // A little game of catch. Hold still for a beat on either side.
        const palm = beat(1.38, 2.18, 3.13, 3.85)
        const contact = pulse(2.31, 2.38, 2.47) + 0.56 * pulse(2.76, 2.82, 2.9)
        const bounce = arc(2.38, 2.82)
        const fall = u(1.55, 2.38) ** 2
        const rise = 1 - (1 - u(2.82, 3.64)) ** 2
        const dx = beat(1.43, 2.13, 3.09, 3.73)
        const y = 84 + 117 * (fall - rise) - 28 * bounce - 12 * arc(3.43, 3.97)
        p.ball = [142 + 18 * dx, y]
        p.r = lerp(down, open, palm - 0.058 * contact)
        if (contact) {
          p.object = g(tr(...p.ball) + sc(1 + 0.14 * contact, 1 - 0.15 * contact), planet(0, 0, 19))
        }
        p.tilt -= 6 * dx
        follow(0.85 * beat(1.29, 1.63, 3.76, 4.14))
        p.shut = blink(0.83, 3.96, 4.28)
        break
      }
      case 'listen': {
        const a = beat(0.08, 0.51, 2.66, 3.11)
        const nod = pulse(1.27, 1.45, 1.69) + 0.68 * pulse(1.72, 1.89, 2.19)
        p.tilt += 28 * a - 4 * nod
        p.lean = 13 * a
        p.hx = 7 * a
        p.hy = 8 * nod - 3 * a
        p.sink = 5 * nod
        p.wide = 0.14 * a
        p.shut = blink(0.27, 1.46)
        p.gaze = nod * 0.4
        const m = beat(0.04, 0.44, 2.52, 2.99)
        p.ball = lerp([142, 84], [161, 68], a)
        if (m) p.object = g(tr(...p.ball), sound(m, t))
        p.r = lerp(lerp(down, open, beat(0.02, 0.4, 2.72, 3.11)), up, beat(0.36, 0.73, 2.46, 2.83))
        break
      }
      case 'think': {
        const a = beat(0.14, 0.79, 3.69, 4.33)
        const b = beat(0.29, 0.91, 3.49, 4.16)
        p.l = lerp(down, fold, a)
        p.r = lerp(down, fold, b)
        const drift = beat(0.07, 0.86, 3.4, 4.27)
        const m = beat(0.48, 0.97, 2.89, 3.51)
        p.ball = [142 - 46 * drift - 122 * beat(1.95, 2.59, 2.94, 3.57), 84 - 108 * drift]
        if (m) p.object = g(tr(...p.ball), thoughts(m, t))
        p.tilt += 19 * a - 14 * beat(2.05, 2.51, 3.68, 4.15)
        p.look = 0.95 * a - 1.65 * beat(1.92, 2.26, 3.37, 3.89)
        p.gaze = -0.97 * a
        p.hy = -6 * a
        p.shut = blink(0.45, 2, 3.64)
        p.sink = 3.3 * wave(2.2) * a
        break
      }
      case 'search': {
        const a = beat(0.04, 0.72, 3.35, 3.94)
        const m = beat(0.27, 0.83, 3.16, 3.71)
        const page = s(1.47, 1.98)
        const focus = beat(2.42, 2.77, 3.12, 3.37)
        const scan =
          -1 +
          2 * s(0.76, 1.43) -
          2 * s(1.49, 1.84) +
          1.62 * s(1.91, 2.33) -
          0.48 * s(2.37, 2.56) +
          0.6 * s(2.6, 2.84)
        const angle = 4 * sin(page * PI) - 3 * focus
        const x = 142 * (1 - a) + 164 * a * (1 - a)
        const y = mix(84, 230, a) - 10 * focus
        p.ball = [x, y]
        p.look = scan * a * 0.87
        p.gaze = 0.94 * a
        p.tilt += a * (9 + scan * 5) + 6 * focus
        p.lean = a * scan * 6
        p.hy = 6 * focus
        p.headSize += 0.046 * focus
        p.squint = focus * 0.28
        p.shut = blink(0.33, 1.67, 3.43)
        p.l = lerp(down, hold, a)
        p.r = lerp(down, hold, a)
        if (m) p.object = g(tr(x, y) + turn(angle), journal(m, page, focus))
        break
      }
      case 'run': {
        const a = beat(0.08, 0.81, 4.0, 4.72)
        const m = beat(0.21, 0.76, 4.04, 4.62)
        const tip = beat(1, 1.59, 1.74, 2.27)
        const swirl = beat(1.82, 2.38, 2.81, 3.24)
        const lift = beat(2.87, 3.21, 3.78, 4.08)
        const angle = 14 * tip - 13 * swirl + 3.5 * sin(10 * t) * swirl
        const x = 142 + 17 * a + 3 * tip - 4 * swirl
        const y = mix(84, 184, a) - 26 * lift + 5 * swirl * sin(10 * t)
        p.ball = [x, y]
        p.r = reachTo(x - 6, y + 70, a)
        p.l = lerp(down, hold, 0.88 * a)
        p.look = 0.99 * a
        p.gaze = a * (0.78 - 0.41 * lift) - 1.4 * beat(2.06, 2.39, 2.61, 2.93)
        p.tilt += a * 15 + tip * 10 - swirl * 7 + lift * 9
        p.lean = 6 * tip - 8 * lift
        p.shut = blink(0.44, 1.95, 3.98)
        p.squint = 0.39 * lift
        if (m) p.object = g(tr(x, y) + turn(angle), experiment(m, angle, t))
        break
      }
      case 'write': {
        const a = beat(0.1, 0.71, 3.32, 3.94)
        const think = beat(1.61, 1.92, 2.18, 2.46)
        const progress = 3 * (s(0.72, 1.6) + s(2.47, 3.29))
        const [px, py] = inkPoint(progress)
        const morph = beat(0.18, 0.56, 3.43, 3.85)
        const grip = beat(0.59, 0.7, 3.32, 3.43)
        const angle = (32 - 3.65 * progress - 11 * think + 3 * sin(progress * PI)) * morph
        const rad = (angle * PI) / 180
        p.lean = a * (6 + 2.3 * progress) - 8 * think
        p.sink = 7 * a - 11 * think
        const gx = px + tipLength * sin(rad) - p.lean
        const gy = py - tipLength * cos(rad) - p.sink - 35 * think
        const writeArm = [
          62,
          148,
          91,
          178,
          gx - 28,
          gy - 26,
          gx - 9,
          gy - 26,
          gx + 13,
          gy - 17,
          gx + 13,
          gy + 1,
          gx + 13,
          gy + 24,
          gx - 10,
          gy + 32,
          gx - 32,
          gy + 24,
          gx - 61,
          gy + 15,
          78,
          233,
          53,
          216,
        ]
        p.r = lerp(down, writeArm, a)
        p.l = lerp(down, hold, 0.94 * a)
        p.look = (0.6 + 0.057 * progress) * a - 1.26 * think
        p.gaze = 0.97 * a - 1.82 * think
        p.tilt += 20 * a - 24 * think + sin(progress * PI) * 2
        p.shut = blink(0.31, 1.74, 2.33, 3.72)
        const x = mix(142, gx, a) + 128 * a * (1 - a)
        const y = mix(84, gy, a)
        p.ball = [x, y]
        if (morph) p.pen = { x, y, angle, morph, grip }
        const ink = inkTrail(strokes.length * s(3.35, 3.86), progress)
        if (ink) p.ink = g(tr(-p.lean, -p.sink), ink)
        break
      }
      case 'surprise': {
        const jolt = beat(0.74, 0.87, 1.19, 1.5)
        const lean = beat(1.23, 1.65, 2.43, 2.87)
        const m = beat(0.02, 0.52, 2.4, 2.94)
        const spike = beat(0.68, 0.81, 2.24, 2.52)
        const x = 142 + 23 * m,
          y = 84 - 16 * m
        p.ball = [x + 8 * spike, y - 60 * spike]
        if (m) p.object = g(tr(x, y), outlier(m, spike))
        p.lean = -18 * jolt + 13 * lean
        p.tilt += -10 * jolt + 26 * lean
        p.hy = -15 * jolt + 5 * lean
        p.wide = 0.37 * jolt
        p.shut = blink(0.65, 1.24, 2.51)
        p.squint = 0.56 * lean
        p.headSize += 0.085 * lean
        Object.assign(p, both(lerp(down, open, 0.8 * jolt)))
        follow(beat(0.04, 0.31, 2.41, 2.83))
        break
      }
      case 'doubt': {
        const a = beat(0.12, 0.92, 2.68, 3.45)
        const m = beat(0.16, 0.69, 2.9, 3.45)
        const study = beat(0.96, 1.21, 1.73, 2.04)
        const glance = beat(1.77, 1.98, 2.44, 2.6)
        const close = beat(0.74, 0.97, 2.65, 2.86)
        p.tilt += 17 * a - 13 * glance
        p.lean = -13 * a
        p.doubt = close
        p.shut = blink(0.34, 2.84)
        p.look = beat(0.01, 0.27, 0.54, 0.79) * 0.85
        p.hy = -3 * a
        const x = mix(142, 23, a) + 55 * a * (1 - a)
        const y = 84 + 11 * a - 5 * glance
        const angle = -32 * a - 12 * study
        const rad = (angle * PI) / 180
        const gx = x - 136 * sin(rad),
          gy = y + 136 * cos(rad)
        p.r = reachTo(gx, gy, m)
        p.l = lerp(down, fold, 0.91 * a)
        p.ball = [x, y]
        if (m) p.object = lens(x, y, m, angle, beat(0.52, 0.72, 2.84, 3.09))
        p.enlarge = close * (0.72 + 0.35 * study)
        break
      }
      case 'fail': {
        // One last circuit, a stall, free fall and a soft catch. Retry begins at this exact pose.
        const recoil = beat(0.89, 1.04, 1.26, 1.55)
        const slump = s(1.81, 2.54)
        const hands = s(1.08, 1.69)
        const hit = pulse(1.74, 1.88, 2.13)
        p.phase = s(0.02, 1.05)
        if (t >= 1.15) p.ball = catchAt(1.15, 1.76, 0, 234, 35)
        p.radius += 11 * hands
        const split = s(1.76, 2.29)
        if (split) p.object = g(tr(...p.ball), fracture(p.radius, split))
        hug(hands * (1 - 0.13 * split))
        p.sink = 22 * slump + 13 * hit - 7 * recoil
        p.tilt += 17 * recoil - 11 * slump
        p.hy = 6 * slump
        p.squint = 0.27 * slump
        p.shut = blink(0.84, 1.8) + beat(2.36, 2.6, 2.89, 3.17)
        follow(s(0.06, 0.34))
        break
      }
      case 'retry': {
        const ready = s(0.19, 0.74)
        const wind = pulse(0.79, 1.14, 1.48)
        const release = s(1.16, 1.55)
        const flick = beat(1.54, 1.8, 1.92, 2.24)
        const tossEnd = 2.18
        p.sink = 22 * (1 - ready) + 17 * wind - 9 * flick + 5 * pulse(1.71, 1.91, 2.14)
        p.hy = 6 * (1 - ready)
        p.tilt = -22 + 25 * ready - 14 * s(1.48, 2.35)
        p.squint = 0.27 * (1 - ready) + 0.38 * beat(0.26, 0.64, 1.14, 1.48)
        p.shut = blink(0.32, 0.88, 2.92)
        p.joy = beat(2.99, 3.08, 3.26, 3.53)
        p.l = lerp(hold, down, release)
        const pass = s(1.15, 1.56)
        p.r = lerp(lerp(hold, open, pass), up, flick)
        p.r = lerp(p.r, down, s(2.15, 2.51))
        if (t < 1.56) {
          const v = u(1.16, 1.56) ** 1.5
          p.ball = [157 * v, 234 + 10 * sin(PI * v) - 38 * v * v]
        } else if (t < tossEnd) {
          const v = u(1.56, tossEnd)
          p.ball = [mix(157, 142, v) + 52 * arc(1.56, tossEnd), mix(196, 84, v) - 103 * arc(1.56, tossEnd)]
        }
        const split = 1 - s(0.47, 0.91)
        p.radius += 11 * (1 - release)
        if (split) {
          p.object = g(tr(...p.ball), fracture(p.radius, split))
          p.r = p.l = lerp(hold, down, 0.13 * split)
        }
        p.phase = s(tossEnd, 3.12)
        follow(1 - beat(0.74, 0.96, 1.11, 1.34) - s(2.72, 2.95))
        break
      }
      case 'find':
      case 'wait': {
        const find = id === 'find'
        const end = find ? 4.8 : 4
        const a = beat(0.03, 0.82, end - 1.09, end - 0.5)
        const h = beat(find ? 1.74 : 0.67, find ? 2.23 : 1.04, end - 1.18, end - 0.79)
        const look = beat(0.06, 0.35, find ? 1.52 : 0.79, find ? 1.77 : 0.99)
        const inspect = find ? beat(0.78, 1.15, 1.47, 1.94) : 0
        const lift = find ? pulse(1.87, 2.15, 2.53) : 0
        offer(a, h)
        const nod = find ? pulse(2.72, 2.91, 3.16) : pulse(1.75, 2.04, 2.27)
        p.tilt += a * (find ? 17 : 24) - 10 * inspect - 5 * nod
        p.shut = find ? blink(0.39, 1.59, 3.68) : blink(0.38, 2.12, 3.24)
        p.joy = find ? beat(2.87, 3.04, 3.42, 3.67) : 0
        p.sink = 6 * nod + 8 * inspect - 7 * lift
        p.hy = 6 * inspect
        p.headSize += 0.06 * inspect
        p.gaze = look
        p.look = 0.78 * pulse(0.14, 0.41, 0.82)
        p.radius += 4 * a + (find ? 14 : 8) * h
        if (!find) p.sink += 2.6 * wave(2.4) * h
        p.ball =
          t < 0.86
            ? catchAt(0.15, 0.86, 0, 234, 24)
            : t < end - 0.82
              ? [0, 234 - 29 * h]
              : toss(end - 0.82, end - 0.23, 0, 234 - 29 * h, 73)
        const m = beat(find ? 0.87 : 0.5, find ? 1.52 : 1.04, end - 1.17, end - 0.8)
        if (m) {
          const light = beat(1.38, 1.66, 1.83, 2.14) + beat(2.88, 3.08, 3.22, 3.47)
          p.object = g(
            tr(p.ball[0], p.ball[1] + 13 * m) + turn(find ? 0 : -6 * m + 7 * nod),
            find ? bulb(m, p.radius, light) : request(m, p.radius),
          )
        }
        break
      }
      case 'success': {
        const fly = arc(0.56, 1.35)
        const happy = beat(0.47, 0.67, 1.59, 1.94)
        p.lift = 63 * fly
        p.sink = 22 * pulse(0.03, 0.37, 0.56) + 19 * pulse(1.35, 1.51, 1.77) - 4 * pulse(1.77, 1.9, 2.13)
        p.tilt += 18 * fly
        const check = beat(0.32, 0.85, 1.32, 1.96)
        const short = beat(0.32, 0.57, 1.63, 1.95)
        const long = beat(0.53, 0.86, 1.37, 1.7)
        p.ball = [142 + 14 * check, 84 - 16 * check]
        if (check) {
          const d = 'M' + xy(-23 * short, -20 * short) + 'L0 0L' + xy(45 * long, -53 * long)
          p.object = g(tr(...p.ball), stroke(d, 38 - 22 * check))
        }
        p.shut = blink(0.36, 1.98)
        p.joy = happy
        const spread = beat(0.32, 0.56, 1.37, 1.68)
        Object.assign(p, both(lerp(lerp(down, open, spread), up, beat(0.49, 0.76, 1.15, 1.42))))
        break
      }
      case 'sleep':
      case 'wake': {
        const sleep = id === 'sleep'
        const z = sleep ? s(0.81, 1.87) : 1 - s(0.47, 1.18)
        const phase = sleep ? t - 5.6 : t
        const breath = wave(2.8, t - phase) * z
        const catchBall = sleep ? s(0.17, 0.95) : 1 - s(3.63, 4.38)
        const show = sleep ? 0 : beat(1.63, 2.05, 3.38, 3.84)
        const surprised = sleep ? 0 : beat(0.15, 0.34, 0.69, 1)
        p.seat = z
        p.sink = 40 * z + 4 * breath
        p.hy = 6 * z - 13 * surprised
        p.tilt -= 10 * z + 1.8 * breath - 26 * surprised - 15 * show
        p.wide = 0.34 * surprised
        p.joy = sleep ? 0 : beat(2.19, 2.46, 2.92, 3.31)
        p.shut = sleep ? blink(0.51) + s(0.97, 1.5) : 1 - s(0.1, 0.27) + blink(0.48, 0.73, 1.69, 3.52)
        p.gaze = sleep ? catchBall * (1 - z) : beat(1.32, 1.5, 1.64, 1.83)
        offer(catchBall, show)
        p.radius += 4 * catchBall + 11 * show
        p.ball = sleep
          ? catchAt(0.19, 0.89, 0, 234, 26)
          : t < 3.79
            ? [0, 234 - 29 * show]
            : toss(3.79, 4.44, 0, 234 - 29 * show, 72)
        if (!sleep) {
          // Free one hand to greet the viewer before offering what he kept overnight.
          const reach = beat(0.56, 0.78, 1.5, 1.72)
          const salute = beat(0.8, 1, 1.27, 1.47)
          const sway = wave(0.39, 0.8)
          const waveHand = up.map((v, i) => (i < 8 || i > 17 ? v : v + (i % 2 ? 7 * sway : 15 * sway)))
          p.r = lerp(lerp(p.r, open, reach), waveHand, salute)
          p.ball[0] -= 25 * reach
          p.tilt -= 7 * salute
          p.look = -0.47 * beat(1.38, 1.48, 1.6, 1.79)
        }
        const night = sleep ? s(0.75, 1.61) : 1 - s(0.15, 0.91)
        if (night) {
          p.radius += 11 * night
          p.object = g(
            tr(p.ball[0] + 3 * night, p.ball[1] - 2 * night) + turn(breath * 6),
            moon(p.radius, night),
          )
        }
        if (!sleep && show) {
          p.object = g(
            tr(p.ball[0], p.ball[1] + 13 * show),
            bulb(show, p.radius, beat(2.02, 2.25, 2.47, 2.79)),
          )
        }
        break
      }
    }
    return p
  }
  function eye(side, p) {
    const closed = clamp(p.shut),
      joy = clamp(p.joy)
    const zoom = side > 0 ? p.enlarge || 0 : 0
    const width = 20 + 2 * p.wide + 13 * zoom
    const height = (31 + zoom * 15) * (1 + p.wide) * (1 - p.squint) * (1 - (side < 0 ? 0.69 : 0) * p.doubt)
    const a = clamp(closed + joy)
    const w = mix(width, 24, a)
    const h = mix(height, 7.8, a)
    const x = 30 * side + p.look * 17
    const y = 10 + p.gaze * 11 - side * p.doubt * 4 + joy * 4
    const bend = joy * 10 - closed * 3
    const tx = tr(x, y) + turn(15 * side * p.doubt)
    if (h >= w || abs(bend) < 0.01)
      return g(
        tx,
        '<rect x="' +
          n(-w / 2) +
          '" y="' +
          n(-h / 2) +
          '" width="' +
          n(w) +
          '" height="' +
          n(h) +
          '" rx="' +
          n(w / 2) +
          '" fill="white"/>',
      )
    const sw = min(h, w),
      dx = (w - sw) / 2,
      dy = 0
    return g(tx, line('M' + xy(-dx, -dy) + ' Q' + xy(0, -2 * bend) + ' ' + xy(dx, dy), sw))
  }
  function arm(side, coords) {
    const [a, b, c, d, e, f, h, i, j, k, l, m, o, q, r, s, x, y, u, v, w, z] = coords
    const end = side < 0 ? 227 : 216
    const seam = clamp((290 - m) / 16) * clamp((142 - e) / 13)
    const tail =
      'C' +
      xy(o, q) +
      ' ' +
      xy(r, s) +
      ' ' +
      xy(x, y) +
      'C' +
      xy(u, v) +
      ' ' +
      xy(w, z) +
      ' ' +
      xy(coords[22], mix(end, coords[23], seam))
    const fore = xy(e, f) + 'C' + xy(h, i) + ' ' + xy(j, k) + ' ' + xy(l, m) + tail
    const form = 'M0 148C' + xy(a, b) + ' ' + xy(c, d) + ' ' + fore + 'Z'
    return g(sc(side, 1), path(form) + (seam > 0.001 ? line(form.slice(0, -1), 8.5 * seam) : ''))
  }
  function reading(q) {
    const p = { ...rest(), ...q.face, ...both(hold) }
    const grip = q.raise
    // As the volume is raised, draw elbows in and bring both mittens with it.
    p.l = p.r = hold.map((a,i)=>i%2 && i>2 && i<21 ? a-grip*(i<5?.45:.88) : a)
    p.object = g(tr(q.x,230-grip)+turn(q.angle), journal(1,q.page,0))
    return p
  }
  function torso(p) {
    // Feet are anchored to the floor as the shoulders shift. Fold boots forward for sitting.
    const floor = 340 - p.sink
    const foot = (side) => {
      const x = -side * p.lean,
        z = p.seat
      // Tip one toe higher than the other in flight. Both soles are level on landing.
      const kick = p.kick || 0
      const leading = side * kick > 0
      const spread = abs(kick) * (leading ? 12 : 8)
      const toe = floor - abs(kick) * (leading ? 27 : 8)
      const heel = floor - abs(kick) * (leading ? 11 : 22)
      const inseam = floor - 45 + 23 * z - abs(kick) * 13
      const leg =
        'M0 148Q53 162 ' +
        xy(53, side < 0 ? 227 : 216) +
        'L' +
        xy(74 + x * 0.07, 271 - 0.28 * p.sink) +
        'Q' +
        xy(80 + x + spread, 284 - 0.43 * p.sink) +
        ' ' +
        xy(80 + x + spread, toe - 30 + 12 * z) +
        'Q' +
        xy(80 + x + spread, toe - 17) +
        ' ' +
        xy(93 + x + spread, toe - 15) +
        'L' +
        xy(98 + x + spread, toe) +
        'L' +
        xy(17 + x + spread - 18 * z, heel) +
        'L' +
        xy(13 + x + spread * 0.65 - 14 * z, heel - 30 + 20 * z) +
        'Q' +
        xy(12 + x - 13 * z, inseam) +
        ' ' +
        xy(x - 1, inseam) +
        'L-1 148Z'
      return g(sc(side, 1), path(leg))
    }
    return foot(-1) + foot(1)
  }
  function frame(id, t) {
    const p = id === "study" ? reading(t) : pose(id, t)
    const head = g(
      tr(-6 + p.hx, 95 + p.hy - max(0, p.tilt + 11) * 0.38 - (p.headSize - 1) * 60) +
        turn(p.tilt) +
        sc(p.headSize),
      path(shell, 'black', 9.4) + eye(-1, p) + eye(1, p),
    )
    const [x, y, hidden] = orbit(p.phase)
    const dot = p.object || (p.pen ? fountainPen(p.pen) : planet(...(p.ball || [x, y]), p.radius))
    const back = hidden && (!p.ball || id === 'splash')
    const collar = g(tr(0, 156) + sc(p.ring) + tr(0, -156), p.thread ?? ring)
    const centre = (k) => tr(0, 168) + sc(k) + tr(0, -168)
    const body = torso(p) + arm(-1, p.l) + arm(1, p.r) + clear
    const boot = (side) =>
      g(
        sc(side, 1) + tr(60 + 14 * p.seat, 340 - p.sink) + sc(p.seat, p.seat ** 2),
        path('M-42 0L-42 -23C-42 -83 42 -87 42 -27L42 0Z', 'black', 8),
      )
    const boots = p.seat > 0.001 ? boot(-1) + boot(1) : ''
    const figure =
      g(centre(p.scale), body + boots) +
      (back ? dot : '') +
      g(centre(p.scale), head) +
      collar +
      (back ? '' : dot) +
      (p.ink || '')
    return g(tr(p.lean, p.sink - p.lift), figure)
  }
  const viewBox = '-250 -72 500 462'
  const svg = (id, t, width = 1000, height = 924) =>
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    width +
    '" height="' +
    height +
    '" viewBox="' +
    viewBox +
    '"><rect x="-500" y="-500" width="1000" height="1500" fill="white"/>' +
    frame(id, t) +
    '</svg>'
  return { clips, frame, viewBox, svg }
}

// The same pure SVG frame function drives the review page and all film exports.
function galah(master, letters) {
  const clips = [
    ['launch', 'Lichtung', 5.6, 1.68],
    ['ready', 'Ready', 4.2, 1.99],
    ['listen', 'Listening', 3.4, 1.47],
    ['open', 'Opening study', 4, 2.06],
    ['import', 'Importing series', 4, 1.64],
    ['align', 'Registration', 4, 1.36],
    ['fusion', 'PET/CT fusion', 4.6, 2.74],
    ['segment', 'Segmentation', 4.8, 2.98],
    ['measure', 'Measuring', 4.2, 2.63],
    ['compare', 'Comparing scans', 4.4, 2.06],
    ['inspect', 'Inspecting a region', 4, 2.55],
    ['dictate', 'Dictation', 3.6, 1.32],
    ['report', 'Writing report', 4.8, 2.74],
    ['export', 'Exporting', 4, 1.6],
  ].map(([id, label, duration, poster]) => ({ id, label, duration, poster }))
  const { min, max, sin, cos, abs, PI, round } = Math
  const rad = PI / 180
  const n = (x) => round(x * 100) / 100
  const pt = (x, y) => n(x) + ' ' + n(y)
  const clamp = (x) => max(0, min(1, x))
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
  const mix = (a, b, t) => a + (b - a) * t
  const shift = (x, y) => 'translate(' + pt(x, y) + ') '
  const scale = (x, y = x) => 'scale(' + x.toFixed(5) + ' ' + y.toFixed(5) + ') '
  const rotate = (a, x = 0, y = 0) => 'rotate(' + n(a) + ' ' + pt(x, y) + ') '
  const g = (tx, s) => '<g transform="' + tx + '">' + s + '</g>'
  const path = (d, c = 'black', w = 0, k = 'white') =>
    '<path d="' +
    d +
    '" fill="' +
    c +
    '"' +
    (w > 0
      ? ' stroke="' + k + '" stroke-width="' + n(w) + '" stroke-linecap="round" stroke-linejoin="round"'
      : '') +
    '/>'
  const line = (d, w = 12, c = 'black') => path(d, 'none', w, c)
  const white = (d, w = 12) => line(d, w, 'white')
  const dot = (x, y, r, c = 'black') =>
    r > 0 ? '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" fill="' + c + '"/>' : ''
  const oval = (x, y, w, h, c = 'black') =>
    '<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="' + n(w) + '" ry="' + n(h) + '" fill="' + c + '"/>'
  const roundel = (x, y, r, w = 12, c = 'black', bg = 'none') =>
    '<circle cx="' +
    n(x) +
    '" cy="' +
    n(y) +
    '" r="' +
    n(r) +
    '" fill="' +
    bg +
    '" stroke="' +
    c +
    '" stroke-width="' +
    n(w) +
    '"/>'
  const repeat = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('')
  const rotatePoint = (x, y, cx, cy, angle) => {
    const a = angle * rad
    return [cx + (x - cx) * cos(a) - (y - cy) * sin(a), cy + (x - cx) * sin(a) + (y - cy) * cos(a)]
  }
  const commands = master
    .split(' Z M ')[0]
    .trim()
    .match(/[MCL][^MCL]*/g)
    .map((d) => ({
      verb: d[0],
      xy: d.slice(1).trim().split(/\s+/).map(Number),
    }))
  if (commands.length !== 35) throw Error('Unexpected Galah logo outline')
  // Motion attenuates into the breast. The beak and eye share a rigid head transform.
  function headPoint(p, x, y) {
    const [a, b] = rotatePoint(x, y, 762, 454, p.angle)
    return [a + p.dx, b + p.dy]
  }
  function control(p, i, j, x, y) {
    const head = i >= 5 && i <= 14
    if (head) {
      if (i >= 9 && i <= 11) {
        const lift = i === 11 ? [0.95, 0.65, 0.24][j] : 1
        ;[x, y] = rotatePoint(x, y, 798, 270, -p.crest * lift)
      }
      if (i === 12 || i === 13) [x, y] = rotatePoint(x, y, 825, 300, -p.crest * 0.6)
      const point = headPoint(p, x, y)
      if (i === 6 || i === 7) point[1] += p.chirp * (i === 6 ? [0.32, 0.67, 1][j] : [0.78, 0.22, 0][j])
      return point
    }
    const a = headPoint(p, x, y)
    let influence = 0
    if (i === 3) influence = [0.06, 0.12, 0.19][j]
    if (i === 4) influence = [0.31, 0.84, 1][j]
    if (i === 15) influence = [0.94, 0.76, 0.63][j]
    if (i === 16) influence = [0.44, 0.15, 0.035][j]
    if (i < 4 || i >= 32) {
      // The leading wing opens from the end of the original diagonal cut.
      const strength = i >= 32 ? 1 : i < 2 ? 1 : i === 2 ? [0.96, 0.79, 0.53][j] : [0.39, 0.22, 0.13][j]
      ;[x, y] = rotatePoint(x, y, 763, 573.5, p.wing * strength)
    } else if (i >= 28 && i <= 31) {
      const strength = i === 28 ? [0.24, 0.78, 1][j] : i === 31 ? [0.45, 0.16, 0][j] : 1
      ;[x, y] = rotatePoint(x, y, 763, 573.5, p.tail * strength)
    }
    if (i === 16 || i === 17) x += p.breath * (i === 16 ? [0.6, 1, 0.92] : [0.75, 0.41, 0.17])[j]
    return [mix(x, a[0], influence), mix(y, a[1], influence)]
  }
  // Galah turns away from us. At the midpoint the nape occludes the bill and eye.
  // Only the contour between the top of the wing and the breast changes.
  function glance(p) {
    const u=p.yaw, depth=smooth(1-Math.abs(2*u-1))
    const points=(i)=>commands[i].xy.reduce((a,x,j,xy)=>{
      if(!(j%2))a.push(control(p,i,j/2,x,xy[j+1]))
      return a
    },[])
    const shoulder=points(3)[2], chest=points(16)[2]
    const mirror=([x,y])=>[1600-x,y]
    const up=[4,5,6,7,8].map(points)
    const feathers=[9,10,11,12,13,14].map(points)
    // Divide the rear curve at equal parameter intervals to keep matching anchors.
    const [a,b,c,d]=[feathers[5][0],...points(15)]
    const at=v=>a.map((x,j)=>x*(1-v)**3+3*b[j]*v*(1-v)**2+3*c[j]*v*v*(1-v)+d[j]*v**3)
    const handle=(v,sign)=>at(v).map((x,j)=>x+sign*((b[j]-a[j])*(1-v)**2+2*(c[j]-b[j])*v*(1-v)+(d[j]-c[j])*v**2)/4)
    const back=Array.from({length:4},(_,j)=>[handle(j/4,1),handle((j+1)/4,-1),at((j+1)/4)])
    const toLeft=[...up,...feathers,...back,points(16)]
    const ends=[shoulder,...toLeft.map(seg=>seg.at(-1))]
    const toRight=toLeft.map((seg,i)=>[...seg.slice(0,-1).reverse(),ends[i]].map(mirror)).reverse()
    const [bx,by]=toRight[0][2]
    const [nx,ny]=toRight[14][2]
    toRight[0]=[[650,480],[bx-19,by+37],[bx,by]]
    toRight[15]=[[nx+8,ny+20],[953+p.breath,595],chest]
    const nape=[
      [[639,493],[662,468],[665,442]],
      [[666,426],[653,414],[652,398]],
      [[651,392],[651,387],[651,382]],
      [[651,365],[657,346],[667,329]],
      [[686,298],[718,277],[762,273]],
      [[775,259],[781,246],[782,238]], [[799,268]],
      [[803,264],[810,257],[817,250]], [[819,261]], [[821,271]], [[834,274]],
      [[874,282],[901,312],[912,337]],
      [[921,354],[924,371],[923,390]],
      [[923,395],[922,399],[921,404]],
      [[917,422],[912,433],[914,448]],
      [[920,488],[961,584],chest]
    ]
    const cubics=segments=>segments.map((seg,i)=>{
      if(seg.length===3)return seg
      const start=segments[i-1].at(-1)
      return [1/3,2/3,1].map(f=>start.map((v,j)=>mix(v,seg[0][j],f)))
    })
    const profile=cubics(u<.5?toLeft:toRight)
    const rear=cubics(nape)
    const blend=(a,b)=>a.map((v,j)=>mix(v,b[j],depth))
    let outline='M'+pt(...points(0)[0])
    for(let i=1;i<commands.length;i++){
      if(i===4){
        profile.forEach((s,k)=>{
          outline+=s.length===3?'C':'L'
          s.forEach((v,j)=>{outline+=pt(...blend(v,rear[k][j]))+' '})
        })
        i=16
      }else outline+=commands[i].verb+points(i).map(xy=>pt(...xy)).join(' ')
    }
    // Use the contour just above the beak as the occluding edge. Only the
    // horizontal projection of the eye narrows as it goes around that edge.
    const facingLeft = u < .5
    const base = headPoint(p,730.5+p.lookX,341+p.lookY)
    const [ex,ey] = facingLeft ? base : mirror(base)
    const k = facingLeft ? 3 : 11
    const [rim] = blend(profile[k][2],rear[k][2])
    const bearing = 2*Math.min(u,1-u)
    const exposure = 1-smooth((bearing-.29)/.53)
    const x = mix(ex,rim+(facingLeft?1:-1)*10,smooth(bearing/.82))
    const y = mix(ey,354,depth)
    const r = 14.25+p.wide
    const visibleEye=exposure<.23?'':oval(x,y,r*exposure,r*(1-.88*p.close),'white')
    return path(outline+'Z')+visibleEye
  }
  function bird(p) {
    if(p.yaw>0) return glance(p)
    let d = ''
    commands.forEach(({ verb, xy }, i) => {
      d += verb
      for (let k = 0; k < xy.length; k += 2) d += pt(...control(p, i, k / 2, xy[k], xy[k + 1])) + ' '
    })
    d += 'Z'
    const [x, y] = headPoint(p, 730.5 + p.lookX, 341 + p.lookY)
    const close = clamp(p.close),
      r = 14.25 + p.wide
    const eye =
      close < 0.76
        ? oval(0, 0, r, r * (1 - close * 0.93), 'white')
        : white('M-16 0q16 ' + n(((14 * (close - 0.76)) / 0.24) * p.mood) + ' 32 0', 7)
    return path(d) + g(shift(x, y) + rotate(p.angle), eye)
  }
  // Partial drawing uses the same point samples for the tip and for the laid ink.
  function trace(points, f) {
    const pos = clamp(f) * (points.length - 1)
    const i = Math.min(Math.floor(pos), points.length - 2)
    const tip = points[i].map((x, j) => mix(x, points[i + 1][j], pos - i))
    return {
      tip,
      d:
        'M' +
        points
          .slice(0, i + 1)
          .concat([tip])
          .map((q) => pt(...q))
          .join('L'),
    }
  }
  // Geometry shared by the launch, the sectional views and the traced feather.
  const body = master.split(' Z M ')[0] + ' Z'
  const original = path(body) + dot(730.5, 341, 14.25, 'white')
  const opacity = (f, content) =>
    f <= 0.00001
      ? ''
      : f >= 0.99999
        ? content
        : '<g opacity="' + clamp(f).toFixed(4) + '">' + content + '</g>'
  const center = (content, k = 1, angle = 0, dx = 0, dy = 0, ky = k) =>
    g(shift(608 + dx, 618.5 + dy) + rotate(angle) + scale(k, ky) + shift(-608, -618.5), content)
  const polar = (x, y, r, a) => [x + r * cos(a), y + r * sin(a)]
  const poly = (ps, closed = false) => 'M' + ps.map((v) => pt(...v)).join('L') + (closed ? 'Z' : '')
  const arr = (l, fn) => Array.from({ length: l }, (_, i) => fn(i))
  const ring = (x, y, r, a, b) => poly(arr(97, (i) => polar(x, y, r, mix(a, b, i / 96))))
  const cubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - 4 * (1 - x) ** 3)
  const seg = (a, b) =>
    commands
      .slice(a, b + 1)
      .map((c) => c.verb + c.xy.join(' '))
      .join('')
  const feather = seg(0, 3) + 'C640 490 698 481 763 573.5' + seg(32, 34) + 'Z'
  const shoulder = 'M602.79 527.77' + seg(4, 31) + 'C698 481 640 490 602.79 527.77Z'
  // Reparameterize by distance. The eight Lichtung rays then have equal amounts of contour to draw.
  function sample(list, count = 800) {
    const pts = [],
      length = []
    let dist = 0
    function add(x, y) {
      if (pts.length) dist += Math.hypot(x - pts.at(-1)[0], y - pts.at(-1)[1])
      pts.push([x, y])
      length.push(dist)
    }
    for (const c of list) {
      const xy = c.xy
      if (c.verb === 'C') {
        const v = pts.at(-1)
        for (let i = 1; i <= 128; i++) {
          const a = i / 128,
            b = 1 - a
          const at = (j) =>
            b ** 3 * v[j] + 3 * b * b * a * xy[j] + 3 * b * a * a * xy[j + 2] + a ** 3 * xy[j + 4]
          add(at(0), at(1))
        }
      } else add(...xy)
    }
    add(...pts[0])
    let j = 1
    return arr(count + 1, (i) => {
      const target = (i / count) * dist
      while (j < length.length - 1 && length[j] < target) j++
      const f = (target - length[j - 1]) / (length[j] - length[j - 1] || 1)
      return pts[j - 1].map((x, k) => mix(x, pts[j][k], f))
    })
  }
  const perimeter = sample(commands)
  const plume = sample(
    [...commands.slice(0, 4), { verb: 'C', xy: [640, 490, 698, 481, 763, 573.5] }, ...commands.slice(32)],
    300,
  )
  const pin = (x, y, r = 14) => dot(x, y, r + 5, 'white') + dot(x, y, r)
  const contour = (w = 5) => line(body, w) + roundel(730.5, 341, 14.25, w)
  const sweep = (points, t, w = 7) => {
    const { d, tip } = trace(points, t)
    return line(d, w) + pin(...tip, 13)
  }
  const square = (x, y, w, h) =>
    '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(max(w, 0)) + '" height="' + n(max(h, 0)) + '"/>'
  // Keep clip IDs independent between the player, contact sheet and exported SVGs.
  const clip = (id, boundary, content) =>
    '<defs><clipPath id="galah-' +
    id +
    '">' +
    boundary +
    '</clipPath></defs><g clip-path="url(#galah-' +
    id +
    ')">' +
    content +
    '</g>'
  const within = (id, content) => clip(id, path(body), content)
  // Adapted directly from src/studies/art.js, study 05. The 264-frame lockup
  // is followed by a quiet hand-off to the centered, articulated mark.
  function lichtung(time) {
    const t = time / 4.4,
      ramp = (a, b) => clamp((t - a) / (b - a)),
      ss = (a, b) => smooth(ramp(a, b))
    const out = (a, b) => 1 - (1 - ramp(a, b)) ** 3
    const appear = out(0, 0.132),
      split = ss(0.126, 0.284),
      join = cubic(ramp(0.206, 0.488))
    const fill = ss(0.436, 0.553)
    let rays = ''
    if (fill < 1)
      rays = repeat(8, (i) => {
        const reveal = out((i % 4) * 0.009, 0.12 + (i % 4) * 0.009)
        const curl = ss(0.142 + i * 0.006, 0.432 + i * 0.004)
        const theta = PI / 2 + (PI * i) / 4 - (1 - appear) * 0.66 + split * 0.92
        const ps = arr(101, (j) => {
          const v = j / 100,
            dest = perimeter[i * 100 + j]
          const radius = 87 + (i % 2 ? 44 : 62) * reveal * v + split * 65 + 111 * curl
          const src = polar(608, 618.5, radius, theta + curl * (v - 0.5) * 1.79)
          return src.map((z, k) => mix(z, dest[k], join))
        })
        return opacity(reveal, line(poly(ps), mix(21, 5.4, curl)))
      })
    const home = cubic(clamp((time - 4.64) / 0.91))
    const offset = -98 * cubic(ramp(0.523, 0.796)) * (1 - home)
    const k = 136 / 722
    const unit = mix(750 / 374 / 0.6, 1 / k, home)
    const bird =
      opacity(1 - fill, rays) +
      opacity(fill, path(body)) +
      oval(730.5, 341, 14.25, 14.25 * out(0.495, 0.553), 'white')
    const wordmark = letters
      .map((d, i) => {
        const start = 0.64 + i * 0.018
        return opacity(
          ss(start, start + 0.141) * (1 - smooth((time - 4.4 - i * 0.018) / 0.42)),
          g(shift(-6 - 9 * (1 - out(start, start + 0.16)) + 18 * home, 23), path(d)),
        )
      })
      .join('')
    return g(
      shift(608, 618.5) + scale(unit),
      g(shift(offset, 0) + scale(k) + shift(-608, -618.5), bird) + wordmark,
    )
  }
  function motion(id, t) {
    if (t >= clips.find((c) => c.id === id).duration - 0.005 || (id !== 'launch' && t <= 0.005))
      return original
    const p = {
      angle: 0,
      dx: 0,
      dy: 0,
      crest: 0,
      wing: 0,
      tail: 0,
      lookX: 0,
      lookY: 0,
      wide: 0,
      close: 0,
      mood: 1,
      breath: 0,
      chirp: 0,
    }
    const u = (a, b) => clamp((t - a) / (b - a)),
      s = (a, b) => smooth(u(a, b))
    const b = (a, c, d, e) => s(a, c) - s(d, e)
    const pulse = (a, c, d) => b(a, c, c, d)
    const blink = (...times) => max(0, ...times.map((a) => b(a - 0.075, a, a + 0.036, a + 0.13)))
    const ease = (a, c) => cubic(u(a, c))
    const loop = (a, c, d, e) => ease(a, c) - ease(d, e)
    const faint = (f, w = 5) => opacity(f, contour(w))

    switch (id) {
      case 'launch':
        return lichtung(t)
      case 'ready': {
        const stretch = b(0.52, 1.82, 2.12, 3.63)
        p.breath = 7 * stretch
        p.angle = 3.2 * stretch
        p.crest = 13 * b(0.88, 1.88, 2.15, 3.1)
        p.dy = -10 * stretch
        p.lookX = -3 * stretch
        p.close = blink(2.42)
        return bird(p)
      }
      case 'listen': {
        // A pair of incoming sounds, then one small answering tilt.
        const attention = b(0.29, 1.36, 2.39, 3.22)
        p.crest = 24 * attention
        p.angle = -6 * b(0.61, 1.64, 2.25, 3.1)
        p.lookX = -5 * attention
        p.dx = -13 * attention
        p.close = blink(2.51)
        const waves = repeat(2, (i) => {
          const v = u(0.14 + i * 0.41, 2.01 + i * 0.41)
          const strength = sin(PI * v) ** 2
          const radius = mix(363, 83, smooth(v))
          return opacity(strength, line(ring(664, 369, radius, PI - 0.43, PI + 0.43), 9))
        })
        return waves + bird(p)
      }
      case 'open': {
        // A single, slightly inclined reading line advances from the wing tip.
        const a = b(0.17, 1.02, 2.95, 3.74)
        const y = mix(1038, 193, s(0.76, 3.37))
        const rise = (x) => y - (x - 608) * 0.16
        const window = poly(
          [
            [0, rise(0)],
            [1220, rise(1220)],
            [1220, 1200],
            [0, 1200],
          ],
          true,
        )
        const ink = clip('study', path(window), original)
        const scan = poly([
          [248, rise(248)],
          [982, rise(982)],
        ])
        const edge = opacity(b(0.86, 1.35, 2.77, 3.31), white(scan, 20) + line(scan, 5.5))
        return opacity(1 - a, original) + faint(a) + ink + edge
      }
      case 'import': {
        // Keep one solid original in front of two successive sheets.
        const depth = b(0.22, 1.65, 2.05, 3.64)
        const stack = repeat(2, (i) => {
          const v = b(0.2 + i * 0.19, 1.46 + i * 0.19, 2.1 + i * 0.16, 3.36 + i * 0.16)
          const z = (2 - i) * v
          return opacity(
            v * (0.47 + 0.38 * i),
            g(shift(64 * z, -25 * z), path(body, 'white', 5.5, 'black')),
          )
        })
        return g(shift(-64 * depth, 25 * depth), stack + original)
      }
      case 'align': {
        // One drawing is stationary. The second comes into register at the eye.
        const show = b(0.19, 1.14, 2.58, 3.49)
        const offset = b(0.27, 1.23, 1.54, 2.93)
        const ghost = center(contour(5.5), 1, 4 * offset, 102 * offset, -55 * offset)
        return opacity(1 - show, original) + faint(show, 6.5) + opacity(show * 0.59, ghost)
      }
      case 'fusion': {
        // The tracer field comes into focus inside the breast.
        const a = b(0.24, 1.32, 3.21, 4.34)
        const settle = s(0.79, 2.67)
        const heat = repeat(3, (i) => {
          const z = (i + 1) / 3
          const x = 804 + 31 * (1 - settle) * z,
            y = 509 - 35 * (1 - settle) * z
          const d = poly(
            arr(80, (j) => {
              const v = (j / 80) * 2 * PI
              const radius = (31 + 27 * i) * (1 + 0.075 * sin(3 * v) + 0.08 * cos(2 * v + 0.5))
              return [x + cos(v) * radius, y + sin(v) * radius * 1.09]
            }),
            true,
          )
          return opacity(
            b(0.36 + 0.16 * i, 1.23 + 0.16 * i, 3.19 - 0.11 * i, 4.12 - 0.11 * i),
            white(d, 7 - i),
          )
        })
        return original + within('fusion', heat + opacity(a, dot(804, 509, 10, 'white')))
      }
      case 'segment': {
        // A single contour is picked up at the base, traced, and lifted out.
        const drawing = s(0.39, 2.52)
        const peel = loop(1.93, 2.96, 3.54, 4.52)
        const a = b(0.09, 0.86, 3.68, 4.59)
        const start = opacity(1 - a, original)
        const rest = path(shoulder, 'white', 5, 'black') + roundel(730.5, 341, 14.25, 5)
        const lift = shift(-70 * peel, -46 * peel) + rotate(9 * peel, 763, 574)
        const bodyTrace = opacity(0.23, line(feather, 4))
        const wing =
          opacity(0.09 + 0.91 * s(2.2, 2.74), path(feather)) +
          sweep(plume, drawing, 7) +
          opacity(peel, line('M306 938Q490 689 672 540', 3.4, 'white'))
        return start + opacity(a, rest + bodyTrace + g(lift, wing))
      }
      case 'measure': {
        // A single measured span, with its top end pinned to the lifting crest.
        const visible = b(0.26, 1.14, 3.16, 4.0)
        const proud = b(1.48, 2.25, 2.73, 3.45)
        p.crest = 19 * proud
        p.dy = -9 * proud
        p.close = blink(3.21)
        const [cx, cy] = control(p, 9, 2, 915, 257.5)
        const top = mix(979.5, cy, s(0.45, 1.65))
        const x = 1018
        const base = line('M910 979.5H1041', 5)
        const rule = line('M' + pt(x, 979.5) + 'V' + n(top), 4.5)
        const ticks = repeat(5, (i) =>
          line('M' + pt(x, mix(979.5, top, (i + 1) / 6)) + 'h' + (i === 2 ? 23 : 12), 4),
        )
        const cap = line('M' + pt(cx + 15, top) + 'H1041', 5)
        return bird(p) + opacity(visible, base + rule + opacity(s(0.55, 1.26), ticks + cap))
      }
      case 'compare': {
        // The seam slides once from the primary study to the earlier outline.
        const a = b(0.25, 1.03, 3.35, 4.16)
        const x = mix(212, 1006, s(0.49, 3.72))
        const seam = 'M' + pt(x, 224) + 'V1014'
        const handle = white(seam, 17) + line(seam, 5) + pin(x, 619, 12)
        // Once the divider clears the wing, fade only the handle.
        if (x > 960) return original + opacity(a, handle)
        const left = clip('left', square(0, 40, x, 1140), original)
        const right = clip('right', square(x, 40, 1200 - x, 1140), contour(6))
        return opacity(1 - a, original) + opacity(a, left + right + handle)
      }
      case 'inspect': {
        // Keep the focus on the cut in the wing. Its tip stays under the lens.
        const a = b(0.22, 1.02, 2.91, 3.8)
        const focus = s(0.72, 2.41)
        const x = mix(565, 744, focus),
          y = mix(813, 594, focus)
        const zoom = 1 + a * (0.57 + 0.56 * focus),
          r = 122 * a
        if (a <= 0.00001) return original
        const glass = g(shift(x, y) + scale(zoom) + shift(-x, -y), original)
        const rim = roundel(x, y, r, 19, 'white') + roundel(x, y, r, 5)
        return original + opacity(a, dot(x, y, r, 'white') + clip('lens', dot(x, y, r), glass) + rim)
      }
      case 'dictate': {
        // Two short phrases leave the beak. Keep the head still between them.
        const a = b(0.25, 1, 2.75, 3.4)
        const speech = (v) =>
          pulse(0.44 + v, 1.03 + v, 1.55 + v) + 0.73 * pulse(1.59 + v, 1.99 + v, 2.59 + v)
        p.chirp = 11 * speech(0)
        p.angle = 3.5 * a
        p.crest = 8 * speech(0)
        p.dy = -7 * a
        p.close = blink(2.84)
        const [x, y] = headPoint(p, 632, 408)
        const voice = repeat(9, (i) => {
          const h = 7 + (74 - 13 * abs(i - 4)) * (i % 2 ? 0.62 : 1) * speech(0.048 * i)
          const strength = b(0.4 + 0.045 * i, 0.79 + 0.045 * i, 2.52 + 0.045 * i, 2.96 + 0.045 * i)
          return opacity(strength, line('M' + pt(x - 72 - 25 * i, y - h) + 'v' + n(h * 2), 11))
        })
        return bird(p) + voice
      }
      case 'report': {
        // The wing tapers into a nib. Its live endpoint is also the newest point in the signature.
        const a = b(0.15, 1.18, 3.65, 4.65)
        const f = 0.46 * s(1.15, 1.99) + 0.54 * s(2.13, 3.62)
        const signature = arr(241, (i) => {
          const v = i / 240
          const start = 2 * PI * (v * 5.25)
          const h =
            12 + 98 * Math.exp(-((v - 0.14) ** 2) / 0.008) + 47 * Math.exp(-((v - 0.42) ** 2) / 0.009)
          const flourish = smooth((v - 0.63) / 0.37)
          return [
            226 + 546 * v - 31 * sin(start) * (1 - flourish),
            944 - h * (1 - cos(start)) * 0.59 - 47 * v + 23 * sin(PI * 2 * flourish),
          ]
        })
        const { d, tip } = trace(signature, f)
        const x = mix(356.25, tip[0], a),
          y = mix(979.5, tip[1], a)
        const taper = 1 - 0.985 * a
        const folded =
          'M' +
          pt(356.25 - 85.75 * taper, 979.5) +
          'C' +
          pt(312 + 40 * a, 913) +
          ' 359 851 403.31 786.24' +
          seg(2, 3) +
          'C640 490 698 481 763 573.5' +
          seg(32, 33) +
          'C' +
          pt(490 - 37 * a, 915) +
          ' ' +
          pt(465 - 83 * a, 946) +
          ' ' +
          pt(356.25 + 85.75 * taper, 979.5) +
          'Z'
        const scratch = 1.65 * sin(f * PI * 10)
        const pose =
          shift(x, y) + rotate((-14 + scratch) * a) + scale(1 - 0.12 * a) + shift(-356.25, -979.5)
        const shaft = opacity(a, white('M356 979Q464 739 683 549', 5))
        const remnant = path(shoulder) + dot(730.5, 341, 14.25, 'white')
        const linework = opacity(a * s(1.02, 1.15), line(d, 8) + dot(...tip, 5))
        return (
          opacity(1 - smooth(a * 10), original) +
          opacity(
            smooth(a * 10),
            opacity(1 - smooth(a * 1.36), remnant) + linework + g(pose, path(folded) + shaft),
          )
        )
      }
      case 'export': {
        // Fold the wing gap into the keel of a paper dart. Keep every vertex paired through the turn.
        const f = loop(0.18, 1.34, 2.64, 3.86)
        const fly = s(1.51, 2.75)
        const phase = 2 * PI * fly
        const x = 291 * sin(phase),
          y = -165 * sin(phase) + 81 * (1 - cos(phase))
        const k = 1 - 0.22 * f - 0.6 * sin(PI * fly) ** 1.17
        const turn = -7 * f + 360 * fly
        const anchors = [
          [0, 207, 550],
          [4, 610, 389],
          [10, 998, 231],
          [14, 946, 411],
          [18, 818, 818],
          [24, 743, 782],
          [27, 610, 701],
          [28, 479, 844],
          [29, 453, 671],
          [31, 853, 343],
          [34, 419, 631],
          [35, 207, 550],
        ]
        const mapped = anchors
        function vertex(v) {
          const j = mapped.findIndex(([i]) => i >= v)
          if (j === 0) return mapped[0].slice(1)
          const [i, x, y] = mapped[j - 1],
            [h, u, w] = mapped[j]
          return [mix(x, u, (v - i) / (h - i)), mix(y, w, (v - i) / (h - i))]
        }
        const rocket =
          commands
            .map(({ verb, xy }, i) => {
              const coords = []
              for (let j = 0; j < xy.length; j += 2) {
                const [a, b] = vertex(i - 1 + (j + 2) / xy.length)
                coords.push(pt(mix(xy[j], a, f), mix(xy[j + 1], b, f)))
              }
              return verb + coords.join(' ')
            })
            .join('') + 'Z'
        const fold = opacity(smooth((f - 0.52) / 0.48), white('M479 844L509 663L853 343', 10))
        const trail = arr(88, (i) => {
          const theta = 2 * PI * max(0, fly - (1 - i / 87) * 0.41)
          return [608 + 291 * sin(theta), 618.5 - 165 * sin(theta) + 81 * (1 - cos(theta))]
        })
        const flight = opacity(sin(PI * fly), line(poly(trail), 4))
        return (
          flight + center(path(rocket) + dot(730.5, 341, 14.25 * (1 - f), 'white') + fold, k, turn, x, y)
        )
      }
    }
    return original
  }
  const viewBox = '8 18.5 1200 1200'
  const frame = (id, t, scope = '') => {
    const f = motion(id, t)
    return scope ? f.replaceAll('galah-', scope + '-galah-') : f
  }
  const svg = (id, t, width = 1080, height = 1080) =>
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    width +
    '" height="' +
    height +
    '" viewBox="' +
    viewBox +
    '"><rect x="-600" y="-600" width="2400" height="2400" fill="white"/>' +
    frame(id, t) +
    '</svg>'
  return { clips, viewBox, frame, svg, perch: options => bird({
    angle:0,dx:0,dy:0,crest:0,wing:0,tail:0,lookX:0,lookY:0,wide:0,
    close:0,mood:1,breath:0,chirp:0,...options
  }) }
}

const arc=kepler(),bird=galah("M 270.50 979.50 C 312.41 913.41 359.18 850.77 403.31 786.24 C 448.91 719.57 495.17 651.46 546.76 589.70 C 564.51 568.45 582.70 547.08 602.79 527.77 C 619.58 511.64 684.67 461.45 690.49 447.02 C 703.27 415.34 673.24 378.22 643.77 398.73 C 637.97 402.77 635.75 409.07 632.00 414.50 C 610.72 380.73 616.83 356.76 645.50 330.00 C 669.99 263.12 738.48 257.55 798.00 269.50 C 836.53 262.23 875.65 260.03 915.00 257.50 L 902.00 288.50 C 875.58 290.18 850.05 293.94 825.50 300.00 L 897.50 301.00 L 884.00 330.50 L 862.00 330.50 C 881.52 346.61 901.82 366.18 914.35 389.85 C 961.14 478.24 945.60 611.51 898.01 696.85 C 885.24 719.75 868.39 740.92 852.24 761.26 C 839.12 777.78 823.15 791.55 814.35 811.30 C 801.68 839.73 792.96 909.27 812.27 936.54 C 817.66 944.15 823.81 945.57 831.00 949.50 L 891.00 949.50 L 899.50 979.50 L 703.00 979.50 L 711.00 954.50 C 722.77 953.74 738.57 955.33 748.96 948.52 C 770.10 934.67 762.21 854.57 741.12 841.60 C 730.55 835.09 717.40 839.07 706.94 843.03 C 648.09 865.33 611.22 930.91 576.00 979.50 L 514.50 979.50 C 560.39 886.60 622.51 801.60 677.72 713.68 C 707.12 666.86 738.65 622.80 763.00 573.50 C 710.68 636.75 656.54 699.60 605.38 765.20 C 574.78 804.44 545.68 845.17 514.54 883.93 C 489.58 915.00 465.22 946.74 442.00 979.50 Z M 716.25 341.00 A 14.25 14.25 0 1 0 744.75 341.00 A 14.25 14.25 0 1 0 716.25 341.00 Z",["M24.719 0.625Q18.406 0.625 13.641 -2.281Q8.875 -5.188 6.203 -10.547Q3.531 -15.906 3.531 -23.25Q3.531 -30.688 6.234 -36.047Q8.938 -41.406 13.656 -44.297Q18.375 -47.188 24.406 -47.188Q28.156 -47.188 31.422 -46.078Q34.688 -44.969 37.266 -42.922Q39.844 -40.875 41.516 -38.047Q43.188 -35.219 43.75 -31.844H36.438Q35.812 -33.875 34.719 -35.516Q33.625 -37.156 32.109 -38.312Q30.594 -39.469 28.672 -40.078Q26.75 -40.688 24.469 -40.688Q20.531 -40.688 17.391 -38.688Q14.25 -36.688 12.422 -32.797Q10.594 -28.906 10.594 -23.281Q10.594 -17.656 12.422 -13.781Q14.25 -9.906 17.438 -7.891Q20.625 -5.875 24.75 -5.875Q28.5 -5.875 31.297 -7.391Q34.094 -8.906 35.656 -11.719Q37.125 -14.375 37.188 -18.0H25.781V-23.875H44.156V-18.531Q44.156 -12.656 41.641 -8.359Q39.125 -4.062 34.75 -1.719Q30.375 0.625 24.719 0.625Z","M60.65 0.781Q57.337 0.781 54.65 -0.453Q51.962 -1.688 50.4 -4.062Q48.837 -6.438 48.837 -9.875Q48.837 -12.844 49.978 -14.75Q51.119 -16.656 53.072 -17.781Q55.025 -18.906 57.416 -19.469Q59.806 -20.031 62.275 -20.312Q65.369 -20.688 67.306 -20.922Q69.244 -21.156 70.166 -21.703Q71.088 -22.25 71.088 -23.469V-23.656Q71.088 -25.625 70.338 -26.969Q69.588 -28.312 68.103 -29.047Q66.619 -29.781 64.4 -29.781Q62.119 -29.781 60.478 -29.078Q58.837 -28.375 57.822 -27.281Q56.806 -26.188 56.306 -25.0L49.837 -26.688Q51.025 -29.812 53.244 -31.719Q55.462 -33.625 58.337 -34.5Q61.212 -35.375 64.275 -35.375Q66.4 -35.375 68.775 -34.875Q71.15 -34.375 73.244 -33.062Q75.338 -31.75 76.65 -29.375Q77.963 -27.0 77.963 -23.188V0.0H71.306V-4.781H70.963Q70.275 -3.438 68.931 -2.156Q67.588 -0.875 65.541 -0.047Q63.494 0.781 60.65 0.781ZM62.181 -4.75Q64.994 -4.75 66.994 -5.844Q68.994 -6.938 70.056 -8.75Q71.119 -10.562 71.119 -12.594V-17.062Q70.744 -16.688 69.697 -16.391Q68.65 -16.094 67.306 -15.859Q65.963 -15.625 64.713 -15.469Q63.462 -15.312 62.65 -15.219Q60.712 -14.969 59.103 -14.375Q57.494 -13.781 56.541 -12.688Q55.587 -11.594 55.587 -9.781Q55.587 -8.125 56.447 -7.0Q57.306 -5.875 58.775 -5.312Q60.244 -4.75 62.181 -4.75Z","M92.487 -46.562V0.0H85.612V-46.562Z","M109.919 0.781Q106.606 0.781 103.919 -0.453Q101.231 -1.688 99.669 -4.062Q98.106 -6.438 98.106 -9.875Q98.106 -12.844 99.247 -14.75Q100.388 -16.656 102.341 -17.781Q104.294 -18.906 106.684 -19.469Q109.075 -20.031 111.544 -20.312Q114.638 -20.688 116.575 -20.922Q118.513 -21.156 119.434 -21.703Q120.356 -22.25 120.356 -23.469V-23.656Q120.356 -25.625 119.606 -26.969Q118.856 -28.312 117.372 -29.047Q115.888 -29.781 113.669 -29.781Q111.388 -29.781 109.747 -29.078Q108.106 -28.375 107.091 -27.281Q106.075 -26.188 105.575 -25.0L99.106 -26.688Q100.294 -29.812 102.513 -31.719Q104.731 -33.625 107.606 -34.5Q110.481 -35.375 113.544 -35.375Q115.669 -35.375 118.044 -34.875Q120.419 -34.375 122.513 -33.062Q124.606 -31.75 125.919 -29.375Q127.231 -27.0 127.231 -23.188V0.0H120.575V-4.781H120.231Q119.544 -3.438 118.2 -2.156Q116.856 -0.875 114.809 -0.047Q112.763 0.781 109.919 0.781ZM111.45 -4.75Q114.263 -4.75 116.263 -5.844Q118.263 -6.938 119.325 -8.75Q120.388 -10.562 120.388 -12.594V-17.062Q120.013 -16.688 118.966 -16.391Q117.919 -16.094 116.575 -15.859Q115.231 -15.625 113.981 -15.469Q112.731 -15.312 111.919 -15.219Q109.981 -14.969 108.372 -14.375Q106.763 -13.781 105.809 -12.688Q104.856 -11.594 104.856 -9.781Q104.856 -8.125 105.716 -7.0Q106.575 -5.875 108.044 -5.312Q109.513 -4.75 111.45 -4.75Z","M141.756 -20.688V0.0H134.881V-46.562H141.694V-28.688Q143.1 -31.625 145.225 -33.219Q148.131 -35.375 152.256 -35.375Q155.819 -35.375 158.491 -33.875Q161.162 -32.375 162.647 -29.453Q164.131 -26.531 164.131 -22.188V0.0H157.256V-21.344Q157.256 -25.125 155.287 -27.25Q153.319 -29.375 149.881 -29.375Q147.569 -29.375 145.725 -28.359Q143.881 -27.344 142.819 -25.406Q141.756 -23.469 141.756 -20.688Z"]);
export {arc,bird};
