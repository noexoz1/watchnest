// The logo reveal, drawn on the graphics card (WebGL). A light travels behind
// the logo from left to right: its rays stream out between the letters, and
// each letter stays lit, like brushed metal, once the light has passed it.
//
// CSS can't do this: the rays depend on the shape of the letters. If WebGL is
// missing, IntroSplash shows the plain CSS logo instead.
//
// Times are seconds from the start of the intro; intro-sound.ts and
// globals.css use the same timeline.

const VERTEX = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

// Texture channels: r = the letters, g = slightly blurred (gives the letters a
// rounded edge to catch the light), b = very blurred (the glow around them).
const FRAGMENT = `
precision highp float;
uniform sampler2D logo;
uniform vec2 size;   // canvas size in pixels
uniform vec2 text;   // half the logo's width and height, as a share of the canvas height
uniform float split; // where "Watch" ends and "Nest" begins, same unit
uniform float t;

float hash(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
vec2 toUv(vec2 q){ return vec2(q.x * size.y / size.x, q.y) + .5; }
// White for "Watch", amber for "Nest"; soft is how gradually one becomes the other.
vec3 tint(float x, float soft){ return mix(vec3(1., .97, .92), vec3(1., .66, .16), smoothstep(-soft, soft, x - split)); }

void main(){
  vec2 q = (gl_FragCoord.xy - .5 * size) / size.y;
  q /= 1. + .012 * t;                                   // slow push towards the logo
  vec2 uv = toUv(q);
  float noise = hash(gl_FragCoord.xy + fract(t) * 61.);

  float travel = clamp((t - .5) / 1.45, 0., 1.);
  travel = travel * travel * (3. - 2. * travel);
  vec2 light = vec2(mix(-1.3, 1.2, travel) * text.x, .12 * text.y);
  float power = smoothstep(.4, .9, t) * (1. - smoothstep(1.7, 2.6, t));
  float hit = smoothstep(1.7, 1.9, t) * exp(-max(t - 1.9, 0.) * 1.5);

  // Rays: walk from this pixel towards the light and add up the letters passed.
  vec3 rays = vec3(0.);
  if (power > .001) {
    vec2 stepBy = (light - q) * .92 / 40.;
    vec2 s = q + stepBy * noise;
    float weight = 1.;
    for (int i = 0; i < 40; i++) {
      float near = exp(-pow((s.x - light.x) / (text.y * 1.7), 2.));
      rays += texture2D(logo, toUv(s)).r * near * weight * tint(s.x, .004);
      weight *= .962;
      s += stepBy;
    }
    rays *= power * .062 * exp(-length((q - light) * vec2(.75, 1.)) * 1.5);
    // Haze around the light itself, so it doesn't go out between two letters.
    float haze = length((q - light) * vec2(.8, 1.)) / text.y;
    rays += tint(light.x, text.y) * power * (.3 * exp(-haze * 1.5) + .05 * exp(-haze * .35));
  }

  // The letters: lit from the side the light is on, with a bright rounded edge.
  vec3 tex = texture2D(logo, uv).rgb;
  float e = 1.6 / size.y;
  vec2 slope = vec2(
    texture2D(logo, toUv(q + vec2(e, 0.))).g - texture2D(logo, toUv(q - vec2(e, 0.))).g,
    texture2D(logo, toUv(q + vec2(0., e))).g - texture2D(logo, toUv(q - vec2(0., e))).g);
  float lit = smoothstep(.10, -.22, (q.x - light.x) / text.x);
  vec2 toLight = normalize(vec2(light.x - q.x, .35 * text.y + light.y - q.y) + 1e-4);
  float edge = max(dot(-slope, toLight), 0.) * 2.6;
  float sheen = exp(-pow((q.x - light.x) / (text.y * .75), 2.)) * power;
  float brushed = .96 + .04 * hash(vec2(floor(gl_FragCoord.y / 2.), 3.));
  float face = mix(.85, 1.5, smoothstep(-text.y, text.y, q.y)) * brushed;
  vec3 letters = tint(q.x, .004) * (face * lit + edge * (lit * .35 + sheen)) + vec3(1., .95, .86) * sheen * .35;

  // A thin horizontal streak, as a wide cinema lens would draw it.
  float streak = exp(-abs(q.y - light.y) * 260.) * exp(-abs(q.x - light.x) * 2.2) * power;

  vec3 color = mix(rays, letters + rays * .25, tex.r);
  color += tint(q.x, text.y * 1.5) * tex.b * (1. - tex.r) * (lit * .10 + hit * .3);
  color += vec3(1., .86, .64) * streak * (.28 - .22 * tex.r);
  color *= 1. - smoothstep(2.95, 3.45, t);                // lights out before the curtain opens
  color = 1. - exp(-color * 1.75);                      // film-like: highlights roll off softly
  color += (noise - .5) * .018;                         // fine grain, which also hides banding
  gl_FragColor = vec4(color, 1.);
}`;

const MAX_PIXELS = 2_200_000; // keeps the frame rate up on 4K screens

export type IntroScene = { start: (time: () => number) => void; stop: () => void };

/** Prepares the scene (or returns null without WebGL). `logo` supplies the text, font and
 * size; `screen` is the element the canvas will fill (the canvas itself is still hidden). */
export function createIntroScene(canvas: HTMLCanvasElement, logo: HTMLElement, screen: HTMLElement): IntroScene | null {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  // One triangle that covers the whole canvas.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const time = uniform("t");
  let frame = 0;
  let preparedFor = "";
  let stopped = false;

  function prepare() {
    if (!gl) return;
    // Slow work (about a frame or two), so only repeated when something changed.
    // Not innerWidth/innerHeight: those ignore scrollbars and phone toolbars.
    const { clientWidth, clientHeight } = screen;
    const key = [clientWidth, clientHeight, devicePixelRatio, document.fonts.status].join();
    if (key === preparedFor) return;
    preparedFor = key;
    gl.useProgram(program);
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(MAX_PIXELS / (clientWidth * clientHeight)));
    canvas.width = Math.round(clientWidth * ratio);
    canvas.height = Math.round(clientHeight * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);

    const drawn = drawLogo(canvas.width, canvas.height, ratio, logo);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, drawn.image);
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ] as const) {
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    }
    gl.uniform2f(uniform("size"), canvas.width, canvas.height);
    gl.uniform2f(uniform("text"), drawn.width / 2 / canvas.height, drawn.height / 2 / canvas.height);
    gl.uniform1f(uniform("split"), drawn.split / canvas.height);
  }

  // Ready before anyone presses Enter. The first draw also makes the graphics
  // driver finish compiling, which would otherwise cost the intro its first frames.
  document.fonts.ready.then(() => {
    if (stopped || frame) return;
    prepare();
    gl.uniform1f(time, 1.5);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.clear(gl.COLOR_BUFFER_BIT);
  });

  const stop = () => {
    stopped = true;
    cancelAnimationFrame(frame);
  };
  return {
    start(now) {
      cancelAnimationFrame(frame);
      prepare();
      const draw = () => {
        gl.uniform1f(time, now());
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        frame = requestAnimationFrame(draw);
      };
      draw();
    },
    stop,
  };
}

// Draws the logo into the three colour channels described above.
function drawLogo(width: number, height: number, ratio: number, logo: HTMLElement) {
  const image = document.createElement("canvas");
  image.width = width;
  image.height = height;
  const ctx = image.getContext("2d")!;
  const style = getComputedStyle(logo);
  const size = parseFloat(style.fontSize) * ratio;
  const spacing = size * 0.035;
  ctx.font = `${style.fontWeight} ${size}px ${style.fontFamily}`;
  ctx.textBaseline = "alphabetic";

  const letters = [...(logo.textContent ?? "").toUpperCase()];
  const widths = letters.map((letter) => ctx.measureText(letter).width);
  const total = widths.reduce((sum, w) => sum + w + spacing, -spacing);
  const capHeight = ctx.measureText("H").actualBoundingBoxAscent;
  const y = height / 2 + capHeight / 2;

  // Opaque black first: WebGL would read half-transparent pixels at full strength.
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = "lighter";
  // A blurred copy is the shadow of text drawn outside the canvas (works in
  // every browser, unlike canvas filters).
  const away = width * 2;
  const layers = [
    { color: "#f00", blur: 0 },
    { color: "#0f0", blur: size * 0.035 },
    { color: "#00f", blur: size * 0.7 },
  ];
  for (const { color, blur } of layers) {
    ctx.fillStyle = color;
    ctx.shadowColor = blur ? color : "transparent";
    ctx.shadowBlur = blur;
    ctx.shadowOffsetX = blur ? away : 0;
    let x = (width - total) / 2 - (blur ? away : 0);
    letters.forEach((letter, i) => {
      ctx.fillText(letter, x, y);
      x += widths[i] + spacing;
    });
  }

  const split = widths.slice(0, 5).reduce((sum, w) => sum + w + spacing, 0) - spacing / 2 - total / 2;
  return { image, width: total, height: capHeight, split };
}
