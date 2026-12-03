//# sourceMappingURL=app.mjs.map
import * as $float from "../gleam_stdlib/gleam/float.mjs";
import * as $int from "../gleam_stdlib/gleam/int.mjs";
import * as $list from "../gleam_stdlib/gleam/list.mjs";
import * as $result from "../gleam_stdlib/gleam/result.mjs";
import * as $string from "../gleam_stdlib/gleam/string.mjs";
import * as $lustre from "../lustre/lustre.mjs";
import * as $attr from "../lustre/lustre/attribute.mjs";
import * as $effect from "../lustre/lustre/effect.mjs";
import * as $element from "../lustre/lustre/element.mjs";
import * as $html from "../lustre/lustre/element/html.mjs";
import * as $event from "../lustre/lustre/event.mjs";
import * as $builtins from "./builtins.mjs";
import * as $data from "./data.mjs";
import * as $drawing from "./drawing.mjs";
import * as $editor from "./editor.mjs";
import * as $errors from "./errors.mjs";
import {
  Ok,
  Error,
  List$Empty$const as $List$Empty$const,
  prepend as listPrepend,
  CustomType as $CustomType,
  makeError,
} from "./gleam.mjs";
import * as $parser from "./parser.mjs";
import * as $render from "./render.mjs";
import * as $shape from "./shape.mjs";

const FILEPATH = "src\\app.gleam";

export class Model extends $CustomType {
  constructor(source, code_open, error, shape_slider, speed, playing, library) {
    super();
    this.source = source;
    this.code_open = code_open;
    this.error = error;
    this.shape_slider = shape_slider;
    this.speed = speed;
    this.playing = playing;
    this.library = library;
  }
}
export const Model$Model = (source, code_open, error, shape_slider, speed, playing, library) =>
  new Model(source, code_open, error, shape_slider, speed, playing, library);
export const Model$isModel = (value) => value instanceof Model;
export const Model$Model$source = (value) => value.source;
export const Model$Model$0 = (value) => value.source;
export const Model$Model$code_open = (value) => value.code_open;
export const Model$Model$1 = (value) => value.code_open;
export const Model$Model$error = (value) => value.error;
export const Model$Model$2 = (value) => value.error;
export const Model$Model$shape_slider = (value) => value.shape_slider;
export const Model$Model$3 = (value) => value.shape_slider;
export const Model$Model$speed = (value) => value.speed;
export const Model$Model$4 = (value) => value.speed;
export const Model$Model$playing = (value) => value.playing;
export const Model$Model$5 = (value) => value.playing;
export const Model$Model$library = (value) => value.library;
export const Model$Model$6 = (value) => value.library;

export class SetCode extends $CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
export const Msg$SetCode = ($0) => new SetCode($0);
export const Msg$isSetCode = (value) => value instanceof SetCode;
export const Msg$SetCode$0 = (value) => value[0];

export class SetShapeSlider extends $CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
export const Msg$SetShapeSlider = ($0) => new SetShapeSlider($0);
export const Msg$isSetShapeSlider = (value) => value instanceof SetShapeSlider;
export const Msg$SetShapeSlider$0 = (value) => value[0];

export class SetSpeed extends $CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
export const Msg$SetSpeed = ($0) => new SetSpeed($0);
export const Msg$isSetSpeed = (value) => value instanceof SetSpeed;
export const Msg$SetSpeed$0 = (value) => value[0];

export class SelectDrawing extends $CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
export const Msg$SelectDrawing = ($0) => new SelectDrawing($0);
export const Msg$isSelectDrawing = (value) => value instanceof SelectDrawing;
export const Msg$SelectDrawing$0 = (value) => value[0];

export class Opened extends $CustomType {
  constructor(name, source) {
    super();
    this.name = name;
    this.source = source;
  }
}
export const Msg$Opened = (name, source) => new Opened(name, source);
export const Msg$isOpened = (value) => value instanceof Opened;
export const Msg$Opened$name = (value) => value.name;
export const Msg$Opened$0 = (value) => value.name;
export const Msg$Opened$source = (value) => value.source;
export const Msg$Opened$1 = (value) => value.source;

export class ToggleCode extends $CustomType {}
export const Msg$ToggleCode$const = new ToggleCode();
export const Msg$ToggleCode = () => Msg$ToggleCode$const;
export const Msg$isToggleCode = (value) => value instanceof ToggleCode;

export class Play extends $CustomType {}
export const Msg$Play$const = new Play();
export const Msg$Play = () => Msg$Play$const;
export const Msg$isPlay = (value) => value instanceof Play;

export class Pause extends $CustomType {}
export const Msg$Pause$const = new Pause();
export const Msg$Pause = () => Msg$Pause$const;
export const Msg$isPause = (value) => value instanceof Pause;

export class ResetClock extends $CustomType {}
export const Msg$ResetClock$const = new ResetClock();
export const Msg$ResetClock = () => Msg$ResetClock$const;
export const Msg$isResetClock = (value) => value instanceof ResetClock;

/**
 * shape_slider's range, matching the built-in reference.
 * 
 * @ignore
 */
const shape_min = 0;

/**
 * Stroke colour for every path. Paths have no colour of their own.
 * 
 * @ignore
 */
const path_color = "#e8d8b0";

const speed_max = 2.0;

/**
 * Speed is a multiple of normal: 1 plays forward, 0 pauses, and a negative
 * rate plays the drawing backward.
 * 
 * @ignore
 */
const speed_min = -2.0;

const shape_max = 100;

/**
 * Your app's public address, once you've deployed it in Problem 13, such as
 * "https://your-username.github.io/animator/".
 */
export const public_url = "";

/**
 * Set to True if you would like your app's URL included in the course gallery.
 */
export const include_app_in_gallery = false;

/**
 * A link to your video from Problem 14, which anyone with the link can watch.
 */
export const video_url = "";

/**
 * Set to True if you would like your video included in the course gallery.
 */
export const include_video_in_gallery = false;

export function init(_) {
  let library = $data.load();
  let drawing = $data.current_drawing(library);
  return [
    new Model(drawing.source, true, "", shape_min, 1.0, true, library),
    $effect.batch(
      listPrepend(
        $editor.mount(drawing.source, (var0) => { return new SetCode(var0); }),
        listPrepend(
          $effect.from(
            (dispatch) => { return dispatch(new SetCode(drawing.source)); },
          ),
          $List$Empty$const,
        ),
      ),
    ),
  ];
}

function run_source(shape_slider, source) {
  let $ = $parser.parse_program(source, $builtins.global_frame());
  if ($ instanceof Ok) {
    let program = $[0];
    let _pipe = $drawing.try_draw(shape_slider, program);
    return $result.map_error(_pipe, $errors.error_message);
  } else {
    return $;
  }
}

function parse_speed(text) {
  let $ = $float.parse(text);
  if ($ instanceof Ok) {
    return $;
  } else {
    let $1 = $int.parse(text);
    if ($1 instanceof Ok) {
      let n = $1[0];
      return new Ok($int.to_float(n));
    } else {
      return new Error(undefined);
    }
  }
}

function show_drawing(model, source, shape_slider, restart, clear_on_error) {
  let library = $data.set_current_source(model.library, source);
  $data.save(library);
  let model$1 = new Model(
    source,
    model.code_open,
    model.error,
    shape_slider,
    model.speed,
    model.playing,
    library,
  );
  let $ = run_source(shape_slider, source);
  if ($ instanceof Ok) {
    let paths = $[0];
    let rendered = $list.flat_map(
      paths,
      (path) => { return $render.render_path(path, path_color); },
    );
    return [
      new Model(
        model$1.source,
        model$1.code_open,
        "",
        model$1.shape_slider,
        model$1.speed,
        model$1.playing,
        model$1.library,
      ),
      $effect.from(
        (_) => {
          if (restart) {
            $render.reset_clock();
          } else {
            undefined;
          }
          return $render.set_drawing(rendered);
        },
      ),
    ];
  } else {
    let msg = $[0];
    return [
      new Model(
        model$1.source,
        model$1.code_open,
        msg,
        model$1.shape_slider,
        model$1.speed,
        model$1.playing,
        model$1.library,
      ),
      (() => {
        if (clear_on_error) {
          return $effect.from(
            (_) => { return $render.set_drawing($List$Empty$const); },
          );
        } else {
          return $effect.none();
        }
      })(),
    ];
  }
}

function open_library(model, library) {
  let drawing = $data.current_drawing(library);
  return [
    new Model(
      model.source,
      model.code_open,
      model.error,
      model.shape_slider,
      model.speed,
      model.playing,
      library,
    ),
    $effect.batch(
      listPrepend(
        $editor.mount(drawing.source, (var0) => { return new SetCode(var0); }),
        listPrepend(
          $effect.from(
            (dispatch) => {
              return dispatch(new Opened(drawing.name, drawing.source));
            },
          ),
          $List$Empty$const,
        ),
      ),
    ),
  ];
}

function open_named(model, name) {
  let $ = $string.contains(name, "\n");
  if ($) {
    return [model, $effect.none()];
  } else {
    let $1 = $data.focus(model.library, name);
    if ($1 instanceof Ok) {
      let library = $1[0];
      return open_library(model, library);
    } else {
      return open_library(
        model,
        $data.add(model.library, name, $data.blank_source),
      );
    }
  }
}

export function update(model, msg) {
  if (msg instanceof SetCode) {
    let text = msg[0];
    return show_drawing(model, text, model.shape_slider, true, false);
  } else if (msg instanceof SetShapeSlider) {
    let text = msg[0];
    let $ = $int.parse(text);
    if ($ instanceof Ok) {
      let value = $[0];
      return show_drawing(model, model.source, value, false, false);
    } else {
      return [model, $effect.none()];
    }
  } else if (msg instanceof SetSpeed) {
    let text = msg[0];
    let $ = parse_speed(text);
    if ($ instanceof Ok) {
      let rate = $[0];
      return [
        new Model(
          model.source,
          model.code_open,
          model.error,
          model.shape_slider,
          rate,
          true,
          model.library,
        ),
        $effect.from((_) => { return $render.set_speed(rate); }),
      ];
    } else {
      return [model, $effect.none()];
    }
  } else if (msg instanceof SelectDrawing) {
    let $ = msg[0];
    if ($ === "") {
      let $1 = $string.trim($data.prompt_drawing_name());
      if ($1 === "") {
        return [model, $effect.none()];
      } else {
        let name = $1;
        return open_named(model, name);
      }
    } else {
      let name = $;
      let $1 = $data.focus(model.library, name);
      if ($1 instanceof Ok) {
        let library = $1[0];
        return open_library(model, library);
      } else {
        return [model, $effect.none()];
      }
    }
  } else if (msg instanceof Opened) {
    let name = msg.name;
    let source = msg.source;
    let $ = $data.current_drawing(model.library).name === name;
    if ($) {
      return show_drawing(model, source, model.shape_slider, true, true);
    } else {
      return [model, $effect.none()];
    }
  } else if (msg instanceof ToggleCode) {
    return [
      new Model(
        model.source,
        !model.code_open,
        model.error,
        model.shape_slider,
        model.speed,
        model.playing,
        model.library,
      ),
      $effect.none(),
    ];
  } else if (msg instanceof Play) {
    return [
      new Model(
        model.source,
        model.code_open,
        model.error,
        model.shape_slider,
        model.speed,
        true,
        model.library,
      ),
      $effect.from((_) => { return $render.set_speed(model.speed); }),
    ];
  } else if (msg instanceof Pause) {
    return [
      new Model(
        model.source,
        model.code_open,
        model.error,
        model.shape_slider,
        model.speed,
        false,
        model.library,
      ),
      $effect.from((_) => { return $render.set_speed(0.0); }),
    ];
  } else {
    return [model, $effect.from((_) => { return $render.reset_clock(); })];
  }
}

function view_controls(model) {
  let current = $data.current_drawing(model.library).name;
  let options = $list.map(
    model.library.drawings,
    (drawing) => {
      return $html.option(
        listPrepend(
          $attr.value(drawing.name),
          listPrepend(
            $attr.selected(drawing.name === current),
            $List$Empty$const,
          ),
        ),
        drawing.name,
      );
    },
  );
  return $html.div(
    listPrepend($attr.class$("controls"), $List$Empty$const),
    listPrepend(
      $html.span(
        listPrepend($attr.class$("controls-title"), $List$Empty$const),
        listPrepend($html.text("controls"), $List$Empty$const),
      ),
      listPrepend(
        $html.select(
          listPrepend(
            $attr.class$("drawing-select"),
            listPrepend(
              $attr.attribute("data-test-id", "drawing-select"),
              listPrepend(
                $attr.value(current),
                listPrepend(
                  $event.on_change(
                    (var0) => { return new SelectDrawing(var0); },
                  ),
                  $List$Empty$const,
                ),
              ),
            ),
          ),
          $list.append(
            options,
            listPrepend(
              $html.option(
                listPrepend($attr.value(""), $List$Empty$const),
                "New drawing…",
              ),
              $List$Empty$const,
            ),
          ),
        ),
        listPrepend(
          $html.label(
            listPrepend($attr.class$("control"), $List$Empty$const),
            listPrepend(
              $html.span(
                listPrepend($attr.class$("control-label"), $List$Empty$const),
                listPrepend($html.text("shape"), $List$Empty$const),
              ),
              listPrepend(
                $html.input(
                  listPrepend(
                    $attr.type_("range"),
                    listPrepend(
                      $attr.attribute("data-test-id", "shape-slider"),
                      listPrepend(
                        $attr.min($int.to_string(shape_min)),
                        listPrepend(
                          $attr.max($int.to_string(shape_max)),
                          listPrepend(
                            $attr.step("1"),
                            listPrepend(
                              $attr.value($int.to_string(model.shape_slider)),
                              listPrepend(
                                $event.on_input(
                                  (var0) => { return new SetShapeSlider(var0); },
                                ),
                                $List$Empty$const,
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
                listPrepend(
                  $html.span(
                    listPrepend(
                      $attr.class$("control-value"),
                      $List$Empty$const,
                    ),
                    listPrepend(
                      $html.text($int.to_string(model.shape_slider)),
                      $List$Empty$const,
                    ),
                  ),
                  $List$Empty$const,
                ),
              ),
            ),
          ),
          listPrepend(
            $html.label(
              listPrepend($attr.class$("control"), $List$Empty$const),
              listPrepend(
                $html.span(
                  listPrepend($attr.class$("control-label"), $List$Empty$const),
                  listPrepend($html.text("speed"), $List$Empty$const),
                ),
                listPrepend(
                  $html.input(
                    listPrepend(
                      $attr.type_("range"),
                      listPrepend(
                        $attr.attribute("data-test-id", "speed-slider"),
                        listPrepend(
                          $attr.attribute(
                            "title",
                            "1 is normal speed, 0 pauses, and a negative value plays backward",
                          ),
                          listPrepend(
                            $attr.min($float.to_string(speed_min)),
                            listPrepend(
                              $attr.max($float.to_string(speed_max)),
                              listPrepend(
                                $attr.step("0.1"),
                                listPrepend(
                                  $attr.value($float.to_string(model.speed)),
                                  listPrepend(
                                    $event.on_input(
                                      (var0) => { return new SetSpeed(var0); },
                                    ),
                                    $List$Empty$const,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                  listPrepend(
                    $html.span(
                      listPrepend(
                        $attr.class$("control-value"),
                        $List$Empty$const,
                      ),
                      listPrepend(
                        $html.text($float.to_string(model.speed)),
                        $List$Empty$const,
                      ),
                    ),
                    $List$Empty$const,
                  ),
                ),
              ),
            ),
            listPrepend(
              $html.div(
                listPrepend($attr.class$("playback"), $List$Empty$const),
                listPrepend(
                  $html.button(
                    listPrepend(
                      $attr.class$(
                        (() => {
                          let $ = model.playing;
                          if ($) {
                            return "icon-btn is-on";
                          } else {
                            return "icon-btn";
                          }
                        })(),
                      ),
                      listPrepend(
                        $attr.attribute("title", "Play"),
                        listPrepend(
                          $event.on_click(Msg$Play$const),
                          $List$Empty$const,
                        ),
                      ),
                    ),
                    listPrepend($html.text("Play"), $List$Empty$const),
                  ),
                  listPrepend(
                    $html.button(
                      listPrepend(
                        $attr.class$(
                          (() => {
                            let $ = model.playing;
                            if ($) {
                              return "icon-btn";
                            } else {
                              return "icon-btn is-on";
                            }
                          })(),
                        ),
                        listPrepend(
                          $attr.attribute("title", "Pause"),
                          listPrepend(
                            $event.on_click(Msg$Pause$const),
                            $List$Empty$const,
                          ),
                        ),
                      ),
                      listPrepend($html.text("Pause"), $List$Empty$const),
                    ),
                    listPrepend(
                      $html.button(
                        listPrepend(
                          $attr.class$("icon-btn"),
                          listPrepend(
                            $attr.attribute("title", "Restart animation"),
                            listPrepend(
                              $event.on_click(Msg$ResetClock$const),
                              $List$Empty$const,
                            ),
                          ),
                        ),
                        listPrepend($html.text("Restart"), $List$Empty$const),
                      ),
                      $List$Empty$const,
                    ),
                  ),
                ),
              ),
              $List$Empty$const,
            ),
          ),
        ),
      ),
    ),
  );
}

function view_error(model) {
  let $ = model.error;
  if ($ === "") {
    return $element.none();
  } else {
    let msg = $;
    return $html.pre(
      listPrepend($attr.class$("error"), $List$Empty$const),
      listPrepend($html.text(msg), $List$Empty$const),
    );
  }
}

function view_reveal_code(model) {
  let $ = model.code_open;
  if ($) {
    return $element.none();
  } else {
    return $html.button(
      listPrepend(
        $attr.class$("icon-btn reveal-code"),
        listPrepend(
          $attr.attribute("title", "Show code"),
          listPrepend($event.on_click(Msg$ToggleCode$const), $List$Empty$const),
        ),
      ),
      listPrepend($html.text("⟩"), $List$Empty$const),
    );
  }
}

function view_anim(model) {
  return $html.div(
    listPrepend($attr.class$("canvas-area"), $List$Empty$const),
    listPrepend(
      $html.div(
        listPrepend($attr.class$("stage"), $List$Empty$const),
        listPrepend(
          view_reveal_code(model),
          listPrepend(
            $html.canvas(
              listPrepend(
                $attr.id("animation-canvas"),
                listPrepend($attr.class$("canvas"), $List$Empty$const),
              ),
            ),
            listPrepend(view_error(model), $List$Empty$const),
          ),
        ),
      ),
      listPrepend(view_controls(model), $List$Empty$const),
    ),
  );
}

export function view(model) {
  let _block;
  let $ = model.code_open;
  if ($) {
    _block = "app";
  } else {
    _block = "app code-hidden";
  }
  let app_class = _block;
  return $html.div(
    listPrepend($attr.class$(app_class), $List$Empty$const),
    listPrepend(
      $html.div(
        listPrepend($attr.class$("code-col"), $List$Empty$const),
        listPrepend($editor.view_panel(Msg$ToggleCode$const), $List$Empty$const),
      ),
      listPrepend(view_anim(model), $List$Empty$const),
    ),
  );
}

export function main() {
  let app = $lustre.application(init, update, view);
  let $ = $lustre.start(app, "#app", undefined);
  if (!($ instanceof Ok)) {
    throw makeError(
      "let_assert",
      FILEPATH,
      "app",
      418,
      "main",
      "Pattern match failed, no pattern matched the value.",
      {
        value: $,
        start: 13011,
        end: 13060,
        pattern_start: 13022,
        pattern_end: 13027
      }
    )
  }
  return undefined;
}
