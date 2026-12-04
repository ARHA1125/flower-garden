// Custom GLSL shaders for the Korean-minimalist 3D cross-hatched studio background.
// Uses smooth analytical surface normals, Fresnel ink contours, and 5-tier procedural
// pen-and-pencil cross-hatching driven by a live cursor-reactive directional studio light.

export const PAPER_BACKDROP_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

export const PAPER_BACKDROP_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uResolution;
  uniform vec2 uPointer;

  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    // Crisp Korean cotton stationery ivory base
    vec3 cottonBase = vec3(0.992, 0.984, 0.969); // #FDFBF7
    vec3 skyWash    = vec3(0.863, 0.906, 0.961); // #DCE7F5
    vec3 butterWash = vec3(0.965, 0.898, 0.698); // #F6E5B2
    vec3 blushWash  = vec3(0.957, 0.863, 0.847); // #F4DCD8

    vec2 aspectUv = vec2(vUv.x * (uResolution.x / max(1.0, uResolution.y)), vUv.y);

    // Subtle pastel watercolor corner washes that drift smoothly with scroll
    vec2 skyCenter = vec2(0.18 + uScroll * 0.14 + uPointer.x * 0.04, 0.84 - uScroll * 0.18);
    vec2 butterCenter = vec2(0.86 - uScroll * 0.12 - uPointer.x * 0.03, 0.24 + uScroll * 0.22);
    vec2 blushCenter = vec2(0.54 + sin(uScroll * 3.14159) * 0.2, 0.52 - uScroll * 0.12);

    float skyMask = smoothstep(0.62, 0.04, distance(vUv, skyCenter));
    float butterMask = smoothstep(0.58, 0.05, distance(vUv, butterCenter));
    float blushMask = smoothstep(0.55, 0.08, distance(vUv, blushCenter));

    vec3 col = cottonBase;
    col = mix(col, skyWash, skyMask * 0.34);
    col = mix(col, butterWash, butterMask * 0.26);
    col = mix(col, blushWash, blushMask * 0.18);

    // Korean bullet-journal dot grid in soft architectural pencil blue-gray
    vec2 px = vUv * uResolution;
    float spacing = 26.0;
    vec2 cell = fract(px / spacing) - 0.5;
    float dotDist = length(cell * spacing);
    float dotMask = 1.0 - smoothstep(0.85, 1.55, dotDist);
    vec3 gridInk = vec3(0.545, 0.667, 0.831); // #8BAAD4
    col = mix(col, gridInk, dotMask * 0.24);

    // Ultra-fine cotton paper grain
    float grain = (hash21(floor(px * 0.75)) - 0.5) * 0.018;
    col += grain;

    // Gentle sunlit vignette so typography stays effortless to read
    float edgeDist = distance(vUv, vec2(0.5));
    col = mix(col, vec3(0.968, 0.955, 0.933), smoothstep(0.45, 0.92, edgeDist) * 0.22);

    // Suppress unused warning cleanly
    col += (aspectUv.x * 0.0) + (uTime * 0.0);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const CROSS_HATCH_VERTEX = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying vec3 vViewNormal;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const CROSS_HATCH_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform vec3 uBaseColor;
  uniform vec3 uInkColor;
  uniform vec3 uAccentTint;
  uniform vec3 uLightDir;
  uniform float uHatchScale;
  uniform float uOpacity;
  uniform float uTime;

  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying vec3 vViewNormal;

  // Smooth organic hand-drawn line wobble so strokes look like real fine-liner pen
  float strokeWave(vec2 p, float angle, float freq, float thickness) {
    float c = cos(angle);
    float s = sin(angle);
    vec2 rp = mat2(c, -s, s, c) * p;
    float wobble = sin(rp.y * 0.045 + rp.x * 0.012) * 0.35 + sin(rp.y * 0.11) * 0.14;
    float wave = abs(fract((rp.x + wobble * 4.0) / freq) - 0.5);
    return 1.0 - smoothstep(thickness * 0.55, thickness, wave);
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uLightDir);

    // Wrapped studio lighting + soft sky fill
    float ndotl = dot(N, L) * 0.5 + 0.5;
    float rim = 1.0 - clamp(abs(dot(N, V)), 0.0, 1.0);
    float spec = pow(max(dot(reflect(-L, N), V), 0.0), 18.0);

    // Combine diffuse + subtle hemisphere bounce for luminance tone
    float tone = clamp(ndotl * 0.88 + (N.y * 0.5 + 0.5) * 0.16 + spec * 0.18, 0.0, 1.0);

    // Screen-space coordinates keep pen stroke density crisp and uniform at any zoom
    vec2 sp = gl_FragCoord.xy * uHatchScale;

    // 5 progressive pen-and-pencil cross-hatching layers based on surface shading
    float h1 = strokeWave(sp,  0.74, 7.2, 0.12); // Primary 42-deg fine hatch
    float h2 = strokeWave(sp, -0.74, 7.2, 0.12); // Secondary -42-deg cross hatch
    float h3 = strokeWave(sp,  0.14, 6.4, 0.11); // Horizontal shadow contour hatch
    float h4 = strokeWave(sp,  1.42, 6.0, 0.10); // Steep vertical deep-core hatch

    float ink = 0.0;
    ink = max(ink, h1 * smoothstep(0.76, 0.52, tone) * 0.52);
    ink = max(ink, h2 * smoothstep(0.56, 0.34, tone) * 0.62);
    ink = max(ink, h3 * smoothstep(0.38, 0.18, tone) * 0.66);
    ink = max(ink, h4 * smoothstep(0.22, 0.06, tone) * 0.72);

    // Crisp hand-drawn fine-liner silhouette outline using Fresnel edge factor
    float contour = smoothstep(0.56, 0.80, rim);
    ink = max(ink, contour * 0.88);

    // Subtle paper grain modulation inside pen strokes
    float paperTooth = 0.84 + 0.16 * hash12(floor(gl_FragCoord.xy * 0.8));
    ink = clamp(ink * paperTooth, 0.0, 0.92);

    // Blend cotton-paper highlight -> pastel accent midtone -> fine-liner ink
    vec3 litPaper = mix(uAccentTint, uBaseColor, smoothstep(0.32, 0.88, tone));
    litPaper = mix(litPaper, vec3(1.0, 0.996, 0.988), spec * 0.35);

    vec3 finalColor = mix(litPaper, uInkColor, ink);

    // Keep uTime & vUv & vViewNormal referenced cleanly
    finalColor += (uTime * 0.0) + (vUv.x * 0.0) + (vViewNormal.x * 0.0);

    gl_FragColor = vec4(finalColor, uOpacity);
  }
`;

export const PENCIL_DUST_VERTEX = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  attribute float aKind;

  uniform float uTime;
  uniform float uCalm;

  varying float vKind;
  varying float vAlpha;

  void main() {
    vec3 pos = position;
    float t = uTime * (1.0 - uCalm * 0.88);
    pos.y += sin(t * 0.45 + aPhase * 6.28318) * 0.35;
    pos.x += cos(t * 0.32 + aPhase * 9.42477) * 0.28;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = aScale * (115.0 / max(2.2, -mvPos.z));

    vKind = aKind;
    vAlpha = 0.35 + 0.35 * sin(t * 0.9 + aPhase * 6.28318);
  }
`;

export const PENCIL_DUST_FRAGMENT = /* glsl */ `
  precision highp float;

  varying float vKind;
  varying float vAlpha;

  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p);

    // Mix of tiny hand-drawn 4-point sparkles and soft pastel pencil dots
    float starShape = 1.0 - smoothstep(0.08, 0.22, abs(p.x) * abs(p.y) * 9.0 + d * 0.42);
    float dotShape = 1.0 - smoothstep(0.22, 0.46, d);
    float mask = mix(dotShape, starShape, step(0.55, vKind));
    if (mask < 0.04) discard;

    vec3 coral  = vec3(0.839, 0.482, 0.451); // #D67B73
    vec3 sky    = vec3(0.545, 0.667, 0.831); // #8BAAD4
    vec3 sage   = vec3(0.435, 0.557, 0.471); // #6F8E78
    vec3 col = mix(sky, coral, smoothstep(0.25, 0.6, vKind));
    col = mix(col, sage, step(0.76, vKind));

    gl_FragColor = vec4(col, mask * vAlpha * 0.72);
  }
`;
