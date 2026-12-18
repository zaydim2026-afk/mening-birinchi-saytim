/**
 * O'yinchi va kiritish qurilmalarining umumiy holati.
 * React state emas — har kadrda o'zgaradi, shuning uchun oddiy obyekt.
 */
export const playerState = {
  x: 0,
  z: 27,
  yaw: 0,
  pitch: 0,
  moving: false,
  running: false,
  bob: 0,
  distance: 0,
};

/** Joystick va klaviatura birlashtiriladigan kirish vektori. */
export const inputState = {
  forward: 0,
  strafe: 0,
};

/** Pointer lock holati (desktop). */
export const pointerState = {
  locked: false,
};

/** Pointer-lock bo'lmaganda sichqoncha bilan qarash uchun. */
export const lookState = {
  dragging: false,
  lastX: 0,
  lastY: 0,
};

export function resetPlayer() {
  playerState.x = 0;
  playerState.z = 27;
  playerState.yaw = 0;
  playerState.pitch = 0;
  playerState.moving = false;
  playerState.bob = 0;
}
