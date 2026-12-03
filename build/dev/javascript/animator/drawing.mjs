//# sourceMappingURL=drawing.mjs.map
import * as $int from "../gleam_stdlib/gleam/int.mjs";
import * as $list from "../gleam_stdlib/gleam/list.mjs";
import * as $result from "../gleam_stdlib/gleam/result.mjs";
import * as $errors from "./errors.mjs";
import { BadDrawing, EvalError$PathLimit$const } from "./errors.mjs";
import * as $evaluator from "./evaluator.mjs";
import { VData, VInt, VList } from "./evaluator.mjs";
import {
  Ok,
  Error,
  Empty as $Empty,
  List$Empty$const as $List$Empty$const,
  prepend as listPrepend,
} from "./gleam.mjs";
import * as $limits from "./limits.mjs";
import * as $shape from "./shape.mjs";
import {
  CubicBezier,
  GradientPolygon,
  Line,
  Path,
  Point,
  QuadraticBezier,
  StyledLine,
  TurtlePath,
} from "./shape.mjs";

function to_point(v) {
  if (v instanceof VData) {
    let $ = v.fields;
    if ($ instanceof $Empty) {
      return new Error(new BadDrawing("expected a Point"));
    } else {
      let $1 = $.tail;
      if ($1 instanceof $Empty) {
        return new Error(new BadDrawing("expected a Point"));
      } else if ($1.tail instanceof $Empty) {
        let $2 = $.head;
        if ($2 instanceof VInt) {
          let $3 = $1.head;
          if ($3 instanceof VInt && v.tag === "Point") {
            let x = $2[0];
            let y = $3[0];
            return new Ok(new Point($int.to_float(x), $int.to_float(y)));
          } else {
            return new Error(new BadDrawing("expected a Point"));
          }
        } else {
          return new Error(new BadDrawing("expected a Point"));
        }
      } else {
        return new Error(new BadDrawing("expected a Point"));
      }
    }
  } else {
    return new Error(new BadDrawing("expected a Point"));
  }
}

function hex_digit(n) {
  if (n === 0) {
    return "0";
  } else if (n === 1) {
    return "1";
  } else if (n === 2) {
    return "2";
  } else if (n === 3) {
    return "3";
  } else if (n === 4) {
    return "4";
  } else if (n === 5) {
    return "5";
  } else if (n === 6) {
    return "6";
  } else if (n === 7) {
    return "7";
  } else if (n === 8) {
    return "8";
  } else if (n === 9) {
    return "9";
  } else if (n === 10) {
    return "a";
  } else if (n === 11) {
    return "b";
  } else if (n === 12) {
    return "c";
  } else if (n === 13) {
    return "d";
  } else if (n === 14) {
    return "e";
  } else {
    return "f";
  }
}

function hex2(n) {
  return hex_digit(globalThis.Math.trunc(n / 16)) + hex_digit(n % 16);
}

function css_color(n) {
  let n$1 = ((n % 16_777_216) + 16_777_216) % 16_777_216;
  return (("#" + hex2(globalThis.Math.trunc(n$1 / 65_536))) + hex2(
    (globalThis.Math.trunc(n$1 / 256)) % 256,
  )) + hex2(n$1 % 256);
}

function to_dash(v) {
  if (v instanceof VInt) {
    let n = v[0];
    return new Ok($int.to_float($int.absolute_value(n)));
  } else {
    return new Error(new BadDrawing("a dash length must be an int"));
  }
}

function to_code(v) {
  if (v instanceof VInt) {
    let n = v[0];
    return new Ok(n);
  } else {
    return new Error(new BadDrawing("a turtle command must be a character"));
  }
}

function to_shape(v) {
  if (v instanceof VData) {
    let $ = v.fields;
    if ($ instanceof $Empty) {
      return new Error(
        new BadDrawing("a Path's shape must be a recognized shape"),
      );
    } else {
      let $1 = $.tail;
      if ($1 instanceof $Empty) {
        return new Error(
          new BadDrawing("a Path's shape must be a recognized shape"),
        );
      } else {
        let $2 = $1.tail;
        if ($2 instanceof $Empty) {
          if (v.tag === "Line") {
            let start = $.head;
            let end = $1.head;
            return $result.try$(
              to_point(start),
              (a) => {
                return $result.try$(
                  to_point(end),
                  (b) => { return new Ok(new Line(a, b)); },
                );
              },
            );
          } else {
            return new Error(
              new BadDrawing("a Path's shape must be a recognized shape"),
            );
          }
        } else {
          let $3 = $2.tail;
          if ($3 instanceof $Empty) {
            let $4 = $.head;
            if ($4 instanceof VList) {
              let $5 = $1.head;
              if ($5 instanceof VInt) {
                let $6 = $2.head;
                if ($6 instanceof VInt) {
                  let $7 = v.tag;
                  if ($7 === "GradientPolygon") {
                    let vertices = $4[0];
                    let start = $5[0];
                    let end = $6[0];
                    return $result.try$(
                      $list.try_map(vertices, to_point),
                      (points) => {
                        return new Ok(
                          new GradientPolygon(
                            points,
                            css_color(start),
                            css_color(end),
                          ),
                        );
                      },
                    );
                  } else if ($7 === "QuadraticBezier") {
                    let p0 = $4;
                    let p1 = $5;
                    let p2 = $6;
                    return $result.try$(
                      to_point(p0),
                      (a) => {
                        return $result.try$(
                          to_point(p1),
                          (b) => {
                            return $result.try$(
                              to_point(p2),
                              (c) => {
                                return new Ok(new QuadraticBezier(a, b, c));
                              },
                            );
                          },
                        );
                      },
                    );
                  } else {
                    return new Error(
                      new BadDrawing(
                        "a Path's shape must be a recognized shape",
                      ),
                    );
                  }
                } else if (v.tag === "QuadraticBezier") {
                  let p0 = $4;
                  let p1 = $5;
                  let p2 = $6;
                  return $result.try$(
                    to_point(p0),
                    (a) => {
                      return $result.try$(
                        to_point(p1),
                        (b) => {
                          return $result.try$(
                            to_point(p2),
                            (c) => {
                              return new Ok(new QuadraticBezier(a, b, c));
                            },
                          );
                        },
                      );
                    },
                  );
                } else {
                  return new Error(
                    new BadDrawing("a Path's shape must be a recognized shape"),
                  );
                }
              } else if (v.tag === "QuadraticBezier") {
                let p0 = $4;
                let p1 = $5;
                let p2 = $2.head;
                return $result.try$(
                  to_point(p0),
                  (a) => {
                    return $result.try$(
                      to_point(p1),
                      (b) => {
                        return $result.try$(
                          to_point(p2),
                          (c) => { return new Ok(new QuadraticBezier(a, b, c)); },
                        );
                      },
                    );
                  },
                );
              } else {
                return new Error(
                  new BadDrawing("a Path's shape must be a recognized shape"),
                );
              }
            } else if (v.tag === "QuadraticBezier") {
              let p0 = $4;
              let p1 = $1.head;
              let p2 = $2.head;
              return $result.try$(
                to_point(p0),
                (a) => {
                  return $result.try$(
                    to_point(p1),
                    (b) => {
                      return $result.try$(
                        to_point(p2),
                        (c) => { return new Ok(new QuadraticBezier(a, b, c)); },
                      );
                    },
                  );
                },
              );
            } else {
              return new Error(
                new BadDrawing("a Path's shape must be a recognized shape"),
              );
            }
          } else {
            let $4 = $3.tail;
            if ($4 instanceof $Empty) {
              if (v.tag === "CubicBezier") {
                let p0 = $.head;
                let p1 = $1.head;
                let p2 = $2.head;
                let p3 = $3.head;
                return $result.try$(
                  to_point(p0),
                  (a) => {
                    return $result.try$(
                      to_point(p1),
                      (b) => {
                        return $result.try$(
                          to_point(p2),
                          (c) => {
                            return $result.try$(
                              to_point(p3),
                              (d) => {
                                return new Ok(new CubicBezier(a, b, c, d));
                              },
                            );
                          },
                        );
                      },
                    );
                  },
                );
              } else {
                return new Error(
                  new BadDrawing("a Path's shape must be a recognized shape"),
                );
              }
            } else if ($4.tail instanceof $Empty) {
              let $5 = $2.head;
              if ($5 instanceof VInt) {
                let $6 = $3.head;
                if ($6 instanceof VInt) {
                  let $7 = $4.head;
                  if ($7 instanceof VInt) {
                    let $8 = $.head;
                    if ($8 instanceof VList) {
                      let $9 = $1.head;
                      if ($9 instanceof VInt && v.tag === "TurtlePath") {
                        let turn = $5[0];
                        let x = $6[0];
                        let y = $7[0];
                        let commands = $8[0];
                        let step = $9[0];
                        return $result.try$(
                          $list.try_map(commands, to_code),
                          (codes) => {
                            return new Ok(
                              new TurtlePath(
                                codes,
                                $int.to_float(step),
                                $int.to_float(turn),
                                $int.to_float(x),
                                $int.to_float(y),
                              ),
                            );
                          },
                        );
                      } else {
                        return new Error(
                          new BadDrawing(
                            "a Path's shape must be a recognized shape",
                          ),
                        );
                      }
                    } else {
                      return new Error(
                        new BadDrawing(
                          "a Path's shape must be a recognized shape",
                        ),
                      );
                    }
                  } else if ($7 instanceof VList && v.tag === "StyledLine") {
                    let start = $.head;
                    let end = $1.head;
                    let color = $5[0];
                    let width = $6[0];
                    let dash = $7[0];
                    return $result.try$(
                      to_point(start),
                      (a) => {
                        return $result.try$(
                          to_point(end),
                          (b) => {
                            return $result.try$(
                              $list.try_map(dash, to_dash),
                              (dashes) => {
                                return new Ok(
                                  new StyledLine(
                                    a,
                                    b,
                                    css_color(color),
                                    $int.to_float($int.absolute_value(width)),
                                    dashes,
                                  ),
                                );
                              },
                            );
                          },
                        );
                      },
                    );
                  } else {
                    return new Error(
                      new BadDrawing(
                        "a Path's shape must be a recognized shape",
                      ),
                    );
                  }
                } else {
                  return new Error(
                    new BadDrawing("a Path's shape must be a recognized shape"),
                  );
                }
              } else {
                return new Error(
                  new BadDrawing("a Path's shape must be a recognized shape"),
                );
              }
            } else {
              return new Error(
                new BadDrawing("a Path's shape must be a recognized shape"),
              );
            }
          }
        }
      }
    }
  } else {
    return new Error(
      new BadDrawing("a Path's shape must be a recognized shape"),
    );
  }
}

function to_path(v) {
  if (v instanceof VData) {
    let $ = v.fields;
    if ($ instanceof $Empty) {
      return new Error(new BadDrawing("some element is not a well-formed path"));
    } else {
      let $1 = $.tail;
      if ($1 instanceof $Empty) {
        return new Error(
          new BadDrawing("some element is not a well-formed path"),
        );
      } else {
        let $2 = $1.tail;
        if ($2 instanceof $Empty) {
          return new Error(
            new BadDrawing("some element is not a well-formed path"),
          );
        } else {
          let $3 = $2.tail;
          if ($3 instanceof $Empty) {
            return new Error(
              new BadDrawing("some element is not a well-formed path"),
            );
          } else if ($3.tail instanceof $Empty) {
            let $4 = $1.head;
            if ($4 instanceof VInt) {
              let $5 = $2.head;
              if ($5 instanceof VInt) {
                let $6 = $3.head;
                if ($6 instanceof VInt && v.tag === "Path") {
                  let shape = $.head;
                  let start = $4[0];
                  let end = $5[0];
                  let thickness = $6[0];
                  return $result.try$(
                    to_shape(shape),
                    (s) => {
                      return new Ok(
                        new Path(
                          s,
                          $int.to_float(start),
                          $int.to_float(end),
                          $int.to_float(thickness),
                        ),
                      );
                    },
                  );
                } else {
                  return new Error(
                    new BadDrawing("some element is not a well-formed path"),
                  );
                }
              } else {
                return new Error(
                  new BadDrawing("some element is not a well-formed path"),
                );
              }
            } else {
              return new Error(
                new BadDrawing("some element is not a well-formed path"),
              );
            }
          } else {
            return new Error(
              new BadDrawing("some element is not a well-formed path"),
            );
          }
        }
      }
    }
  } else {
    return new Error(new BadDrawing("some element is not a well-formed path"));
  }
}

/**
 * Call the program's draw function on shape_slider, returning its list of
 * paths or the evaluation error, so the app can show failures.
 */
export function try_draw(shape_slider, global) {
  let $ = $evaluator.run(
    "draw",
    listPrepend(new VInt(shape_slider), $List$Empty$const),
    global,
  );
  if ($ instanceof Ok) {
    let $1 = $[0];
    if ($1 instanceof VList) {
      let items = $1[0];
      let $2 = $list.length(items) > $limits.path_limit;
      if ($2) {
        return new Error(EvalError$PathLimit$const);
      } else {
        return $list.try_map(items, to_path);
      }
    } else {
      return new Error(new BadDrawing("return value of draw is not a list"));
    }
  } else {
    return $;
  }
}
