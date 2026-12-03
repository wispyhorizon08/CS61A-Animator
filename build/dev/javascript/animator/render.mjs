//# sourceMappingURL=render.mjs.map
import * as $float from "../gleam_stdlib/gleam/float.mjs";
import * as $int from "../gleam_stdlib/gleam/int.mjs";
import * as $list from "../gleam_stdlib/gleam/list.mjs";
import {
  setDrawing as set_drawing,
  setSpeed as set_speed,
  resetClock as reset_clock,
} from "./canvas.mjs";
import {
  Ok,
  Error,
  Empty as $Empty,
  List$Empty$const as $List$Empty$const,
  prepend as listPrepend,
  CustomType as $CustomType,
  divideFloat,
} from "./gleam.mjs";
import * as $shape from "./shape.mjs";
import {
  CubicBezier,
  GradientPolygon,
  Line,
  Point,
  QuadraticBezier,
  StyledLine,
  TurtlePath,
} from "./shape.mjs";

export { reset_clock, set_drawing, set_speed };

export class RenderPath extends $CustomType {
  constructor(points, thickness, color, end_color, dash, start, end) {
    super();
    this.points = points;
    this.thickness = thickness;
    this.color = color;
    this.end_color = end_color;
    this.dash = dash;
    this.start = start;
    this.end = end;
  }
}
export const RenderPath$RenderPath = (points, thickness, color, end_color, dash, start, end) =>
  new RenderPath(points, thickness, color, end_color, dash, start, end);
export const RenderPath$isRenderPath = (value) => value instanceof RenderPath;
export const RenderPath$RenderPath$points = (value) => value.points;
export const RenderPath$RenderPath$0 = (value) => value.points;
export const RenderPath$RenderPath$thickness = (value) => value.thickness;
export const RenderPath$RenderPath$1 = (value) => value.thickness;
export const RenderPath$RenderPath$color = (value) => value.color;
export const RenderPath$RenderPath$2 = (value) => value.color;
export const RenderPath$RenderPath$end_color = (value) => value.end_color;
export const RenderPath$RenderPath$3 = (value) => value.end_color;
export const RenderPath$RenderPath$dash = (value) => value.dash;
export const RenderPath$RenderPath$4 = (value) => value.dash;
export const RenderPath$RenderPath$start = (value) => value.start;
export const RenderPath$RenderPath$5 = (value) => value.start;
export const RenderPath$RenderPath$end = (value) => value.end;
export const RenderPath$RenderPath$6 = (value) => value.end;

const fit_span = 800.0;

function plain(points, thickness, color, dash, start, end) {
  return new RenderPath(points, thickness, color, "", dash, start, end);
}

function finish_stroke(stroke, strokes) {
  let $ = $list.length(stroke) >= 2;
  if ($) {
    return listPrepend($list.reverse(stroke), strokes);
  } else {
    return strokes;
  }
}

function bounds(strokes) {
  return $list.fold(
    strokes,
    new Error(undefined),
    (acc, stroke) => {
      return $list.fold(
        stroke,
        acc,
        (acc, point) => {
          if (acc instanceof Ok) {
            let min_x = acc[0][0];
            let max_x = acc[0][1];
            let min_y = acc[0][2];
            let max_y = acc[0][3];
            return new Ok(
              [
                $float.min(min_x, point.x),
                $float.max(max_x, point.x),
                $float.min(min_y, point.y),
                $float.max(max_y, point.y),
              ],
            );
          } else {
            return new Ok([point.x, point.x, point.y, point.y]);
          }
        },
      );
    },
  );
}

function fit(strokes) {
  let $ = bounds(strokes);
  if ($ instanceof Ok) {
    let min_x = $[0][0];
    let max_x = $[0][1];
    let min_y = $[0][2];
    let max_y = $[0][3];
    let width = max_x - min_x;
    let height = max_y - min_y;
    let _block;
    let $1 = width > height;
    if ($1) {
      _block = width;
    } else {
      _block = height;
    }
    let span = _block;
    let _block$1;
    let $2 = span > 0.0;
    if ($2) {
      _block$1 = divideFloat(fit_span, span);
    } else {
      _block$1 = 1.0;
    }
    let scale = _block$1;
    let cx = (min_x + max_x) / 2.0;
    let cy = (min_y + max_y) / 2.0;
    return $list.map(
      strokes,
      (stroke) => {
        return $list.map(
          stroke,
          (point) => {
            return new Point((point.x - cx) * scale, (point.y - cy) * scale);
          },
        );
      },
    );
  } else {
    return strokes;
  }
}

function cos_rad(x) {
  let x2 = x * x;
  let t1 = x2 / 2.0;
  let t2 = ((t1 * x2)) / 12.0;
  let t3 = ((t2 * x2)) / 30.0;
  let t4 = ((t3 * x2)) / 56.0;
  let t5 = ((t4 * x2)) / 90.0;
  return ((((1.0 - t1) + t2) - t3) + t4) - t5;
}

function cos_deg(deg) {
  let d = ((deg % 360) + 360) % 360;
  if (d === 0) {
    return 1.0;
  } else if (d === 90) {
    return 0.0;
  } else if (d === 180) {
    return -1.0;
  } else if (d === 270) {
    return 0.0;
  } else {
    let _block;
    let $ = d < 180;
    if ($) {
      let $1 = d < 90;
      if ($1) {
        _block = d;
      } else {
        _block = 180 - d;
      }
    } else {
      let $1 = d < 270;
      if ($1) {
        _block = d - 180;
      } else {
        _block = 360 - d;
      }
    }
    let acute = _block;
    let _block$1;
    let $1 = (d > 90) && (d < 270);
    if ($1) {
      _block$1 = -1.0;
    } else {
      _block$1 = 1.0;
    }
    let sign = _block$1;
    return sign * cos_rad($int.to_float(acute) * 0.01745329251994);
  }
}

function sin_deg(deg) {
  return cos_deg(deg - 90);
}

function forward(x, y, heading, step) {
  return [x - (sin_deg(heading) * step), y - (cos_deg(heading) * step)];
}

function walk(
  loop$commands,
  loop$x,
  loop$y,
  loop$heading,
  loop$stroke,
  loop$strokes,
  loop$step,
  loop$turn,
  loop$stop_at_pop
) {
  while (true) {
    let commands = loop$commands;
    let x = loop$x;
    let y = loop$y;
    let heading = loop$heading;
    let stroke = loop$stroke;
    let strokes = loop$strokes;
    let step = loop$step;
    let turn = loop$turn;
    let stop_at_pop = loop$stop_at_pop;
    if (commands instanceof $Empty) {
      return [commands, x, y, heading, stroke, strokes];
    } else {
      let $ = commands.head;
      if ($ === 93 && stop_at_pop) {
        let rest = commands.tail;
        return [
          rest,
          x,
          y,
          heading,
          $List$Empty$const,
          finish_stroke(stroke, strokes),
        ];
      } else if ($ === 91) {
        let rest = commands.tail;
        let $1 = walk(
          rest,
          x,
          y,
          heading,
          $List$Empty$const,
          finish_stroke(stroke, strokes),
          step,
          turn,
          true,
        );
        let after = $1[0];
        let inner = $1[5];
        loop$commands = after;
        loop$x = x;
        loop$y = y;
        loop$heading = heading;
        loop$stroke = $List$Empty$const;
        loop$strokes = inner;
        loop$step = step;
        loop$turn = turn;
        loop$stop_at_pop = stop_at_pop;
      } else if ($ === 70) {
        let rest = commands.tail;
        let _block;
        if (stroke instanceof $Empty) {
          _block = listPrepend(new Point(x, y), $List$Empty$const);
        } else {
          _block = stroke;
        }
        let stroke$1 = _block;
        let $1 = forward(x, y, heading, step);
        let nx = $1[0];
        let ny = $1[1];
        loop$commands = rest;
        loop$x = nx;
        loop$y = ny;
        loop$heading = heading;
        loop$stroke = listPrepend(new Point(nx, ny), stroke$1);
        loop$strokes = strokes;
        loop$step = step;
        loop$turn = turn;
        loop$stop_at_pop = stop_at_pop;
      } else if ($ === 102) {
        let rest = commands.tail;
        let $1 = forward(x, y, heading, step);
        let nx = $1[0];
        let ny = $1[1];
        loop$commands = rest;
        loop$x = nx;
        loop$y = ny;
        loop$heading = heading;
        loop$stroke = $List$Empty$const;
        loop$strokes = finish_stroke(stroke, strokes);
        loop$step = step;
        loop$turn = turn;
        loop$stop_at_pop = stop_at_pop;
      } else if ($ === 43) {
        let rest = commands.tail;
        loop$commands = rest;
        loop$x = x;
        loop$y = y;
        loop$heading = heading + turn;
        loop$stroke = stroke;
        loop$strokes = strokes;
        loop$step = step;
        loop$turn = turn;
        loop$stop_at_pop = stop_at_pop;
      } else if ($ === 45) {
        let rest = commands.tail;
        loop$commands = rest;
        loop$x = x;
        loop$y = y;
        loop$heading = heading - turn;
        loop$stroke = stroke;
        loop$strokes = strokes;
        loop$step = step;
        loop$turn = turn;
        loop$stop_at_pop = stop_at_pop;
      } else {
        let rest = commands.tail;
        loop$commands = rest;
        loop$x = x;
        loop$y = y;
        loop$heading = heading;
        loop$stroke = stroke;
        loop$strokes = strokes;
        loop$step = step;
        loop$turn = turn;
        loop$stop_at_pop = stop_at_pop;
      }
    }
  }
}

function turtle(commands, _, turn, x, y) {
  let done = walk(
    commands,
    x,
    y,
    0,
    $List$Empty$const,
    $List$Empty$const,
    1.0,
    $float.round(turn),
    false,
  );
  let stroke = done[4];
  let strokes = done[5];
  return fit($list.reverse(finish_stroke(stroke, strokes)));
}

function sample_from(i, steps, at) {
  let t = divideFloat($int.to_float(i), $int.to_float(steps));
  let $ = i === steps;
  if ($) {
    return listPrepend(at(t), $List$Empty$const);
  } else {
    return listPrepend(at(t), sample_from(i + 1, steps, at));
  }
}

function sample(steps, at) {
  return sample_from(0, steps, at);
}

function sample_cubic(p0, p1, p2, p3, steps) {
  return sample(
    steps,
    (t) => {
      let u = 1.0 - t;
      let uu = u * u;
      let tt = t * t;
      return new Point(
        ((((uu * u) * p0.x) + (((3.0 * uu) * t) * p1.x)) + (((3.0 * u) * tt) * p2.x)) + ((tt * t) * p3.x),
        ((((uu * u) * p0.y) + (((3.0 * uu) * t) * p1.y)) + (((3.0 * u) * tt) * p2.y)) + ((tt * t) * p3.y),
      );
    },
  );
}

function sample_quad(p0, p1, p2, steps) {
  return sample(
    steps,
    (t) => {
      let u = 1.0 - t;
      return new Point(
        (((u * u) * p0.x) + (((2.0 * u) * t) * p1.x)) + ((t * t) * p2.x),
        (((u * u) * p0.y) + (((2.0 * u) * t) * p1.y)) + ((t * t) * p2.y),
      );
    },
  );
}

function close_polygon(vertices) {
  if (vertices instanceof $Empty) {
    return vertices;
  } else {
    let first = vertices.head;
    return $list.append(vertices, listPrepend(first, $List$Empty$const));
  }
}

/**
 * One user path can be several strokes (a turtle lifts the pen at branches).
 */
export function render_path(path, color) {
  let $ = path.shape;
  if ($ instanceof Line) {
    let a = $.start;
    let b = $.end;
    return listPrepend(
      plain(
        listPrepend(a, listPrepend(b, $List$Empty$const)),
        path.thickness,
        color,
        $List$Empty$const,
        path.start,
        path.end,
      ),
      $List$Empty$const,
    );
  } else if ($ instanceof TurtlePath) {
    let commands = $.commands;
    let step = $.step;
    let turn = $.turn;
    let x = $.x;
    let y = $.y;
    return $list.map(
      turtle(commands, step, turn, x, y),
      (stroke) => {
        return plain(
          stroke,
          path.thickness,
          color,
          $List$Empty$const,
          path.start,
          path.end,
        );
      },
    );
  } else if ($ instanceof StyledLine) {
    let a = $.start;
    let b = $.end;
    let shape_color = $.color;
    let width = $.width;
    let dash = $.dash;
    return listPrepend(
      plain(
        listPrepend(a, listPrepend(b, $List$Empty$const)),
        width,
        shape_color,
        dash,
        path.start,
        path.end,
      ),
      $List$Empty$const,
    );
  } else if ($ instanceof GradientPolygon) {
    let vertices = $.vertices;
    let start_color = $.start_color;
    let end_color = $.end_color;
    return listPrepend(
      new RenderPath(
        close_polygon(vertices),
        path.thickness,
        start_color,
        end_color,
        $List$Empty$const,
        path.start,
        path.end,
      ),
      $List$Empty$const,
    );
  } else if ($ instanceof QuadraticBezier) {
    let p0 = $.p0;
    let p1 = $.p1;
    let p2 = $.p2;
    return listPrepend(
      plain(
        sample_quad(p0, p1, p2, 24),
        path.thickness,
        color,
        $List$Empty$const,
        path.start,
        path.end,
      ),
      $List$Empty$const,
    );
  } else {
    let p0 = $.p0;
    let p1 = $.p1;
    let p2 = $.p2;
    let p3 = $.p3;
    return listPrepend(
      plain(
        sample_cubic(p0, p1, p2, p3, 24),
        path.thickness,
        color,
        $List$Empty$const,
        path.start,
        path.end,
      ),
      $List$Empty$const,
    );
  }
}
