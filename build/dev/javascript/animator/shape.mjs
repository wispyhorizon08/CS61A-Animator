//# sourceMappingURL=shape.mjs.map
import { CustomType as $CustomType } from "./gleam.mjs";

export class Point extends $CustomType {
  constructor(x, y) {
    super();
    this.x = x;
    this.y = y;
  }
}
export const Point$Point = (x, y) => new Point(x, y);
export const Point$isPoint = (value) => value instanceof Point;
export const Point$Point$x = (value) => value.x;
export const Point$Point$0 = (value) => value.x;
export const Point$Point$y = (value) => value.y;
export const Point$Point$1 = (value) => value.y;

export class Line extends $CustomType {
  constructor(start, end) {
    super();
    this.start = start;
    this.end = end;
  }
}
export const Shape$Line = (start, end) => new Line(start, end);
export const Shape$isLine = (value) => value instanceof Line;
export const Shape$Line$start = (value) => value.start;
export const Shape$Line$0 = (value) => value.start;
export const Shape$Line$end = (value) => value.end;
export const Shape$Line$1 = (value) => value.end;

export class TurtlePath extends $CustomType {
  constructor(commands, step, turn, x, y) {
    super();
    this.commands = commands;
    this.step = step;
    this.turn = turn;
    this.x = x;
    this.y = y;
  }
}
export const Shape$TurtlePath = (commands, step, turn, x, y) =>
  new TurtlePath(commands, step, turn, x, y);
export const Shape$isTurtlePath = (value) => value instanceof TurtlePath;
export const Shape$TurtlePath$commands = (value) => value.commands;
export const Shape$TurtlePath$0 = (value) => value.commands;
export const Shape$TurtlePath$step = (value) => value.step;
export const Shape$TurtlePath$1 = (value) => value.step;
export const Shape$TurtlePath$turn = (value) => value.turn;
export const Shape$TurtlePath$2 = (value) => value.turn;
export const Shape$TurtlePath$x = (value) => value.x;
export const Shape$TurtlePath$3 = (value) => value.x;
export const Shape$TurtlePath$y = (value) => value.y;
export const Shape$TurtlePath$4 = (value) => value.y;

export class StyledLine extends $CustomType {
  constructor(start, end, color, width, dash) {
    super();
    this.start = start;
    this.end = end;
    this.color = color;
    this.width = width;
    this.dash = dash;
  }
}
export const Shape$StyledLine = (start, end, color, width, dash) =>
  new StyledLine(start, end, color, width, dash);
export const Shape$isStyledLine = (value) => value instanceof StyledLine;
export const Shape$StyledLine$start = (value) => value.start;
export const Shape$StyledLine$0 = (value) => value.start;
export const Shape$StyledLine$end = (value) => value.end;
export const Shape$StyledLine$1 = (value) => value.end;
export const Shape$StyledLine$color = (value) => value.color;
export const Shape$StyledLine$2 = (value) => value.color;
export const Shape$StyledLine$width = (value) => value.width;
export const Shape$StyledLine$3 = (value) => value.width;
export const Shape$StyledLine$dash = (value) => value.dash;
export const Shape$StyledLine$4 = (value) => value.dash;

export class GradientPolygon extends $CustomType {
  constructor(vertices, start_color, end_color) {
    super();
    this.vertices = vertices;
    this.start_color = start_color;
    this.end_color = end_color;
  }
}
export const Shape$GradientPolygon = (vertices, start_color, end_color) =>
  new GradientPolygon(vertices, start_color, end_color);
export const Shape$isGradientPolygon = (value) =>
  value instanceof GradientPolygon;
export const Shape$GradientPolygon$vertices = (value) => value.vertices;
export const Shape$GradientPolygon$0 = (value) => value.vertices;
export const Shape$GradientPolygon$start_color = (value) => value.start_color;
export const Shape$GradientPolygon$1 = (value) => value.start_color;
export const Shape$GradientPolygon$end_color = (value) => value.end_color;
export const Shape$GradientPolygon$2 = (value) => value.end_color;

export class QuadraticBezier extends $CustomType {
  constructor(p0, p1, p2) {
    super();
    this.p0 = p0;
    this.p1 = p1;
    this.p2 = p2;
  }
}
export const Shape$QuadraticBezier = (p0, p1, p2) =>
  new QuadraticBezier(p0, p1, p2);
export const Shape$isQuadraticBezier = (value) =>
  value instanceof QuadraticBezier;
export const Shape$QuadraticBezier$p0 = (value) => value.p0;
export const Shape$QuadraticBezier$0 = (value) => value.p0;
export const Shape$QuadraticBezier$p1 = (value) => value.p1;
export const Shape$QuadraticBezier$1 = (value) => value.p1;
export const Shape$QuadraticBezier$p2 = (value) => value.p2;
export const Shape$QuadraticBezier$2 = (value) => value.p2;

export class CubicBezier extends $CustomType {
  constructor(p0, p1, p2, p3) {
    super();
    this.p0 = p0;
    this.p1 = p1;
    this.p2 = p2;
    this.p3 = p3;
  }
}
export const Shape$CubicBezier = (p0, p1, p2, p3) =>
  new CubicBezier(p0, p1, p2, p3);
export const Shape$isCubicBezier = (value) => value instanceof CubicBezier;
export const Shape$CubicBezier$p0 = (value) => value.p0;
export const Shape$CubicBezier$0 = (value) => value.p0;
export const Shape$CubicBezier$p1 = (value) => value.p1;
export const Shape$CubicBezier$1 = (value) => value.p1;
export const Shape$CubicBezier$p2 = (value) => value.p2;
export const Shape$CubicBezier$2 = (value) => value.p2;
export const Shape$CubicBezier$p3 = (value) => value.p3;
export const Shape$CubicBezier$3 = (value) => value.p3;

export class Path extends $CustomType {
  constructor(shape, start, end, thickness) {
    super();
    this.shape = shape;
    this.start = start;
    this.end = end;
    this.thickness = thickness;
  }
}
export const Path$Path = (shape, start, end, thickness) =>
  new Path(shape, start, end, thickness);
export const Path$isPath = (value) => value instanceof Path;
export const Path$Path$shape = (value) => value.shape;
export const Path$Path$0 = (value) => value.shape;
export const Path$Path$start = (value) => value.start;
export const Path$Path$1 = (value) => value.start;
export const Path$Path$end = (value) => value.end;
export const Path$Path$2 = (value) => value.end;
export const Path$Path$thickness = (value) => value.thickness;
export const Path$Path$3 = (value) => value.thickness;
