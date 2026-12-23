// The two figures that need depth. three.js is only loaded when one of them opens.
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { State } from './kinds.ts'

const BLUE = 0x1b3fb8
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const solid = (color: number, see = 1) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, transparent: see < 1, opacity: see })

function label(text: string, color = '#14181d') {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 96
  const g = c.getContext('2d')!
  g.font = '600 52px "Libre Franklin Variable", Arial, sans-serif'
  g.fillStyle = color
  g.textAlign = 'center'
  g.fillText(text, 256, 64)
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }))
  s.scale.set(3.6, 0.675, 1)
  return s
}

/** Builds the picture for these numbers, and returns what has to move while time runs. */
function draw(kind: string, s: State, group: THREE.Group): ((t: number) => void) | undefined {
  const add = (m: THREE.Object3D, x: number, y: number, z = 0) => { m.position.set(x, y, z); m.castShadow = true; group.add(m); return m }
  if (kind === 'can') {
    const k = 5 / Math.max(s.h, s.h2, 4)
    const shape = (r: number, h: number) => (s.tube ? new THREE.CylinderGeometry(r * k, r * k, h * k, 48) : new THREE.BoxGeometry(2 * r * k, h * k, 2 * r * k))
    for (const [r, h, x, mine] of [[s.r, s.h, -2.4, 0], [s.r2, s.h2, 1.9, 1]]) {
      add(new THREE.Mesh(shape(r, h), solid(mine ? BLUE : 0x8b979f, mine ? 0.82 : 1)), x, (h * k) / 2)
      add(label(`${mine ? 'yours: ' : ''}${h} high`, mine ? '#1b3fb8' : undefined), x, h * k + 0.55)
    }
    return
  }
  const T = (2 * s.up) / 9.8
  const k = Math.min(5 / Math.max((s.up * s.up) / 19.6, 1), 7 / Math.max(s.side * T, 1), 0.9)
  const y = (t: number) => (s.up * t - 4.9 * t * t) * k + 0.22
  const at = (t: number, mine: boolean) => [mine ? -2.6 + s.side * t * k : -3.8, y(t)]
  const ball = (mine: boolean, size: number, see = 1) => new THREE.Mesh(new THREE.SphereGeometry(size, 24, 16), solid(mine ? BLUE : 0x6b7780, see))
  const [plain, mine] = [ball(false, 0.24), ball(true, 0.24)]
  // Both balls leave a mark at the same moments, so equal heights can be read straight across.
  for (let i = 0; i <= 8; i++) for (const m of [false, true]) { const [px, py] = at((T * i) / 8, m); add(ball(m, 0.09, 0.6), px, py) }
  add(plain, 0, 0)
  add(mine, 0, 0)
  const step = (t: number) => { for (const [b, m] of [[plain, false], [mine, true]] as const) { const [px, py] = at(Math.min(t, T), m); b.position.set(px, py, 0) } }
  step(calm() ? T / 2 : 0)
  return step
}

export default function Solid({ kind, s }: { kind: string; s: State }) {
  const box = useRef<HTMLDivElement>(null)
  const now = useRef(s)
  const again = useRef<() => void>(() => {})
  const [flat, setFlat] = useState(false)
  now.current = s
  useEffect(() => {
    const el = box.current!
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      return setFlat(true)
    }
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100)
    camera.position.set(1.5, 4.6, 14)
    const turn = new OrbitControls(camera, renderer.domElement)
    turn.target.set(0, 2.3, 0)
    turn.enableZoom = false
    turn.enablePan = false
    turn.maxPolarAngle = Math.PI / 2 - 0.04
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9dbccb, 2.1))
    const sun = new THREE.DirectionalLight(0xffffff, 2)
    sun.position.set(5, 11, 7)
    sun.castShadow = true
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 })
    sun.shadow.mapSize.set(1024, 1024)
    scene.add(sun)
    renderer.shadowMap.enabled = true
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.18 }))
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    scene.add(floor, new THREE.GridHelper(18, 18, 0x9dbccb, 0xcddfe8))
    let group = new THREE.Group()
    let step: ReturnType<typeof draw>
    let began = 0
    const rebuild = () => {
      scene.remove(group)
      group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } })
      group = new THREE.Group()
      step = draw(kind, now.current, group)
      scene.add(group)
      began = performance.now()
    }
    again.current = rebuild
    rebuild()
    const size = () => { const w = el.clientWidth; const h = Math.min(360, w * 0.72); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h); camera.aspect = w / h; camera.fov = w < 420 ? 46 : 36; camera.updateProjectionMatrix() }
    el.append(renderer.domElement)
    const watch = new ResizeObserver(size)
    watch.observe(el)
    size()
    renderer.setAnimationLoop((t) => { if (step && !calm()) step((t - began) / 1000); turn.update(); renderer.render(scene, camera) })
    return () => { watch.disconnect(); renderer.setAnimationLoop(null); turn.dispose(); renderer.dispose(); renderer.domElement.remove() }
  }, [kind])
  useEffect(() => again.current(), [JSON.stringify(s)])
  return (
    <div className="solid-3d">
      <div ref={box} role="img" aria-label={kind === 'can' ? 'Two containers in 3D. Drag to look around them.' : 'Two balls thrown at the same moment, in 3D. Drag to look around them.'} />
      {flat ? <p className="fine">This browser can’t show 3D. The sliders and the numbers still work.</p> : <p className="fine">Drag the picture to look around.{kind === 'throw' && <> <button type="button" className="link" onClick={() => again.current()}>Throw again</button></>}</p>}
    </div>
  )
}
