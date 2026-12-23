export const SUN_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vPosition = position;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const SUN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vViewDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec3(0.17, 0.31, 0.23);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 pos = normalize(vPosition) * 3.4;
    float n1 = fbm(pos + vec3(uTime * 0.11, -uTime * 0.08, uTime * 0.05));
    float n2 = fbm(pos * 2.4 - vec3(uTime * 0.17, uTime * 0.13, 0.0) + n1 * 1.45);
    float granules = noise(pos * 8.5 + uTime * 0.25) * 0.12;
    float plasma = clamp(n1 * 0.52 + n2 * 0.52 + granules, 0.0, 1.0);

    vec3 sunspot = vec3(0.45, 0.14, 0.02);
    vec3 deepAmber = vec3(0.92, 0.42, 0.05);
    vec3 goldenYellow = vec3(1.0, 0.78, 0.24);
    vec3 brightYellow = vec3(1.0, 0.93, 0.58);
    vec3 whiteCore = vec3(1.0, 0.99, 0.92);

    vec3 col = mix(sunspot, deepAmber, smoothstep(0.10, 0.30, plasma));
    col = mix(col, goldenYellow, smoothstep(0.30, 0.56, plasma));
    col = mix(col, brightYellow, smoothstep(0.56, 0.80, plasma));
    col = mix(col, whiteCore, smoothstep(0.82, 0.98, plasma));

    // Limb darkening + warm golden-orange chromosphere rim
    float ndotv = max(dot(normalize(vNormal), normalize(vViewDir)), 0.0);
    float limbDark = mix(0.62, 1.04, pow(ndotv, 0.48));
    float rim = pow(1.0 - ndotv, 2.8);
    col = col * limbDark + vec3(0.96, 0.36, 0.06) * rim * 0.72;

    // Restrained HDR output so granules/flares bloom without overexposing the photosphere
    gl_FragColor = vec4(col * 1.12, 1.0);
  }
`;

export const CORONA_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vLocalPos = normalize(position);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const CORONA_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  void main() {
    float viewDot = dot(normalize(vNormal), normalize(vViewDir));
    float fresnel = pow(clamp(0.75 - viewDot, 0.0, 1.0), 3.0);
    float streamer = 0.72 + 0.45 * noise(vLocalPos * 5.0 + vec3(uTime * 0.25, -uTime * 0.18, uTime * 0.12));
    float alpha = fresnel * uIntensity * streamer;
    gl_FragColor = vec4(uColor * 1.35, clamp(alpha, 0.0, 1.0));
  }
`;

export const ATMOSPHERE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const ATMOSPHERE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform vec3 uSunPosition;
  uniform float uHoverBoost;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    float viewDot = dot(normalize(vNormal), normalize(vViewDir));
    float fresnel = pow(clamp(0.72 - viewDot, 0.0, 1.0), 3.1);

    // Directional solar scattering: brighter on the sunlit hemisphere
    vec3 sunDir = normalize(uSunPosition - vWorldPos);
    float sunDot = dot(normalize(vWorldNormal), sunDir);
    float dayFactor = smoothstep(-0.35, 0.65, sunDot);
    float scatter = mix(0.22, 1.18, dayFactor) + uHoverBoost;

    gl_FragColor = vec4(uColor, clamp(fresnel * uIntensity * scatter, 0.0, 1.0));
  }
`;

export const STAR_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vColor = color;
    vTwinkle = 0.72 + 0.28 * sin(uTime * 1.4 + aPhase);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (380.0 / max(-mvPosition.z, 1.0));
    gl_PointSize = clamp(gl_PointSize, 0.8, 7.5);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const STAR_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec2 center = gl_PointCoord - vec2(0.5);
    float dist = length(center);
    if (dist > 0.5) discard;

    float core = smoothstep(0.5, 0.05, dist);
    float halo = pow(core, 2.2);
    gl_FragColor = vec4(vColor * (1.15 * vTwinkle), halo * vTwinkle);
  }
`;
