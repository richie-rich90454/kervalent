import * as T from 'three'
import { type World, type Point, N, clamp, name, eat, local, pop, sum, dist } from './world.ts'
import { cart, cutter, island, Land, growth } from './terrain.ts'
import { graph, resolve, linked } from './ocean.ts'
import { icon } from './ui.ts'
const oceanVertex = `
varying vec3 pos;
void main(){
 pos=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}`
const oceanFrag = `
varying vec3 pos;
uniform float t;
uniform float light;
uniform float weatherMode;
uniform sampler2D front;
uniform sampler2D coast;
uniform float extent;
uniform vec3 shore[48];
uniform int count;
float hash(vec2 v){vec3 p=fract(v.xyx*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec2 p=pos.xz;
 float d=10.;
 if(count>16){
  d=2.*texture2D(coast,p/(2.*extent)+.5).r;
  if(max(abs(p.x),abs(p.y))>extent)d=2.;
 }else{
  for(int j=0;j<16;j++){if(j>=count)break;d=min(d,length(p-shore[j].xy)/shore[j].z);}
 }
 float f=noise(p*.83+vec2(t*.04,0.))*.12+noise(p*3.)*.058;
 float s=d+f;
 float shoal=1.-smoothstep(1.04,1.72,s);
 float waves=noise(p*vec2(2.7,18.)+vec2(t*.35,t*.66));
 float rip=noise(p*vec2(1.1,6.)-vec2(t*.42,t*.31));
 vec3 sea=mix(vec3(.025,.253,.365),vec3(.062,.59,.653),.34+.4*noise(p*.23)+.25*clamp(.6-p.y*.1,0.,1.));
 sea=mix(sea,vec3(.16,.735,.72),shoal*.83);
 sea=mix(sea,vec3(.49,.87,.736),1.-smoothstep(.96,1.22,s));
 sea+=.055*(rip+waves-.83);
 float foam=(1.-smoothstep(.005,.032,abs(s-1.18-.028*sin(t+p.y*7.))))*(.13+.28*rip);
 float crest=smoothstep(.81,.95,waves*.65+rip*.35);
 float glint=smoothstep(.76,.93,waves)*smoothstep(.37,.87,rip)*(.6+.4*cos(p.x*.54+p.y*.16+t*.15));
 sea+=vec3(.68,.88,.88)*(foam+crest*.24+glint*.41);
 sea*=1.-.12*smoothstep(.42,.8,length(gl_FragCoord.xy/vec2(1500.,900.)-.5));
 if(weatherMode>0.5){
  float pressure=texture2D(front,p/(2.*extent)+.5).r;
  vec3 warning=mix(vec3(.025,.48,.51),vec3(.92,.43,.13),pressure);
  sea=mix(sea,warning,.56);
 }
 gl_FragColor=vec4(sea*vec3(light*.91+.09,light*.82+.18,light*.6+.4),1.);
}`
export const overlays = ['Atlas', 'Trade', 'Provisions', 'Weather', 'People']
const mix = (a: number, b: number, k: number) => a + (b - a) * k
const scenePos = (p: Point, y = 0.02) => new T.Vector3(p.x, y, p.z)
const lineMat = (c: string, dash = 0.13) =>
  new T.LineDashedMaterial({ color: c, dashSize: dash, gapSize: 0.106, transparent: true, opacity: 0.91 })
export class View {
  canvas: HTMLCanvasElement
  gl: T.WebGLRenderer
  scene = new T.Scene()
  camera = new T.OrthographicCamera(-10, 10, 6, -6, 0.1, 180)
  ray = new T.Raycaster()
  sun = new T.DirectionalLight(0xffefd6, 2.17)
  sky = new T.HemisphereLight(0xfff9e8, 0xbcdbed, 1.94)
  target = new T.Vector3()
  zoom = 1
  toZoom = 1
  az = 0
  tilt = 0.823
  radius = 10
  motion = true
  quality = 'Auto'
  labels = true
  root: T.Mesh[] = []
  moving = new T.Object3D()
  stamp = ''
  tags: HTMLButtonElement[] = []
  layer = 0
  tick = -1
  frame = 0
  last = 0
  avg = 16
  time = 0
  surface = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true })
  front = new T.DataTexture(new Uint8Array(N * N), N, N, T.RedFormat)
  coast = new T.DataTexture(new Uint8Array(256 * 256), 256, 256, T.RedFormat)
  ocean = new T.ShaderMaterial({
    uniforms: {
      front: { value: this.front },
      coast: { value: this.coast },
      weatherMode: { value: 0 },
      extent: { value: 10 },
      t: { value: 0 },
      light: { value: 1 },
      count: { value: 0 },
      shore: { value: Array.from({ length: 48 }, () => new T.Vector3()) },
    },
    vertexShader: oceanVertex,
    fragmentShader: oceanFrag,
  })
  fleet = new T.InstancedMesh(cutter(this.surface).geometry, this.surface, 96)
  wagons = new T.InstancedMesh(cart(this.surface).geometry, this.surface, 96)
  routes = new T.Group()
  selection = new T.Group()
  key = ''
  wake = lineMat('#e4fffb')
  gold = lineMat('#ffc249', 0.24)
  weather: T.Points
  dim = 1
  day = true
  selected = -1
  drag: Point | null = null
  perf: number[] = []
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.coast.magFilter = this.coast.minFilter = T.LinearFilter
    this.coast.needsUpdate = true
    this.front.magFilter = T.LinearFilter
    this.front.minFilter = T.LinearFilter
    this.gl = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.gl.setClearColor(0x166979)
    this.gl.shadowMap.type = T.PCFShadowMap
    this.sun.position.set(-9, 18, 7)
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(1024, 1024)
    Object.assign(this.sun.shadow.camera, { left: -12, right: 12, bottom: -12, top: 12, near: 0.1, far: 54 })
    this.sun.shadow.normalBias = 0.01
    this.sun.shadow.bias = -0.0003
    const sea = new T.Mesh(new T.PlaneGeometry(250, 250), this.ocean)
    sea.rotation.x = -Math.PI / 2
    this.scene.add(this.sun, this.sky, sea, this.routes, this.selection)
    for (const group of [this.fleet, this.wagons]) {
      group.castShadow = group.receiveShadow = true
      group.frustumCulled = false
      group.instanceMatrix.setUsage(T.DynamicDrawUsage)
      this.scene.add(group)
    }
    for (let k = 0; k < 2; k++) {
      const path = Array.from(
        { length: 129 },
        (_, j) =>
          new T.Vector3(
            Math.cos((j * Math.PI) / 64) * (1.116 + k * 0.05),
            0.03,
            Math.sin((j * Math.PI) / 64) * (1.116 + k * 0.05),
          ),
      )
      const l = new T.Line(
        new T.BufferGeometry().setFromPoints(path),
        k ? this.gold : new T.LineBasicMaterial({ color: 0xffec97 }),
      )
      l.computeLineDistances()
      this.selection.add(l)
    }
    this.weather = new T.Points(
      new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(1200 * 3), 3)),
      new T.PointsMaterial({ size: 0.036, color: 0xb2ebfb, transparent: true, opacity: 0.72 }),
    )
    this.weather.frustumCulled = false
    this.scene.add(this.weather)
    this.resize()
    window.addEventListener('resize', () => this.resize())
  }
  resize() {
    const dpr =
      this.quality === 'Low'
        ? 0.78
        : this.quality === 'High'
          ? Math.min(2, devicePixelRatio)
          : Math.min(this.dim, devicePixelRatio)
    this.gl.shadowMap.enabled = this.quality !== 'Low' && this.dim >= 0.85
    this.gl.setPixelRatio(dpr)
    this.gl.setSize(innerWidth, innerHeight, false)
    this.orbit()
  }
  orbit() {
    const ratio = innerWidth / innerHeight,
      x = (this.radius * Math.max(1, ratio / 1.7)) / this.zoom,
      z = x / ratio
    const c = this.camera
    Object.assign(c, { left: -x, right: x, top: z, bottom: -z })
    c.position
      .set(
        42 * Math.cos(this.tilt) * Math.sin(this.az),
        42 * Math.sin(this.tilt),
        42 * Math.cos(this.tilt) * Math.cos(this.az),
      )
      .add(this.target)
    c.lookAt(this.target)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }
  project(p: Point, h = 0) {
    const q = scenePos(p, h).project(this.camera)
    return { x: ((q.x + 1) * innerWidth) / 2, z: ((1 - q.y) * innerHeight) / 2 }
  }
  plane(x: number, y: number, h = 0) {
    this.ray.setFromCamera(new T.Vector2((x * 2) / innerWidth - 1, 1 - (y * 2) / innerHeight), this.camera)
    const q = this.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -h), new T.Vector3())!
    return { x: q.x, z: q.z }
  }
  hit(w: World, x: number, y: number) {
    const pt = this.plane(x, y, 0.43)
    const id = w.isles.findIndex(
      (a, i) => dist(pt, { x: this.root[i].position.x, z: this.root[i].position.z }) < a.r * 1.02,
    )
    if (id >= 0) return id
    const hits = this.ray.intersectObjects(this.root, false)
    return hits.length ? this.root.indexOf(hits[0].object as T.Mesh) : -1
  }
  zoomBy(n: number) {
    this.toZoom = clamp(this.toZoom * n, 0.48, 5)
  }
  reset() {
    this.zoom = this.toZoom = 1
    this.target.set(0, 0, 0)
    this.az = 0
    this.tilt = 0.823
    this.orbit()
  }
  pan(dx: number, dz: number) {
    this.target.x = clamp(this.target.x + dx, -this.radius, this.radius)
    this.target.z = clamp(this.target.z + dz, -this.radius, this.radius)
  }
  remove(obj: T.Object3D) {
    obj.traverse((c) => {
      if (c instanceof T.Mesh || c instanceof T.Line) c.geometry.dispose()
    })
    obj.removeFromParent()
  }
  setup(w: World) {
    for (const m of this.root) this.remove(m)
    this.tags.forEach((t) => t.remove())
    this.root = []
    this.tags = []
    this.key = ''
    this.tick = -1
    this.radius = w.cfg.count <= 5 ? 9.75 : w.cfg.count <= 9 ? 11.25 : w.width * 1.35
    const light = w.isles.length > 18 && this.zoom < 2
    this.stamp = w.cfg.seed + '-' + w.cfg.count + '-' + light
    for (const a of w.isles) {
      const m = island(a, w.cfg.seed, !light, this.surface)
      m.scale.setScalar(a.r)
      m.position.copy(scenePos(a, 0))
      m.rotation.y = a.rot
      this.root.push(m)
      this.scene.add(m)
      const b = document.createElement('button')
      b.className = 'label'
      b.dataset.select = '' + a.id
      document.getElementById('placenames')!.append(b)
      this.tags.push(b)
    }
    this.orbit()
  }
  routesFor(w: World) {
    const P = this.root.map((m) => ({ x: m.position.x, z: m.position.z }))
    const list = w.edges.filter((e) => e.bridge || this.layer === 1 || this.layer === 0 || this.drag)
    const key =
      list.map((e) => [e.a, e.b, e.bridge]).join('|') +
      P.map((p) => [p.x.toFixed(2), p.z.toFixed(2)]).join() +
      this.selected +
      ':' +
      this.layer +
      !!this.drag
    if (key === this.key) return
    this.key = key
    if (P.length > 16) {
      // Only rasterize the two-radius neighborhood. Outside, the sea uses deep-water color.
      const pixels = this.coast.image.data as Uint8Array,
        scale = 128 / w.width
      pixels.fill(255)
      for (let k = 0; k < P.length; k++) {
        const x = P[k].x * scale + 127.5,
          y = P[k].z * scale + 127.5,
          r = w.isles[k].r * scale
        for (let v = Math.max(0, Math.floor(y - 2 * r)); v <= Math.min(255, y + 2 * r); v++) {
          for (let u = Math.max(0, Math.floor(x - 2 * r)); u <= Math.min(255, x + 2 * r); u++) {
            const index = v * 256 + u
            pixels[index] = Math.min(pixels[index], (Math.sqrt((v - y) ** 2 + (u - x) ** 2) * 127.5) / r)
          }
        }
      }
      this.coast.needsUpdate = true
    }
    while (this.routes.children.length) this.remove(this.routes.children[0])
    const batch = new Land()
    const sea: T.Vector3[] = [],
      nearby: T.Vector3[] = []
    const edgeKeys = new Set(list.map((e) => e.a * 48 + e.b))
    for (const [i, a] of w.isles.entries())
      for (const b of w.isles.slice(i + 1)) {
        const j = b.id,
          p = P[i],
          q = P[j],
          d = dist(p, q),
          near = d - a.r - b.r <= 1.05,
          can = (this.selected === i || this.selected === j) && near
        if (!edgeKeys.has(i * 48 + j) && !can) continue
        const x = (q.x - p.x) / (d || 1),
          z = (q.z - p.z) / (d || 1)
        if (linked(w, i, j)) {
          for (let s = a.r * 0.77; s < d - b.r * 0.77; s += 0.09) {
            const u = p.x + s * x,
              v = p.z + s * z
            batch.box(u, 0.34, v, 0.096, 0.056, 0.25, '#b37a47', -Math.atan2(z, x), '#efbd73')
            if (Math.round(s / 0.09) % 4 === 0)
              for (const k of [-0.094, 0.094])
                batch.box(u - k * z, 0, v + k * x, 0.055, 0.45, 0.054, '#72513c')
          }
        } else {
          const points = can ? nearby : sea
          points.push(scenePos(p, 0.04), scenePos(q, 0.04))
        }
      }
    for (const line of [sea, nearby])
      if (line.length) {
        const dashes = new T.LineSegments(
          new T.BufferGeometry().setFromPoints(line),
          line === nearby ? this.gold : this.wake,
        )
        dashes.computeLineDistances()
        this.routes.add(dashes)
      }
    if (batch.pos.length) this.routes.add(batch.mesh(this.surface))
  }
  draw(w: World, dt: number, fraction: number) {
    if (this.drag && this.selected >= 0) {
      const ghost = { ...w, isles: w.isles.map((a) => ({ ...a })) }
      const body = ghost.isles[this.selected]
      body.x = this.drag.x
      body.z = this.drag.z
      if (resolve(ghost, 50) <= 0.0008) {
        graph(ghost)
        w = ghost
      }
    }
    const detail = w.isles.length > 18 && this.zoom < 2
    if (this.stamp !== w.cfg.seed + '-' + w.cfg.count + '-' + detail) this.setup(w)
    const changed = w.tick !== this.tick
    this.tick = w.tick
    this.frame++
    if (this.motion) this.time += Math.min(0.07, dt / 1000)
    this.zoom = mix(this.zoom, this.toZoom, this.motion ? 0.24 : 1)
    this.orbit()
    const day = this.day ? 0.69 + 0.31 * Math.cos(((w.tick + fraction) * Math.PI) / 13) : 1
    this.sun.intensity = 2.16 * day
    this.sky.intensity = 1.84 * day + 0.09
    this.sun.color.setRGB(1, 0.72 + 0.19 * day, 0.47 + 0.31 * day)
    this.sky.color.setRGB(0.26 + 0.74 * day, 0.43 + 0.55 * day, 1)
    this.surface.color.setRGB(
      1,
      0.966 + 0.034 * Math.sin(w.tick * 0.12),
      0.945 + 0.055 * Math.cos(w.tick * 0.12),
    )
    const u = this.ocean.uniforms
    u.t.value = this.time
    u.light.value = day
    u.count.value = w.isles.length
    u.weatherMode.value = this.layer === 3 ? 1 : 0
    u.extent.value = w.width
    if (changed) {
      const field = this.front.image.data as Uint8Array
      w.field.forEach((v, j) => (field[j] = Math.round(v * 255)))
      this.front.needsUpdate = true
    }
    const rain = this.weather.geometry.getAttribute('position')
    let drops = 0
    for (const a of w.isles) {
      const i = a.id,
        m = this.root[i],
        pos = a
      const k = this.motion ? (this.drag ? 0.88 : 0.22) : 1
      m.position.x = mix(m.position.x, pos.x, k)
      m.position.z = mix(m.position.z, pos.z, k)
      m.rotation.y = mix(m.rotation.y, a.rot, k)
      const fan = m.getObjectByName('mill')
      if (fan && this.motion) fan.rotation.y += dt * 0.0009 * (0.35 + a.wind)
      const p = { x: m.position.x, z: m.position.z }
      u.shore.value[i].set(p.x, p.z, a.r)
      if (this.motion && a.wind > 0.5) {
        for (let j = 0; j < 75 && drops < 1200; j++) {
          const h = (((j * 7.39 - this.time * 2.64) % 3) + 3) % 3
          rain.setXYZ(drops++, p.x + Math.sin(j * 24) * a.r + h * 0.17, h, p.z + Math.sin(j * 38.44) * a.r)
        }
      }
      if (changed) {
        const n = Math.min(8, Math.floor(sum(local(w, a).map((t) => t.builds)) / 2) + a.ids.length - 1)
        if (n !== m.userData.growth) {
          const old = m.getObjectByName('blocks')
          if (old) this.remove(old)
          if (n) {
            const blocks = growth(n, this.surface)
            blocks.name = 'blocks'
            m.add(blocks)
          }
          m.userData.growth = n
        }
      }
      const label = this.tags[i],
        here = i === this.selected
      const screen = this.project({ x: p.x, z: p.z }, 0)
      const hide =
        !this.labels ||
        (this.zoom > 2.5 && !here) ||
        (detail && !here) ||
        screen.x < 0 ||
        screen.x > innerWidth
      label.hidden = hide
      if (!hide) {
        const h = (innerWidth / (this.camera.right * 2)) * a.r
        const point = { x: screen.x, z: screen.z + h * Math.sin(this.tilt) * 0.94 + 5 }
        if (point.z > innerHeight - (innerWidth > 760 ? 128 : 145) && screen.z < innerHeight)
          point.z = screen.z + Math.min(h * 0.41, innerHeight - screen.z - 131)
        label.style.transform =
          'translate(' + Math.round(point.x) + 'px,' + Math.round(point.z) + 'px) translateX(-50%)'
        const sub = [
          '',
          w.edges.filter((e) => e.a === i || e.b === i).length + ' routes',
          Math.round(eat(w, a) * 100) + '% fed',
          Math.round(a.risk * 100) + '% risk',
          sum(local(w, a).map(pop)) + ' people',
        ][this.layer]
        const txt =
          (a.fixed ? icon('anchor') : '') + name(i) + (sub ? ' · ' + sub : eat(w, a) < 0.8 ? ' !' : '')
        if (label.dataset.value !== txt) {
          label.dataset.value = txt
          label.innerHTML = txt
          label.setAttribute('aria-label', name(i) + (a.fixed ? ', anchored' : '') + ' ' + sub)
        }
        label.classList.toggle('picked', here)
        label.classList.toggle('warn', eat(w, a) < 0.8 || a.risk > 0.6)
      }
    }
    rain.needsUpdate = true
    this.weather.geometry.setDrawRange(0, drops)
    this.selection.visible = this.selected >= 0
    if (this.selected >= 0) {
      this.selection.position.copy(this.root[this.selected].position)
      this.selection.scale.setScalar(w.isles[this.selected].r)
    }
    this.routesFor(w)
    let count = 0
    this.fleet.count = this.wagons.count = 0
    for (const s of w.ships) {
      if (!s.time || s.path.length < 2 || count >= 96) continue
      const f = clamp((s.time - 1 + fraction) / Math.max(1, s.duration - 1), 0, 0.9999) * (s.path.length - 1),
        i = Math.floor(f)
      const a = this.root[s.path[i]].position,
        b = this.root[s.path[i + 1]].position
      const angle = Math.atan2(b.x - a.x, b.z - a.z)
      count++
      const ship = this.moving
      const edge = w.edges.find(
        (e) => e.a === Math.min(s.path[i], s.path[i + 1]) && e.b === Math.max(s.path[i], s.path[i + 1]),
      )
      const start = w.isles[s.path[i]].r * 0.9,
        end = w.isles[s.path[i + 1]].r * 0.9
      const part = (start + (dist(a, b) - start - end) * (f - i)) / Math.max(0.02, dist(a, b))
      ship.position.lerpVectors(a, b, part)
      ship.rotation.y = angle
      const road = !!edge?.bridge
      ship.rotation.z = road ? 0 : 0.052 * Math.sin(this.time * 3 + count)

      ship.position.y = road ? 0.407 : 0.013
      ship.position.x += Math.cos(angle) * (road ? 0.025 : 0.18)
      ship.position.z -= Math.sin(angle) * (road ? 0.025 : 0.18)
      ship.updateMatrix()
      const group = road ? this.wagons : this.fleet
      group.setMatrixAt(group.count++, ship.matrix)
    }
    this.fleet.instanceMatrix.needsUpdate = this.wagons.instanceMatrix.needsUpdate = true
    this.gl.render(this.scene, this.camera)
    if (dt > 0 && dt < 2000) {
      this.avg = 0.947 * this.avg + 0.053 * dt
      this.perf.push(dt)
      if (this.perf.length > 300) this.perf.shift()
    }
    if (this.frame % 50 === 0 && this.quality === 'Auto' && this.dim > 0.8 && this.avg > 29) {
      this.dim = 0.8
      this.resize()
    }
  }
}
