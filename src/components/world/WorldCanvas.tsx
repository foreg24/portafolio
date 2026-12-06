"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Bloom, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { chapters, site } from "@/content";
import { chapterParam, markFirstFrame, world } from "@/lib/world";
import { FogSky, GodRays, IceFloor } from "./atmosphere";
import { IceMonoliths, IceShards, useFrostMaps, useIceBuffer } from "./ice";
import { HudAnchors } from "./hudAnchors";
import { fitHeroCrystal, fitSkillsOrbit, layoutFigures } from "./layout";
import { createFigureUniforms, createMorph, type FigureUniforms } from "./morph";
import { fragmentShader, pathDust, vertexShader } from "./particles";
import { loadPortrait, type Portrait } from "./portrait";
import { portraitResolve, PortraitScene } from "./portraitScene";
import { buildShapes, ORBIT_RINGS, ORBIT_SHAPE, SHAPE_COUNT, type ShapeSet } from "./shapes";
import { createTextRectUniforms, TextRects, type TextRectUniforms } from "./textRects";
import { createTrailUniforms, CursorTrail, type TrailUniforms } from "./trail";

const FOV = 40;
const LAST = chapters.length - 1;
const v3 = (p: readonly number[]) => new THREE.Vector3(p[0], p[1], p[2]);

type Flags = { effects?: boolean; morph?: boolean; ice?: boolean; fog?: boolean };
export type Profile = "midiendo" | "alto" | "bajo";

/** Perfil bajo: menos partículas, sin bloom ni bancos de niebla, hielo simple, DPR 1. */
const PARTICLES = { alto: 40000, movil: 12000, bajo: 8000 };

/**
 * Un único canvas fijo detrás de todo el sitio.
 * - DPR máximo 1.5 y transmisión del hielo a media resolución
 * - Se pausa cuando la pestaña no está visible
 * - Si el equipo baja de 40 fps, el hielo pasa a un material sin transmisión
 */
export default function WorldCanvas({
  mobile,
  reduceMotion,
  effects = true,
  morph = true,
  ice = true,
  fog = true,
  onProfile,
  photo,
}: { mobile: boolean; reduceMotion: boolean; onProfile?: (p: Profile) => void; photo?: string } & Flags) {
  const [hidden, setHidden] = useState(false);
  const [lowQuality, setLowQuality] = useState(false);
  // Perfil de rendimiento: se decide midiendo los primeros fotogramas (ver PerfProbe).
  // ?calidad=alta|baja lo fuerza (para pruebas).
  const [profile, setProfile] = useState<Profile>(() => {
    const forced = new URLSearchParams(window.location.search).get("calidad");
    return forced === "baja" ? "bajo" : forced === "alta" ? "alto" : "midiendo";
  });
  const low = profile === "bajo";
  useEffect(() => {
    world.lowPower = low;
    if (profile !== "midiendo") document.documentElement.dataset.perf = profile;
    onProfile?.(profile);
  }, [profile, low, onProfile]);
  const [portrait, setPortrait] = useState<Portrait | null>(null);

  // Estado compartido entre las capas de la escena (se actualiza una vez por frame)
  const textRects = useMemo(() => createTextRectUniforms(), []);
  const figures = useMemo(() => createFigureUniforms(), []);
  const trail = useMemo(() => createTrailUniforms(), []);

  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    loadPortrait(photo ?? "").then(setPortrait);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  return (
    <Canvas
      dpr={low ? 1 : [1, 1.5]}
      frameloop={hidden ? "never" : "always"}
      camera={{ fov: FOV, near: 0.1, far: 200, position: chapters[0].camera.position }}
      gl={{ antialias: false, alpha: false, powerPreference: "high-performance", stencil: false }}
      // En producción no se consulta el resultado de cada shader al compilarlo: esa consulta obliga a
      // esperar la compilación en el hilo principal (los errores ya se ven en desarrollo)
      onCreated={({ gl }) => void (gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production")}
    >
      <color attach="background" args={["#000000"]} />
      <CameraRig reduceMotion={reduceMotion} />
      <TextRectsUpdater uniforms={textRects} />
      <TrailUpdater uniforms={trail} />
      <FigureLayout figures={figures} mobile={mobile} portraitAspect={portrait?.aspect ?? 0.8} />
      {/* Red de seguridad: si después de la entrada el equipo no sostiene 40 fps, perfil bajo completo */}
      <QualityMonitor
        onLow={() => {
          setLowQuality(true);
          setProfile("bajo");
        }}
      />
      {profile === "midiendo" && <PerfProbe onDone={setProfile} />}
      {/* Sin partículas (?nomorph) la escena está lista en cuanto se decide el perfil */}
      {profile !== "midiendo" && !morph && <ReadyOnFrame />}
      {/* Etiquetas HUD de los proyectos (solo escritorio) */}
      {!mobile && <HudAnchors figures={figures} />}
      {/* Núcleo de la esfera de Habilidades en pantalla: de ahí salen las líneas de las etiquetas */}
      <SkillsAnchor figures={figures} />

      {/* Atmósfera */}
      <FogSky volumetric={!mobile && fog && !low} textRects={textRects} />

      {/* Entorno de luz para los reflejos del hielo: Lightformers locales, sin HDRI */}
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={5} color="#ffffff" position={[-5, 5, 4]} scale={[8, 2, 1]} />
        <Lightformer form="rect" intensity={2.5} color="#ffffff" position={[6, 3, -3]} rotation-y={-0.8} scale={[5, 1, 1]} />
        <Lightformer form="rect" intensity={1.5} color="#dbeeff" position={[0, 6, -4]} rotation-x={Math.PI / 2} scale={[14, 6, 1]} />
        <Lightformer form="ring" intensity={3} color="#2997ff" position={[4, -2, 4]} scale={3} />
        <Lightformer form="rect" intensity={1.5} color="#2997ff" position={[0, -6, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} />
        {/* Tiras pequeñas y brillantes: destellos nítidos en las caras pulidas del hielo */}
        <Lightformer form="rect" intensity={12} color="#ffffff" position={[-3, 4, 6]} rotation-z={0.4} scale={[4, 0.15, 1]} />
        <Lightformer form="rect" intensity={10} color="#e8f4ff" position={[5, 1, 5]} rotation-z={-0.9} scale={[3, 0.12, 1]} />
        <Lightformer form="circle" intensity={8} color="#ffffff" position={[2, 6, 2]} scale={0.6} />
      </Environment>

      <Stars mobile={mobile || low} reduceMotion={reduceMotion} textRects={textRects} />
      <IceWorld
        figures={figures}
        trail={trail}
        textRects={textRects}
        mobile={mobile}
        ice={ice}
        lowQuality={lowQuality || low}
        reduceMotion={reduceMotion}
      />
      {portrait && <PortraitScene portrait={portrait} figures={figures} textRects={textRects} reduceMotion={reduceMotion} />}
      {/* Las partículas se generan cuando ya se sabe el perfil (su cantidad depende de él) */}
      {morph && portrait && profile !== "midiendo" && (
        <MorphParticles
          count={low ? PARTICLES.bajo : mobile ? PARTICLES.movil : PARTICLES.alto}
          mobile={mobile}
          reduceMotion={reduceMotion}
          textRects={textRects}
          figures={figures}
          trail={trail}
          portrait={portrait}
        />
      )}

      {effects && !low && (
        <EffectComposer multisampling={0} enableNormalPass={false}>
          {/* Umbral 1: solo lo que pasa de 1 (azul cercano y fuego) brilla; el blanco no.
              En móvil, bloom a media resolución y con menos niveles: es lo más caro del postprocesado */}
          <Bloom
            mipmapBlur
            luminanceThreshold={1}
            luminanceSmoothing={0.2}
            intensity={0.85}
            radius={0.7}
            levels={mobile ? 4 : 6}
            resolutionScale={mobile ? 0.5 : 0.75}
          />
          {/* El grano no se aprecia en una pantalla pequeña: en móvil se ahorra la pasada */}
          <Noise opacity={mobile ? 0 : 0.012} premultiply={false} blendFunction={BlendFunction.SCREEN} />
          <Vignette offset={0.28} darkness={0.72} eskil={false} />
        </EffectComposer>
      )}
    </Canvas>
  );
}

/* ─────────────────────────── Cámara ─────────────────────────── */

function CameraRig({ reduceMotion }: { reduceMotion: boolean }) {
  const { camera } = useThree();
  const curves = useMemo(
    () => ({
      position: new THREE.CatmullRomCurve3(chapters.map((c) => v3(c.camera.position)), false, "centripetal"),
      target: new THREE.CatmullRomCurve3(chapters.map((c) => v3(c.camera.target)), false, "centripetal"),
    }),
    [],
  );
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), t: new THREE.Vector3() }), []);
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.current.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame((_, delta) => {
    world.frames++;
    const d = Math.min(delta, 1 / 20);
    const goal = world.intro * chapterParam(world.progress);
    // Suavizado de la cámara (Lenis ya suaviza el scroll; esto absorbe saltos de anclas)
    world.u = reduceMotion || world.snap ? goal : THREE.MathUtils.damp(world.u, goal, 6, d);
    world.snap = false;
    const t = THREE.MathUtils.clamp(world.u / LAST, 0, 1);

    curves.position.getPoint(t, tmp.p);
    curves.target.getPoint(t, tmp.t);

    // Parallax leve con el ratón
    const pt = pointer.current;
    const k = reduceMotion ? 0 : 1;
    pt.sx = THREE.MathUtils.damp(pt.sx, pt.x * 0.4 * k, 3, d);
    pt.sy = THREE.MathUtils.damp(pt.sy, -pt.y * 0.25 * k, 3, d);
    camera.position.set(tmp.p.x + pt.sx, tmp.p.y + pt.sy, tmp.p.z);
    camera.lookAt(tmp.t);

  }, -2);

  return null;
}

/* ─────────────────── Estado compartido (una vez por frame) ─────────────────── */

function TextRectsUpdater({ uniforms }: { uniforms: TextRectUniforms }) {
  const rects = useRef<TextRects | null>(null);
  useEffect(() => {
    rects.current = new TextRects();
    return () => rects.current?.destroy();
  }, []);
  useFrame(() => rects.current?.update(uniforms), -1);
  return null;
}

function TrailUpdater({ uniforms }: { uniforms: TrailUniforms }) {
  const trail = useRef<CursorTrail | null>(null);
  useEffect(() => {
    trail.current = new CursorTrail();
    return () => trail.current?.destroy();
  }, []);
  useFrame(() => trail.current?.update(uniforms), -1);
  return null;
}

/** Composición de las figuras: se recalcula con el tamaño de la pantalla y cuando cambia el layout. */
function FigureLayout({ figures, mobile, portraitAspect }: { figures: FigureUniforms; mobile: boolean; portraitAspect: number }) {
  const size = useThree((s) => s.size);
  useEffect(() => {
    const relayout = () => {
      layoutFigures(figures, FOV, size.width / size.height, mobile, portraitAspect);
      fitHeroCrystal(figures, FOV);
      fitSkillsOrbit(figures, FOV);
    };
    relayout();
    window.addEventListener("resize", relayout);
    // El alto de las secciones puede cambiar después de cargar (fuentes, contenido): se vuelve a medir
    ScrollTrigger.addEventListener("refresh", relayout);
    document.fonts?.ready.then(relayout);
    const id = window.setTimeout(relayout, 400);
    return () => {
      window.removeEventListener("resize", relayout);
      ScrollTrigger.removeEventListener("refresh", relayout);
      window.clearTimeout(id);
    };
  }, [figures, size.width, size.height, mobile, portraitAspect]);
  return null;
}

const SKILLS_CHAPTER = chapters.findIndex((c) => c.id === "habilidades");

/** Proyecta el núcleo de la esfera orbital a píxeles (world.skills), para las líneas del HTML. */
function SkillsAnchor({ figures }: { figures: FigureUniforms }) {
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const w = THREE.MathUtils.clamp(1 - Math.abs(world.u - SKILLS_CHAPTER) / 0.45, 0, 1);
    world.skills.w = w;
    if (w <= 0) return;
    // Pausa del capítulo: la cámara está quieta y la esfera sube lo mismo que el HTML.
    // La cámara de Habilidades mira de frente (por -z), así que "arriba" en pantalla es +y.
    const sc = world.skillsScroll;
    const dy = THREE.MathUtils.clamp(window.scrollY - sc.top, 0, sc.hold);
    figures.uOffset.value[ORBIT_SHAPE].set(0, dy * sc.worldPerPx, 0);
    v.copy(figures.uCenter.value[ORBIT_SHAPE]).add(figures.uOffset.value[ORBIT_SHAPE]).project(camera);
    world.skills.cx = (v.x * 0.5 + 0.5) * size.width;
    world.skills.cy = (1 - (v.y * 0.5 + 0.5)) * size.height;
  });
  return null;
}

/** Avisa (una vez) de que la escena ya se dibujó completa: la pantalla de carga puede abrirse. */
function ReadyOnFrame() {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    requestAnimationFrame(markFirstFrame);
  });
  return null;
}

/**
 * Detecta equipos lentos al cargar, mientras se ve la pantalla de carga: mide 60 fotogramas
 * (tras 10 de calentamiento) y decide el perfil antes de generar las partículas.
 *
 * Mide el TRABAJO del hilo principal en cada frame, no el tiempo entre frames: en un móvil de
 * 60 Hz el intervalo siempre es ≥ 16,7 ms aunque el equipo vaya sobrado. Al empezar el frame se
 * anota la hora y se programa un mensaje (MessageChannel); el mensaje llega cuando termina la tarea
 * del frame (actualización + dibujo), así que la diferencia es lo que costó.
 */
const PROBE_WARMUP = 10;
const PROBE_FRAMES = 60;
/** Mediana de trabajo por frame a partir de la cual el equipo se considera lento (ms). */
const PROBE_LIMIT_MS = 9;
function PerfProbe({ onDone }: { onDone: (p: Profile) => void }) {
  const state = useRef({ n: 0, samples: [] as number[], done: false, t0: 0 });
  const channel = useRef<MessageChannel | null>(null);

  useEffect(() => {
    const ch = new MessageChannel();
    const st = state.current;
    // Llega cuando termina la tarea del frame: la diferencia con t0 es el trabajo del frame
    ch.port1.onmessage = () => {
      if (st.done) return;
      st.samples.push(performance.now() - st.t0);
      if (st.samples.length < PROBE_FRAMES) return;
      st.done = true;
      const sorted = [...st.samples].sort((a, b) => a - b);
      const median = sorted[sorted.length >> 1];
      document.documentElement.dataset.perfMs = median.toFixed(1);
      onDone(median > PROBE_LIMIT_MS ? "bajo" : "alto");
    };
    channel.current = ch;
    return () => {
      ch.port1.close();
      channel.current = null;
    };
  }, [onDone]);

  useFrame(() => {
    const st = state.current;
    const ch = channel.current;
    if (!ch || st.done || ++st.n <= PROBE_WARMUP) return;
    st.t0 = performance.now();
    ch.port2.postMessage(0);
  }, -10);
  return null;
}

/**
 * Si el equipo no sostiene 40 fps (dos ventanas seguidas de 1,5 s, después de la entrada), pasa al
 * perfil bajo (hielo sin transmisión, menos partículas, sin bloom). Complementa a PerfProbe por si
 * esa medición inicial se equivocó. No vuelve atrás: evita parpadeos de calidad.
 */
function QualityMonitor({ onLow }: { onLow: () => void }) {
  const acc = useRef({ t: 0, frames: 0, strikes: 0, done: false });
  useFrame((_, delta) => {
    const a = acc.current;
    if (a.done || world.intro < 1) return;
    a.t += delta;
    a.frames++;
    if (a.t < 1.5) return;
    const fps = a.frames / a.t;
    a.t = 0;
    a.frames = 0;
    a.strikes = fps < 40 ? a.strikes + 1 : 0;
    if (a.strikes >= 2) {
      a.done = true;
      onLow();
    }
  });
  return null;
}

/* ───────────────────────── Atmósfera y hielo ───────────────────────── */

/** Rayos, suelo y hielo comparten la textura de escarcha (se carga y se procesa una sola vez). */
function IceWorld({
  figures,
  trail,
  textRects,
  mobile,
  ice,
  lowQuality,
  reduceMotion,
}: {
  figures: FigureUniforms;
  trail: TrailUniforms;
  textRects: TextRectUniforms;
  mobile: boolean;
  ice: boolean;
  lowQuality: boolean;
  reduceMotion: boolean;
}) {
  const frost = useFrostMaps("/textures/escarcha-512.webp");
  // En móvil el hielo va sin transmisión: el dibujado extra de la escena era lo que más costaba en CPU
  // (las aristas brillantes y el barniz siguen haciéndolo leer como hielo)
  const iceLow = lowQuality || mobile;
  // Lo que hay detrás del hielo (partículas, niebla, rayos), dibujado una vez para que lo refracte
  const buffer = useIceBuffer(!iceLow);
  return (
    <>
      <GodRays figures={figures} textRects={textRects} />
      <IceFloor figures={figures} textRects={textRects} frost={frost?.gray ?? null} />
      {ice && (
        <>
          {/* Inicio: 14 fragmentos visibles (8 en móvil); otros llegan de fuera para completar el túnel */}
          <IceShards
            heroCount={mobile ? 8 : 14}
            extra={mobile ? 6 : 10}
            trail={trail}
            textRects={textRects}
            frost={frost}
            lowQuality={iceLow}
            reduceMotion={reduceMotion}
            buffer={buffer}
          />
          <IceMonoliths frost={frost} lowQuality={iceLow} buffer={buffer} textRects={textRects} />
        </>
      )}
    </>
  );
}

/* ───────────────────── Estrellas de fondo (tenues) ───────────────────── */

type SceneProps = { mobile: boolean; reduceMotion: boolean; textRects: TextRectUniforms };

function Stars({ mobile, reduceMotion, textRects }: SceneProps) {
  const gl = useThree((s) => s.gl);
  const { geometry, material } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(chapters.map((c) => v3(c.camera.position)), false, "centripetal");
    const data = pathDust(curve, mobile ? 3000 : 6000);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(data.positions, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(data.colors, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(data.sizes, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(data.seeds, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(gl.getPixelRatio(), 1.5) },
        uSize: { value: 2.2 },
        uMotion: { value: reduceMotion ? 0 : 1 },
        uDim: { value: 0.35 },
        ...textRects,
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geometry: g, material: m };
  }, [gl, mobile, reduceMotion, textRects]);

  useFrame((_, delta) => {
    // eslint-disable-next-line react-hooks/immutability -- los uniforms de three.js se actualizan mutándolos
    material.uniforms.uTime.value += Math.min(delta, 1 / 20);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

/* ─────────────────── Partículas que se transforman ─────────────────── */

type MorphProps = SceneProps & { figures: FigureUniforms; trail: TrailUniforms; portrait: Portrait; count: number };

function MorphParticles(props: MorphProps) {
  const { mobile, portrait, count } = props;
  const [shapes, setShapes] = useState<ShapeSet | null>(null);

  // Las formas se generan cuando la fuente está lista (el texto de contacto la necesita)
  useEffect(() => {
    let alive = true;
    const build = () => {
      if (!alive) return;
      const family = getComputedStyle(document.body).fontFamily;
      setShapes(
        buildShapes(count, { mobile, contactLabel: site.shortName, fontFamily: family, portrait: portrait.pixels }),
      );
    };
    const fonts = document.fonts;
    if (fonts) fonts.load(`700 100px ${getComputedStyle(document.body).fontFamily}`).then(build, build);
    else build();
    return () => {
      alive = false;
    };
  }, [mobile, portrait, count]);

  if (!shapes) return null;
  return (
    <>
      <MorphPoints {...props} shapes={shapes} />
      {/* La pantalla de carga espera a que las partículas ya estén dibujadas */}
      <ReadyOnFrame />
    </>
  );
}

function MorphPoints({ shapes, mobile, reduceMotion, textRects, figures, trail }: MorphProps & { shapes: ShapeSet }) {
  const { gl, camera, size } = useThree();
  const morph = useMemo(
    () =>
      createMorph(shapes, {
        pixelRatio: Math.min(gl.getPixelRatio(), 1.5),
        reduceMotion,
        mobile,
        fov: FOV,
        textRects,
        figures,
        trail,
      }),
    [shapes, gl, reduceMotion, mobile, textRects, figures, trail],
  );
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const baseOpacity = useMemo(() => morph.uniforms.uOpacity.value, [morph]);

  useEffect(
    () => () => {
      morph.geometry.dispose();
      morph.material.dispose();
    },
    [morph],
  );

  /* eslint-disable react-hooks/immutability -- los uniforms de three.js se actualizan mutándolos en cada frame */
  useFrame((_, delta) => {
    const u = morph.uniforms;
    const d = Math.min(delta, 1 / 20);
    u.uTime.value += d;
    const m = THREE.MathUtils.clamp(world.u - 1, 0, SHAPE_COUNT - 1);
    u.uMorph.value = m;
    u.uAspect.value = size.width / size.height;
    // Distancia a la figura actual (para teñir de azul las partículas más cercanas)
    const k = Math.floor(m);
    tmp.copy(u.uCenter.value[k]).lerp(u.uCenter.value[Math.min(k + 1, SHAPE_COUNT - 1)], m - k);
    u.uFocus.value = camera.position.distanceTo(tmp);
    // Durante la entrada (carga → inicio) el cristal llega lejano y tenue; gana brillo al acercarse
    const intro = THREE.MathUtils.smoothstep(world.intro, 0.35, 1);
    u.uOpacity.value = baseOpacity * (0.25 + 0.75 * intro);
    // Sobre mí: las partículas del retrato ceden el paso a la foto real
    u.uPortrait.value = portraitResolve(world.u);
    // Habilidades: el anillo del área elegida se enciende (y se apaga) con suavidad
    let any = 0;
    for (let r = 0; r < ORBIT_RINGS.length; r++) {
      const goal = world.skillFocus === r ? 1 : 0;
      u.uRingFocus.value[r] = reduceMotion ? goal : THREE.MathUtils.damp(u.uRingFocus.value[r], goal, 8, d);
      any = Math.max(any, u.uRingFocus.value[r]);
    }
    u.uRingAny.value = any;
    // Salida hacia un caso de estudio
    u.uExit.value = world.exit;
  });
  /* eslint-enable react-hooks/immutability */

  return <points geometry={morph.geometry} material={morph.material} frustumCulled={false} />;
}
