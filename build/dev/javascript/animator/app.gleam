//// Animator -- an application for program-generated drawings.

import builtins
import data
import drawing
import editor
import errors
import gleam/float
import gleam/int
import gleam/list
import gleam/result
import gleam/string
import lustre
import lustre/attribute as attr
import lustre/effect.{type Effect}
import lustre/element.{type Element}
import lustre/element/html
import lustre/event
import parser
import render
import shape.{type Path}

/// Your app's public address, once you've deployed it in Problem 13, such as
/// "https://your-username.github.io/animator/".
pub const public_url = ""

/// Set to True if you would like your app's URL included in the course gallery.
pub const include_app_in_gallery = False

/// A link to your video from Problem 14, which anyone with the link can watch.
pub const video_url = ""

/// Set to True if you would like your video included in the course gallery.
pub const include_video_in_gallery = False

/// Stroke colour for every path. Paths have no colour of their own.
const path_color = "#e8d8b0"

/// shape_slider's range, matching the built-in reference.
const shape_min = 0

const shape_max = 100

/// Speed is a multiple of normal: 1 plays forward, 0 pauses, and a negative
/// rate plays the drawing backward.
const speed_min = -2.0

const speed_max = 2.0

// ── Model ──────────────────────────────────────────────────────────────────────

pub type Model {
  Model(
    // The code in the editor.
    source: String,
    // Whether the code editor is shown.
    code_open: Bool,
    // Empty when the latest code drew successfully.
    error: String,
    // Value passed to draw. An integer in [shape_min, shape_max].
    shape_slider: Int,
    // Rate selected on the speed slider. Pause holds the clock without changing this.
    speed: Float,
    playing: Bool,
    // Named drawings. The open one is library.current; its source is `source`.
    library: data.Library,
  )
}

pub type Msg {
  SetCode(String)
  SetShapeSlider(String)
  SetSpeed(String)
  // "" asks for a new drawing's name. Any other value opens that drawing.
  SelectDrawing(String)
  // Animate a drawing that was just opened. Ignored if the user already moved on.
  Opened(name: String, source: String)

  // Layout controls
  ToggleCode
  Play
  Pause
  ResetClock
}

// ── Init ───────────────────────────────────────────────────────────────────────

pub fn init(_flags: Nil) -> #(Model, Effect(Msg)) {
  let library = data.load()
  let drawing = data.current_drawing(library)
  #(
    Model(
      source: drawing.source,
      code_open: True,
      error: "",
      shape_slider: shape_min,
      speed: 1.0,
      playing: True,
      library:,
    ),
    // Effects that happen automatically at the start go here.
    effect.batch([
      editor.mount(drawing.source, SetCode),
      effect.from(fn(dispatch) { dispatch(SetCode(drawing.source)) }),
    ]),
  )
}

// Parse and evaluate a draw function at the given shape-slider value, returning
// the rendered paths on success, or a human-readable message on failure.
fn run_source(
  shape_slider: Int,
  source: String,
) -> Result(List(Path), String) {
  case parser.parse_program(source, builtins.global_frame()) {
    Error(msg) -> Error(msg)
    Ok(program) ->
      drawing.try_draw(shape_slider, program)
      // Convert Error(EvalError) to Error(String) with a useful error message.
      |> result.map_error(errors.error_message)
  }
}

// ── Update ─────────────────────────────────────────────────────────────────────

pub fn update(model: Model, msg: Msg) -> #(Model, Effect(Msg)) {
  case msg {
    ToggleCode -> #(Model(..model, code_open: !model.code_open), effect.none())

    // A new program starts from an empty canvas at the speed the slider selects.
    // An edit that does not parse leaves the previous drawing up.
    SetCode(text) -> show_drawing(model, text, model.shape_slider, True, False)

    // Dragging the shape slider redraws in place, so a finished drawing stays finished.
    SetShapeSlider(text) ->
      case int.parse(text) {
        Ok(value) -> show_drawing(model, model.source, value, False, False)
        Error(_) -> #(model, effect.none())
      }

    SelectDrawing("") ->
      case string.trim(data.prompt_drawing_name()) {
        "" -> #(model, effect.none())
        name -> open_named(model, name)
      }

    SelectDrawing(name) ->
      case data.focus(model.library, name) {
        Ok(library) -> open_library(model, library)
        Error(_) -> #(model, effect.none())
      }

    Opened(name:, source:) ->
      case data.current_drawing(model.library).name == name {
        True -> show_drawing(model, source, model.shape_slider, True, True)
        False -> #(model, effect.none())
      }

    SetSpeed(text) ->
      case parse_speed(text) {
        Ok(rate) -> #(
          Model(..model, speed: rate, playing: True),
          effect.from(fn(_) { render.set_speed(rate) }),
        )
        Error(_) -> #(model, effect.none())
      }

    Play -> #(
      Model(..model, playing: True),
      effect.from(fn(_) { render.set_speed(model.speed) }),
    )

    Pause -> #(
      Model(..model, playing: False),
      effect.from(fn(_) { render.set_speed(0.0) }),
    )

    ResetClock -> #(model, effect.from(fn(_) { render.reset_clock() }))
  }
}

// A range input reports whole speeds as "1" or "-2". float.parse only accepts
// a decimal point, so those fall through to int.parse.
fn parse_speed(text: String) -> Result(Float, Nil) {
  case float.parse(text) {
    Ok(rate) -> Ok(rate)
    Error(_) ->
      case int.parse(text) {
        Ok(n) -> Ok(int.to_float(n))
        Error(_) -> Error(Nil)
      }
  }
}

// Open `name`, or create it from a blank draw function when it is new.
// A name containing a newline cannot be stored in the length-prefixed library.
fn open_named(model: Model, name: String) -> #(Model, Effect(Msg)) {
  case string.contains(name, "\n") {
    True -> #(model, effect.none())
    False ->
      case data.focus(model.library, name) {
        Ok(library) -> open_library(model, library)
        Error(_) ->
          open_library(model, data.add(model.library, name, data.blank_source))
      }
  }
}

fn open_library(
  model: Model,
  library: data.Library,
) -> #(Model, Effect(Msg)) {
  let drawing = data.current_drawing(library)
  #(
    Model(..model, library:),
    effect.batch([
      editor.mount(drawing.source, SetCode),
      effect.from(fn(dispatch) {
        dispatch(Opened(name: drawing.name, source: drawing.source))
      }),
    ]),
  )
}

// Evaluate source at shape_slider, save it on the open drawing, and push the
// paths to the canvas. restart jumps the clock back to the beginning.
// clear_on_error draws nothing, which is what opening a broken drawing does.
fn show_drawing(
  model: Model,
  source: String,
  shape_slider: Int,
  restart: Bool,
  clear_on_error: Bool,
) -> #(Model, Effect(Msg)) {
  let library = data.set_current_source(model.library, source)
  data.save(library)
  let model =
    Model(..model, library:, source:, shape_slider:)
  case run_source(shape_slider, source) {
    Ok(paths) -> {
      let rendered =
        list.flat_map(paths, fn(path) { render.render_path(path, path_color) })
      #(
        Model(..model, error: ""),
        effect.from(fn(_) {
          case restart {
            True -> render.reset_clock()
            False -> Nil
          }
          render.set_drawing(rendered)
        }),
      )
    }
    Error(msg) -> #(
      Model(..model, error: msg),
      case clear_on_error {
        True -> effect.from(fn(_) { render.set_drawing([]) })
        False -> effect.none()
      },
    )
  }
}

// ── View ──────────────────────────────────────────────────────────────────
//
// Two side-by-side panes: the code editor on the left and its rendered output on
// the right. The code column can be hidden to expand the right pane.

pub fn view(model: Model) -> Element(Msg) {
  let app_class = case model.code_open {
    True -> "app"
    False -> "app code-hidden"
  }
  // The code column still exists even when hidden (CSS collapses it) so the
  // mounted CodeMirror editor keeps its state across show/hide.
  html.div([attr.class(app_class)], [
    html.div([attr.class("code-col")], [
      editor.view_panel(ToggleCode),
    ]),
    view_anim(model),
  ])
}

fn view_anim(model: Model) -> Element(Msg) {
  html.div([attr.class("canvas-area")], [
    html.div([attr.class("stage")], [
      view_reveal_code(model),
      html.canvas([attr.id("animation-canvas"), attr.class("canvas")]),
      view_error(model),
    ]),
    view_controls(model),
  ])
}

fn view_controls(model: Model) -> Element(Msg) {
  let current = data.current_drawing(model.library).name
  let options =
    list.map(model.library.drawings, fn(drawing) {
      html.option(
        [
          attr.value(drawing.name),
          attr.selected(drawing.name == current),
        ],
        drawing.name,
      )
    })
  html.div([attr.class("controls")], [
    html.span([attr.class("controls-title")], [html.text("controls")]),
    html.select(
      [
        attr.class("drawing-select"),
        attr.attribute("data-test-id", "drawing-select"),
        attr.value(current),
        event.on_change(SelectDrawing),
      ],
      list.append(options, [
        html.option([attr.value("")], "New drawing…"),
      ]),
    ),
    html.label([attr.class("control")], [
      html.span([attr.class("control-label")], [html.text("shape")]),
      html.input([
        attr.type_("range"),
        attr.attribute("data-test-id", "shape-slider"),
        attr.min(int.to_string(shape_min)),
        attr.max(int.to_string(shape_max)),
        attr.step("1"),
        attr.value(int.to_string(model.shape_slider)),
        event.on_input(SetShapeSlider),
      ]),
      html.span([attr.class("control-value")], [
        html.text(int.to_string(model.shape_slider)),
      ]),
    ]),
    html.label([attr.class("control")], [
      html.span([attr.class("control-label")], [html.text("speed")]),
      html.input([
        attr.type_("range"),
        attr.attribute("data-test-id", "speed-slider"),
        attr.attribute(
          "title",
          "1 is normal speed, 0 pauses, and a negative value plays backward",
        ),
        attr.min(float.to_string(speed_min)),
        attr.max(float.to_string(speed_max)),
        attr.step("0.1"),
        attr.value(float.to_string(model.speed)),
        event.on_input(SetSpeed),
      ]),
      html.span([attr.class("control-value")], [
        html.text(float.to_string(model.speed)),
      ]),
    ]),
    html.div([attr.class("playback")], [
      html.button(
        [
          attr.class(case model.playing {
            True -> "icon-btn is-on"
            False -> "icon-btn"
          }),
          attr.attribute("title", "Play"),
          event.on_click(Play),
        ],
        [html.text("Play")],
      ),
      html.button(
        [
          attr.class(case model.playing {
            False -> "icon-btn is-on"
            True -> "icon-btn"
          }),
          attr.attribute("title", "Pause"),
          event.on_click(Pause),
        ],
        [html.text("Pause")],
      ),
      html.button(
        [
          attr.class("icon-btn"),
          attr.attribute("title", "Restart animation"),
          event.on_click(ResetClock),
        ],
        [html.text("Restart")],
      ),
    ]),
  ])
}

fn view_error(model: Model) -> Element(Msg) {
  case model.error {
    "" -> element.none()
    msg -> html.pre([attr.class("error")], [html.text(msg)])
  }
}

// The button that brings the code column back, overlaid on the top-left of the
// right pane. Nothing is rendered while the column is already showing (its own
// header holds the button that hides it).
fn view_reveal_code(model: Model) -> Element(Msg) {
  case model.code_open {
    True -> element.none()
    False ->
      html.button(
        [
          attr.class("icon-btn reveal-code"),
          attr.attribute("title", "Show code"),
          event.on_click(ToggleCode),
        ],
        [html.text("⟩")],
      )
  }
}

// ── Main ───────────────────────────────────────────────────────────────────────

pub fn main() -> Nil {
  let app = lustre.application(init, update, view)
  let assert Ok(_) = lustre.start(app, "#app", Nil)
  Nil
}
