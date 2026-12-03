//# sourceMappingURL=builtins.mjs.map
import * as $dict from "../gleam_stdlib/gleam/dict.mjs";
import * as $float from "../gleam_stdlib/gleam/float.mjs";
import * as $int from "../gleam_stdlib/gleam/int.mjs";
import * as $list from "../gleam_stdlib/gleam/list.mjs";
import * as $result from "../gleam_stdlib/gleam/result.mjs";
import * as $errors from "./errors.mjs";
import { TypeError } from "./errors.mjs";
import * as $evaluator from "./evaluator.mjs";
import { Builtin, VBool, VData, VFunc, VInt, VList, apply } from "./evaluator.mjs";
import {
  Ok,
  Error,
  Empty as $Empty,
  List$Empty$const as $List$Empty$const,
  prepend as listPrepend,
  makeError,
  remainderInt,
  divideFloat,
  divideInt,
} from "./gleam.mjs";
import * as $limits from "./limits.mjs";
import * as $mutable_dict from "./mutable_dict.mjs";

const FILEPATH = "src\\builtins.gleam";

function expects(name, what) {
  return new Error(new TypeError((name + " expects ") + what));
}

function builtin(name, num_args, run) {
  return [name, new VFunc(new Builtin(name, num_args, run))];
}

function list_builtins() {
  return listPrepend(
    builtin(
      "list.map",
      2,
      (args) => {
        if (args instanceof $Empty) {
          return expects("list.map", "a list and a function");
        } else {
          let $ = args.tail;
          if ($ instanceof $Empty) {
            return expects("list.map", "a list and a function");
          } else if ($.tail instanceof $Empty) {
            let $1 = args.head;
            if ($1 instanceof VList) {
              let f = $.head;
              let xs = $1[0];
              return $result.map(
                $list.try_map(
                  xs,
                  (x) => { return apply(f, listPrepend(x, $List$Empty$const)); },
                ),
                (var0) => { return new VList(var0); },
              );
            } else {
              return expects("list.map", "a list and a function");
            }
          } else {
            return expects("list.map", "a list and a function");
          }
        }
      },
    ),
    listPrepend(
      builtin(
        "list.filter",
        2,
        (args) => {
          if (args instanceof $Empty) {
            return expects("list.filter", "a list and a function");
          } else {
            let $ = args.tail;
            if ($ instanceof $Empty) {
              return expects("list.filter", "a list and a function");
            } else if ($.tail instanceof $Empty) {
              let $1 = args.head;
              if ($1 instanceof VList) {
                let keep = $.head;
                let xs = $1[0];
                return $result.map(
                  $list.try_fold(
                    xs,
                    $List$Empty$const,
                    (acc, x) => {
                      let $2 = apply(keep, listPrepend(x, $List$Empty$const));
                      if ($2 instanceof Ok) {
                        let $3 = $2[0];
                        if ($3 instanceof VBool) {
                          if ($3[0]) {
                            return new Ok(listPrepend(x, acc));
                          } else {
                            return new Ok(acc);
                          }
                        } else {
                          return new Error(
                            new TypeError(
                              "list.filter's function must return True or False",
                            ),
                          );
                        }
                      } else {
                        return $2;
                      }
                    },
                  ),
                  (kept) => { return new VList($list.reverse(kept)); },
                );
              } else {
                return expects("list.filter", "a list and a function");
              }
            } else {
              return expects("list.filter", "a list and a function");
            }
          }
        },
      ),
      listPrepend(
        builtin(
          "list.append",
          2,
          (args) => {
            if (args instanceof $Empty) {
              return expects("list.append", "two lists");
            } else {
              let $ = args.tail;
              if ($ instanceof $Empty) {
                return expects("list.append", "two lists");
              } else if ($.tail instanceof $Empty) {
                let $1 = args.head;
                if ($1 instanceof VList) {
                  let $2 = $.head;
                  if ($2 instanceof VList) {
                    let xs = $1[0];
                    let ys = $2[0];
                    $limits.charge($list.length(xs));
                    return new Ok(new VList($list.append(xs, ys)));
                  } else {
                    return expects("list.append", "two lists");
                  }
                } else {
                  return expects("list.append", "two lists");
                }
              } else {
                return expects("list.append", "two lists");
              }
            }
          },
        ),
        listPrepend(
          builtin(
            "list.length",
            1,
            (args) => {
              if (args instanceof $Empty) {
                return expects("list.length", "a list");
              } else if (args.tail instanceof $Empty) {
                let $ = args.head;
                if ($ instanceof VList) {
                  let xs = $[0];
                  let length = $list.length(xs);
                  $limits.charge(length);
                  return new Ok(new VInt(length));
                } else {
                  return expects("list.length", "a list");
                }
              } else {
                return expects("list.length", "a list");
              }
            },
          ),
          listPrepend(
            builtin(
              "list.flatten",
              1,
              (args) => {
                if (args instanceof $Empty) {
                  return expects("list.flatten", "a list of lists");
                } else if (args.tail instanceof $Empty) {
                  let $ = args.head;
                  if ($ instanceof VList) {
                    let xss = $[0];
                    return $result.try$(
                      $list.try_map(
                        xss,
                        (xs) => {
                          if (xs instanceof VList) {
                            let elements = xs[0];
                            return new Ok(elements);
                          } else {
                            return expects("list.flatten", "a list");
                          }
                        },
                      ),
                      (lists) => {
                        let total = $list.fold(
                          lists,
                          0,
                          (n, l) => { return n + $list.length(l); },
                        );
                        $limits.charge($list.length(lists) + total);
                        return new Ok(new VList($list.flatten(lists)));
                      },
                    );
                  } else {
                    return expects("list.flatten", "a list of lists");
                  }
                } else {
                  return expects("list.flatten", "a list of lists");
                }
              },
            ),
            $List$Empty$const,
          ),
        ),
      ),
    ),
  );
}

function constructors() {
  return $list.map(
    $evaluator.constructors,
    (entry) => {
      let tag = entry[0];
      let fields = entry[1];
      return builtin(
        tag,
        $list.length(fields),
        (args) => { return new Ok(new VData(tag, args)); },
      );
    },
  );
}

function int_cmp(name, op) {
  return builtin(
    name,
    2,
    (args) => {
      if (args instanceof $Empty) {
        return expects(name, "two ints");
      } else {
        let $ = args.tail;
        if ($ instanceof $Empty) {
          return expects(name, "two ints");
        } else if ($.tail instanceof $Empty) {
          let $1 = args.head;
          if ($1 instanceof VInt) {
            let $2 = $.head;
            if ($2 instanceof VInt) {
              let x = $1[0];
              let y = $2[0];
              return new Ok(new VBool(op(x, y)));
            } else {
              return expects(name, "two ints");
            }
          } else {
            return expects(name, "two ints");
          }
        } else {
          return expects(name, "two ints");
        }
      }
    },
  );
}

function int_op(name, op) {
  return builtin(
    name,
    2,
    (args) => {
      if (args instanceof $Empty) {
        return expects(name, "two ints");
      } else {
        let $ = args.tail;
        if ($ instanceof $Empty) {
          return expects(name, "two ints");
        } else if ($.tail instanceof $Empty) {
          let $1 = args.head;
          if ($1 instanceof VInt) {
            let $2 = $.head;
            if ($2 instanceof VInt) {
              let x = $1[0];
              let y = $2[0];
              return new Ok(new VInt(op(x, y)));
            } else {
              return expects(name, "two ints");
            }
          } else {
            return expects(name, "two ints");
          }
        } else {
          return expects(name, "two ints");
        }
      }
    },
  );
}

function bool_op(name, op) {
  return builtin(
    name,
    2,
    (args) => {
      if (args instanceof $Empty) {
        return expects(name, "two Bools");
      } else {
        let $ = args.tail;
        if ($ instanceof $Empty) {
          return expects(name, "two Bools");
        } else if ($.tail instanceof $Empty) {
          let $1 = args.head;
          if ($1 instanceof VBool) {
            let $2 = $.head;
            if ($2 instanceof VBool) {
              let x = $1[0];
              let y = $2[0];
              return new Ok(new VBool(op(x, y)));
            } else {
              return expects(name, "two Bools");
            }
          } else {
            return expects(name, "two Bools");
          }
        } else {
          return expects(name, "two Bools");
        }
      }
    },
  );
}

function value_equal_lists(loop$xs, loop$ys) {
  while (true) {
    let xs = loop$xs;
    let ys = loop$ys;
    if (xs instanceof $Empty) {
      if (ys instanceof $Empty) {
        return new Ok(true);
      } else {
        return new Ok(false);
      }
    } else if (ys instanceof $Empty) {
      return new Ok(false);
    } else {
      let x = xs.head;
      let rx = xs.tail;
      let y = ys.head;
      let ry = ys.tail;
      let $ = value_equal(x, y);
      if ($ instanceof Ok && $[0]) {
        loop$xs = rx;
        loop$ys = ry;
      } else {
        return $;
      }
    }
  }
}

function value_equal(a, b) {
  $limits.charge(1);
  if (a instanceof VBool && b instanceof VBool) {
    let x = a[0];
    let y = b[0];
    return new Ok(x === y);
  } else if (a instanceof VInt && b instanceof VInt) {
    let x = a[0];
    let y = b[0];
    return new Ok(x === y);
  } else if (a instanceof VList && b instanceof VList) {
    let xs = a[0];
    let ys = b[0];
    return value_equal_lists(xs, ys);
  } else if (a instanceof VData && b instanceof VData) {
    let t1 = a.tag;
    let xs = a.fields;
    let t2 = b.tag;
    let ys = b.fields;
    let $ = t1 === t2;
    if ($) {
      return value_equal_lists(xs, ys);
    } else {
      return new Ok(false);
    }
  } else {
    return new Ok(false);
  }
}

function builtin_not_eq(args) {
  if (args instanceof $Empty) {
    return expects("!=", "two values");
  } else {
    let $ = args.tail;
    if ($ instanceof $Empty) {
      return expects("!=", "two values");
    } else if ($.tail instanceof $Empty) {
      let a = args.head;
      let b = $.head;
      return $result.map(
        value_equal(a, b),
        (equal) => { return new VBool(!equal); },
      );
    } else {
      return expects("!=", "two values");
    }
  }
}

function builtin_eq(args) {
  if (args instanceof $Empty) {
    return expects("==", "two values");
  } else {
    let $ = args.tail;
    if ($ instanceof $Empty) {
      return expects("==", "two values");
    } else if ($.tail instanceof $Empty) {
      let a = args.head;
      let b = $.head;
      return $result.map(
        value_equal(a, b),
        (var0) => { return new VBool(var0); },
      );
    } else {
      return expects("==", "two values");
    }
  }
}

function cubic_at(p0, p1, p2, p3, t) {
  let u = 1.0 - t;
  let uu = u * u;
  let tt = t * t;
  let x0 = p0[0];
  let y0 = p0[1];
  let x1 = p1[0];
  let y1 = p1[1];
  let x2 = p2[0];
  let y2 = p2[1];
  let x3 = p3[0];
  let y3 = p3[1];
  return [
    ((((uu * u) * x0) + (((3.0 * uu) * t) * x1)) + (((3.0 * u) * tt) * x2)) + ((tt * t) * x3),
    ((((uu * u) * y0) + (((3.0 * uu) * t) * y1)) + (((3.0 * u) * tt) * y2)) + ((tt * t) * y3),
  ];
}

function sample_from(i, steps, at) {
  let t = divideFloat($int.to_float(i), $int.to_float(steps));
  let $ = at(t);
  let x = $[0];
  let y = $[1];
  let point = new VData(
    "Point",
    listPrepend(
      new VInt($float.round(x)),
      listPrepend(new VInt($float.round(y)), $List$Empty$const),
    ),
  );
  let $1 = i === steps;
  if ($1) {
    return listPrepend(point, $List$Empty$const);
  } else {
    return listPrepend(point, sample_from(i + 1, steps, at));
  }
}

function sample_curve(steps, at) {
  let _block;
  let $ = steps < 1;
  if ($) {
    _block = 1;
  } else {
    let $1 = steps > 64;
    if ($1) {
      _block = 64;
    } else {
      _block = steps;
    }
  }
  let steps$1 = _block;
  return sample_from(0, steps$1, at);
}

function point_of(name, v) {
  if (v instanceof VData) {
    let $ = v.fields;
    if ($ instanceof $Empty) {
      return expects(name, "points");
    } else {
      let $1 = $.tail;
      if ($1 instanceof $Empty) {
        return expects(name, "points");
      } else if ($1.tail instanceof $Empty) {
        let $2 = $.head;
        if ($2 instanceof VInt) {
          let $3 = $1.head;
          if ($3 instanceof VInt && v.tag === "Point") {
            let x = $2[0];
            let y = $3[0];
            return new Ok([$int.to_float(x), $int.to_float(y)]);
          } else {
            return expects(name, "points");
          }
        } else {
          return expects(name, "points");
        }
      } else {
        return expects(name, "points");
      }
    }
  } else {
    return expects(name, "points");
  }
}

function builtin_subdivide_cubic(args) {
  if (args instanceof $Empty) {
    return expects("subdivide_cubic", "four points and a step count");
  } else {
    let $ = args.tail;
    if ($ instanceof $Empty) {
      return expects("subdivide_cubic", "four points and a step count");
    } else {
      let $1 = $.tail;
      if ($1 instanceof $Empty) {
        return expects("subdivide_cubic", "four points and a step count");
      } else {
        let $2 = $1.tail;
        if ($2 instanceof $Empty) {
          return expects("subdivide_cubic", "four points and a step count");
        } else {
          let $3 = $2.tail;
          if ($3 instanceof $Empty) {
            return expects("subdivide_cubic", "four points and a step count");
          } else if ($3.tail instanceof $Empty) {
            let $4 = $3.head;
            if ($4 instanceof VInt) {
              let p0 = args.head;
              let p1 = $.head;
              let p2 = $1.head;
              let p3 = $2.head;
              let steps = $4[0];
              return $result.try$(
                point_of("subdivide_cubic", p0),
                (a) => {
                  return $result.try$(
                    point_of("subdivide_cubic", p1),
                    (b) => {
                      return $result.try$(
                        point_of("subdivide_cubic", p2),
                        (c) => {
                          return $result.try$(
                            point_of("subdivide_cubic", p3),
                            (d) => {
                              return new Ok(
                                new VList(
                                  sample_curve(
                                    steps,
                                    (t) => { return cubic_at(a, b, c, d, t); },
                                  ),
                                ),
                              );
                            },
                          );
                        },
                      );
                    },
                  );
                },
              );
            } else {
              return expects("subdivide_cubic", "four points and a step count");
            }
          } else {
            return expects("subdivide_cubic", "four points and a step count");
          }
        }
      }
    }
  }
}

function quad_at(p0, p1, p2, t) {
  let u = 1.0 - t;
  let x0 = p0[0];
  let y0 = p0[1];
  let x1 = p1[0];
  let y1 = p1[1];
  let x2 = p2[0];
  let y2 = p2[1];
  return [
    (((u * u) * x0) + (((2.0 * u) * t) * x1)) + ((t * t) * x2),
    (((u * u) * y0) + (((2.0 * u) * t) * y1)) + ((t * t) * y2),
  ];
}

function builtin_subdivide_quadratic(args) {
  if (args instanceof $Empty) {
    return expects("subdivide_quadratic", "three points and a step count");
  } else {
    let $ = args.tail;
    if ($ instanceof $Empty) {
      return expects("subdivide_quadratic", "three points and a step count");
    } else {
      let $1 = $.tail;
      if ($1 instanceof $Empty) {
        return expects("subdivide_quadratic", "three points and a step count");
      } else {
        let $2 = $1.tail;
        if ($2 instanceof $Empty) {
          return expects("subdivide_quadratic", "three points and a step count");
        } else if ($2.tail instanceof $Empty) {
          let $3 = $2.head;
          if ($3 instanceof VInt) {
            let p0 = args.head;
            let p1 = $.head;
            let p2 = $1.head;
            let steps = $3[0];
            return $result.try$(
              point_of("subdivide_quadratic", p0),
              (a) => {
                return $result.try$(
                  point_of("subdivide_quadratic", p1),
                  (b) => {
                    return $result.try$(
                      point_of("subdivide_quadratic", p2),
                      (c) => {
                        return new Ok(
                          new VList(
                            sample_curve(
                              steps,
                              (t) => { return quad_at(a, b, c, t); },
                            ),
                          ),
                        );
                      },
                    );
                  },
                );
              },
            );
          } else {
            return expects(
              "subdivide_quadratic",
              "three points and a step count",
            );
          }
        } else {
          return expects("subdivide_quadratic", "three points and a step count");
        }
      }
    }
  }
}

function clamp_byte(n) {
  let $ = n < 0;
  if ($) {
    return 0;
  } else {
    let $1 = n > 255;
    if ($1) {
      return 255;
    } else {
      return n;
    }
  }
}

function pack_rgb(r, g, b) {
  return (clamp_byte(r) * 65_536 + clamp_byte(g) * 256) + clamp_byte(b);
}

function builtin_lerp_color(args) {
  if (args instanceof $Empty) {
    return expects("lerp_color", "two colors and an int from 0 to 100");
  } else {
    let $ = args.tail;
    if ($ instanceof $Empty) {
      return expects("lerp_color", "two colors and an int from 0 to 100");
    } else {
      let $1 = $.tail;
      if ($1 instanceof $Empty) {
        return expects("lerp_color", "two colors and an int from 0 to 100");
      } else if ($1.tail instanceof $Empty) {
        let $2 = args.head;
        if ($2 instanceof VInt) {
          let $3 = $.head;
          if ($3 instanceof VInt) {
            let $4 = $1.head;
            if ($4 instanceof VInt) {
              let a = $2[0];
              let b = $3[0];
              let t = $4[0];
              let _block;
              let $5 = t < 0;
              if ($5) {
                _block = 0;
              } else {
                let $6 = t > 100;
                if ($6) {
                  _block = 100;
                } else {
                  _block = t;
                }
              }
              let t$1 = _block;
              let channel = (shift) => {
                let ca = $int.bitwise_shift_right(a, shift) % 256;
                let cb = $int.bitwise_shift_right(b, shift) % 256;
                return ca + (globalThis.Math.trunc(((cb - ca) * t$1) / 100));
              };
              return new Ok(
                new VInt(pack_rgb(channel(16), channel(8), channel(0))),
              );
            } else {
              return expects(
                "lerp_color",
                "two colors and an int from 0 to 100",
              );
            }
          } else {
            return expects("lerp_color", "two colors and an int from 0 to 100");
          }
        } else {
          return expects("lerp_color", "two colors and an int from 0 to 100");
        }
      } else {
        return expects("lerp_color", "two colors and an int from 0 to 100");
      }
    }
  }
}

function hue_channel(p, q, t) {
  let _block;
  let $ = t < 0.0;
  if ($) {
    _block = t + 1.0;
  } else {
    let $1 = t > 1.0;
    if ($1) {
      _block = t - 1.0;
    } else {
      _block = t;
    }
  }
  let t$1 = _block;
  let $1 = t$1 < (1.0 / 6.0);
  if ($1) {
    return p + (((q - p) * 6.0) * t$1);
  } else {
    let $2 = t$1 < 0.5;
    if ($2) {
      return q;
    } else {
      let $3 = t$1 < (2.0 / 3.0);
      if ($3) {
        return p + (((q - p) * ((2.0 / 3.0) - t$1)) * 6.0);
      } else {
        return p;
      }
    }
  }
}

function hsl_to_rgb(h, s, l) {
  let hue = ((h % 360) + 360) % 360;
  let sat = clamp_byte(globalThis.Math.trunc((s * 255) / 100));
  let light = clamp_byte(globalThis.Math.trunc((l * 255) / 100));
  if (sat === 0) {
    return pack_rgb(light, light, light);
  } else {
    let light_f = $int.to_float(light) / 255.0;
    let sat_f = $int.to_float(sat) / 255.0;
    let _block;
    let $ = light_f < 0.5;
    if ($) {
      _block = light_f * (1.0 + sat_f);
    } else {
      _block = (light_f + sat_f) - (light_f * sat_f);
    }
    let q = _block;
    let p = (2.0 * light_f) - q;
    let hk = $int.to_float(hue) / 360.0;
    return pack_rgb(
      $float.round(hue_channel(p, q, hk + (1.0 / 3.0)) * 255.0),
      $float.round(hue_channel(p, q, hk) * 255.0),
      $float.round(hue_channel(p, q, hk - (1.0 / 3.0)) * 255.0),
    );
  }
}

function builtin_hsl(args) {
  if (args instanceof $Empty) {
    return expects(
      "hsl",
      "three ints: hue 0 to 360, saturation and lightness 0 to 100",
    );
  } else {
    let $ = args.tail;
    if ($ instanceof $Empty) {
      return expects(
        "hsl",
        "three ints: hue 0 to 360, saturation and lightness 0 to 100",
      );
    } else {
      let $1 = $.tail;
      if ($1 instanceof $Empty) {
        return expects(
          "hsl",
          "three ints: hue 0 to 360, saturation and lightness 0 to 100",
        );
      } else if ($1.tail instanceof $Empty) {
        let $2 = args.head;
        if ($2 instanceof VInt) {
          let $3 = $.head;
          if ($3 instanceof VInt) {
            let $4 = $1.head;
            if ($4 instanceof VInt) {
              let h = $2[0];
              let s = $3[0];
              let l = $4[0];
              return new Ok(new VInt(hsl_to_rgb(h, s, l)));
            } else {
              return expects(
                "hsl",
                "three ints: hue 0 to 360, saturation and lightness 0 to 100",
              );
            }
          } else {
            return expects(
              "hsl",
              "three ints: hue 0 to 360, saturation and lightness 0 to 100",
            );
          }
        } else {
          return expects(
            "hsl",
            "three ints: hue 0 to 360, saturation and lightness 0 to 100",
          );
        }
      } else {
        return expects(
          "hsl",
          "three ints: hue 0 to 360, saturation and lightness 0 to 100",
        );
      }
    }
  }
}

function builtin_rgb(args) {
  if (args instanceof $Empty) {
    return expects("rgb", "three ints: red, green, and blue, each 0 to 255");
  } else {
    let $ = args.tail;
    if ($ instanceof $Empty) {
      return expects("rgb", "three ints: red, green, and blue, each 0 to 255");
    } else {
      let $1 = $.tail;
      if ($1 instanceof $Empty) {
        return expects("rgb", "three ints: red, green, and blue, each 0 to 255");
      } else if ($1.tail instanceof $Empty) {
        let $2 = args.head;
        if ($2 instanceof VInt) {
          let $3 = $.head;
          if ($3 instanceof VInt) {
            let $4 = $1.head;
            if ($4 instanceof VInt) {
              let r = $2[0];
              let g = $3[0];
              let b = $4[0];
              return new Ok(new VInt(pack_rgb(r, g, b)));
            } else {
              return expects(
                "rgb",
                "three ints: red, green, and blue, each 0 to 255",
              );
            }
          } else {
            return expects(
              "rgb",
              "three ints: red, green, and blue, each 0 to 255",
            );
          }
        } else {
          return expects(
            "rgb",
            "three ints: red, green, and blue, each 0 to 255",
          );
        }
      } else {
        return expects("rgb", "three ints: red, green, and blue, each 0 to 255");
      }
    }
  }
}

function push_rev(to, acc) {
  return $list.fold(to, acc, (acc, code) => { return listPrepend(code, acc); });
}

function is_prefix(loop$prefix, loop$symbols) {
  while (true) {
    let prefix = loop$prefix;
    let symbols = loop$symbols;
    if (prefix instanceof $Empty) {
      return true;
    } else {
      let p = prefix.head;
      let ps = prefix.tail;
      if (symbols instanceof $Empty) {
        return false;
      } else {
        let s = symbols.head;
        if (p === s) {
          let ss = symbols.tail;
          loop$prefix = ps;
          loop$symbols = ss;
        } else {
          return false;
        }
      }
    }
  }
}

function best_rule(loop$symbols, loop$rules, loop$best) {
  while (true) {
    let symbols = loop$symbols;
    let rules = loop$rules;
    let best = loop$best;
    if (rules instanceof $Empty) {
      return best;
    } else {
      let rest = rules.tail;
      let from = rules.head[0];
      let to = rules.head[1];
      let n = $list.length(from);
      let _block;
      let $ = is_prefix(from, symbols);
      if ($) {
        if (best instanceof Ok) {
          let best_n = best[0][0];
          if (n > best_n) {
            _block = new Ok([n, to]);
          } else {
            _block = best;
          }
        } else {
          _block = new Ok([n, to]);
        }
      } else {
        _block = best;
      }
      let better = _block;
      loop$symbols = symbols;
      loop$rules = rest;
      loop$best = better;
    }
  }
}

function rewrite(loop$symbols, loop$rules, loop$acc) {
  while (true) {
    let symbols = loop$symbols;
    let rules = loop$rules;
    let acc = loop$acc;
    if (symbols instanceof $Empty) {
      return $list.reverse(acc);
    } else {
      let $ = best_rule(symbols, rules, new Error(undefined));
      if ($ instanceof Ok) {
        let n = $[0][0];
        let to = $[0][1];
        loop$symbols = $list.drop(symbols, n);
        loop$rules = rules;
        loop$acc = push_rev(to, acc);
      } else {
        let head;
        let rest;
        if (symbols instanceof $Empty) {
          throw makeError(
            "let_assert",
            FILEPATH,
            "builtins",
            318,
            "rewrite",
            "Pattern match failed, no pattern matched the value.",
            {
              value: symbols,
              start: 10802,
              end: 10837,
              pattern_start: 10813,
              pattern_end: 10827
            }
          )
        } else {
          head = symbols.head;
          rest = symbols.tail;
        }
        loop$symbols = rest;
        loop$rules = rules;
        loop$acc = listPrepend(head, acc);
      }
    }
  }
}

function expand_n(loop$symbols, loop$rules, loop$n) {
  while (true) {
    let symbols = loop$symbols;
    let rules = loop$rules;
    let n = loop$n;
    let $ = n <= 0;
    if ($) {
      return symbols;
    } else {
      let next = rewrite(symbols, rules, $List$Empty$const);
      let $1 = $list.length(next) > 12_000;
      if ($1) {
        return symbols;
      } else {
        $limits.charge($list.length(next));
        loop$symbols = next;
        loop$rules = rules;
        loop$n = n - 1;
      }
    }
  }
}

function code_list(name, values) {
  return $list.try_map(
    values,
    (v) => {
      if (v instanceof VInt) {
        let n = v[0];
        return new Ok(n);
      } else {
        return expects(name, "a string");
      }
    },
  );
}

function parse_rules(rules) {
  return $list.try_map(
    rules,
    (rule) => {
      if (rule instanceof VList) {
        let $ = rule[0];
        if ($ instanceof $Empty) {
          return expects("expand", "rules that are lists of two strings");
        } else {
          let $1 = $.tail;
          if ($1 instanceof $Empty) {
            return expects("expand", "rules that are lists of two strings");
          } else if ($1.tail instanceof $Empty) {
            let $2 = $.head;
            if ($2 instanceof VList) {
              let $3 = $1.head;
              if ($3 instanceof VList) {
                let from = $2[0];
                let to = $3[0];
                return $result.try$(
                  code_list("expand", from),
                  (f) => {
                    return $result.try$(
                      code_list("expand", to),
                      (t) => {
                        if (f instanceof $Empty) {
                          return expects(
                            "expand",
                            "rules whose left side is not empty",
                          );
                        } else {
                          return new Ok([f, t]);
                        }
                      },
                    );
                  },
                );
              } else {
                return expects("expand", "rules that are lists of two strings");
              }
            } else {
              return expects("expand", "rules that are lists of two strings");
            }
          } else {
            return expects("expand", "rules that are lists of two strings");
          }
        }
      } else {
        return expects("expand", "rules that are lists of two strings");
      }
    },
  );
}

function builtin_expand(args) {
  if (args instanceof $Empty) {
    return expects("expand", "a string, a list of [from, to] rules, and an int");
  } else {
    let $ = args.tail;
    if ($ instanceof $Empty) {
      return expects(
        "expand",
        "a string, a list of [from, to] rules, and an int",
      );
    } else {
      let $1 = $.tail;
      if ($1 instanceof $Empty) {
        return expects(
          "expand",
          "a string, a list of [from, to] rules, and an int",
        );
      } else if ($1.tail instanceof $Empty) {
        let $2 = args.head;
        if ($2 instanceof VList) {
          let $3 = $.head;
          if ($3 instanceof VList) {
            let $4 = $1.head;
            if ($4 instanceof VInt) {
              let axiom = $2[0];
              let rules = $3[0];
              let n = $4[0];
              return $result.try$(
                code_list("expand", axiom),
                (symbols) => {
                  return $result.try$(
                    parse_rules(rules),
                    (parsed) => {
                      let _block;
                      let $5 = n < 0;
                      if ($5) {
                        _block = 0;
                      } else {
                        let $6 = n > 8;
                        if ($6) {
                          _block = 8;
                        } else {
                          _block = n;
                        }
                      }
                      let rounds = _block;
                      return new Ok(
                        new VList(
                          $list.map(
                            expand_n(symbols, parsed, rounds),
                            (var0) => { return new VInt(var0); },
                          ),
                        ),
                      );
                    },
                  );
                },
              );
            } else {
              return expects(
                "expand",
                "a string, a list of [from, to] rules, and an int",
              );
            }
          } else {
            return expects(
              "expand",
              "a string, a list of [from, to] rules, and an int",
            );
          }
        } else {
          return expects(
            "expand",
            "a string, a list of [from, to] rules, and an int",
          );
        }
      } else {
        return expects(
          "expand",
          "a string, a list of [from, to] rules, and an int",
        );
      }
    }
  }
}

function builtin_abs(args) {
  if (args instanceof $Empty) {
    return expects("abs", "one int");
  } else if (args.tail instanceof $Empty) {
    let $ = args.head;
    if ($ instanceof VInt) {
      let n = $[0];
      return new Ok(new VInt($int.absolute_value(n)));
    } else {
      return expects("abs", "one int");
    }
  } else {
    return expects("abs", "one int");
  }
}

function builtin_random(args) {
  if (args instanceof $Empty) {
    return expects("random", "two ints");
  } else {
    let $ = args.tail;
    if ($ instanceof $Empty) {
      return expects("random", "two ints");
    } else if ($.tail instanceof $Empty) {
      let $1 = args.head;
      if ($1 instanceof VInt) {
        let $2 = $.head;
        if ($2 instanceof VInt) {
          let min = $1[0];
          let max = $2[0];
          let $3 = max <= min;
          if ($3) {
            return new Ok(new VInt(min));
          } else {
            return new Ok(
              new VInt(
                min + $float.truncate(
                  $float.random() * $int.to_float(max - min),
                ),
              ),
            );
          }
        } else {
          return expects("random", "two ints");
        }
      } else {
        return expects("random", "two ints");
      }
    } else {
      return expects("random", "two ints");
    }
  }
}

function builtins() {
  return $dict.from_list(
    listPrepend(
      builtin("random", 2, builtin_random),
      listPrepend(
        builtin("abs", 1, builtin_abs),
        listPrepend(
          builtin("expand", 3, builtin_expand),
          listPrepend(
            builtin("rgb", 3, builtin_rgb),
            listPrepend(
              builtin("hsl", 3, builtin_hsl),
              listPrepend(
                builtin("lerp_color", 3, builtin_lerp_color),
                listPrepend(
                  builtin("subdivide_quadratic", 4, builtin_subdivide_quadratic),
                  listPrepend(
                    builtin("subdivide_cubic", 5, builtin_subdivide_cubic),
                    listPrepend(
                      builtin("==", 2, builtin_eq),
                      listPrepend(
                        builtin("!=", 2, builtin_not_eq),
                        listPrepend(
                          bool_op("&&", (x, y) => { return x && y; }),
                          listPrepend(
                            bool_op("||", (x, y) => { return x || y; }),
                            listPrepend(
                              int_op("+", (x, y) => { return x + y; }),
                              listPrepend(
                                int_op("-", (x, y) => { return x - y; }),
                                listPrepend(
                                  int_op("*", (x, y) => { return x * y; }),
                                  listPrepend(
                                    int_op(
                                      "/",
                                      (x, y) => { return divideInt(x, y); },
                                    ),
                                    listPrepend(
                                      int_op(
                                        "%",
                                        (x, y) => { return remainderInt(x, y); },
                                      ),
                                      listPrepend(
                                        int_cmp(
                                          "<",
                                          (x, y) => { return x < y; },
                                        ),
                                        listPrepend(
                                          int_cmp(
                                            ">",
                                            (x, y) => { return x > y; },
                                          ),
                                          listPrepend(
                                            int_cmp(
                                              "<=",
                                              (x, y) => { return x <= y; },
                                            ),
                                            listPrepend(
                                              int_cmp(
                                                ">=",
                                                (x, y) => { return x >= y; },
                                              ),
                                              $list.append(
                                                constructors(),
                                                list_builtins(),
                                              ),
                                            ),
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

/**
 * A new global frame that binds the built-ins, ready for
 * parser.parse_program to add a program's functions.
 */
export function global_frame() {
  let frame = $mutable_dict.new$();
  let bind = (name, value) => {
    return $mutable_dict.insert(frame, name, value);
  };
  $dict.each(builtins(), bind);
  return frame;
}
