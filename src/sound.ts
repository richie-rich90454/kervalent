import { type World, random, clamp } from './world.ts'
import { fed, exposure } from './sim.ts'
export type Channel = 'master' | 'music' | 'sea' | 'effects'
export const volumes = { master: 65, music: 45, sea: 52, effects: 74 }
export class Sound {
  context?: AudioContext
  out?: MediaStreamAudioDestinationNode
  scope?: AnalyserNode
  buses = {} as Record<Channel, GainNode>
  mute = false
  noise?: AudioBuffer
  waves?: BiquadFilterNode
  storm?: GainNode
  last = -1
  beat = 0
  voices = 0
  lastEvent = ''
  lastFx = 0
  theme = 0
  seed = { rng: 319545 }
  start() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume()
      return
    }
    const AudioContextImpl =
      globalThis.AudioContext ??
      (globalThis as typeof globalThis & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioContextImpl) return
    const c = (this.context = new AudioContextImpl())
    const compressor = c.createDynamicsCompressor()
    compressor.threshold.value = -17
    compressor.ratio.value = 7
    this.scope = c.createAnalyser()
    this.out = c.createMediaStreamDestination()
    compressor.connect(this.scope)
    this.scope.connect(c.destination)
    this.scope.connect(this.out)
    for (const k of Object.keys(volumes) as Channel[]) {
      const b = (this.buses[k] = c.createGain())
      b.gain.value = volumes[k] / 100
      b.connect(k === 'master' ? compressor : this.buses.master)
    }
    const noise = (this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate)),
      buf = noise.getChannelData(0)
    for (let i = 0; i < buf.length; i++) buf[i] = random(this.seed) * 2 - 1
    const n = c.createBufferSource()
    n.buffer = noise
    n.loop = true
    const f = (this.waves = c.createBiquadFilter())
    f.type = 'lowpass'
    f.frequency.value = 420
    this.storm = c.createGain()
    this.storm.gain.value = 0.12
    n.connect(f).connect(this.storm).connect(this.buses.sea)
    n.start()
    this.mix()
  }
  mix() {
    if (!this.context) return
    for (const k of Object.keys(volumes) as Channel[])
      this.buses[k].gain.setTargetAtTime(
        k === 'master' && this.mute ? 0 : volumes[k] / 100,
        this.context.currentTime,
        0.04,
      )
  }
  note(
    hz: number,
    end: number,
    len: number,
    amp: number,
    delay = 0,
    type: OscillatorType | 'noise' = 'sine',
    bus: Channel = 'effects',
    pan = 0,
  ) {
    const c = this.context
    if (!c || this.voices >= 28) return
    const t = c.currentTime + delay,
      ampNode = c.createGain(),
      stereo = c.createStereoPanner()
    stereo.pan.value = clamp(pan, -1, 1)
    ampNode.connect(stereo).connect(this.buses[bus])
    ampNode.gain.setValueAtTime(0.00001, t)
    ampNode.gain.exponentialRampToValueAtTime(amp, t + Math.min(len * 0.18, bus === 'music' ? 0.36 : 0.035))
    ampNode.gain.exponentialRampToValueAtTime(0.00001, t + len)
    let src: AudioScheduledSourceNode
    if (type === 'noise') {
      const b = c.createBufferSource()
      b.buffer = this.noise!
      const filter = c.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(hz, t)
      filter.frequency.exponentialRampToValueAtTime(end, t + len)
      b.connect(filter).connect(ampNode)
      src = b
    } else {
      const o = c.createOscillator()
      o.type = type
      o.frequency.setValueAtTime(hz, t)
      o.frequency.exponentialRampToValueAtTime(end, t + len)
      o.connect(ampNode)
      src = o
    }
    this.voices++
    src.onended = () => {
      this.voices--
      src.disconnect()
      ampNode.disconnect()
      stereo.disconnect()
    }
    src.start(t)
    src.stop(t + len + 0.02)
  }
  fx(op: string, pan = 0) {
    const c = this.context
    if (!c || this.mute) return
    if (c.currentTime - this.lastFx < 0.09 && op === this.lastEvent) return
    this.lastEvent = op
    this.lastFx = c.currentTime
    const wet = (hz: number, end: number, len: number, vol = 0.12) =>
      this.note(hz, end, len, vol, 0, 'noise', 'effects', pan)
    const knock = (hz: number, d = 0, g = 0.11) =>
      this.note(hz, hz * 0.77, 0.25, g, d, 'triangle', 'effects', pan)
    switch (op) {
      case 'drag':
        wet(500, 1600, 0.77)
        break
      case 'move':
        wet(720, 100, 0.8, 0.23)
        knock(107)
        break
      case 'anchor':
        wet(2700, 90, 0.41, 0.3)
        knock(139)
        knock(96, 0.12)
        break
      case 'rotate':
        wet(130, 1800, 0.32)
        ;[419, 523, 621].forEach((x, j) => knock(x, j * 0.05, 0.06))
        break
      case 'sever':
      case 'failure':
        wet(1750, 80, 0.9, 0.29)
        knock(205)
        knock(54, 0.13, 0.24)
        break
      case 'bind':
      case 'build':
        knock(187)
        knock(286, 0.08)
        knock(382, 0.16)
        wet(1200, 330, 0.3)
        break
      case 'invalid':
      case 'hunger':
        this.note(204, 87, 0.45, 0.092, 0, 'triangle')
        break
      case 'ship':
        this.note(164, 159, 1.8, 0.055, 0, 'triangle', 'sea', pan)
        wet(750, 220, 0.72, 0.073)
        break
      case 'win':
      case 'branch':
      case 'recovery':
        ;[293.66, 440, 659.26, 739.99, 987.77]
          .slice(0, op === 'win' ? 5 : 3)
          .forEach((x, i) => this.note(x, x, 1.45, 0.119, i * 0.14))
        break
      case 'land':
        knock(586)
        knock(736, 0.08)
        break
      case 'select':
        knock(520)
        this.note(784, 785, 0.38, 0.044, 0.04)
        break
      default:
        knock(371, 0, 0.045)
        wet(1689, 1180, 0.13, 0.05)
    }
  }
  update(w: World) {
    const c = this.context
    if (!c || this.mute) return
    const now = c.currentTime,
      risk = exposure(w),
      stress = clamp(0.76 * risk + 1 - fed(w))
    this.storm!.gain.setTargetAtTime(0.103 + 0.034 * Math.sin(now * 0.63) + risk * 0.185, now, 0.35)
    this.waves!.frequency.setTargetAtTime(380 + 120 * Math.cos(now * 0.59) + risk * 1130, now, 0.6)
    if (now < this.last) return
    this.theme += 0.35 * (stress - this.theme)
    const p = this.theme > 0.34 ? [0, 2, 3, 7, 10, 14, 19] : [0, 4, 7, 9, 14, 16, 19]
    const root = 146.832 * 2 ** ([0, -5, 2, -3, 0, 4, -5, 2][Math.floor(this.beat / 6) % 8] / 12)
    if (this.beat % 3 === 0) {
      this.note(root * 0.5, root * 0.5, 5, 0.117, 0, 'sine', 'music')
      this.note(root * 1.5, root * 1.502, 4, 0.05, 0.12, 'triangle', 'music', -0.32)
    }
    if (random(this.seed) > 0.21) {
      const f = root * 2 ** (p[Math.floor(random(this.seed) * 7)] / 12)
      this.note(f, f * 1.001, 2.66, 0.085, 0.03, 'sine', 'music', 0.31)
      this.note(f * 2, f * 2, 1.06, 0.026, 0.04, 'sine', 'music', 0.26)
    }
    if (w.ships.some((s) => s.time) && random(this.seed) < 0.16) this.fx('ship', 0.4)
    if (w.towns.some((t) => t.builds) && random(this.seed) < 0.22)
      this.note(1170, 510, 0.48, 0.04, 0, 'noise', 'sea', -0.52)
    if (risk > 0.45) this.note(88, 31, 3, 0.18, 0, 'noise', 'sea')
    this.last = now + 1.38 - 0.51 * this.theme
    this.beat++
  }
}
