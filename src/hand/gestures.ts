import { LM, type Landmark, dist2, dist3, fingerCurled, fingerExtended } from './landmarks'

export type GestureSignals = {
  pinchActive: boolean
  fistActive: boolean
  peaceActive: boolean
}

function landmarksOk(lm: Landmark[] | undefined): lm is Landmark[] {
  return !!lm && lm.length >= 21
}

function pinchRatio(lm: Landmark[]) {
  const palm = Math.max(dist2(lm[LM.INDEX_MCP], lm[LM.PINKY_MCP]), dist2(lm[LM.WRIST], lm[LM.MIDDLE_MCP]), 0.01)
  return dist2(lm[LM.THUMB_TIP], lm[LM.INDEX_TIP]) / palm
}
/**
 * Fist ≈ all fingertips gathered near their MCPs (3D), scale-normalized — works across
 * more orientations than “tip vs wrist in 2D” alone. Excludes peace and pinches.
 */
function isFistPose(lm: Landmark[]): boolean {
  const wrist = lm[LM.WRIST]
  const palmScale = Math.max(dist3(lm[LM.INDEX_MCP], lm[LM.PINKY_MCP]), dist3(wrist, lm[LM.MIDDLE_MCP]), 0.07)

  const indexExt = fingerExtended(lm[LM.INDEX_TIP], lm[LM.INDEX_PIP], lm[LM.INDEX_MCP], wrist)
  const middleExt = fingerExtended(lm[LM.MIDDLE_TIP], lm[LM.MIDDLE_PIP], lm[LM.MIDDLE_MCP], wrist)
  const ringCurled = fingerCurled(lm[LM.RING_TIP], lm[LM.RING_PIP], wrist)
  const pinkyCurled = fingerCurled(lm[LM.PINKY_TIP], lm[LM.PINKY_PIP], wrist)
  const peaceActive = indexExt && middleExt && ringCurled && pinkyCurled
  if (peaceActive) return false

  const kFinger = 0.52
  const kThumb = 0.62
  const digitsCurled =
    dist3(lm[LM.INDEX_TIP], lm[LM.INDEX_MCP]) < kFinger * palmScale &&
    dist3(lm[LM.MIDDLE_TIP], lm[LM.MIDDLE_MCP]) < kFinger * palmScale &&
    dist3(lm[LM.RING_TIP], lm[LM.RING_MCP]) < kFinger * palmScale &&
    dist3(lm[LM.PINKY_TIP], lm[LM.PINKY_MCP]) < kFinger * palmScale

  const thumbNearChain =
    dist3(lm[LM.THUMB_TIP], lm[LM.THUMB_MCP]) < kThumb * palmScale ||
    dist3(lm[LM.THUMB_TIP], lm[LM.THUMB_IP]) < 0.45 * palmScale

  const fistLike = digitsCurled && thumbNearChain

  return fistLike
}

export function detectGestureSignals(lm: Landmark[] | undefined, pinching = false): GestureSignals {
  if (!landmarksOk(lm)) {
    return { pinchActive: false, fistActive: false, peaceActive: false }
  }
  const wrist = lm[LM.WRIST]

  const indexExt = fingerExtended(lm[LM.INDEX_TIP], lm[LM.INDEX_PIP], lm[LM.INDEX_MCP], wrist)
  const middleExt = fingerExtended(lm[LM.MIDDLE_TIP], lm[LM.MIDDLE_PIP], lm[LM.MIDDLE_MCP], wrist)
  const ringCurled = fingerCurled(lm[LM.RING_TIP], lm[LM.RING_PIP], wrist)
  const pinkyCurled = fingerCurled(lm[LM.PINKY_TIP], lm[LM.PINKY_PIP], wrist)
  const peaceActive = indexExt && middleExt && ringCurled && pinkyCurled

  const fistActive = isFistPose(lm)
  const pinchActive = !fistActive && !peaceActive && pinchRatio(lm) < (pinching ? 0.40 : 0.27)

  return { pinchActive, fistActive, peaceActive }
}

/** Latch once, with hysteresis and a timed release. Lost tracking cannot re-click. */
export function createGestureLatch(pressMs: number, releaseMs: number) {
  let pressedSince: number | null = null
  let releasedSince: number | null = null
  let armed = false
  return {
    reset() {
      pressedSince = releasedSince = null
      armed = false
    },
    tick(active: boolean, now: number) {
      if (!active) {
        pressedSince = null
        releasedSince ??= now
        if (now - releasedSince >= releaseMs) armed = true
        return false
      }
      releasedSince = null
      pressedSince ??= now
      if (!armed || now - pressedSince < pressMs) return false
      armed = false
      return true
    },
  }
}

export function createGestureEngine() {
  const pinch = createGestureLatch(12, 18)
  const fist = createGestureLatch(45, 40)
  let pinching = false
  let peaceY: number | null = null

  return {
    reset() {
      pinch.reset()
      fist.reset()
      pinching = false
      peaceY = null
    },
    tick(lm: Landmark[] | undefined, now: number) {
      const sig = detectGestureSignals(lm, pinching)
      pinching = sig.pinchActive
      let scrollDy = 0
      if (sig.peaceActive && landmarksOk(lm)) {
        const y = lm[LM.WRIST].y
        if (peaceY !== null) scrollDy = (y - peaceY) * 1300
        peaceY = y
      } else {
        peaceY = null
      }
      return {
        freeze: pinching || sig.fistActive || sig.peaceActive,
        primaryClick: pinch.tick(pinching, now),
        fistBack: fist.tick(sig.fistActive, now),
        scrollDy,
      }
    },
  }
}
