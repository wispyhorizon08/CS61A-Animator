//// The drawing Path types produced by the evaluator and rendered by the
//// animator.
////
//// The canvas maps a 1000-wide box centred on the origin onto its full size, and
//// x, y, and thickness are all in those units.

/// A point in world coordinates.
pub type Point {
  Point(x: Float, y: Float)
}

pub type Shape {
  Line(start: Point, end: Point)
  // commands is the turtle program (character codes). step is the length of F.
  // turn is how many degrees + and - rotate. 0 degrees faces up.
  // x and y are the point the turtle starts from.
  TurtlePath(commands: List(Int), step: Float, turn: Float, x: Float, y: Float)
  // dash lengths are in world units. An empty dash is a solid line.
  // color is a "#rrggbb" string.
  StyledLine(
    start: Point,
    end: Point,
    color: String,
    width: Float,
    dash: List(Float),
  )
  GradientPolygon(vertices: List(Point), start_color: String, end_color: String)
  QuadraticBezier(p0: Point, p1: Point, p2: Point)
  CubicBezier(p0: Point, p1: Point, p2: Point, p3: Point)
}

pub type Path {
  // start and end are the times (in tenths of a second) between which the path is
  // drawn: the reveal runs linearly from nothing at start to the complete shape at
  // end. A path with end <= start appears complete the moment it starts.
  Path(shape: Shape, start: Float, end: Float, thickness: Float)
}
