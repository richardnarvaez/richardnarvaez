/** Resting views are half a turn apart; crossing 90° commits to the next side. */
export function pinSnapTarget(angle: number) {
  return Math.round(angle / Math.PI) * Math.PI || 0
}

/** Exact damped spring, so the rebound has the same timing at any frame rate. */
export function stepPinSpring(position: number, velocity: number, target: number, delta: number) {
  const decay = 12, frequency = Math.sqrt(18 ** 2 - decay ** 2)
  const offset = position - target
  const coefficient = (velocity + decay * offset) / frequency
  const cosine = Math.cos(frequency * delta), sine = Math.sin(frequency * delta)
  const attenuation = Math.exp(-decay * delta)
  const displacement = offset * cosine + coefficient * sine
  return {
    position: target + attenuation * displacement,
    velocity: attenuation * (-decay * displacement - offset * frequency * sine + coefficient * frequency * cosine),
  }
}
