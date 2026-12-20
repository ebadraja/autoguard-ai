let context: AudioContext | undefined

/** Two short beeps, generated in the browser so no audio file is needed. */
export function playAlert() {
  try {
    context ??= new AudioContext()
    void context.resume()
    for (const delay of [0, 0.22]) {
      const start = context.currentTime + delay
      const tone = context.createOscillator()
      const volume = context.createGain()
      tone.frequency.value = 880
      volume.gain.setValueAtTime(0, start)
      volume.gain.linearRampToValueAtTime(0.2, start + 0.01)
      volume.gain.exponentialRampToValueAtTime(0.001, start + 0.16)
      tone.connect(volume).connect(context.destination)
      tone.start(start)
      tone.stop(start + 0.18)
    }
  } catch (error) {
    console.warn('Alert sound is not available:', error)
  }
}
