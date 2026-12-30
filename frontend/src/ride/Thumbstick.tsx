import { useRef, useState, type PointerEvent } from 'react';

const REACH = 44;

/** One thumb drives: up to go, down to brake and reverse, sideways to turn. */
export default function Thumbstick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const move = (event: PointerEvent) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = base.current!.getBoundingClientRect();
    let x = event.clientX - (box.left + box.width / 2);
    let y = event.clientY - (box.top + box.height / 2);
    const far = Math.hypot(x, y);
    if (far > REACH) {
      x *= REACH / far;
      y *= REACH / far;
    }
    setKnob({ x, y });
    onMove(x / REACH, -y / REACH);
  };
  const release = () => {
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div
      ref={base}
      aria-hidden="true"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        move(event);
      }}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
      className="absolute bottom-6 left-5 hidden h-32 w-32 touch-none select-none place-items-center rounded-full border border-white/50 bg-black/25 [@media(pointer:coarse)]:grid"
    >
      <span
        className="h-14 w-14 rounded-full border border-border bg-surface"
        style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
      />
    </div>
  );
}
