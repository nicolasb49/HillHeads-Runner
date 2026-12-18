type Cue =
  | 'trick'
  | 'turn'
  | 'release'
  | 'bell'
  | 'pass'
  | 'bump'
  | 'coin'
  | 'click'
  | 'start'
  | 'jump'
  | 'perfect'
  | 'land'
  | 'over'
  | 'record'

const melodies = {
  start: [392, 523.25, 659.25, 784],
  perfect: [659.25, 988, 1318.51],
  over: [523.25, 392, 329.63, 261.63],
  record: [523.25, 659.25, 784, 1046.5, 1318.51, 1568],
}

function noiseChannel(source: AudioBufferSourceNode, output: GainNode, type: BiquadFilterType) {
  const filter = output.context.createBiquadFilter()
  filter.type = type
  filter.Q.value = 0.7
  const gain = output.context.createGain()
  gain.gain.value = 0
  source.connect(filter).connect(gain).connect(output)
  return { frequency: filter.frequency, volume: gain.gain }
}

function startNoise(buffer: AudioBuffer, output: GainNode) {
  const source = output.context.createBufferSource()
  source.buffer = buffer
  source.loop = true
  const wind = noiseChannel(source, output, 'lowpass')
  const board = noiseChannel(source, output, 'bandpass')
  source.start()
  const rumble = noiseChannel(source, output, 'lowpass')
  rumble.frequency.value = 155
  return { source, wind, board, rumble }
}

export class GameSound {
  enabled = true
  private pickedAt = -1
  private picked = 0
  private audio?: AudioContext
  private output?: GainNode
  private noise?: AudioBuffer
  private loop?: ReturnType<typeof startNoise>

  /** Called from a pointer or keyboard event, including after a browser interruption. */
  unlock() {
    if (!this.enabled || typeof AudioContext === 'undefined') return
    try {
      if (!this.audio) {
        const audio = new AudioContext()
        const output = audio.createGain()
        output.connect(audio.destination)
        const noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate)
        const data = noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
        this.noise = noise
        this.audio = audio
        this.output = output
      }
      if (this.audio.state !== 'running') void this.audio.resume().catch(() => {})
    } catch {
      // A device can deny audio access even after a user gesture.
    }
  }

  setEnabled(on: boolean) {
    this.enabled = on
    if (on) this.unlock()
    else this.ride(0, false, false)
    if (this.output && this.audio) {
      this.output.gain.setTargetAtTime(on ? 1 : 0, this.audio.currentTime, 0.008)
    }
  }

  // A low open fifth anchors each landing. Chained landings climb a pentatonic scale.
  chord(streak: number, rich: boolean) {
    if (!this.enabled || !this.audio || !this.output) return
    const audio = this.audio
    const base = [130.81, 146.83, 164.81, 196, 220, 261.63][Math.min(5, streak - 1)]
    for (const [i, ratio] of (rich ? [1, 1.5, 2, 3] : [1, 1.5]).entries()) {
      const at = audio.currentTime + i * 0.045
      const tone = audio.createOscillator()
      const gain = audio.createGain()
      tone.frequency.value = base * ratio
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(0.085 / (i + 1), at + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.35)
      tone.connect(gain).connect(this.output)
      tone.start(at)
      tone.stop(at + 1.4)
    }
  }

  cue(event: Cue, step = 0) {
    if (!this.enabled || !this.audio || !this.output) return
    const audio = this.audio
    const output = this.output
    const now = audio.currentTime

    function note(hz: number, delay: number, duration: number, volume: number, endHz = hz) {
      const t = now + delay
      const osc = audio.createOscillator()
      const envelope = audio.createGain()
      osc.frequency.setValueAtTime(hz, t)
      osc.frequency.exponentialRampToValueAtTime(endHz, t + duration)
      envelope.gain.setValueAtTime(0, t)
      envelope.gain.linearRampToValueAtTime(volume, t + 0.009)
      envelope.gain.exponentialRampToValueAtTime(0.0001, t + duration)
      osc.connect(envelope).connect(output)
      osc.start(t)
      osc.stop(t + duration)
    }

    if (event === 'trick') {
      const pitch = [392, 494, 587, 784][step]
      note(pitch, 0, 0.23, 0.061, pitch * 1.01)
      return note(pitch * 2, 0.018, 0.36, 0.022)
    }
    if (event === 'bell') {
      note(784, 0, 1.2, 0.09)
      note(1568, 0.01, 1.6, 0.035)
      return note(1175, 0.12, 0.9, 0.052)
    }
    if (event === 'pass') return note(660, 0, 0.26, 0.048, 988)
    if (event === 'bump') return note(122, 0, 0.32, 0.14, 35)
    if (event === 'release') {
      note(1174.66, 0, 0.35, 0.043)
      return note(1760, 0.028, 0.42, 0.018)
    }
    if (event === 'turn') return note(165, 0, 0.32, 0.045, 494)
    if (event === 'coin') {
      const scale = [784, 880, 988, 1175, 1319, 1568]
      this.picked = now - this.pickedAt < 0.34 ? Math.min(scale.length - 1, this.picked + 1) : 0
      this.pickedAt = now
      return note(scale[this.picked], 0, 0.22, 0.043)
    }
    if (event === 'click') return note(720, 0, 0.1, 0.07, 530)
    if (event === 'jump') return note(253, 0, 0.25, 0.06, 800)
    if (event === 'land') return note(144, 0, 0.18, 0.13, 53)
    if (event === 'perfect') {
      note(176, 0, 0.24, 0.14, 56)
      note(330, 0.025, 0.5, 0.026, 329.63)
    }
    const interval = event === 'over' ? 0.16 : event === 'perfect' ? 0.055 : 0.085
    melodies[event].forEach((hz, i, sequence) => {
      const duration = i === sequence.length - 1 ? 0.68 : 0.33
      note(hz, i * interval, duration, 0.082)
      note(hz * 2.01, i * interval, duration * 0.55, 0.016)
    })
  }

  /** Speed is normalized. Stop the source completely on pause and on the menu. */
  ride(speed: number, grounded: boolean, held: boolean, pressure = 0, rumbleGain = 0.72) {
    if (!this.audio || !this.output || !this.noise) return
    const now = this.audio.currentTime
    if (!this.enabled || speed <= 0) {
      if (this.loop) {
        this.loop.wind.volume.setTargetAtTime(0, now, 0.015)
        this.loop.board.volume.setTargetAtTime(0, now, 0.015)
        this.loop.rumble.volume.setTargetAtTime(0, now, 0.02)
        this.loop.source.stop(now + 0.1)
        this.loop = undefined
      }
      return
    }
    const { wind, board, rumble } = (this.loop ??= startNoise(this.noise, this.output))
    rumble.volume.setTargetAtTime(pressure ** 2 * rumbleGain, now, 0.24)
    wind.frequency.setTargetAtTime(240 + speed * 930, now, 0.12)
    wind.volume.setTargetAtTime(speed * speed * (grounded ? 0.055 : 0.095), now, 0.08)
    board.frequency.setTargetAtTime(900 + speed * 1450, now, 0.08)
    board.volume.setTargetAtTime(grounded ? speed * (held ? 0.068 : 0.045) : 0, now, 0.025)
  }
}
