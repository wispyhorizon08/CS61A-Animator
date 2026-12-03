//// The built-in functions of the draw mini-language: random, the type
//// constructors, universal equality, the integer operators/comparisons, the
//// boolean operators, and a curated subset of gleam/list.
////
//// global_frame() produces a global frame that binds the built-ins, to which
//// parser.parse_program adds a program's functions. The split runs one direction —
//// this module builds on the evaluator's Values and calls its apply, while
//// the evaluator knows nothing about which built-ins exist — so the interpreter
//// itself can be read in evaluator.gleam alone.

import errors.{type EvalError, TypeError}
import evaluator.{
  type Bindings, type GlobalFrame, type Value, Builtin, VBool, VData, VFunc,
  VInt, VList, apply,
}
import gleam/dict
import gleam/float
import gleam/int
import gleam/list
import gleam/result
import limits
import mutable_dict

/// A new global frame that binds the built-ins, ready for
/// parser.parse_program to add a program's functions.
pub fn global_frame() -> GlobalFrame {
  let frame = mutable_dict.new()
  let bind = fn(name, value) { mutable_dict.insert(frame, name, value) }
  dict.each(builtins(), bind)
  frame
}

// The built-in bindings of the global frame, shared by every draw function.
fn builtins() -> Bindings {
  dict.from_list([
    builtin("random", 2, builtin_random),
    builtin("abs", 1, builtin_abs),
    builtin("expand", 3, builtin_expand),
    builtin("rgb", 3, builtin_rgb),
    builtin("hsl", 3, builtin_hsl),
    builtin("lerp_color", 3, builtin_lerp_color),
    builtin("subdivide_quadratic", 4, builtin_subdivide_quadratic),
    builtin("subdivide_cubic", 5, builtin_subdivide_cubic),
    builtin("==", 2, builtin_eq),
    builtin("!=", 2, builtin_not_eq),
    // The parser only calls these once it has evaluated the left side to decide
    // that the right side is needed (see parser.convert_short_circuit).
    bool_op("&&", fn(x, y) { x && y }),
    bool_op("||", fn(x, y) { x || y }),
    int_op("+", fn(x, y) { x + y }),
    int_op("-", fn(x, y) { x - y }),
    int_op("*", fn(x, y) { x * y }),
    // Gleam's integer division truncates toward zero and yields 0 when
    // dividing by zero, so arithmetic can never crash the interpreter.
    int_op("/", fn(x, y) { x / y }),
    // Likewise, % is the remainder of that division, taking the sign of x,
    // and yields 0 when dividing by zero.
    int_op("%", fn(x, y) { x % y }),
    int_cmp("<", fn(x, y) { x < y }),
    int_cmp(">", fn(x, y) { x > y }),
    int_cmp("<=", fn(x, y) { x <= y }),
    int_cmp(">=", fn(x, y) { x >= y }),
    ..list.append(constructors(), list_builtins())
  ])
}

// Every record type's constructor, taking one argument per field. The field
// names come from the evaluator's constructors table, which also tells
// field access how to read them back. A constructor accepts any values, so it
// never errors.
fn constructors() -> List(#(String, Value)) {
  list.map(evaluator.constructors, fn(entry: evaluator.Constructor) {
    let #(tag, fields) = entry
    builtin(tag, list.length(fields), fn(args) { Ok(VData(tag, args)) })
  })
}

// An entry in the global environment: a named built-in function value.
fn builtin(
  name: String,
  num_args: Int,
  run: fn(List(Value)) -> Result(Value, EvalError),
) -> #(String, Value) {
  #(name, VFunc(Builtin(name, num_args, run)))
}

// ── gleam/list built-ins ────────────────────────────────────────────────────
//
// A curated subset of gleam/list, under its real names (list.map) and with
// gleam/list's own argument order and semantics, so what a user learns here
// is just Gleam. Much of the rest of gleam/list names types this language
// does not have (tuples, Result, Order, Dict).
//
// Every entry has the same shape — builtin(name, num_args, run) — and every run
// function pattern-matches its arguments, answering expects(name, "…") to anything
// of the wrong type. An argument that should be a function is simply handed to
// apply, which reports a non-function itself.

fn list_builtins() -> List(#(String, Value)) {
  [
    builtin("list.map", 2, fn(args) {
      case args {
        [VList(xs), f] ->
          result.map(list.try_map(xs, fn(x) { apply(f, [x]) }), VList)
        _ -> expects("list.map", "a list and a function")
      }
    }),
    builtin("list.filter", 2, fn(args) {
      case args {
        [VList(xs), keep] -> {
          use kept <- result.map(
            list.try_fold(xs, [], fn(acc, x) {
              case apply(keep, [x]) {
                Ok(VBool(True)) -> Ok([x, ..acc])
                Ok(VBool(False)) -> Ok(acc)
                Ok(_) ->
                  Error(TypeError(
                    "list.filter's function must return True or False",
                  ))
                Error(e) -> Error(e)
              }
            }),
          )
          VList(list.reverse(kept))
        }
        _ -> expects("list.filter", "a list and a function")
      }
    }),
    builtin("list.append", 2, fn(args) {
      case args {
        // Appending copies xs, one new cell per element (ys is shared), so
        // charge that many steps. Counting the copy is what keeps repeated
        // appends honest: doubling a list over and over soon asks a single
        // append for more cells than the whole allowance, so it trips
        // StepLimit instead of hanging or exhausting memory.
        [VList(xs), VList(ys)] -> {
          limits.charge(list.length(xs))
          Ok(VList(list.append(xs, ys)))
        }
        _ -> expects("list.append", "two lists")
      }
    }),
    builtin("list.length", 1, fn(args) {
      case args {
        // Counting walks the whole list, so charge that many steps.
        [VList(xs)] -> {
          let length = list.length(xs)
          limits.charge(length)
          Ok(VInt(length))
        }
        _ -> expects("list.length", "a list")
      }
    }),
    builtin("list.flatten", 1, fn(args) {
      case args {
        [VList(xss)] -> {
          use lists <- result.try(
            list.try_map(xss, fn(xs) {
              case xs {
                VList(elements) -> Ok(elements)
                _ -> expects("list.flatten", "a list")
              }
            }),
          )
          // The concatenation can dwarf every input (many sublists, possibly
          // shared), so charge for walking every sublist and copying every
          // element before building it — a huge result trips StepLimit
          // without ever being materialized.
          let total = list.fold(lists, 0, fn(n, l) { n + list.length(l) })
          limits.charge(list.length(lists) + total)
          Ok(VList(list.flatten(lists)))
        }
        _ -> expects("list.flatten", "a list of lists")
      }
    }),
  ]
}

// The type error a built-in reports for arguments of the wrong shape.
fn expects(name: String, what: String) -> Result(a, EvalError) {
  Error(TypeError(name <> " expects " <> what))
}

// ── The rest of the built-ins ─────────────────────────────────────────────────

fn int_op(name: String, op: fn(Int, Int) -> Int) -> #(String, Value) {
  builtin(name, 2, fn(args) {
    case args {
      [VInt(x), VInt(y)] -> Ok(VInt(op(x, y)))
      _ -> expects(name, "two ints")
    }
  })
}

fn int_cmp(name: String, op: fn(Int, Int) -> Bool) -> #(String, Value) {
  builtin(name, 2, fn(args) {
    case args {
      [VInt(x), VInt(y)] -> Ok(VBool(op(x, y)))
      _ -> expects(name, "two ints")
    }
  })
}

fn bool_op(name: String, op: fn(Bool, Bool) -> Bool) -> #(String, Value) {
  builtin(name, 2, fn(args) {
    case args {
      [VBool(x), VBool(y)] -> Ok(VBool(op(x, y)))
      _ -> expects(name, "two Bools")
    }
  })
}

// A random integer in [min, max). If max <= min the range is empty, so we
// just return min rather than crash.
fn builtin_random(args: List(Value)) -> Result(Value, EvalError) {
  case args {
    [VInt(min), VInt(max)] ->
      case max <= min {
        True -> Ok(VInt(min))
        False ->
          Ok(VInt(
            min + float.truncate(float.random() *. int.to_float(max - min)),
          ))
      }
    _ -> expects("random", "two ints")
  }
}

// Absolute value of an integer.
fn builtin_abs(args: List(Value)) -> Result(Value, EvalError) {
  case args {
    [VInt(n)] -> Ok(VInt(int.absolute_value(n)))
    _ -> expects("abs", "one int")
  }
}

// Rewrite axiom by the rules, iterations times. A rule is two strings,
// [from, to]. The longest matching rule wins. Past 8 iterations, or once the
// text would pass 12_000 characters, rewriting stops and returns what it has.
fn builtin_expand(args: List(Value)) -> Result(Value, EvalError) {
  case args {
    [VList(axiom), VList(rules), VInt(n)] -> {
      use symbols <- result.try(code_list("expand", axiom))
      use parsed <- result.try(parse_rules(rules))
      let rounds = case n < 0 {
        True -> 0
        False -> case n > 8 {
          True -> 8
          False -> n
        }
      }
      Ok(VList(list.map(expand_n(symbols, parsed, rounds), VInt)))
    }
    _ -> expects("expand", "a string, a list of [from, to] rules, and an int")
  }
}

fn parse_rules(
  rules: List(Value),
) -> Result(List(#(List(Int), List(Int))), EvalError) {
  list.try_map(rules, fn(rule) {
    case rule {
      VList([VList(from), VList(to)]) -> {
        use f <- result.try(code_list("expand", from))
        use t <- result.try(code_list("expand", to))
        case f {
          [] -> expects("expand", "rules whose left side is not empty")
          _ -> Ok(#(f, t))
        }
      }
      _ -> expects("expand", "rules that are lists of two strings")
    }
  })
}

fn code_list(name: String, values: List(Value)) -> Result(List(Int), EvalError) {
  list.try_map(values, fn(v) {
    case v {
      VInt(n) -> Ok(n)
      _ -> expects(name, "a string")
    }
  })
}

fn expand_n(
  symbols: List(Int),
  rules: List(#(List(Int), List(Int))),
  n: Int,
) -> List(Int) {
  case n <= 0 {
    True -> symbols
    False -> {
      let next = rewrite(symbols, rules, [])
      case list.length(next) > 12_000 {
        True -> symbols
        False -> {
          limits.charge(list.length(next))
          expand_n(next, rules, n - 1)
        }
      }
    }
  }
}

// acc is the rewritten text in reverse.
fn rewrite(
  symbols: List(Int),
  rules: List(#(List(Int), List(Int))),
  acc: List(Int),
) -> List(Int) {
  case symbols {
    [] -> list.reverse(acc)
    _ ->
      case best_rule(symbols, rules, Error(Nil)) {
        Ok(#(n, to)) ->
          rewrite(list.drop(symbols, n), rules, push_rev(to, acc))
        Error(_) -> {
          let assert [head, ..rest] = symbols
          rewrite(rest, rules, [head, ..acc])
        }
      }
  }
}

fn push_rev(to: List(Int), acc: List(Int)) -> List(Int) {
  list.fold(to, acc, fn(acc, code) { [code, ..acc] })
}

fn best_rule(
  symbols: List(Int),
  rules: List(#(List(Int), List(Int))),
  best: Result(#(Int, List(Int)), Nil),
) -> Result(#(Int, List(Int)), Nil) {
  case rules {
    [] -> best
    [#(from, to), ..rest] -> {
      let n = list.length(from)
      let better = case is_prefix(from, symbols) {
        False -> best
        True ->
          case best {
            Error(_) -> Ok(#(n, to))
            Ok(#(best_n, _)) if n > best_n -> Ok(#(n, to))
            _ -> best
          }
      }
      best_rule(symbols, rest, better)
    }
  }
}

fn is_prefix(prefix: List(Int), symbols: List(Int)) -> Bool {
  case prefix {
    [] -> True
    [p, ..ps] ->
      case symbols {
        [s, ..ss] if p == s -> is_prefix(ps, ss)
        _ -> False
      }
  }
}

fn clamp_byte(n: Int) -> Int {
  case n < 0 {
    True -> 0
    False ->
      case n > 255 {
        True -> 255
        False -> n
      }
  }
}

fn pack_rgb(r: Int, g: Int, b: Int) -> Int {
  { clamp_byte(r) * 65_536 } + { clamp_byte(g) * 256 } + clamp_byte(b)
}

fn builtin_rgb(args: List(Value)) -> Result(Value, EvalError) {
  case args {
    [VInt(r), VInt(g), VInt(b)] -> Ok(VInt(pack_rgb(r, g, b)))
    _ -> expects("rgb", "three ints: red, green, and blue, each 0 to 255")
  }
}

fn builtin_hsl(args: List(Value)) -> Result(Value, EvalError) {
  case args {
    [VInt(h), VInt(s), VInt(l)] -> Ok(VInt(hsl_to_rgb(h, s, l)))
    _ -> expects("hsl", "three ints: hue 0 to 360, saturation and lightness 0 to 100")
  }
}

fn builtin_lerp_color(args: List(Value)) -> Result(Value, EvalError) {
  case args {
    [VInt(a), VInt(b), VInt(t)] -> {
      let t = case t < 0 {
        True -> 0
        False ->
          case t > 100 {
            True -> 100
            False -> t
          }
      }
      let channel = fn(shift) {
        let ca = int.bitwise_shift_right(a, shift) % 256
        let cb = int.bitwise_shift_right(b, shift) % 256
        ca + { { cb - ca } * t / 100 }
      }
      Ok(VInt(pack_rgb(channel(16), channel(8), channel(0))))
    }
    _ -> expects("lerp_color", "two colors and an int from 0 to 100")
  }
}

// Hue 0..360, saturation and lightness 0..100.
fn hsl_to_rgb(h: Int, s: Int, l: Int) -> Int {
  let hue = { h % 360 + 360 } % 360
  let sat = clamp_byte(s * 255 / 100)
  let light = clamp_byte(l * 255 / 100)
  case sat {
    0 -> pack_rgb(light, light, light)
    _ -> {
      let light_f = int.to_float(light) /. 255.0
      let sat_f = int.to_float(sat) /. 255.0
      let q = case light_f <. 0.5 {
        True -> light_f *. { 1.0 +. sat_f }
        False -> light_f +. sat_f -. light_f *. sat_f
      }
      let p = 2.0 *. light_f -. q
      let hk = int.to_float(hue) /. 360.0
      pack_rgb(
        float.round(hue_channel(p, q, hk +. 1.0 /. 3.0) *. 255.0),
        float.round(hue_channel(p, q, hk) *. 255.0),
        float.round(hue_channel(p, q, hk -. 1.0 /. 3.0) *. 255.0),
      )
    }
  }
}

fn hue_channel(p: Float, q: Float, t: Float) -> Float {
  let t = case t <. 0.0 {
    True -> t +. 1.0
    False ->
      case t >. 1.0 {
        True -> t -. 1.0
        False -> t
      }
  }
  case t <. 1.0 /. 6.0 {
    True -> p +. { q -. p } *. 6.0 *. t
    False ->
      case t <. 0.5 {
        True -> q
        False ->
          case t <. 2.0 /. 3.0 {
            True -> p +. { q -. p } *. { 2.0 /. 3.0 -. t } *. 6.0
            False -> p
          }
      }
  }
}

fn builtin_subdivide_quadratic(args: List(Value)) -> Result(Value, EvalError) {
  case args {
    [p0, p1, p2, VInt(steps)] -> {
      use a <- result.try(point_of("subdivide_quadratic", p0))
      use b <- result.try(point_of("subdivide_quadratic", p1))
      use c <- result.try(point_of("subdivide_quadratic", p2))
      Ok(VList(sample_curve(steps, fn(t) { quad_at(a, b, c, t) })))
    }
    _ ->
      expects(
        "subdivide_quadratic",
        "three points and a step count",
      )
  }
}

fn builtin_subdivide_cubic(args: List(Value)) -> Result(Value, EvalError) {
  case args {
    [p0, p1, p2, p3, VInt(steps)] -> {
      use a <- result.try(point_of("subdivide_cubic", p0))
      use b <- result.try(point_of("subdivide_cubic", p1))
      use c <- result.try(point_of("subdivide_cubic", p2))
      use d <- result.try(point_of("subdivide_cubic", p3))
      Ok(VList(sample_curve(steps, fn(t) { cubic_at(a, b, c, d, t) })))
    }
    _ -> expects("subdivide_cubic", "four points and a step count")
  }
}

fn point_of(name: String, v: Value) -> Result(#(Float, Float), EvalError) {
  case v {
    VData("Point", [VInt(x), VInt(y)]) ->
      Ok(#(int.to_float(x), int.to_float(y)))
    _ -> expects(name, "points")
  }
}

fn sample_curve(
  steps: Int,
  at: fn(Float) -> #(Float, Float),
) -> List(Value) {
  let steps = case steps < 1 {
    True -> 1
    False ->
      case steps > 64 {
        True -> 64
        False -> steps
      }
  }
  sample_from(0, steps, at)
}

fn sample_from(
  i: Int,
  steps: Int,
  at: fn(Float) -> #(Float, Float),
) -> List(Value) {
  let t = int.to_float(i) /. int.to_float(steps)
  let #(x, y) = at(t)
  let point = VData("Point", [VInt(float.round(x)), VInt(float.round(y))])
  case i == steps {
    True -> [point]
    False -> [point, ..sample_from(i + 1, steps, at)]
  }
}

fn quad_at(
  p0: #(Float, Float),
  p1: #(Float, Float),
  p2: #(Float, Float),
  t: Float,
) -> #(Float, Float) {
  let u = 1.0 -. t
  let #(x0, y0) = p0
  let #(x1, y1) = p1
  let #(x2, y2) = p2
  #(
    u *. u *. x0 +. 2.0 *. u *. t *. x1 +. t *. t *. x2,
    u *. u *. y0 +. 2.0 *. u *. t *. y1 +. t *. t *. y2,
  )
}

fn cubic_at(
  p0: #(Float, Float),
  p1: #(Float, Float),
  p2: #(Float, Float),
  p3: #(Float, Float),
  t: Float,
) -> #(Float, Float) {
  let u = 1.0 -. t
  let uu = u *. u
  let tt = t *. t
  let #(x0, y0) = p0
  let #(x1, y1) = p1
  let #(x2, y2) = p2
  let #(x3, y3) = p3
  #(
    uu *. u *. x0
      +. 3.0 *. uu *. t *. x1
      +. 3.0 *. u *. tt *. x2
      +. tt *. t *. x3,
    uu *. u *. y0
      +. 3.0 *. uu *. t *. y1
      +. 3.0 *. u *. tt *. y2
      +. tt *. t *. y3,
  )
}

// Universal equality: any two values of the same shape. Integers compare
// exactly (no round-off to absorb), so equality is always reliable.
fn builtin_eq(args: List(Value)) -> Result(Value, EvalError) {
  case args {
    [a, b] -> result.map(value_equal(a, b), VBool)
    _ -> expects("==", "two values")
  }
}

// The opposite of ==, for any two values.
fn builtin_not_eq(args: List(Value)) -> Result(Value, EvalError) {
  case args {
    [a, b] -> result.map(value_equal(a, b), fn(equal) { VBool(!equal) })
    _ -> expects("!=", "two values")
  }
}

// Comparison walks both structures, so each pair of nodes visited costs a step.
// Shared substructure makes a value's walk far larger than any list's length:
// nesting a pair of references k times deep yields 2^k leaves from k cheap builds,
// so without this charge one == could hang the page.
fn value_equal(a: Value, b: Value) -> Result(Bool, EvalError) {
  limits.charge(1)
  case a, b {
    VInt(x), VInt(y) -> Ok(x == y)
    VBool(x), VBool(y) -> Ok(x == y)
    VList(xs), VList(ys) -> value_equal_lists(xs, ys)
    VData(t1, xs), VData(t2, ys) ->
      case t1 == t2 {
        True -> value_equal_lists(xs, ys)
        False -> Ok(False)
      }
    _, _ -> Ok(False)
  }
}

fn value_equal_lists(
  xs: List(Value),
  ys: List(Value),
) -> Result(Bool, EvalError) {
  case xs, ys {
    [], [] -> Ok(True)
    [x, ..rx], [y, ..ry] ->
      case value_equal(x, y) {
        Ok(True) -> value_equal_lists(rx, ry)
        other -> other
      }
    _, _ -> Ok(False)
  }
}
