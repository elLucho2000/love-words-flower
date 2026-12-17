import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Stars } from '@react-three/drei'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import gsap from 'gsap'

const PHRASES = [
  'I love you', 'Je t’aime', 'Te amo', 'Ti amo', 'Ich liebe dich',
  'Eu te amo', 'Я тебя люблю', '愛してる', '사랑해', 'أحبك',
  'मैं तुमसे प्यार करता हूँ', 'আমি তোমাকে ভালোবাসি', 'நான் உன்னை காதலிக்கிறேன்',
  'ฉันรักคุณ', '我爱你', '我愛你', 'Seni seviyorum', 'Kocham cię',
  'Ik hou van jou', 'Jeg elsker deg', 'Miluji tě', 'Volim te',
  'אני אוהב אותך', 'אני אוהבת אותך', 'Σ’ αγαπώ', 'Te iubesc',
  'Aloha wau iā ʻoe', 'Mi amas vin', 'Nakupenda', 'Ndagukunda',
  'Main tumse mohabbat karta hoon', 'Mahal kita', 'Ya tebya lyublyu',
  'Ana behibak', 'Ngo oi nei', 'Phom rak khun', 'T’estimo',
  'Maite zaitut', 'Aš tave myliu', 'Szeretlek', 'Ik hou van jou'
]

function makeTextTexture(kind = 'petal') {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const palette = kind === 'leaf'
    ? ['#b8f3c9', '#69d99a', '#d7ffe1']
    : ['#ffe0eb', '#ff9dbf', '#ffd5a6']
  for (let row = 0; row < 9; row++) {
    const phrase = PHRASES[(row * 5 + (kind === 'leaf' ? 7 : 0)) % PHRASES.length]
    ctx.font = `600 ${row % 3 === 0 ? 34 : 29}px Georgia, serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = palette[row % palette.length]
    ctx.shadowColor = palette[row % palette.length]
    ctx.shadowBlur = 7
    ctx.fillText(phrase + '  ·  ' + PHRASES[(row * 7 + 3) % PHRASES.length], 512, 30 + row * 57)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

function makePetalGeometry(length = 1.35, width = 0.48) {
  const positions = []
  const uvs = []
  const indices = []
  const rows = 28
  const cols = 12
  for (let iy = 0; iy <= rows; iy++) {
    const t = iy / rows
    const w = width * Math.pow(Math.sin(Math.PI * t), 0.72) * (0.78 + 0.22 * t)
    for (let ix = 0; ix <= cols; ix++) {
      const u = ix / cols * 2 - 1
      const x = u * w
      const y = t * length
      const z = 0.12 * Math.sin(t * Math.PI) * (1 - u * u) + 0.08 * t * t
      positions.push(x, y, z)
      uvs.push(ix / cols, iy / rows)
    }
  }
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const a = y * (cols + 1) + x
      const b = a + cols + 1
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

function Petal({ geometry, texture, angle, radius, tilt, scale = 1, color = '#ffffff', delay = 0 }) {
  const ref = useRef()
  // The geometry grows along its local +Y axis. Aim that axis radially outward
  // and slightly upward so the petals form an open 3D cup around the flower core.
  const orientation = useMemo(() => {
    const direction = new THREE.Vector3(
      Math.sin(angle) * Math.cos(tilt),
      Math.sin(tilt),
      Math.cos(angle) * Math.cos(tilt)
    ).normalize()
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction)
  }, [angle, tilt])
  useEffect(() => {
    if (!ref.current) return
    gsap.fromTo(ref.current.scale, { x: 0.001, y: 0.001, z: 0.001 }, {
      x: scale, y: scale, z: scale, duration: 1.7, delay, ease: 'back.out(1.35)'
    })
  }, [scale, delay])
  return (
    <mesh ref={ref} geometry={geometry} position={[Math.sin(angle) * radius, 0, Math.cos(angle) * radius]} quaternion={orientation} scale={0.001}>
      <meshStandardMaterial map={texture} color={color} transparent side={THREE.DoubleSide} roughness={0.72} metalness={0.04} alphaTest={0.035} />
    </mesh>
  )
}

function WordStem({ texture }) {
  const group = useRef()
  const labels = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -3.7, 0),
      new THREE.Vector3(0.34, -2.5, -0.08),
      new THREE.Vector3(-0.22, -1.2, 0.12),
      new THREE.Vector3(0, 0.05, 0)
    ])
    return Array.from({ length: 34 }, (_, i) => {
      const t = i / 33
      const p = curve.getPoint(t)
      const tangent = curve.getTangent(t)
      return { p, angle: Math.atan2(tangent.x, tangent.y), t }
    })
  }, [])
  useEffect(() => {
    if (!group.current) return
    gsap.fromTo(group.current.scale, { y: 0.001 }, { y: 1, duration: 7.5, delay: 1, ease: 'power2.out' })
  }, [])
  return (
    <group ref={group}>
      {labels.map((item, i) => (
        <mesh key={i} position={item.p} rotation={[0, 0, -item.angle]} scale={[0.72, 0.075, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={texture} transparent opacity={0.9} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

function FloatingDust() {
  const ref = useRef()
  const positions = useMemo(() => {
    const arr = new Float32Array(850 * 3)
    for (let i = 0; i < 850; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 15
      arr[i * 3 + 1] = (Math.random() - 0.25) * 11
      arr[i * 3 + 2] = (Math.random() - 0.5) * 10
    }
    return arr
  }, [])
  useFrame((state, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.012
      ref.current.position.y = Math.sin(state.clock.elapsedTime * 0.18) * 0.12
    }
  })
  return (
    <points ref={ref}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
      <pointsMaterial color="#f8b7d0" size={0.022} transparent opacity={0.62} sizeAttenuation />
    </points>
  )
}

function FlowerScene({ replay }) {
  const bloom = useRef()
  const petalGeometry = useMemo(() => makePetalGeometry(1.45, 0.48), [])
  const innerGeometry = useMemo(() => makePetalGeometry(0.92, 0.34), [])
  const leafGeometry = useMemo(() => makePetalGeometry(1.7, 0.52), [])
  const petalTexture = useMemo(() => makeTextTexture('petal'), [])
  const leafTexture = useMemo(() => makeTextTexture('leaf'), [])
  const stemTexture = useMemo(() => makeTextTexture('leaf'), [])
  const petals = useMemo(() => Array.from({ length: 72 }, (_, i) => ({
    angle: i * 2.399963,
    radius: 0.08 + (i % 3) * 0.025,
    tilt: 0.38 + (i % 5) * 0.065,
    scale: 0.78 + (i % 7) * 0.055,
    delay: 7.8 + i * 0.075,
    inner: i >= 48
  })), [])
  useEffect(() => {
    if (!bloom.current) return
    const tl = gsap.timeline()
    tl.fromTo(bloom.current.scale, { x: 0.08, y: 0.08, z: 0.08 }, {
      x: 1, y: 1, z: 1, duration: 6.5, delay: 6.2, ease: 'elastic.out(1, 0.72)'
    })
    return () => tl.kill()
  }, [replay])
  return (
    <>
      <ambientLight intensity={0.62} color="#ffdbe8" />
      <pointLight position={[2, 7, 5]} intensity={46} distance={22} color="#ff8bb9" />
      <pointLight position={[-5, 3, -3]} intensity={30} distance={18} color="#8dffc0" />
      <spotLight position={[0, 9, 4]} intensity={48} angle={0.62} penumbra={0.8} color="#ffe2c5" />
      <group position={[0, 0.15, 0]}>
        <WordStem texture={stemTexture} />
        <group position={[0, 0.15, 0]}>
          <Petal geometry={leafGeometry} texture={leafTexture} angle={-1.25} radius={0.05} tilt={0.2} scale={1.1} delay={5.3} />
          <Petal geometry={leafGeometry} texture={leafTexture} angle={1.25} radius={0.05} tilt={0.18} scale={1.05} delay={6.1} />
          <Petal geometry={leafGeometry} texture={leafTexture} angle={2.9} radius={0.02} tilt={0.25} scale={0.78} delay={6.8} />
        </group>
        <group ref={bloom} position={[0, 0.3, 0]}>
          {petals.map((p, i) => (
            <Petal key={i} geometry={p.inner ? innerGeometry : petalGeometry} texture={petalTexture}
              angle={p.angle} radius={p.radius} tilt={p.tilt} scale={p.scale}
              delay={p.delay} color={p.inner ? '#ffd4e4' : '#ffffff'} />
          ))}
          {Array.from({ length: 18 }, (_, i) => (
            <mesh key={`core-${i}`} position={[Math.cos(i * 2.4) * 0.17, 0.14 + (i % 4) * 0.025, Math.sin(i * 2.4) * 0.17]} rotation={[0.3, i * 2.4, 0.3]} scale={0.22}>
              <sphereGeometry args={[0.5, 10, 8]} />
              <meshBasicMaterial color={i % 2 ? '#ffd99b' : '#ff8bb7'} />
            </mesh>
          ))}
        </group>
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.85, 0]}>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#09050d" metalness={0.82} roughness={0.22} />
      </mesh>
      <mesh position={[0, -3.82, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9, 9]} />
        <meshBasicMaterial color="#7d244b" transparent opacity={0.08} />
      </mesh>
      <FloatingDust />
      <Stars radius={70} depth={35} count={1100} factor={2} saturation={0.2} fade speed={0.25} />
    </>
  )
}

export default function App() {
  const [replay, setReplay] = useState(0)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 900)
    return () => window.clearTimeout(timer)
  }, [replay])
  return (
    <main className="stage">
      <Canvas
        key={replay}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        camera={{ position: [7.5, 6.5, 10.5], fov: 42, near: 0.1, far: 120 }}
        onCreated={({ gl }) => { gl.setClearColor('#08040b', 1) }}
      >
        <color attach="background" args={['#08040b']} />
        <fog attach="fog" args={['#08040b', 12, 32]} />
        <FlowerScene replay={replay} />
        <OrbitControls makeDefault enablePan={false} minDistance={5} maxDistance={19} target={[0, -0.55, 0]} autoRotate autoRotateSpeed={0.22} />
        <EffectComposer>
          <Bloom intensity={0.8} luminanceThreshold={0.22} luminanceSmoothing={0.3} />
          <Vignette eskil={false} offset={0.25} darkness={0.78} />
        </EffectComposer>
      </Canvas>
      <header className="heading">
        <span className="eyebrow">A TYPOGRAPHIC SCULPTURE</span>
        <h1>Love Words <i>Flower</i></h1>
        <p>A thousand ways to say what the heart already knows.</p>
      </header>
      <div className="controls">
        <button onClick={() => setReplay((n) => n + 1)} aria-label="Replay flower growth">↻ <span>Replay bloom</span></button>
        <small>DRAG TO ORBIT · SCROLL TO ZOOM</small>
      </div>
      {loading && <div className="loading"><span className="loader" /><span>Gathering words…</span></div>}
      <footer>Inspired by the “Love Words Flower” source project · Original concept credited to Arpita Tech AI</footer>
    </main>
  )
}
