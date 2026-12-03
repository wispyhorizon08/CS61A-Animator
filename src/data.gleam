//// The library of saved drawings. A drawing is a name and the source of its draw
//// function.
////
//// The whole library is one localStorage string. Each name and source is stored
//// with its length, so the source text appears unchanged — a search for text the
//// user typed can find it.

import examples
import gleam/int
import gleam/list
import gleam/result
import gleam/string

// ── localStorage (data_ffi.mjs) ───────────────────────────────────────────────

/// The string stored in localStorage under key, or an Error if there isn't one.
@external(javascript, "./data_ffi.mjs", "storageGet")
pub fn storage_get(key: String) -> Result(String, Nil)

/// Store value in localStorage under key, replacing anything already there. If that
/// isn't possible, this logs the reason to the browser console.
@external(javascript, "./data_ffi.mjs", "storageSet")
pub fn storage_set(key: String, value: String) -> Nil

// ── The new-drawing prompt (data_ffi.mjs) ─────────────────────────────────────

/// Prompt the user to name a new drawing; "" (empty string) means they
/// cancelled or left it blank.
@external(javascript, "./data_ffi.mjs", "promptDrawingName")
pub fn prompt_drawing_name() -> String

// ── Library ───────────────────────────────────────────────────────────────────

pub type Drawing {
  Drawing(name: String, source: String)
}

pub type Library {
  Library(drawings: List(Drawing), current: Int)
}

const storage_key = "animator-drawings"

/// Source given to a drawing the user just created.
pub const blank_source = "fn draw(shape_slider: Int) -> List(Path) {\n  []\n}\n"

/// The examples, with the first one open. Used when nothing is saved yet.
pub fn starter() -> Library {
  Library(
    drawings: list.map(examples.all, fn(pair) {
      let #(name, source) = pair
      Drawing(name:, source:)
    }),
    current: 0,
  )
}

/// Restore the library. A missing or unreadable value falls back to the examples.
pub fn load() -> Library {
  case storage_get(storage_key) {
    Error(_) -> starter()
    Ok(text) ->
      case decode(text) {
        Ok(library) -> library
        Error(_) -> starter()
      }
  }
}

/// Replace the saved library.
pub fn save(library: Library) -> Nil {
  storage_set(storage_key, encode(library))
}

/// The drawing that is open. Falls back to the first if the index is stale.
pub fn current_drawing(library: Library) -> Drawing {
  case nth(library.drawings, library.current) {
    Ok(drawing) -> drawing
    Error(_) ->
      case library.drawings {
        [drawing, ..] -> drawing
        [] -> Drawing(name: "draw", source: blank_source)
      }
  }
}

/// Replace the open drawing's source, leaving the other drawings as they are.
pub fn set_current_source(library: Library, source: String) -> Library {
  let drawings =
    list.index_map(library.drawings, fn(drawing, i) {
      case i == library.current {
        True -> Drawing(..drawing, source:)
        False -> drawing
      }
    })
  Library(..library, drawings:)
}

/// Make the drawing with this name the open one.
pub fn focus(library: Library, name: String) -> Result(Library, Nil) {
  case index_of(library.drawings, name, 0) {
    Ok(i) -> Ok(Library(..library, current: i))
    Error(_) -> Error(Nil)
  }
}

/// Append a drawing and make it the open one.
pub fn add(library: Library, name: String, source: String) -> Library {
  Library(
    drawings: list.append(library.drawings, [Drawing(name:, source:)]),
    current: list.length(library.drawings),
  )
}

// ── Encoding ──────────────────────────────────────────────────────────────────
//
// current index, then count, then each drawing as:
//   <name length>\n <name> \n <source length>\n <source> \n
// Lengths are in Gleam graphemes, and chunks are split the same way. Mixing in
// byte length breaks on characters such as "é": the extra byte swallows the
// newline after the chunk and the whole library fails to load.

fn encode(library: Library) -> String {
  let header =
    int.to_string(library.current)
    <> "\n"
    <> int.to_string(list.length(library.drawings))
    <> "\n"
  list.fold(library.drawings, header, fn(acc, drawing) {
    acc <> chunk(drawing.name) <> chunk(drawing.source)
  })
}

fn chunk(text: String) -> String {
  int.to_string(string.length(text)) <> "\n" <> text <> "\n"
}

fn decode(text: String) -> Result(Library, Nil) {
  use #(current_text, rest) <- result.try(take_line(text))
  use current <- result.try(int.parse(current_text))
  use #(count_text, rest) <- result.try(take_line(rest))
  use count <- result.try(int.parse(count_text))
  use drawings <- result.try(read_drawings(count, rest, []))
  case drawings {
    [] -> Error(Nil)
    _ ->
      Ok(Library(
        drawings:,
        current: case current >= 0 && current < list.length(drawings) {
          True -> current
          False -> 0
        },
      ))
  }
}

fn read_drawings(
  n: Int,
  rest: String,
  acc: List(Drawing),
) -> Result(List(Drawing), Nil) {
  case n {
    0 -> Ok(list.reverse(acc))
    _ -> {
      use #(name, rest) <- result.try(take_chunk(rest))
      use #(source, rest) <- result.try(take_chunk(rest))
      case name {
        "" -> Error(Nil)
        _ -> read_drawings(n - 1, rest, [Drawing(name:, source:), ..acc])
      }
    }
  }
}

fn take_line(text: String) -> Result(#(String, String), Nil) {
  string.split_once(text, "\n")
}

fn take_chunk(text: String) -> Result(#(String, String), Nil) {
  use #(len_text, rest) <- result.try(take_line(text))
  use n <- result.try(int.parse(len_text))
  case n >= 0 {
    False -> Error(Nil)
    True -> {
      use #(chunk, after) <- result.try(take_graphemes(rest, n, ""))
      // The chunk is followed by one separator newline, which is not part of it.
      case string.pop_grapheme(after) {
        Ok(#("\n", rest)) -> Ok(#(chunk, rest))
        _ -> Error(Nil)
      }
    }
  }
}

fn take_graphemes(
  text: String,
  n: Int,
  acc: String,
) -> Result(#(String, String), Nil) {
  case n {
    0 -> Ok(#(acc, text))
    _ ->
      case string.pop_grapheme(text) {
        Ok(#(grapheme, rest)) ->
          take_graphemes(rest, n - 1, acc <> grapheme)
        Error(_) -> Error(Nil)
      }
  }
}

fn index_of(drawings: List(Drawing), name: String, i: Int) -> Result(Int, Nil) {
  case drawings {
    [] -> Error(Nil)
    [drawing, ..rest] ->
      case drawing.name == name {
        True -> Ok(i)
        False -> index_of(rest, name, i + 1)
      }
  }
}

fn nth(drawings: List(Drawing), n: Int) -> Result(Drawing, Nil) {
  case drawings {
    [] -> Error(Nil)
    [drawing, ..rest] ->
      case n {
        0 -> Ok(drawing)
        _ -> nth(rest, n - 1)
      }
  }
}
