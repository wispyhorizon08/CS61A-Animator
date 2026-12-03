//# sourceMappingURL=data.mjs.map
import * as $int from "../gleam_stdlib/gleam/int.mjs";
import * as $list from "../gleam_stdlib/gleam/list.mjs";
import * as $result from "../gleam_stdlib/gleam/result.mjs";
import * as $string from "../gleam_stdlib/gleam/string.mjs";
import {
  storageGet as storage_get,
  storageSet as storage_set,
  promptDrawingName as prompt_drawing_name,
} from "./data_ffi.mjs";
import * as $examples from "./examples.mjs";
import {
  Ok,
  Error,
  Empty as $Empty,
  List$Empty$const as $List$Empty$const,
  prepend as listPrepend,
  CustomType as $CustomType,
} from "./gleam.mjs";

export { prompt_drawing_name, storage_get, storage_set };

export class Drawing extends $CustomType {
  constructor(name, source) {
    super();
    this.name = name;
    this.source = source;
  }
}
export const Drawing$Drawing = (name, source) => new Drawing(name, source);
export const Drawing$isDrawing = (value) => value instanceof Drawing;
export const Drawing$Drawing$name = (value) => value.name;
export const Drawing$Drawing$0 = (value) => value.name;
export const Drawing$Drawing$source = (value) => value.source;
export const Drawing$Drawing$1 = (value) => value.source;

export class Library extends $CustomType {
  constructor(drawings, current) {
    super();
    this.drawings = drawings;
    this.current = current;
  }
}
export const Library$Library = (drawings, current) =>
  new Library(drawings, current);
export const Library$isLibrary = (value) => value instanceof Library;
export const Library$Library$drawings = (value) => value.drawings;
export const Library$Library$0 = (value) => value.drawings;
export const Library$Library$current = (value) => value.current;
export const Library$Library$1 = (value) => value.current;

const storage_key = "animator-drawings";

/**
 * Source given to a drawing the user just created.
 */
export const blank_source = "fn draw(shape_slider: Int) -> List(Path) {\n  []\n}\n";

/**
 * The examples, with the first one open. Used when nothing is saved yet.
 */
export function starter() {
  return new Library(
    $list.map(
      $examples.all,
      (pair) => {
        let name = pair[0];
        let source = pair[1];
        return new Drawing(name, source);
      },
    ),
    0,
  );
}

function take_graphemes(loop$text, loop$n, loop$acc) {
  while (true) {
    let text = loop$text;
    let n = loop$n;
    let acc = loop$acc;
    if (n === 0) {
      return new Ok([acc, text]);
    } else {
      let $ = $string.pop_grapheme(text);
      if ($ instanceof Ok) {
        let grapheme = $[0][0];
        let rest = $[0][1];
        loop$text = rest;
        loop$n = n - 1;
        loop$acc = acc + grapheme;
      } else {
        return new Error(undefined);
      }
    }
  }
}

function take_line(text) {
  return $string.split_once(text, "\n");
}

function take_chunk(text) {
  return $result.try$(
    take_line(text),
    (_use0) => {
      let len_text = _use0[0];
      let rest = _use0[1];
      return $result.try$(
        $int.parse(len_text),
        (n) => {
          let $ = n >= 0;
          if ($) {
            return $result.try$(
              take_graphemes(rest, n, ""),
              (_use0) => {
                let chunk$1 = _use0[0];
                let after = _use0[1];
                let $1 = $string.pop_grapheme(after);
                if ($1 instanceof Ok && $1[0][0] === "\n") {
                  let rest$1 = $1[0][1];
                  return new Ok([chunk$1, rest$1]);
                } else {
                  return new Error(undefined);
                }
              },
            );
          } else {
            return new Error(undefined);
          }
        },
      );
    },
  );
}

function read_drawings(n, rest, acc) {
  if (n === 0) {
    return new Ok($list.reverse(acc));
  } else {
    return $result.try$(
      take_chunk(rest),
      (_use0) => {
        let name = _use0[0];
        let rest$1 = _use0[1];
        return $result.try$(
          take_chunk(rest$1),
          (_use0) => {
            let source = _use0[0];
            let rest$2 = _use0[1];
            if (name === "") {
              return new Error(undefined);
            } else {
              return read_drawings(
                n - 1,
                rest$2,
                listPrepend(new Drawing(name, source), acc),
              );
            }
          },
        );
      },
    );
  }
}

function decode(text) {
  return $result.try$(
    take_line(text),
    (_use0) => {
      let current_text = _use0[0];
      let rest = _use0[1];
      return $result.try$(
        $int.parse(current_text),
        (current) => {
          return $result.try$(
            take_line(rest),
            (_use0) => {
              let count_text = _use0[0];
              let rest$1 = _use0[1];
              return $result.try$(
                $int.parse(count_text),
                (count) => {
                  return $result.try$(
                    read_drawings(count, rest$1, $List$Empty$const),
                    (drawings) => {
                      if (drawings instanceof $Empty) {
                        return new Error(undefined);
                      } else {
                        return new Ok(
                          new Library(
                            drawings,
                            (() => {
                              let $ = (current >= 0) && (current < $list.length(
                                drawings,
                              ));
                              if ($) {
                                return current;
                              } else {
                                return 0;
                              }
                            })(),
                          ),
                        );
                      }
                    },
                  );
                },
              );
            },
          );
        },
      );
    },
  );
}

/**
 * Restore the library. A missing or unreadable value falls back to the examples.
 */
export function load() {
  let $ = storage_get(storage_key);
  if ($ instanceof Ok) {
    let text = $[0];
    let $1 = decode(text);
    if ($1 instanceof Ok) {
      let library = $1[0];
      return library;
    } else {
      return starter();
    }
  } else {
    return starter();
  }
}

function chunk(text) {
  return (($int.to_string($string.length(text)) + "\n") + text) + "\n";
}

function encode(library) {
  let header = (($int.to_string(library.current) + "\n") + $int.to_string(
    $list.length(library.drawings),
  )) + "\n";
  return $list.fold(
    library.drawings,
    header,
    (acc, drawing) => {
      return (acc + chunk(drawing.name)) + chunk(drawing.source);
    },
  );
}

/**
 * Replace the saved library.
 */
export function save(library) {
  return storage_set(storage_key, encode(library));
}

function nth(loop$drawings, loop$n) {
  while (true) {
    let drawings = loop$drawings;
    let n = loop$n;
    if (drawings instanceof $Empty) {
      return new Error(undefined);
    } else {
      let drawing = drawings.head;
      let rest = drawings.tail;
      if (n === 0) {
        return new Ok(drawing);
      } else {
        loop$drawings = rest;
        loop$n = n - 1;
      }
    }
  }
}

/**
 * The drawing that is open. Falls back to the first if the index is stale.
 */
export function current_drawing(library) {
  let $ = nth(library.drawings, library.current);
  if ($ instanceof Ok) {
    let drawing = $[0];
    return drawing;
  } else {
    let $1 = library.drawings;
    if ($1 instanceof $Empty) {
      return new Drawing("draw", blank_source);
    } else {
      let drawing = $1.head;
      return drawing;
    }
  }
}

/**
 * Replace the open drawing's source, leaving the other drawings as they are.
 */
export function set_current_source(library, source) {
  let drawings = $list.index_map(
    library.drawings,
    (drawing, i) => {
      let $ = i === library.current;
      if ($) {
        return new Drawing(drawing.name, source);
      } else {
        return drawing;
      }
    },
  );
  return new Library(drawings, library.current);
}

function index_of(loop$drawings, loop$name, loop$i) {
  while (true) {
    let drawings = loop$drawings;
    let name = loop$name;
    let i = loop$i;
    if (drawings instanceof $Empty) {
      return new Error(undefined);
    } else {
      let drawing = drawings.head;
      let rest = drawings.tail;
      let $ = drawing.name === name;
      if ($) {
        return new Ok(i);
      } else {
        loop$drawings = rest;
        loop$name = name;
        loop$i = i + 1;
      }
    }
  }
}

/**
 * Make the drawing with this name the open one.
 */
export function focus(library, name) {
  let $ = index_of(library.drawings, name, 0);
  if ($ instanceof Ok) {
    let i = $[0];
    return new Ok(new Library(library.drawings, i));
  } else {
    return new Error(undefined);
  }
}

/**
 * Append a drawing and make it the open one.
 */
export function add(library, name, source) {
  return new Library(
    $list.append(
      library.drawings,
      listPrepend(new Drawing(name, source), $List$Empty$const),
    ),
    $list.length(library.drawings),
  );
}
