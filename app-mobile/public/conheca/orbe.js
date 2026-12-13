// SynCK · Cena 3D: o orbe do tempo compartilhado.
// Uma bola de cristal física (transmissão, IOR, dispersão e iridescência) sobre um pedestal de bronze torneado,
// névoa volumétrica verde-água girando dentro, "momentos" orbitando e, na rolagem, quatro pessoas cujas
// agendas convergem para o orbe e voltam como uma agenda só.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { perfil, criarGovernador, quandoVisivel } from './desempenho.js';

const PESSOAS = [
  { cor: '#6FE3C6' }, // Ana
  { cor: '#FF6F4E' }, // Bruno
  { cor: '#CDB998' }, // Vó Lúcia
  { cor: '#A9B8FF' }, // Theo
];

const MOMENTOS = [
  { dia: 'TER · 09:30', titulo: 'Levar a vó ao médico', quem: 'Bruno', cor: '#FF6F4E' },
  { dia: 'QUI · 19:00', titulo: 'Reunião da escola', quem: 'Ana', cor: '#6FE3C6' },
  { dia: 'QUA · 17:00', titulo: 'Treino do Theo', quem: 'Theo', cor: '#A9B8FF' },
  { dia: 'DOM · dia todo', titulo: 'Aniversário da Lia', quem: 'Vó Lúcia', cor: '#CDB998' },
  { dia: 'SEX · tarefa', titulo: 'Pagar a luz', quem: 'Ana', cor: '#6FE3C6' },
  { dia: 'SÁB · 10:00', titulo: 'Mercado do mês', quem: 'Bruno', cor: '#FF6F4E' },
];

const NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const ease = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
const ease5 = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const lerp = (a, b, t) => a + (b - a) * t;

// Ruído 2D repetível (valor + fitas) gerado uma vez, para a névoa barata.
function texturaRuido(n = 128) {
  const dados = new Uint8Array(n * n * 4);
  const grade = (P, semente) => { const a = new Float32Array(P * P); let x = semente; for (let i = 0; i < a.length; i++) { x = (x * 16807) % 2147483647; a[i] = x / 2147483647; } return a; };
  const oitavas = [4, 8, 16, 32].map((P, o) => ({ P, a: grade(P, 1234 + o * 77), b: grade(P, 9876 + o * 31) }));
  const amostra = (g, P, x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const v = (i, j) => g[((yi + j) % P) * P + ((xi + i) % P)];
    return lerp(lerp(v(0, 0), v(1, 0), sx), lerp(v(0, 1), v(1, 1), sx), sy);
  };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let r = 0, g = 0, amp = 0.5, soma = 0;
    for (const o of oitavas) {
      r += amostra(o.a, o.P, x / n * o.P, y / n * o.P) * amp;
      g += amostra(o.b, o.P, x / n * o.P, y / n * o.P) * amp;
      soma += amp; amp *= 0.5;
    }
    r /= soma; g = 1 - Math.abs(2 * (g / soma) - 1);
    const k = (y * n + x) * 4;
    dados[k] = r * 255; dados[k + 1] = g * 255; dados[k + 2] = 0; dados[k + 3] = 255;
  }
  const t = new THREE.DataTexture(dados, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

export async function criarOrbe(canvas, opcoes = {}) {
  const P = perfil();
  const movel = P.celular;
  // Modo barato (celular ou máquina fraca): sem pós-processamento, vidro falso por fresnel e névoa por textura.
  const barato = !P.posProcessamento;
  const estatico = !!opcoes.estatico;
  const rotulos = opcoes.rotulos || [];
  const fator = P.particulas;
  const qtd = (n, min) => Math.max(min, Math.round(n * fator));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(P.dprInicial);
  const dpr = P.dprInicial;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const cena = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  camera.position.set(0, 0, 9);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const ambiente = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
  cena.environment = ambiente;
  cena.environmentIntensity = 0.75;

  // ---------- Fundo (opaco, entra no buffer de transmissão e é refratado pelo cristal) ----------
  const fundoMat = new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: { uTempo: { value: 0 }, uOrbe: { value: new THREE.Vector2(0.7, 0.55) }, uAspecto: { value: 1 }, uOnda: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv; uniform float uTempo; uniform vec2 uOrbe; uniform float uAspecto; uniform float uOnda;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        vec2 p = vUv - uOrbe; p.x *= uAspecto; p /= min(uAspecto, 1.0);
        float d = length(p);
        // cores em espaço linear (o OutputPass converte para sRGB)
        vec3 fundo = vec3(0.0026,0.0060,0.0072);
        vec3 abismo = vec3(0.0035,0.040,0.038);
        vec3 col = mix(abismo, fundo, smoothstep(0.0, 0.75, d));
        col += vec3(0.004,0.06,0.05) * exp(-d*d*10.0);
        float aneis = sin(d*70.0 - uTempo*0.9) * 0.5 + 0.5;
        col += vec3(0.02,0.28,0.2) * pow(aneis, 18.0) * 0.03 * smoothstep(0.9, 0.2, d) * (0.35 + uOnda);
        col *= 1.0 - 0.45 * smoothstep(0.45, 1.25, length((vUv-0.5)*vec2(uAspecto,1.0)));
        col += (h(vUv*1000.0 + uTempo) - 0.5) * 0.0025;
        gl_FragColor = vec4(col, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
      }`,
  });
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fundoMat);
  fundo.frustumCulled = false; fundo.renderOrder = -10;
  cena.add(fundo);

  // ---------- Grupo do orbe ----------
  const grupo = new THREE.Group();
  cena.add(grupo);

  // Pedestal de bronze torneado
  const perfilTorno = [
    [0.0, -1.98], [0.92, -1.98], [0.99, -1.95], [1.0, -1.89], [0.97, -1.85], [0.9, -1.835], [0.88, -1.8],
    [0.8, -1.76], [0.66, -1.72], [0.6, -1.68], [0.6, -1.63], [0.64, -1.6], [0.62, -1.56], [0.46, -1.52],
    [0.34, -1.44], [0.28, -1.34], [0.265, -1.24], [0.28, -1.17], [0.35, -1.14], [0.36, -1.12], [0.3, -1.09],
    [0.33, -1.04], [0.46, -0.98], [0.6, -0.9], [0.71, -0.8], [0.79, -0.7], [0.84, -0.62], [0.86, -0.585],
    [0.84, -0.565], [0.79, -0.58], [0.6, -0.78], [0.3, -0.92], [0.0, -0.95],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const bronze = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#a77c48'), metalness: 1, roughness: 0.3, clearcoat: 0.35, clearcoatRoughness: 0.3,
    envMapIntensity: 0.85,
  });
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(perfilTorno, movel ? 64 : 128), bronze);
  grupo.add(pedestal);

  // Anéis gravados (frisos escuros) no pedestal
  const frisoMat = new THREE.MeshPhysicalMaterial({ color: '#4a3420', metalness: 1, roughness: 0.5 });
  for (const [r, y] of [[0.995, -1.92], [0.625, -1.6], [0.3, -1.11], [0.845, -0.6]]) {
    const anel = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 8, 96), frisoMat);
    anel.rotation.x = Math.PI / 2; anel.position.y = y; grupo.add(anel);
  }

  // Garras que abraçam o cristal, com gemas verde-água (eco do colar da logo)
  const gemaMat = new THREE.MeshPhysicalMaterial({ color: '#15C9AB', emissive: '#0c7d6a', emissiveIntensity: 0.9, roughness: 0.08, metalness: 0, clearcoat: 1 });
  for (let k = 0; k < 4; k++) {
    const az = k * Math.PI / 2 + Math.PI / 4;
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const pol = THREE.MathUtils.degToRad(lerp(127, 100, i / 12));
      const r = 1.035 + Math.sin(i / 12 * Math.PI) * 0.015;
      pts.push(new THREE.Vector3(Math.sin(pol) * Math.cos(az) * r, Math.cos(pol) * r, Math.sin(pol) * Math.sin(az) * r));
    }
    const curva = new THREE.CatmullRomCurve3(pts);
    const garra = new THREE.Mesh(new THREE.TubeGeometry(curva, 24, 0.03, 8, false), bronze);
    grupo.add(garra);
    const gema = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 16), gemaMat);
    gema.position.copy(pts[pts.length - 1]); grupo.add(gema);
  }

  // Sombra suave no chão
  const sombraMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uBrilho: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying vec2 vUv; uniform float uBrilho; void main(){ float d = length(vUv-0.5)*2.0;
      float s = smoothstep(1.0, 0.2, d); float anel = smoothstep(0.08,0.0,abs(d-0.62)) * 0.5;
      gl_FragColor = vec4(mix(vec3(0.0), vec3(0.08,0.79,0.67), anel), s*0.55 + anel*0.25*uBrilho);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), sombraMat);
  sombra.rotation.x = -Math.PI / 2; sombra.position.y = -1.985; sombra.renderOrder = -1;
  grupo.add(sombra);

  // Cristal físico
  const vidro = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', metalness: 0, roughness: 0.03, transmission: 1, thickness: 1.4, ior: 1.46,
    dispersion: movel ? 0 : 0.35, iridescence: 0.4, iridescenceIOR: 1.3, iridescenceThicknessMinimum: 120, iridescenceThicknessMaximum: 420,
    attenuationColor: new THREE.Color('#8af2dc'), attenuationDistance: 2.6, clearcoat: 1, clearcoatRoughness: 0.04,
    specularIntensity: 1, envMapIntensity: 1.4,
  });
  vidro.depthWrite = false;
  const cristal = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), vidro);
  if (!barato) grupo.add(cristal); // no modo barato o vidro é falso (fresnel na borda), sem passe de transmissão

  // Névoa volumétrica (raymarching dentro da esfera)
  const passos = movel ? 16 : 26;
  const nevoaMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      uTempo: { value: 0 }, uMouse: { value: new THREE.Vector2() }, uPulso: { value: 0 }, uForca: { value: 1 },
      uCam: { value: new THREE.Vector3() },
      uCorA: { value: new THREE.Color('#06403b') }, uCorB: { value: new THREE.Color('#15C9AB') }, uCorC: { value: new THREE.Color('#E9FFF8') },
      uTinta: { value: new THREE.Color('#6FE3C6') },
    },
    vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      ${NOISE}
      varying vec3 vPos; uniform float uTempo; uniform vec2 uMouse; uniform float uPulso; uniform float uForca;
      uniform vec3 uCam; uniform vec3 uCorA; uniform vec3 uCorB; uniform vec3 uCorC; uniform vec3 uTinta;
      mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
      float densidade(vec3 p){
        float r = length(p);
        float ang = uTempo*0.28 + p.y*2.4 + (1.0-r)*2.2;
        p.xz = rot(ang) * p.xz;
        p.xy += uMouse * 0.45 * (1.1 - r);
        float n = snoise(p*1.7 + vec3(0.0, -uTempo*0.16, uTempo*0.05));
        float fita = 1.0 - abs(snoise(p*2.6 + vec3(uTempo*0.08, 0.0, 0.0)));
        fita = pow(fita, 3.0);
        float d = smoothstep(-0.15, 0.85, n*0.6 + fita*0.9 - r*0.55 + 0.1);
        return d * smoothstep(1.0, 0.72, r);
      }
      void main(){
        vec3 ro = uCam; vec3 rd = normalize(vPos - ro);
        float b = dot(ro, rd); float c = dot(ro, ro) - 1.0; float hh = b*b - c;
        if (hh < 0.0) discard;
        hh = sqrt(hh); float t0 = max(-b - hh, 0.0); float t1 = -b + hh;
        float dt = (t1 - t0) / float(${passos});
        float jit = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233))) * 43758.5453);
        vec3 acc = vec3(0.0); float trans = 1.0;
        for (int i = 0; i < ${passos}; i++) {
          vec3 p = ro + rd * (t0 + (float(i) + jit) * dt);
          float d = densidade(p);
          vec3 col = mix(uCorA, uCorB, smoothstep(0.15, 0.7, d));
          col = mix(col, uCorC, smoothstep(0.78, 1.0, d) * 0.7);
          col = mix(col, uTinta, uPulso * 0.35 * d);
          float a = d * dt * (1.9 + uPulso*1.4) * uForca;
          acc += col * a * trans;
          trans *= 1.0 - clamp(a, 0.0, 1.0);
        }
        gl_FragColor = vec4(acc * 1.1, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
      }`,
  });
  // Névoa barata: mesma forma e cores, mas 6 passos lendo uma textura de ruído em vez de ruído 3D calculado.
  const passosB = 6;
  const nevoaBarataMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...nevoaMat.uniforms, uRuido: { value: texturaRuido(128) } },
    vertexShader: nevoaMat.vertexShader,
    fragmentShader: `
      varying vec3 vPos; uniform float uTempo; uniform vec2 uMouse; uniform float uPulso; uniform float uForca;
      uniform vec3 uCam; uniform vec3 uCorA; uniform vec3 uCorB; uniform vec3 uCorC; uniform vec3 uTinta; uniform sampler2D uRuido;
      mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
      float densidade(vec3 p){
        float r = length(p);
        float ang = uTempo*0.28 + p.y*2.4 + (1.0-r)*2.2;
        p.xz = rot(ang) * p.xz;
        p.xy += uMouse * 0.45 * (1.1 - r);
        float n = texture2D(uRuido, p.xz*0.42 + vec2(p.y*0.3, -uTempo*0.025)).r * 2.0 - 1.0;
        float fita = pow(texture2D(uRuido, p.xy*0.5 + vec2(uTempo*0.018, p.z*0.35)).g, 3.0);
        float d = smoothstep(-0.15, 0.85, n*0.9 + fita*0.9 - r*0.55 + 0.1);
        return d * smoothstep(1.0, 0.72, r);
      }
      void main(){
        vec3 ro = uCam; vec3 rd = normalize(vPos - ro);
        float b = dot(ro, rd); float c = dot(ro, ro) - 1.0; float hh = b*b - c;
        if (hh < 0.0) discard;
        hh = sqrt(hh); float t0 = max(-b - hh, 0.0); float t1 = -b + hh;
        float dt = (t1 - t0) / float(${passosB});
        vec3 acc = vec3(0.0); float trans = 1.0;
        for (int i = 0; i < ${passosB}; i++) {
          vec3 p = ro + rd * (t0 + (float(i) + 0.5) * dt);
          float d = densidade(p);
          vec3 col = mix(uCorA, uCorB, smoothstep(0.15, 0.7, d));
          col = mix(col, uCorC, smoothstep(0.78, 1.0, d) * 0.7);
          col = mix(col, uTinta, uPulso * 0.35 * d);
          float a = d * dt * (1.9 + uPulso*1.4) * uForca;
          acc += col * a * trans;
          trans *= 1.0 - clamp(a, 0.0, 1.0);
        }
        gl_FragColor = vec4(acc * 1.15, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const nevoa = new THREE.Mesh(new THREE.SphereGeometry(0.965, barato ? 32 : 48, barato ? 24 : 36), barato ? nevoaBarataMat : nevoaMat);
  nevoa.renderOrder = 2;
  grupo.add(nevoa);

  // Borda luminosa do cristal (fresnel) para o brilho final
  const bordaMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uForca: { value: 1 }, uFalso: { value: barato ? 1 : 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vN; varying vec3 vV; uniform float uForca; uniform float uFalso; void main(){
      float ndv = max(dot(vN, vV), 0.0); float f = pow(1.0 - ndv, 3.2);
      vec3 col = mix(vec3(0.08,0.79,0.67), vec3(0.91,1.0,0.97), f) * f * mix(0.55, 0.95, uFalso);
      // vidro falso: reflexos de janela e um leve corpo verde-água no lugar da transmissão
      vec3 rf = reflect(-vV, vN);
      float s1 = pow(max(dot(rf, normalize(vec3(-0.45, 0.62, 0.65))), 0.0), 70.0);
      float s2 = pow(max(dot(rf, normalize(vec3(0.55, -0.15, 0.8))), 0.0), 24.0);
      col += uFalso * (vec3(1.0) * s1 * 1.6 + vec3(0.5,0.9,0.85) * s2 * 0.25 + vec3(0.004,0.05,0.045) * (1.0 - f));
      gl_FragColor = vec4(col * uForca, 1.0); }`,
  });
  const borda = new THREE.Mesh(new THREE.SphereGeometry(1.004, barato ? 48 : 64, barato ? 32 : 48), bordaMat);
  borda.renderOrder = 3; grupo.add(borda);

  // Luz verde-água dentro do orbe (ilumina o bronze)
  const luzInterna = new THREE.PointLight('#15C9AB', 6, 4, 1.6);
  luzInterna.position.set(0, -0.2, 0); grupo.add(luzInterna);
  const luzChave = new THREE.DirectionalLight('#fff4e0', 1.4); luzChave.position.set(-3, 4, 5); cena.add(luzChave);
  const luzContra = new THREE.DirectionalLight('#6FE3C6', 1.2); luzContra.position.set(4, 1, -3); cena.add(luzContra);

  // ---------- Material de pontos luminosos ----------
  const pontosMat = (extra = {}) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uPx: { value: 400 }, uTempo: { value: 0 }, uEstrela: { value: extra.estrela ? 1 : 0 }, uMeio: { value: 0 } },
    vertexShader: `
      attribute vec3 aCor; attribute float aTam; attribute float aAlfa;
      varying vec3 vCor; varying float vAlfa; uniform float uPx; uniform float uMeio;
      void main(){ vCor = aCor; vAlfa = aAlfa;
        if (uMeio > 0.5 && (gl_VertexID % 2) == 1) { gl_PointSize = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        vec4 mv = modelViewMatrix * vec4(position,1.0);
        gl_PointSize = max(aTam * uPx / -mv.z, 0.0); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `
      varying vec3 vCor; varying float vAlfa; uniform float uEstrela;
      void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q);
        float a = smoothstep(0.5, 0.0, d); a = a*a;
        float nucleo = smoothstep(0.12, 0.0, d);
        if (uEstrela > 0.5) { float s = max(0.0, 1.0 - abs(q.x)*14.0) * smoothstep(0.5,0.0,abs(q.y)) + max(0.0, 1.0 - abs(q.y)*14.0) * smoothstep(0.5,0.0,abs(q.x)); a = a*0.4 + s*0.9; }
        vec3 col = vCor * a + vec3(1.0) * nucleo * 0.6;
        gl_FragColor = vec4(col * vAlfa, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });

  function sistemaPontos(n, material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aCor', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aTam', new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlfa', new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage));
    const p = new THREE.Points(g, material);
    p.frustumCulled = false;
    return p;
  }
  const materiais = [];

  // Estrelas de quatro pontas dentro do orbe (eco da logo)
  const nEst = movel ? 12 : 22;
  const estMat = pontosMat({ estrela: true }); materiais.push(estMat);
  const estrelas = sistemaPontos(nEst, estMat); estrelas.renderOrder = 4; grupo.add(estrelas);
  const estDados = [];
  for (let i = 0; i < nEst; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(0.2 + Math.random() * 0.62);
    estDados.push({ v, fase: Math.random() * 6.28, tam: 0.05 + Math.random() * 0.09 });
    estrelas.geometry.attributes.aCor.setXYZ(i, 0.9, 1, 0.97);
  }

  // Poeira luminosa ao redor
  const nPo = qtd(160, 40);
  const poMat = pontosMat(); materiais.push(poMat);
  const poeira = sistemaPontos(nPo, poMat); cena.add(poeira);
  const poDados = [];
  for (let i = 0; i < nPo; i++) {
    poDados.push({ x: (Math.random() - 0.5) * 14, y: (Math.random() - 0.5) * 8, z: -2 - Math.random() * 5, v: 0.05 + Math.random() * 0.12, f: Math.random() * 6.28 });
    const c = new THREE.Color(Math.random() < 0.8 ? '#6FE3C6' : '#CDB998');
    poeira.geometry.attributes.aCor.setXYZ(i, c.r, c.g, c.b);
    poeira.geometry.attributes.aTam.setX(i, 0.025 + Math.random() * 0.04);
  }

  // ---------- Momentos (cartões) orbitando ----------
  function texturaCartao(m) {
    const W = 640, H = 176, cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { willReadFrequently: true }); // canvas na CPU, só desenhado uma vez
    const r = 34;
    g.beginPath(); g.roundRect(4, 4, W - 8, H - 8, r);
    const grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#0f2a2c'); grad.addColorStop(1, '#081315');
    g.fillStyle = grad; g.fill();
    g.lineWidth = 3; g.strokeStyle = 'rgba(111,227,198,0.55)'; g.stroke();
    g.fillStyle = m.cor; g.beginPath(); g.roundRect(30, 38, 8, H - 76, 4); g.fill();
    g.fillStyle = '#6FE3C6'; g.font = '600 26px Outfit, sans-serif'; g.fillText(m.dia, 62, 66);
    g.fillStyle = '#E9FFF8'; g.font = '500 44px Outfit, sans-serif'; g.fillText(m.titulo, 62, 118);
    g.fillStyle = m.cor; g.beginPath(); g.arc(W - 150, 56, 9, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(233,255,248,0.75)'; g.font = '400 24px Outfit, sans-serif'; g.fillText(m.quem, W - 132, 65);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  const cartoes = [];
  const listaMomentos = movel ? MOMENTOS.slice(0, 4) : MOMENTOS;
  const cartaoGeo = new THREE.PlaneGeometry(1.02, 1.02 * 176 / 640);
  listaMomentos.forEach((m, i) => {
    const mat = new THREE.MeshBasicMaterial({ map: texturaCartao(m), alphaTest: 0.5, toneMapped: false, side: THREE.DoubleSide });
    mat.color.setScalar(0.92);
    const malha = new THREE.Mesh(cartaoGeo, mat);
    cartoes.push({ malha, anel: 0, fase: (i / listaMomentos.length) * Math.PI * 2, raio: 1.48, vel: 0.07 });
    grupo.add(malha);
  });
  const inclinacoes = [new THREE.Euler(1.02, 0.25, 0.24)];

  // ---------- Pessoas e agendas ----------
  const N = qtd(140, 48);
  const NR = qtd(40, 14); // partículas de retorno por pessoa
  const agMat = pontosMat(); materiais.push(agMat);
  const agendas = sistemaPontos(PESSOAS.length * N + PESSOAS.length * NR, agMat); agendas.renderOrder = 5;
  cena.add(agendas);
  const pessoasMat = pontosMat(); materiais.push(pessoasMat);
  const pessoasPts = sistemaPontos(PESSOAS.length * 2, pessoasMat); pessoasPts.renderOrder = 6;
  cena.add(pessoasPts);
  const coresP = PESSOAS.map((p) => new THREE.Color(p.cor));
  {
    const a = agendas.geometry.attributes.aCor;
    PESSOAS.forEach((p, i) => {
      for (let j = 0; j < N; j++) a.setXYZ(i * N + j, coresP[i].r, coresP[i].g, coresP[i].b);
      for (let j = 0; j < NR; j++) {
        const c = coresP[(i + j) % 4].clone().lerp(new THREE.Color('#E9FFF8'), 0.35);
        a.setXYZ(PESSOAS.length * N + i * NR + j, c.r, c.g, c.b);
      }
    });
    const b = pessoasPts.geometry.attributes.aCor;
    PESSOAS.forEach((p, i) => { b.setXYZ(i * 2, coresP[i].r, coresP[i].g, coresP[i].b); b.setXYZ(i * 2 + 1, 1, 1, 1); });
  }

  // Ondas líquidas: anéis que se expandem do orbe
  const NO = qtd(160, 64), nOndas = 3;
  const ondaMat = pontosMat(); materiais.push(ondaMat);
  const ondas = sistemaPontos(NO * nOndas, ondaMat); cena.add(ondas);
  {
    const a = ondas.geometry.attributes.aCor;
    for (let i = 0; i < NO * nOndas; i++) a.setXYZ(i, 0.43, 0.89, 0.78);
  }

  // ---------- Composição ----------
  // Pós-processamento só no computador que aguenta; bloom em meia resolução.
  let composer = null, bloom = null, alvo = null;
  if (!barato) {
    alvo = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: dpr > 1.4 ? 0 : 4 });
    composer = new EffectComposer(renderer, alvo);
    composer.addPass(new RenderPass(cena, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.62, 0.6, 0.78);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }
  let usarComposer = !!composer;

  // Níveis do governador. Computador: 1 = sem bloom, 2 = metade das partículas e névoa barata,
  // 3 = vidro falso (sem transmissão) e sem poeira. Celular (já barato): 1 = metade das partículas,
  // 2 = sem poeira e sem estrelas internas, 3 = sem ondas.
  function aplicarNivel(n) {
    if (!barato) {
      usarComposer = !!composer && n < 1;
      materiais.forEach((m) => { m.uniforms.uMeio.value = n >= 2 ? 1 : 0; });
      nevoa.material = n >= 2 ? nevoaBarataMat : nevoaMat;
      cristal.visible = n < 3;
      bordaMat.uniforms.uFalso.value = n >= 3 ? 1 : 0;
      poeira.visible = n < 3;
    } else {
      materiais.forEach((m) => { m.uniforms.uMeio.value = n >= 1 ? 1 : 0; });
      poeira.visible = n < 2; estrelas.visible = n < 2;
      ondas.visible = n < 3;
    }
  }

  // ---------- Estado ----------
  const estado = { trans: 0, sync: 0, cta: 0 };
  const mouse = new THREE.Vector2(), mouseSuave = new THREE.Vector2();
  let largura = 1, altura = 1, ativo = true, tempo = 0, ultimo = performance.now(), raf = 0, visivelAba = !document.hidden;
  let larguras = [], rotulosLigados = true;

  function limites() {
    const meiaA = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    return { meiaA, meiaL: meiaA * camera.aspect };
  }

  function redimensionar() {
    largura = window.innerWidth; altura = window.innerHeight;
    renderer.setSize(largura, altura, false);
    if (composer) composer.setSize(largura, altura);
    larguras = rotulos.map((el) => (el ? el.offsetWidth || 120 : 120));
    camera.aspect = largura / altura;
    camera.updateProjectionMatrix();
    fundoMat.uniforms.uAspecto.value = camera.aspect;
    const px = (altura * renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    materiais.forEach((m) => { m.uniforms.uPx.value = px; });
    if (estatico) pedirQuadro();
  }

  // Poses do grupo do orbe
  function poses() {
    const { meiaA, meiaL } = limites();
    const retrato = camera.aspect < 0.85;
    if (retrato) {
      const s = Math.min(0.72, meiaL * 0.56);
      return {
        heroi: { x: 0, y: -meiaA * 0.53, s },
        sync: { x: 0, y: meiaA * 0.24, s: s * 0.78 },
        cta: { x: 0, y: meiaA * 0.5, s: s * 0.62 },
        pessoas: [[-meiaL * 0.7, meiaA * 0.62], [meiaL * 0.7, meiaA * 0.62], [-meiaL * 0.7, -meiaA * 0.1], [meiaL * 0.7, -meiaA * 0.1]],
        anel: 1.55,
      };
    }
    const s = Math.min(1.0, meiaA * 0.4);
    return {
      heroi: { x: meiaL * 0.47, y: 0.1, s },
      sync: { x: meiaL * 0.2, y: 0.1, s: s * 0.78 },
      cta: { x: -meiaL * 0.46, y: 0.05, s: s * 0.95 },
      pessoas: [[meiaL * 0.2 - meiaL * 0.4, meiaA * 0.6], [meiaL * 0.2 + meiaL * 0.4, meiaA * 0.6], [meiaL * 0.2 - meiaL * 0.4, -meiaA * 0.58], [meiaL * 0.2 + meiaL * 0.4, -meiaA * 0.58]],
      anel: 1.6,
    };
  }

  const tmp = new THREE.Vector3(), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpC = new THREE.Vector3();
  const qCam = new THREE.Quaternion(), qGrupo = new THREE.Quaternion();
  const centro = new THREE.Vector3();

  function atualizar(dt) {
    tempo += dt;
    mouseSuave.lerp(mouse, 1 - Math.pow(0.04, dt));
    const P = poses();
    const tr = ease5(estado.trans), cta = ease5(estado.cta), sy = estado.sync;

    // Posição do grupo: herói -> centro da sincronia -> chamada final
    let gx = lerp(P.heroi.x, P.sync.x, tr), gy = lerp(P.heroi.y, P.sync.y, tr), gs = lerp(P.heroi.s, P.sync.s, tr);
    gx = lerp(gx, P.cta.x, cta); gy = lerp(gy, P.cta.y, cta); gs = lerp(gs, P.cta.s, cta);
    const respira = estatico ? 0 : Math.sin(tempo * 0.6) * 0.03;
    grupo.position.set(gx, gy + respira, 0);
    grupo.scale.setScalar(gs);
    grupo.rotation.y = mouseSuave.x * 0.18 + (estatico ? 0 : Math.sin(tempo * 0.2) * 0.05);
    grupo.rotation.x = -mouseSuave.y * 0.07;

    camera.position.x = mouseSuave.x * 0.3;
    camera.position.y = mouseSuave.y * 0.18;
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    grupo.updateMatrixWorld(true);

    // Câmera no espaço do objeto da névoa
    tmp.copy(camera.position); nevoa.worldToLocal(tmp);
    nevoaMat.uniforms.uCam.value.copy(tmp);
    nevoaMat.uniforms.uTempo.value = tempo;
    nevoaMat.uniforms.uMouse.value.copy(mouseSuave);

    // Centro do orbe na tela (para o brilho do fundo)
    centro.setFromMatrixPosition(cristal.matrixWorld);
    tmp.copy(centro).project(camera);
    fundoMat.uniforms.uOrbe.value.set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5);
    fundoMat.uniforms.uTempo.value = tempo;

    // Estrelas internas
    const ea = estrelas.geometry.attributes;
    estDados.forEach((e, i) => {
      const a = tempo * 0.3 + e.fase;
      ea.position.setXYZ(i, e.v.x * Math.cos(a * 0.4) - e.v.z * Math.sin(a * 0.4), e.v.y + Math.sin(a) * 0.04, e.v.x * Math.sin(a * 0.4) + e.v.z * Math.cos(a * 0.4));
      ea.aTam.setX(i, e.tam * (0.7 + 0.5 * Math.sin(tempo * 2 + e.fase)));
      ea.aAlfa.setX(i, 0.6 + 0.4 * Math.sin(tempo * 1.3 + e.fase));
    });
    ea.position.needsUpdate = ea.aTam.needsUpdate = ea.aAlfa.needsUpdate = true;

    // Poeira
    const pa = poeira.geometry.attributes;
    poDados.forEach((d, i) => {
      const y = ((d.y + tempo * d.v + 4) % 8) - 4;
      pa.position.setXYZ(i, d.x + Math.sin(tempo * 0.3 + d.f) * 0.3 - mouseSuave.x * 0.4, y, d.z);
      pa.aAlfa.setX(i, 0.35 + 0.3 * Math.sin(tempo + d.f));
    });
    pa.position.needsUpdate = pa.aAlfa.needsUpdate = true;

    // Cartões: orbitam no herói, são absorvidos na transição, voltam na chamada final
    camera.getWorldQuaternion(qCam);
    grupo.getWorldQuaternion(qGrupo).invert();
    const presenca = Math.max(1 - ease(tr * 1.6), cta);
    cartoes.forEach((c, i) => {
      const atraso = i / cartoes.length * 0.35;
      const absorvido = Math.max(1 - ease((tr * 1.6 - atraso) / 0.6), cta);
      const ang = c.fase + tempo * c.vel;
      tmpA.set(Math.cos(ang) * c.raio * absorvido, 0, Math.sin(ang) * c.raio * absorvido).applyEuler(inclinacoes[c.anel]);
      c.malha.position.copy(tmpA);
      c.malha.quaternion.copy(qGrupo).multiply(qCam);
      c.malha.rotateZ(Math.sin(ang) * 0.05);
      c.malha.scale.setScalar(Math.max(0.0001, absorvido * presenca));
      c.malha.visible = absorvido * presenca > 0.01;
    });

    // Pessoas e agendas (sincronia)
    const aparece = ease((sy - 0.0) / 0.12) * (1 - cta) * (tr > 0.98 ? 1 : ease((tr - 0.8) / 0.2));
    const fundido = ease((sy - 0.6) / 0.3);
    const ag = agendas.geometry.attributes, pp = pessoasPts.geometry.attributes;
    const R = P.anel * gs;
    let pulso = 0;
    const brilhoOnda = fundido * (1 - cta);
    PESSOAS.forEach((p, i) => {
      const [px0, py0] = P.pessoas[i];
      // a pessoa nasce do orbe e vai para o seu lugar
      const sai = ease5(aparece);
      const px = lerp(gx, px0, sai), py = lerp(gy, py0, sai);
      const flutua = estatico ? 0 : Math.sin(tempo * 0.8 + i * 1.7) * 0.06;
      pp.position.setXYZ(i * 2, px, py + flutua, 0.2);
      pp.position.setXYZ(i * 2 + 1, px, py + flutua, 0.21);
      pp.aTam.setX(i * 2, 0.55 * aparece);
      pp.aTam.setX(i * 2 + 1, 0.16 * aparece);
      pp.aAlfa.setX(i * 2, 0.9 * aparece);
      pp.aAlfa.setX(i * 2 + 1, aparece);

      // controle da curva pessoa -> orbe
      tmpC.set(lerp(px, gx, 0.5) + (i % 2 ? 1 : -1) * 0.6, lerp(py + flutua, gy, 0.5) + (i < 2 ? -0.5 : 0.5), 0.6);
      for (let j = 0; j < N; j++) {
        const u = j / N;
        const bead = j % 14 === 0;
        // A: anel pessoal ao redor da pessoa
        const angA = u * Math.PI * 2 + tempo * 0.4 * (i % 2 ? -1 : 1);
        const rA = 0.42 * sai;
        tmpA.set(px + Math.cos(angA) * rA, py + flutua + Math.sin(angA) * rA * 0.62, Math.sin(angA) * 0.2);
        // B: fluxo da pessoa até o orbe
        const t = (u + tempo * 0.09) % 1;
        const mt = 1 - t;
        tmpB.set(
          mt * mt * px + 2 * mt * t * tmpC.x + t * t * gx,
          mt * mt * (py + flutua) + 2 * mt * t * tmpC.y + t * t * gy,
          2 * mt * t * tmpC.z,
        );
        // C: anel compartilhado ao redor do orbe (cores misturadas)
        const angC = ((j * 4 + i) / (N * 4)) * Math.PI * 2 + tempo * 0.12;
        const onda = Math.sin(angC * 6 - tempo * 2.2) * 0.07 * R + Math.sin(angC * 3 + tempo * 1.3) * 0.04 * R;
        tmpC.z = 0.6;
        const rc = R + onda;
        const cx = gx + Math.cos(angC) * rc, cy = gy + Math.sin(angC) * rc * 0.34, cz = Math.sin(angC) * rc * 0.9;

        const s1 = ease((sy - 0.14 - u * 0.2) / 0.28);
        const s2 = ease((sy - 0.55 - u * 0.15) / 0.25);
        let x = lerp(tmpA.x, tmpB.x, s1), y = lerp(tmpA.y, tmpB.y, s1), z = lerp(tmpA.z, tmpB.z, s1);
        x = lerp(x, cx, s2); y = lerp(y, cy, s2); z = lerp(z, cz, s2);
        const k = i * N + j;
        ag.position.setXYZ(k, x, y, z);
        const entrando = s1 * (1 - s2);
        const fadeOrbe = 1 - entrando * ease((t - 0.82) / 0.18);
        ag.aTam.setX(k, (bead ? 0.15 : 0.05) * aparece * (1 + s2 * 0.25));
        ag.aAlfa.setX(k, aparece * fadeOrbe * (bead ? 1 : 0.75));
        pulso += entrando * (t > 0.85 ? 1 : 0);
      }
      // retorno: do anel compartilhado de volta para cada pessoa
      for (let j = 0; j < NR; j++) {
        const t = (j / NR + tempo * 0.12) % 1;
        const angC = Math.atan2(py - gy, px - gx);
        const ox = gx + Math.cos(angC) * R, oy = gy + Math.sin(angC) * R * 0.34;
        const k = PESSOAS.length * N + i * NR + j;
        ag.position.setXYZ(k, lerp(ox, px, t), lerp(oy, py + flutua, t) + Math.sin(t * Math.PI) * 0.15, 0.3 * (1 - t));
        ag.aTam.setX(k, 0.07 * aparece);
        ag.aAlfa.setX(k, aparece * fundido * Math.sin(t * Math.PI));
      }
    });
    ag.position.needsUpdate = ag.aTam.needsUpdate = ag.aAlfa.needsUpdate = true;
    pp.position.needsUpdate = pp.aTam.needsUpdate = pp.aAlfa.needsUpdate = true;

    // Ondas líquidas quando a agenda se funde
    const oa = ondas.geometry.attributes;
    for (let w = 0; w < nOndas; w++) {
      const fase = ((tempo * 0.22 + w / nOndas) % 1);
      const r = R * (1.02 + fase * 1.6);
      const al = brilhoOnda * Math.pow(1 - fase, 1.6) * 0.8;
      for (let j = 0; j < NO; j++) {
        const a = j / NO * Math.PI * 2;
        const ond = Math.sin(a * 8 + tempo * 3 + w) * 0.03 * R;
        oa.position.setXYZ(w * NO + j, gx + Math.cos(a) * (r + ond), gy + Math.sin(a) * (r + ond) * 0.34, Math.sin(a) * (r + ond) * 0.9);
        oa.aTam.setX(w * NO + j, 0.05);
        oa.aAlfa.setX(w * NO + j, al);
      }
    }
    oa.position.needsUpdate = oa.aTam.needsUpdate = oa.aAlfa.needsUpdate = true;

    const pulsoN = Math.min(1, pulso / (N * 0.6));
    nevoaMat.uniforms.uPulso.value = lerp(nevoaMat.uniforms.uPulso.value, Math.max(pulsoN, brilhoOnda * 0.6), 0.08);
    nevoaMat.uniforms.uForca.value = 1 + brilhoOnda * 0.25;
    fundoMat.uniforms.uOnda.value = brilhoOnda;
    sombraMat.uniforms.uBrilho.value = 0.6 + brilhoOnda;
    luzInterna.intensity = 6 + brilhoOnda * 6 + pulsoN * 4;

    // Rótulos DOM das pessoas
    const mostrarRotulos = aparece > 0.02;
    if (mostrarRotulos || rotulosLigados) rotulos.forEach((el, i) => {
      if (!el) return;
      if (!mostrarRotulos) { el.style.opacity = '0'; return; }
      tmp.set(pp.position.getX(i * 2), pp.position.getY(i * 2), 0.2).project(camera);
      const sx = (tmp.x * 0.5 + 0.5) * largura, syy = (-tmp.y * 0.5 + 0.5) * altura;
      const lado = i % 2 ? 1 : -1;
      const larguraEl = larguras[i] || 120;
      const xr = lado > 0 ? sx + 22 : sx - 22 - larguraEl;
      const xFinal = Math.max(8, Math.min(largura - larguraEl - 8, xr));
      const yFinal = syy - 16 - (lado > 0 ? 0 : 0) + (camera.aspect < 0.85 ? 26 : 0);
      el.style.transform = `translate3d(${xFinal.toFixed(1)}px, ${yFinal.toFixed(1)}px, 0)`;
      el.style.opacity = Math.min(1, aparece * 1.2).toFixed(3);
    });
    rotulosLigados = mostrarRotulos;
  }

  function desenhar() {
    if (usarComposer) composer.render();
    else renderer.render(cena, camera);
  }
  function renderizar(dt) {
    atualizar(dt);
    desenhar();
  }

  const gov = criarGovernador(renderer, { niveis: 3, aoMudarNivel: aplicarNivel, aoMudarDpr: () => redimensionar() });

  function laco(agora) {
    raf = 0;
    if (!ativo || !visivelAba) { gov.pausar(); return; }
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;
    renderizar(dt);
    gov.quadro(agora);
    raf = requestAnimationFrame(laco);
  }
  let quadroPedido = false;
  function pedirQuadro() { // movimento reduzido: um quadro por mudança, nunca dentro do callback de rolagem
    if (quadroPedido || !ativo) return;
    quadroPedido = true;
    requestAnimationFrame(() => { quadroPedido = false; renderizar(0); });
  }
  function iniciar() {
    if (estatico) { pedirQuadro(); return; }
    if (!raf && ativo && visivelAba) { ultimo = performance.now(); raf = requestAnimationFrame(laco); }
  }

  window.addEventListener('pointermove', (e) => {
    mouse.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
  }, { passive: true });
  window.addEventListener('resize', redimensionar);

  redimensionar();
  if (estatico) tempo = 2.4;
  // Compila tudo antes de mostrar (inclusive as variantes dos níveis do governador), e desenha um quadro.
  const alternativos = barato ? [] : [nevoaBarataMat];
  const reserva = nevoa.material;
  const paralelo = renderer.extensions.has('KHR_parallel_shader_compile');
  const compilarUm = async () => { if (paralelo) await renderer.compileAsync(cena, camera); else renderer.compile(cena, camera); };
  const compilar = async () => {
    if (composer) { renderer.setRenderTarget(alvo); await compilarUm(); renderer.setRenderTarget(null); }
    await compilarUm();
  };
  await compilar();
  for (const m of alternativos) { nevoa.material = m; await compilar(); }
  nevoa.material = reserva;
  renderizar(0);
  quandoVisivel(canvas, (v) => { visivelAba = v; if (v) iniciar(); else gov.pausar(); });
  iniciar();

  return {
    estado,
    definir(novo) { Object.assign(estado, novo); if (estatico) pedirQuadro(); },
    ativar(v) { ativo = v; if (v) iniciar(); else { gov.pausar(); rotulos.forEach((el) => { if (el) el.style.opacity = 0; }); rotulosLigados = false; } },
  };
}
