import { useRef, useState } from 'react';
import { inputState } from '../../three/playerState.js';

const RADIUS = 44;

export default function Joystick() {
  const baseRef = useRef(null);
  const activeId = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const update = (clientX, clientY) => {
    const rect = baseRef.current?.getBoundingClientRect();
    if (!rect) return;
    let dx = clientX - (rect.left + rect.width / 2);
    let dy = clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy);
    if (length > RADIUS) {
      dx = (dx / length) * RADIUS;
      dy = (dy / length) * RADIUS;
    }
    setKnob({ x: dx, y: dy });
    inputState.strafe = dx / RADIUS;
    inputState.forward = -dy / RADIUS;
  };

  const reset = () => {
    activeId.current = null;
    setKnob({ x: 0, y: 0 });
    inputState.forward = 0;
    inputState.strafe = 0;
  };

  return (
    <div
      ref={baseRef}
      className="s3d-joystick"
      data-ui="1"
      onPointerDown={(event) => {
        event.preventDefault();
        activeId.current = event.pointerId;
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          /* ba'zi brauzerlarda pointer capture mavjud emas */
        }
        update(event.clientX, event.clientY);
      }}
      onPointerMove={(event) => {
        if (activeId.current !== event.pointerId) return;
        update(event.clientX, event.clientY);
      }}
      onPointerUp={reset}
      onPointerCancel={reset}
      onLostPointerCapture={reset}
    >
      <span className="s3d-joystick-arrow up">▲</span>
      <span className="s3d-joystick-arrow down">▼</span>
      <span className="s3d-joystick-arrow left">◀</span>
      <span className="s3d-joystick-arrow right">▶</span>
      <span
        className="s3d-joystick-knob"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
}
