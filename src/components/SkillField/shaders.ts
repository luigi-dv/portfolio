export const vertexShader = /* glsl */ `
  precision highp float;
  attribute vec3 terrain, service, cluster, loop;
  attribute vec4 random;
  // stage: 0 terrain, 1 services, 2 search space, 3 harness loop, 4 terrain
  uniform float stage, time, aspect, scale, lines;
  uniform vec2 shift, pointer;
  varying vec4 colour;

  const vec3 BLUE = vec3(.25, .43, .98);
  const vec3 PALE = vec3(.8, .87, 1.);
  const vec3 AMBER = vec3(1., .77, .42);

  mat2 turn(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }

  // How far this point has moved into shape n; points leave at different times
  float into(float n) {
    return smoothstep(0., 1., clamp((stage - n + 1.) * 1.6 - random.x * .6, 0., 1.));
  }

  void main() {
    float a = into(1.), b = into(2.), c = into(3.), d = into(4.);
    float land = (1. - a) + d;

    // Monolith on the left, services on the right, records moving between them
    vec3 whole = vec3(-.74, 0., 0.) + (floor(random.xyz * 13.) / 12. - .5) * .66;
    float trip = random.w < .5 ? 0. : random.w < .96 ? 1.
      : smoothstep(0., 1., fract(time * .09 + random.y));
    vec3 split = mix(whole, service, trip);
    split *= .86;
    split.xz *= turn(.45 + sin(time * .2) * .12);

    vec3 space = cluster;
    space.xz *= turn(time * .07);

    // Stations stand still while work runs round the lanes
    bool station = random.w < .4;
    vec3 ring = loop;
    if (!station) ring.xy *= turn(-time * .22);
    ring.yz *= turn(.5);

    vec3 valley = terrain;
    valley.y += sin(terrain.x * 1.3 + time * .35) * .025;

    vec3 p = mix(valley, split, a);
    p = mix(p, space, b);
    p = mix(p, ring, c);
    p = mix(p, valley, d);
    p.xz *= turn(pointer.x * .05);
    p.y += pointer.y * .03;

    float depth = p.z + 3.;
    vec2 view = p.xy * mix(scale, 1.9, land) / max(depth, .1);
    view += shift * (1. - land);
    gl_Position = vec4(view.x / aspect, view.y, 0., 1.);

    // A search: the query spreads out, and its nearest neighbours light up
    float away = distance(cluster, vec3(.1, .05, 0.));
    float wave = fract(time * .16) * 2.2;
    float found = b * (1. - c) * (smoothstep(.34, .1, away)
      + .7 * smoothstep(.07, 0., abs(away - wave)) * (1. - wave / 2.2));
    float moving = a * (1. - b) * step(.96, random.w);
    // Amber means one thing: the step that waits for a person
    float person = c * (1. - d) * (station && loop.y > .6 ? 1. : 0.);

    vec3 tint = mix(BLUE, PALE, clamp(found + moving + land * step(.985, random.z), 0., 1.));
    tint = mix(tint, AMBER, person);
    float far = mix(1., smoothstep(8.2, 3.2, depth) * smoothstep(1.2, 1.9, depth), land);
    float dots = mix(.5 + .3 * b, .3 + step(.985, random.z), land);
    colour = vec4(tint, far * mix(dots + found * .4, land * land * .5, lines));
    gl_PointSize = scale * (.9 + found + moving + person * .4) * 2.6 / max(depth, .8);
    if (depth < .2) gl_Position = vec4(2., 2., 2., 1.);
  }
`;

export const fragmentShader = /* glsl */ `
  precision mediump float;
  varying vec4 colour;
  uniform float strength;
  uniform highp float lines;
  void main() {
    float disc = smoothstep(.5, .2, length(gl_PointCoord - .5));
    gl_FragColor = vec4(colour.rgb, 1.) * colour.a * strength * mix(disc, 1., lines);
  }
`;
