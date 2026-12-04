export const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SKY_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform float uScroll;
  uniform float uGarden;
  uniform float uCelebration;
  uniform float uTwilight;
  uniform float uChimeGlow;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.03 + vec2(17.2, 9.4);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;

    // Fine archival cotton rag paper grain
    float fiber =
      noise(uv * vec2(280.0, 150.0)) * 0.026 +
      noise(uv * vec2(640.0, 640.0)) * 0.016;

    // Gentle sunlit sumi ink-wash clouds drifting across cotton paper sky
    vec2 cloudUv = vec2(uv.x * 2.2 + uTime * 0.012, uv.y * 1.7);
    float wash = fbm(cloudUv + vec2(fbm(cloudUv * 1.4 - uTime * 0.008) * 0.5));

    // Joyful morning cotton paper palette
    vec3 morningTop = vec3(0.915, 0.888, 0.835);
    vec3 morningHorizon = vec3(0.972, 0.955, 0.915);

    // Sunlit courtyard midday warmth
    vec3 gardenTop = vec3(0.935, 0.905, 0.848);
    vec3 gardenHorizon = vec3(0.980, 0.962, 0.922);

    // Celebratory rose-blush afternoon glow
    vec3 celebTop = vec3(0.930, 0.875, 0.828);
    vec3 celebHorizon = vec3(0.985, 0.945, 0.900);

    // Warm lantern twilight closing (still luminous archival parchment)
    vec3 twilightTop = vec3(0.845, 0.812, 0.760);
    vec3 twilightHorizon = vec3(0.952, 0.915, 0.855);

    vec3 topCol = mix(morningTop, gardenTop, uGarden);
    vec3 horCol = mix(morningHorizon, gardenHorizon, uGarden);

    topCol = mix(topCol, celebTop, uCelebration);
    horCol = mix(horCol, celebHorizon, uCelebration);

    topCol = mix(topCol, twilightTop, uTwilight);
    horCol = mix(horCol, twilightHorizon, uTwilight);

    float horizonCurve = smoothstep(0.08, 0.92, uv.y);
    vec3 col = mix(horCol, topCol, horizonCurve);

    // Soft diluted sumi cloud wisps
    float cloudMask = smoothstep(0.38, 0.80, wash);
    vec3 cloudInk = vec3(0.80, 0.765, 0.705);
    col = mix(col, cloudInk, cloudMask * 0.24);

    // Delicate copperplate sky etching lines near upper paper margin
    float hatch = sin((uv.x * 165.0 + uv.y * 85.0) * 3.14159) * 0.5 + 0.5;
    float hatchMask = smoothstep(0.58, 0.98, uv.y);
    col -= hatch * hatchMask * 0.022;

    // Joyful sunlit horizon band (warm peach-vermilion wash)
    float sunBand = exp(-pow((uv.y - 0.36) * 4.2, 2.0));
    col += vec3(0.07, 0.028, 0.015) * sunBand * (0.45 + uCelebration * 0.65 + uChimeGlow * 0.5);

    // Subtle cotton paper tooth
    col += fiber - 0.018;

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

export const WAVE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveAmp;
  uniform float uCalm;
  uniform float uRippleTime;
  uniform vec2 uRippleCenter;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vElevation;
  varying float vRippleWave;

  // Smooth multi-directional silk-pond ripple displacement (zero low-poly facets)
  float calcHeight(vec2 p, float t, float amp) {
    float h = 0.0;
    h += sin(p.x * 0.38 + t * 0.92 + p.y * 0.16) * 0.44;
    h += sin(p.x * 0.76 - t * 1.18 + p.y * 0.48) * 0.24;
    h += cos(p.y * 0.58 + t * 0.78 - p.x * 0.28) * 0.28;
    h += sin((p.x + p.y) * 1.32 + t * 1.65) * 0.09;
    h += cos((p.x * 2.0 - p.y * 1.65) - t * 1.95) * 0.045;
    return h * amp;
  }

  void main() {
    vUv = uv;
    vec3 pos = position;
    float t = uTime * mix(1.0, 0.16, uCalm);
    float amp = uWaveAmp * mix(1.0, 0.3, uCalm);

    float h = calcHeight(pos.xz, t, amp);

    // Interactive celebratory wedding chime ripple expanding across the water
    float rippleWave = 0.0;
    if (uRippleTime > 0.0 && uRippleTime < 6.2) {
      float dist = length(pos.xz - uRippleCenter);
      float radius = uRippleTime * 5.0;
      float band = exp(-pow((dist - radius) * 0.85, 2.0));
      float decay = exp(-uRippleTime * 0.5);
      rippleWave = sin((dist - radius) * 5.4) * band * decay;
      h += rippleWave * 0.42;
    }

    pos.y += h;
    vElevation = h;
    vRippleWave = rippleWave;

    // Analytical finite-difference normal for smooth curved copperplate shading
    float eps = 0.14;
    float hx = calcHeight(pos.xz + vec2(eps, 0.0), t, amp);
    float hz = calcHeight(pos.xz + vec2(0.0, eps), t, amp);
    vec3 tangentX = normalize(vec3(eps, hx - h, 0.0));
    vec3 tangentZ = normalize(vec3(0.0, hz - h, eps));
    vNormal = normalize(cross(tangentZ, tangentX));

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const WAVE_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vElevation;
  varying float vRippleWave;

  uniform float uTime;
  uniform float uCelebration;
  uniform float uTwilight;
  uniform float uChimeGlow;
  uniform vec3 uCameraPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  // Hand-etched copperplate cross-hatching lines warped by organic water flow
  float hatchLayer(vec2 coord, float angle, float density, float threshold) {
    float c = cos(angle);
    float s = sin(angle);
    vec2 rot = mat2(c, -s, s, c) * coord;
    float wobble = noise(rot * vec2(0.55, 3.6)) * 0.42;
    float line = sin((rot.y + wobble) * density);
    return smoothstep(threshold - 0.18, threshold + 0.18, line);
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(uCameraPos - vWorldPos);
    vec3 L = normalize(vec3(-0.32, 0.78, -0.52));

    float ndotl = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

    vec2 inkCoord = vWorldPos.xz * 0.52 + vec2(0.0, uTime * 0.045);
    float grain = noise(vWorldPos.xz * 3.4);

    // 3-tier copperplate engraving cross-hatching on sunlit cotton paper
    float lightVal = clamp(ndotl * 0.78 + fresnel * 0.36 + vElevation * 0.25, 0.0, 1.0);
    float h1 = hatchLayer(inkCoord, 0.46, 22.0, -0.05);
    float h2 = hatchLayer(inkCoord, -0.58, 28.0, 0.22);
    float h3 = hatchLayer(inkCoord, 0.10, 16.0, 0.40);

    float paperReveal = 1.0;
    paperReveal = mix(paperReveal, h1, smoothstep(0.76, 0.48, lightVal) * 0.55);
    paperReveal = mix(paperReveal, h1 * h2, smoothstep(0.52, 0.28, lightVal) * 0.65);
    paperReveal = mix(paperReveal, h1 * h2 * h3, smoothstep(0.30, 0.12, lightVal) * 0.72);

    // Bright cotton paper & diluted sumi-wash ramp (joyful, airy daylight print)
    vec3 etchedInk = vec3(0.22, 0.205, 0.185);
    vec3 softWash = mix(vec3(0.76, 0.73, 0.67), vec3(0.84, 0.79, 0.73), uCelebration * 0.7);
    vec3 cottonPaper = vec3(0.968, 0.950, 0.910);

    vec3 col = mix(etchedInk, softWash, clamp(paperReveal * 0.78 + 0.22, 0.0, 1.0));

    // Dry-brush luminous crest highlights
    float crest = smoothstep(0.22, 0.68, vElevation + grain * 0.25);
    col = mix(col, cottonPaper, clamp(crest * 0.75 + fresnel * 0.48, 0.0, 1.0));

    // Celebratory hanko vermilion ripple ring when guest rings the wedding chime
    float rippleHighlight = smoothstep(0.06, 0.38, abs(vRippleWave));
    vec3 vermilion = vec3(0.72, 0.23, 0.16);
    col = mix(col, vermilion, rippleHighlight * 0.78);

    float chimePool = exp(-length(vWorldPos.xz - vec2(0.0, -4.5)) * 0.15) * uChimeGlow;
    col = mix(col, mix(cottonPaper, vermilion, 0.35), chimePool * 0.55);

    // Atmospheric cotton-paper horizon mist so waves dissolve seamlessly into sky
    float dist = length(vWorldPos - uCameraPos);
    float fog = smoothstep(8.0, 34.0, dist);
    vec3 fogColor = mix(vec3(0.962, 0.942, 0.900), vec3(0.945, 0.905, 0.848), uTwilight);
    col = mix(col, fogColor, fog);

    gl_FragColor = vec4(col, 0.96);
  }
`;

export const DIORAMA_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSway;
  uniform float uCalm;

  varying vec2 vUv;
  varying float vDepth;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float t = uTime * mix(1.0, 0.14, uCalm);
    float swayAmp = uSway * mix(1.0, 0.12, uCalm);

    // Gentle morning breeze flex along upper botanical branches and ribbons
    pos.x += sin(pos.y * 0.6 + t * 1.05) * swayAmp * uv.y;
    pos.z += cos(pos.x * 0.45 + t * 0.85) * swayAmp * 0.45;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vDepth = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const DIORAMA_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform float uCelebration;
  uniform float uPulse;

  varying vec2 vUv;
  varying float vDepth;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    // Soft feather on bottom/top edges so painted diorama planes never show a hard rectangular cut
    float edgeFade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
    float alpha = tex.a * uOpacity * edgeFade;
    if (alpha < 0.01) discard;

    vec3 col = tex.rgb;

    // Gentle sunlit cotton-paper aerial perspective in the distance
    float mist = smoothstep(18.0, 42.0, vDepth);
    vec3 paperMist = mix(vec3(0.96, 0.94, 0.90), vec3(0.97, 0.93, 0.88), uCelebration);
    col = mix(col, paperMist, mist * 0.52);

    // Warm vermilion celebratory chime highlight pulse
    col = mix(col, vec3(0.76, 0.25, 0.17), uPulse * 0.35);

    gl_FragColor = vec4(col, alpha);
  }
`;

export const PETALS_VERTEX_SHADER = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  attribute float aTint;

  uniform float uTime;
  uniform float uCelebration;
  uniform float uCalm;

  varying float vAlpha;
  varying float vTint;
  varying float vRot;

  void main() {
    vec3 pos = position;
    float speed = mix(0.45, 0.85, uCelebration) * mix(1.0, 0.15, uCalm);
    float t = uTime * speed;

    // Joyful floating blossom petals & ink flecks drifting lazily in morning air
    pos.x = mod(pos.x + t * 0.72 + sin(t * 0.8 + aPhase * 6.28) * 1.1 + 13.0, 26.0) - 13.0;
    pos.y = mod(pos.y - t * 0.48 + cos(t * 0.65 + aPhase * 6.28) * 0.45 + 7.0, 15.0) - 4.0;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float baseSize = aScale * mix(22.0, 30.0, uCelebration);
    gl_PointSize = clamp(baseSize / max(1.0, -mvPos.z), 3.0, 22.0);
    vAlpha = smoothstep(26.0, 4.0, -mvPos.z) * (0.45 + uCelebration * 0.32);
    vTint = aTint;
    vRot = t * 1.2 + aPhase * 6.28;
  }
`;

export const PETALS_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying float vAlpha;
  varying float vTint;
  varying float vRot;

  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float c = cos(vRot);
    float s = sin(vRot);
    vec2 rp = mat2(c, -s, s, c) * p;

    // Organic tapered blossom petal silhouette
    vec2 oval = vec2(rp.x * 1.25, rp.y * 2.15);
    float shape = smoothstep(0.42, 0.12, length(oval));
    if (shape < 0.02) discard;

    // Mix between soft sumi-ink grey petals and celebratory hanko vermilion petals
    vec3 inkPetal = vec3(0.24, 0.22, 0.20);
    vec3 vermilionPetal = vec3(0.76, 0.27, 0.19);
    vec3 col = mix(inkPetal, vermilionPetal, step(0.55, vTint));

    gl_FragColor = vec4(col, shape * vAlpha);
  }
`;
