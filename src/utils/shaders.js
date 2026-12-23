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

  // 3D Simplex-like hash noise for animated solar plasma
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
      p = p * 2.03 + vec3(0.17, 0.31, 0.23);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 pos = normalize(vPosition) * 3.2;
    float n1 = fbm(pos + vec3(uTime * 0.12, -uTime * 0.08, uTime * 0.05));
    float n2 = fbm(pos * 2.2 - vec3(uTime * 0.18, uTime * 0.14, 0.0) + n1 * 1.4);
    float plasma = clamp(n1 * 0.55 + n2 * 0.55, 0.0, 1.0);

    vec3 deepRed = vec3(0.75, 0.14, 0.02);
    vec3 brightOrange = vec3(1.0, 0.45, 0.06);
    vec3 hotYellow = vec3(1.0, 0.88, 0.42);
    vec3 whiteCore = vec3(1.0, 0.98, 0.88);

    vec3 col = mix(deepRed, brightOrange, smoothstep(0.2, 0.55, plasma));
    col = mix(col, hotYellow, smoothstep(0.5, 0.8, plasma));
    col = mix(col, whiteCore, smoothstep(0.82, 0.98, plasma));

    // Limb darkening + fiery rim
    float ndotv = max(dot(normalize(vNormal), normalize(vViewDir)), 0.0);
    float rim = pow(1.0 - ndotv, 2.5);
    col += vec3(1.0, 0.42, 0.08) * rim * 0.65;

    gl_FragColor = vec4(col * 1.25, 1.0);
  }
`;

export const ATMOSPHERE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const ATMOSPHERE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float viewDot = dot(normalize(vNormal), normalize(vViewDir));
    float fresnel = pow(clamp(0.72 - viewDot, 0.0, 1.0), 3.2);
    gl_FragColor = vec4(uColor, fresnel * uIntensity);
  }
`;
