//// Convert each shape into a list of points called a RenderPath.

import gleam/float
import gleam/int
import gleam/list
import shape.{
  type Path, type Point, CubicBezier, GradientPolygon, Line, Point,
  QuadraticBezier, StyledLine, TurtlePath,
}

/// One path as canvas.mjs setDrawing consumes it (field by field): the
/// polyline, stroke colour/width, and the start and end times (in tenths of a second)
/// between which the reveal runs — so the renderer's clock needs no shape
/// knowledge. dash is empty for a solid stroke. end_color is empty unless the
/// stroke is a gradient from color to end_color.
pub type RenderPath {
  RenderPath(
    points: List(Point),
    thickness: Float,
    color: String,
    end_color: String,
    dash: List(Float),
    start: Float,
    end: Float,
  )
}

// ── The canvas (canvas.mjs) ───────────────────────────────────────────────────

/// Replace the drawing being animated in the page's
/// `<canvas id="animation-canvas">` element. If that element doesn't appear within
/// about 10 seconds, this logs an error to the browser console. This keeps the
/// current time, so a drawing that replaces a finished one appears complete. To
/// animate it from the start, also call reset_clock.
@external(javascript, "./canvas.mjs", "setDrawing")
pub fn set_drawing(paths: List(RenderPath)) -> Nil

/// Set the animation's speed, as a multiple of its normal speed: 1.0 is normal and
/// is where it starts, 0.0 pauses, and a negative rate plays it backward.
/// Time stops at the start of the drawing and when its last path finishes, so
/// playing a finished drawing again takes a call to reset_clock.
@external(javascript, "./canvas.mjs", "setSpeed")
pub fn set_speed(rate: Float) -> Nil

/// Jump the animation back to its start, where the canvas is empty.
@external(javascript, "./canvas.mjs", "resetClock")
pub fn reset_clock() -> Nil

/// One user path can be several strokes (a turtle lifts the pen at branches).
pub fn render_path(path: Path, color: String) -> List(RenderPath) {
  case path.shape {
    Line(a, b) -> [
      plain([a, b], path.thickness, color, [], path.start, path.end),
    ]
    StyledLine(a, b, shape_color, width, dash) -> [
      plain([a, b], width, shape_color, dash, path.start, path.end),
    ]
    GradientPolygon(vertices, start_color, end_color) -> [
      RenderPath(
        close_polygon(vertices),
        path.thickness,
        start_color,
        end_color,
        [],
        path.start,
        path.end,
      ),
    ]
    QuadraticBezier(p0, p1, p2) -> [
      plain(
        sample_quad(p0, p1, p2, 24),
        path.thickness,
        color,
        [],
        path.start,
        path.end,
      ),
    ]
    CubicBezier(p0, p1, p2, p3) -> [
      plain(
        sample_cubic(p0, p1, p2, p3, 24),
        path.thickness,
        color,
        [],
        path.start,
        path.end,
      ),
    ]
    TurtlePath(commands, step, turn, x, y) ->
      list.map(turtle(commands, step, turn, x, y), fn(stroke) {
        plain(stroke, path.thickness, color, [], path.start, path.end)
      })
  }
}

fn plain(
  points: List(Point),
  thickness: Float,
  color: String,
  dash: List(Float),
  start: Float,
  end: Float,
) -> RenderPath {
  RenderPath(points, thickness, color, "", dash, start, end)
}

fn close_polygon(vertices: List(Point)) -> List(Point) {
  case vertices {
    [] -> []
    [first, ..] -> list.append(vertices, [first])
  }
}

fn sample_quad(p0: Point, p1: Point, p2: Point, steps: Int) -> List(Point) {
  sample(steps, fn(t) {
    let u = 1.0 -. t
    Point(
      u *. u *. p0.x +. 2.0 *. u *. t *. p1.x +. t *. t *. p2.x,
      u *. u *. p0.y +. 2.0 *. u *. t *. p1.y +. t *. t *. p2.y,
    )
  })
}

fn sample_cubic(
  p0: Point,
  p1: Point,
  p2: Point,
  p3: Point,
  steps: Int,
) -> List(Point) {
  sample(steps, fn(t) {
    let u = 1.0 -. t
    let uu = u *. u
    let tt = t *. t
    Point(
      uu *. u *. p0.x
        +. 3.0 *. uu *. t *. p1.x
        +. 3.0 *. u *. tt *. p2.x
        +. tt *. t *. p3.x,
      uu *. u *. p0.y
        +. 3.0 *. uu *. t *. p1.y
        +. 3.0 *. u *. tt *. p2.y
        +. tt *. t *. p3.y,
    )
  })
}

fn sample(steps: Int, at: fn(Float) -> Point) -> List(Point) {
  sample_from(0, steps, at)
}

fn sample_from(i: Int, steps: Int, at: fn(Float) -> Point) -> List(Point) {
  let t = int.to_float(i) /. int.to_float(steps)
  case i == steps {
    True -> [at(t)]
    False -> [at(t), ..sample_from(i + 1, steps, at)]
  }
}

// The canvas is a 1000-wide square centred on the origin. A fitted turtle path
// uses 80% of that, on its longer side.
const fit_span = 800.0

// Heading 0 faces up. + turns left, - turns right. F draws, f moves without
// drawing, and [ ] save and restore the pen so a branch does not connect back.
// The trace uses a step of 1; fit then scales and centres the strokes, so the
// caller's step and start point do not change the on-screen size.
fn turtle(
  commands: List(Int),
  _step: Float,
  turn: Float,
  x: Float,
  y: Float,
) -> List(List(Point)) {
  let done = walk(commands, x, y, 0, [], [], 1.0, float.round(turn), False)
  let #(_, _, _, _, stroke, strokes) = done
  fit(list.reverse(finish_stroke(stroke, strokes)))
}

// Scale every stroke by the same factor so the bounding box's longer side is
// fit_span, then move the box's centre to the origin.
fn fit(strokes: List(List(Point))) -> List(List(Point)) {
  case bounds(strokes) {
    Error(_) -> strokes
    Ok(#(min_x, max_x, min_y, max_y)) -> {
      let width = max_x -. min_x
      let height = max_y -. min_y
      let span = case width >. height {
        True -> width
        False -> height
      }
      let scale = case span >. 0.0 {
        True -> fit_span /. span
        False -> 1.0
      }
      let cx = { min_x +. max_x } /. 2.0
      let cy = { min_y +. max_y } /. 2.0
      list.map(strokes, fn(stroke) {
        list.map(stroke, fn(point) {
          Point({ point.x -. cx } *. scale, { point.y -. cy } *. scale)
        })
      })
    }
  }
}

fn bounds(
  strokes: List(List(Point)),
) -> Result(#(Float, Float, Float, Float), Nil) {
  list.fold(strokes, Error(Nil), fn(acc, stroke) {
    list.fold(stroke, acc, fn(acc, point) {
      case acc {
        Error(_) -> Ok(#(point.x, point.x, point.y, point.y))
        Ok(#(min_x, max_x, min_y, max_y)) ->
          Ok(#(
            float.min(min_x, point.x),
            float.max(max_x, point.x),
            float.min(min_y, point.y),
            float.max(max_y, point.y),
          ))
      }
    })
  })
}

fn walk(
  commands: List(Int),
  x: Float,
  y: Float,
  heading: Int,
  stroke: List(Point),
  strokes: List(List(Point)),
  step: Float,
  turn: Int,
  stop_at_pop: Bool,
) -> #(List(Int), Float, Float, Int, List(Point), List(List(Point))) {
  case commands {
    [] -> #(commands, x, y, heading, stroke, strokes)
    [93, ..rest] if stop_at_pop -> #(
      rest,
      x,
      y,
      heading,
      [],
      finish_stroke(stroke, strokes),
    )
    [91, ..rest] -> {
      let #(after, _, _, _, _, inner) =
        walk(
          rest,
          x,
          y,
          heading,
          [],
          finish_stroke(stroke, strokes),
          step,
          turn,
          True,
        )
      walk(after, x, y, heading, [], inner, step, turn, stop_at_pop)
    }
    [70, ..rest] -> {
      let stroke = case stroke {
        [] -> [Point(x, y)]
        _ -> stroke
      }
      let #(nx, ny) = forward(x, y, heading, step)
      walk(
        rest,
        nx,
        ny,
        heading,
        [Point(nx, ny), ..stroke],
        strokes,
        step,
        turn,
        stop_at_pop,
      )
    }
    [102, ..rest] -> {
      let #(nx, ny) = forward(x, y, heading, step)
      walk(
        rest,
        nx,
        ny,
        heading,
        [],
        finish_stroke(stroke, strokes),
        step,
        turn,
        stop_at_pop,
      )
    }
    [43, ..rest] ->
      walk(rest, x, y, heading + turn, stroke, strokes, step, turn, stop_at_pop)
    [45, ..rest] ->
      walk(rest, x, y, heading - turn, stroke, strokes, step, turn, stop_at_pop)
    [_, ..rest] ->
      walk(rest, x, y, heading, stroke, strokes, step, turn, stop_at_pop)
  }
}

fn finish_stroke(
  stroke: List(Point),
  strokes: List(List(Point)),
) -> List(List(Point)) {
  case list.length(stroke) >= 2 {
    True -> [list.reverse(stroke), ..strokes]
    False -> strokes
  }
}

// Heading 0 is up, and y grows downward, so left turns head toward -x.
fn forward(x: Float, y: Float, heading: Int, step: Float) -> #(Float, Float) {
  #(
    x -. sin_deg(heading) *. step,
    y -. cos_deg(heading) *. step,
  )
}

fn cos_deg(deg: Int) -> Float {
  let d = { deg % 360 + 360 } % 360
  case d {
    0 -> 1.0
    90 -> 0.0
    180 -> -1.0
    270 -> 0.0
    _ -> {
      // Fold into 0..90 before the Taylor series. It is only accurate near 0.
      let acute = case d < 180 {
        True ->
          case d < 90 {
            True -> d
            False -> 180 - d
          }
        False ->
          case d < 270 {
            True -> d - 180
            False -> 360 - d
          }
      }
      let sign = case d > 90 && d < 270 {
        True -> -1.0
        False -> 1.0
      }
      sign *. cos_rad(int.to_float(acute) *. 0.01745329251994)
    }
  }
}

fn sin_deg(deg: Int) -> Float {
  cos_deg(deg - 90)
}

fn cos_rad(x: Float) -> Float {
  let x2 = x *. x
  let t1 = x2 /. 2.0
  let t2 = t1 *. x2 /. 12.0
  let t3 = t2 *. x2 /. 30.0
  let t4 = t3 *. x2 /. 56.0
  let t5 = t4 *. x2 /. 90.0
  1.0 -. t1 +. t2 -. t3 +. t4 -. t5
}
