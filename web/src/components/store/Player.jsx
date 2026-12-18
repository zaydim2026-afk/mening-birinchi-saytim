import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useStore } from '../../store/useStore.js';
import { playerState, inputState, pointerState, lookState } from '../../three/playerState.js';
import { collides, CHECKOUT } from '../../three/layout.js';
import { sound } from '../../lib/sound.js';

const EYE = 1.65;

export default function Player() {
  const { camera, gl } = useThree();
  const keys = useRef({});
  const stepTimer = useRef(0.34);
  const turnAcc = useRef(0);
  const lastYaw = useRef(playerState.yaw);
  const wasMoving = useRef(false);
  const lookDir = useRef(new THREE.Vector3());
  const rollKey = useRef('');
  const entranceDist = useRef(99);
  const listenerAcc = useRef(0);
  const qTimer = useRef(null);
  const touchId = useRef(null);
  const lastNear = useRef(false);

  useEffect(() => {
    camera.rotation.order = 'YXZ';
    camera.position.set(playerState.x, EYE, playerState.z);
  }, [camera]);

  useEffect(() => {
    const isTyping = () => {
      const el = document.activeElement;
      return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');
    };

    const onKeyDown = (event) => {
      const key = event.key.toLowerCase();
      if (isTyping()) return;
      if (['w', 'a', 's', 'd', 'shift', 'q', 'e'].includes(key)) {
        if (key === 'e') event.preventDefault();
      }
      if (key === 'shift') keys.current.shift = true;
      if (key === 'w' || key === 'a' || key === 's' || key === 'd') keys.current[key] = true;
      if (key === 'e' && !event.repeat) {
        const state = useStore.getState();
        if (state.phase === 'playing' && !state.kassaOpen && !state.receiptOpen) {
          if (state.nearKassa) state.openKassa();
          else state.notify('Kassa oldiga boring');
        }
      }
      if (key === 'q' && !keys.current.q) {
        keys.current.q = true;
        useStore.getState().removeLast();
        qTimer.current = setInterval(() => useStore.getState().removeLast(), 170);
      }
      if (key === 'escape') {
        useStore.getState().clearRoute();
      }
    };

    const onKeyUp = (event) => {
      const key = event.key.toLowerCase();
      if (key === 'shift') keys.current.shift = false;
      if (key === 'w' || key === 'a' || key === 's' || key === 'd') keys.current[key] = false;
      if (key === 'q') {
        keys.current.q = false;
        if (qTimer.current) {
          clearInterval(qTimer.current);
          qTimer.current = null;
        }
      }
    };

    const onMouseMove = (event) => {
      if (!pointerState.locked) return;
      playerState.yaw -= event.movementX * 0.0021;
      playerState.pitch -= event.movementY * 0.0021;
      playerState.pitch = Math.max(-1.35, Math.min(1.35, playerState.pitch));
    };

    const onLockChange = () => {
      pointerState.locked = Boolean(document.pointerLockElement);
    };

    const onLockRequest = () => {
      const el = gl.domElement;
      if (el.requestPointerLock) {
        const result = el.requestPointerLock();
        if (result && result.catch) result.catch(() => {});
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    document.addEventListener('pointerlockchange', onLockChange);
    window.addEventListener('tezbozor:lock', onLockRequest);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('pointerlockchange', onLockChange);
      window.removeEventListener('tezbozor:lock', onLockRequest);
      if (qTimer.current) clearInterval(qTimer.current);
    };
  }, [gl]);

  useEffect(() => {
    const el = gl.domElement;
    const onDown = (event) => {
      if (event.pointerType !== 'touch') return;
      if (touchId.current !== null) return;
      touchId.current = event.pointerId;
      lookState.dragging = true;
      lookState.lastX = event.clientX;
      lookState.lastY = event.clientY;
    };
    const onMove = (event) => {
      if (!lookState.dragging || event.pointerId !== touchId.current) return;
      const dx = event.clientX - lookState.lastX;
      const dy = event.clientY - lookState.lastY;
      lookState.lastX = event.clientX;
      lookState.lastY = event.clientY;
      playerState.yaw -= dx * 0.0052;
      playerState.pitch -= dy * 0.0052;
      playerState.pitch = Math.max(-1.35, Math.min(1.35, playerState.pitch));
    };
    const onUp = (event) => {
      if (event.pointerId !== touchId.current) return;
      touchId.current = null;
      lookState.dragging = false;
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const state = useStore.getState();
    const blocked =
      state.phase !== 'playing' ||
      state.cartOpen ||
      state.searchOpen ||
      state.settingsOpen ||
      state.kassaOpen ||
      state.receiptOpen ||
      state.realFormOpen;
    // Past FPS da ham tezlik to'g'ri qolishi uchun 10 FPS gacha ruxsat beriladi.
    const dt = Math.min(delta, 0.1);

    let forward = 0;
    let strafe = 0;
    if (!blocked) {
      forward = (keys.current.w ? 1 : 0) - (keys.current.s ? 1 : 0) + inputState.forward;
      strafe = (keys.current.d ? 1 : 0) - (keys.current.a ? 1 : 0) + inputState.strafe;
    }
    const length = Math.hypot(forward, strafe);
    if (length > 1) {
      forward /= length;
      strafe /= length;
    }
    const moving = Math.abs(forward) > 0.02 || Math.abs(strafe) > 0.02;
    const running = Boolean(keys.current.shift) && moving;
    const speed = running ? 5.6 : 3.1;

    if (moving) {
      const sin = Math.sin(playerState.yaw);
      const cos = Math.cos(playerState.yaw);
      const dx = (-sin * forward + cos * strafe) * speed * dt;
      const dz = (-cos * forward - sin * strafe) * speed * dt;
      if (!collides(playerState.x + dx, playerState.z)) playerState.x += dx;
      if (!collides(playerState.x, playerState.z + dz)) playerState.z += dz;
      playerState.bob += dt * (running ? 11 : 7.2);
    } else {
      playerState.bob += dt * 1.2;
    }

    playerState.moving = moving;
    playerState.running = running;

    const bobY = moving ? Math.sin(playerState.bob) * 0.028 : 0;
    camera.position.set(playerState.x, EYE + bobY, playerState.z);
    camera.rotation.y = playerState.yaw;
    camera.rotation.x = playerState.pitch;
    camera.rotation.z = moving ? Math.sin(playerState.bob * 0.5) * 0.006 : 0;

    const near =
      Math.hypot(playerState.x - CHECKOUT.deskX, playerState.z - CHECKOUT.standZ) <
      CHECKOUT.standRadius;
    if (near !== lastNear.current) {
      lastNear.current = near;
      state.setNearKassa(near);
    }

    // Qadam tovushi: yurishda ~0.5 s, yugurishda ~0.3 s.
    if (moving && !blocked) {
      stepTimer.current += dt;
      if (stepTimer.current >= (running ? 0.3 : 0.5)) {
        stepTimer.current = 0;
        sound.footstep(running);
      }
    } else {
      stepTimer.current = 0.34;
    }

    // Savat g'ildiragi: yurganda g'ichirlaydi, yugurganda balandroq.
    const cartQty = state.cart.reduce((sum, row) => sum + row.qty, 0);
    const rolling = moving && !blocked && cartQty > 0;
    const nextRollKey = `${rolling ? 1 : 0}${running ? 1 : 0}`;
    if (nextRollKey !== rollKey.current) {
      rollKey.current = nextRollKey;
      sound.cartRoll(rolling, running);
    }
    const yawDelta = Math.abs(playerState.yaw - lastYaw.current);
    lastYaw.current = playerState.yaw;
    if (rolling) {
      turnAcc.current += yawDelta;
      if (turnAcc.current > 0.5) {
        turnAcc.current = 0;
        sound.cartRattle();
      }
    } else {
      turnAcc.current = 0;
    }
    if (wasMoving.current && !moving && cartQty > 0) sound.cartRattle();
    wasMoving.current = moving;

    // 3D manbalar uchun tinglovchi holati (sekundiga ~20 marta yangilanadi).
    listenerAcc.current += dt;
    if (listenerAcc.current > 0.05) {
      listenerAcc.current = 0;
      const cosPitch = Math.cos(playerState.pitch);
      lookDir.current.set(
        -Math.sin(playerState.yaw) * cosPitch,
        Math.sin(playerState.pitch),
        -Math.cos(playerState.yaw) * cosPitch,
      );
      sound.updateListener(camera.position, lookDir.current);
      const dist = Math.hypot(playerState.x, playerState.z - 31);
      if (Math.abs(dist - entranceDist.current) > 0.4) {
        entranceDist.current = dist;
        sound.setEntranceDistance(dist);
      }
    }
  });

  return null;
}
