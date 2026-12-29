export const LAST_STEP = 3
const STEP_MS = 850
const HOLD_MS = 3200

export interface FlowState { scene: number; step: number }

export function advance(state: FlowState, auto: boolean, scenes: number): FlowState {
  if (state.step < LAST_STEP) return { scene: state.scene, step: state.step + 1 }
  return auto ? { scene: (state.scene + 1) % scenes, step: 0 } : state
}

export const delayFor = (step: number): number => (step < LAST_STEP ? STEP_MS : HOLD_MS)
