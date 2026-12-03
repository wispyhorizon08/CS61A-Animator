//// Drawing a program: call its draw function on the shape slider's value and
//// convert the list it returns into the Paths the animator renders.
////
//// The user's integers become the Float fields the geometry needs.

import errors.{type EvalError, BadDrawing, PathLimit}
import evaluator.{type GlobalFrame, type Value, VData, VInt, VList}
import gleam/int
import gleam/list
import gleam/result
import limits
import shape.{
  type Path, type Point, type Shape, CubicBezier, GradientPolygon, Line, Path,
  Point, QuadraticBezier, StyledLine, TurtlePath,
}

/// Call the program's draw function on shape_slider, returning its list of
/// paths or the evaluation error, so the app can show failures.
pub fn try_draw(
  shape_slider: Int,
  global: GlobalFrame,
) -> Result(List(Path), EvalError) {
  case evaluator.run("draw", [VInt(shape_slider)], global) {
    Ok(VList(items)) ->
      // The step allowance bounds what evaluation can build, but the
      // renderer redraws every path each frame, so a finished drawing is
      // also capped.
      case list.length(items) > limits.path_limit {
        True -> Error(PathLimit)
        False -> list.try_map(items, to_path)
      }
    Ok(_) -> Error(BadDrawing("return value of draw is not a list"))
    Error(err) -> Error(err)
  }
}

fn to_path(v: Value) -> Result(Path, EvalError) {
  case v {
    VData("Path", [shape, VInt(start), VInt(end), VInt(thickness)]) -> {
      use s <- result.try(to_shape(shape))
      Ok(Path(
        s,
        int.to_float(start),
        int.to_float(end),
        int.to_float(thickness),
      ))
    }
    _ -> Error(BadDrawing("some element is not a well-formed path"))
  }
}

fn to_shape(v: Value) -> Result(Shape, EvalError) {
  case v {
    VData("Line", [start, end]) -> {
      use a <- result.try(to_point(start))
      use b <- result.try(to_point(end))
      Ok(Line(a, b))
    }
    VData(
      "TurtlePath",
      [VList(commands), VInt(step), VInt(turn), VInt(x), VInt(y)],
    ) -> {
      use codes <- result.try(list.try_map(commands, to_code))
      Ok(TurtlePath(
        codes,
        int.to_float(step),
        int.to_float(turn),
        int.to_float(x),
        int.to_float(y),
      ))
    }
    VData(
      "StyledLine",
      [start, end, VInt(color), VInt(width), VList(dash)],
    ) -> {
      use a <- result.try(to_point(start))
      use b <- result.try(to_point(end))
      use dashes <- result.try(list.try_map(dash, to_dash))
      Ok(StyledLine(
        a,
        b,
        css_color(color),
        int.to_float(int.absolute_value(width)),
        dashes,
      ))
    }
    VData("GradientPolygon", [VList(vertices), VInt(start), VInt(end)]) -> {
      use points <- result.try(list.try_map(vertices, to_point))
      Ok(GradientPolygon(points, css_color(start), css_color(end)))
    }
    VData("QuadraticBezier", [p0, p1, p2]) -> {
      use a <- result.try(to_point(p0))
      use b <- result.try(to_point(p1))
      use c <- result.try(to_point(p2))
      Ok(QuadraticBezier(a, b, c))
    }
    VData("CubicBezier", [p0, p1, p2, p3]) -> {
      use a <- result.try(to_point(p0))
      use b <- result.try(to_point(p1))
      use c <- result.try(to_point(p2))
      use d <- result.try(to_point(p3))
      Ok(CubicBezier(a, b, c, d))
    }
    _ -> Error(BadDrawing("a Path's shape must be a recognized shape"))
  }
}

fn to_point(v: Value) -> Result(Point, EvalError) {
  case v {
    VData("Point", [VInt(x), VInt(y)]) ->
      Ok(Point(int.to_float(x), int.to_float(y)))
    _ -> Error(BadDrawing("expected a Point"))
  }
}

fn to_code(v: Value) -> Result(Int, EvalError) {
  case v {
    VInt(n) -> Ok(n)
    _ -> Error(BadDrawing("a turtle command must be a character"))
  }
}

fn to_dash(v: Value) -> Result(Float, EvalError) {
  case v {
    VInt(n) -> Ok(int.to_float(int.absolute_value(n)))
    _ -> Error(BadDrawing("a dash length must be an int"))
  }
}

fn css_color(n: Int) -> String {
  let n = { n % 16_777_216 + 16_777_216 } % 16_777_216
  "#" <> hex2(n / 65_536) <> hex2({ n / 256 } % 256) <> hex2(n % 256)
}

fn hex2(n: Int) -> String {
  hex_digit(n / 16) <> hex_digit(n % 16)
}

fn hex_digit(n: Int) -> String {
  case n {
    0 -> "0"
    1 -> "1"
    2 -> "2"
    3 -> "3"
    4 -> "4"
    5 -> "5"
    6 -> "6"
    7 -> "7"
    8 -> "8"
    9 -> "9"
    10 -> "a"
    11 -> "b"
    12 -> "c"
    13 -> "d"
    14 -> "e"
    _ -> "f"
  }
}
