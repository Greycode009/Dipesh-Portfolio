import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { funProjects } from '@/api/fun';
import { useContent } from '@/hooks/useContent';
import { useTheme } from '@/hooks/useTheme';
import type { RideGame } from './game';
import { createRide } from './game';
import StopPanel, { type FunProjects } from './panels';
import { planTown, type Stop } from './stops';
import Thumbstick from './Thumbstick';

/** The signs are painted once, so wait for the lettering, but not for long. */
const lettering = () =>
  Promise.race([
    document.fonts.load('700 40px "Anek Latin"'),
    new Promise((resolve) => setTimeout(resolve, 1500)),
  ]).catch(() => undefined);

export default function Ride() {
  const { bio, projects } = useContent();
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<RideGame | null>(null);

  const [state, setState] = useState<'loading' | 'ready' | 'unsupported'>('loading');
  const [nearby, setNearby] = useState<Stop | null>(null);
  const [open, setOpen] = useState<Stop | null>(null);
  const [visited, setVisited] = useState<Set<string>>(() => new Set());
  const [listOpen, setListOpen] = useState(false);
  const [moved, setMoved] = useState(false);
  const [sound, setSound] = useState(false);

  const [fun, setFun] = useState<FunProjects>(null);
  const funRef = useRef(fun);
  funRef.current = fun;
  useEffect(() => {
    let cancelled = false;
    funProjects
      .list()
      .then((items) => !cancelled && setFun(items))
      .catch(() => !cancelled && setFun('failed'));
    return () => {
      cancelled = true;
    };
  }, []);

  // Rebuild the street only when what is on it changes.
  const key = JSON.stringify([
    bio.name,
    projects.map(({ id, title, image, category, status }) => [id, title, image, category, status]),
  ]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const plan = useMemo(() => planTown(projects, bio), [key]);

  const visit = useCallback((stop: Stop) => {
    setOpen(stop);
    setListOpen(false);
    setVisited((before) => new Set(before).add(stop.id));
  }, []);

  useEffect(() => {
    let cancelled = false;
    let game: RideGame | null = null;
    setNearby(null);
    setSound(false);
    void lettering().then(() => {
      if (cancelled || !canvasRef.current) return;
      try {
        game = createRide(canvasRef.current, plan, theme === 'dark', {
          onNearby: setNearby,
          onArrive: visit,
          onFirstMove: () => setMoved(true),
        });
      } catch (cause) {
        console.error(cause);
        setState('unsupported');
        return;
      }
      gameRef.current = game;
      if (Array.isArray(funRef.current)) game.setStalls(funRef.current);
      if (import.meta.env.DEV) {
        (window as unknown as { __ride?: RideGame }).__ride = game;
      }
      setState('ready');
    });
    return () => {
      cancelled = true;
      game?.stop();
      gameRef.current = null;
    };
  }, [plan, theme, visit]);

  useEffect(() => {
    gameRef.current?.setViewing(open);
  }, [open, state]);

  // They usually arrive after the street is built.
  useEffect(() => {
    if (Array.isArray(fun)) gameRef.current?.setStalls(fun);
  }, [fun]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setListOpen(false);
      if (event.code !== 'KeyE' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea')) return;
      if (nearby && !open) {
        event.preventDefault();
        visit(nearby);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nearby, open, visit]);

  const close = useCallback(() => setOpen(null), []);
  const flat = state === 'unsupported';

  const list = (
    <ul className="divide-y divide-border">
      {plan.stops.map((stop) => (
        <li key={stop.id}>
          <button
            type="button"
            onClick={() => {
              if (flat) return visit(stop);
              setListOpen(false);
              setOpen(null);
              gameRef.current?.driveTo(stop.id);
            }}
            className="flex min-h-11 w-full items-center justify-between gap-4 px-4 py-2 text-left transition-colors duration-150 hover:bg-background"
          >
            {stop.label}
            {visited.has(stop.id) && <span className="text-sm text-muted">Seen</span>}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <main className="fixed inset-0 overflow-hidden bg-background">
      <h1 className="sr-only">A rickshaw ride through Nepalgunj with {bio.name}</h1>
      {!flat && (
        <canvas
          // A canvas cannot be reused once its 3D context is gone.
          key={`${theme}-${key}`}
          ref={canvasRef}
          role="img"
          aria-label="A street in Nepalgunj in the evening. Every stop is also in the Stops list."
          className="block h-full w-full"
        />
      )}

      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-4 [&>*]:pointer-events-auto">
        <Link to="/" className="nb-btn-sm">
          Back to site
        </Link>
        {!flat && (
          <div className={`relative flex gap-2 ${open ? 'md:hidden' : ''}`}>
            <button
              type="button"
              aria-pressed={sound}
              onClick={() => {
                setSound(!sound);
                gameRef.current?.setSound(!sound);
              }}
              className="nb-btn-sm"
            >
              {sound ? 'Sound on' : 'Sound off'}
            </button>
            <button
              type="button"
              aria-expanded={listOpen}
              onClick={() => setListOpen(!listOpen)}
              className="nb-btn-sm"
            >
              Stops
              <span className="tabular-nums text-muted">
                {visited.size}/{plan.stops.length}
              </span>
            </button>
            {listOpen && (
              <div
                data-lenis-prevent
                className="absolute right-0 top-11 max-h-[70dvh] w-72 overflow-y-auto rounded-xl border border-border bg-surface"
              >
                <p className="border-b border-border px-4 py-3 text-muted">
                  Pick one and the driver takes you there
                </p>
                {list}
              </div>
            )}
          </div>
        )}
      </header>

      {state === 'loading' && (
        <p className="absolute inset-0 grid place-items-center text-muted">Starting the rickshaw…</p>
      )}

      {flat && (
        <div className="mx-auto h-full max-w-md overflow-y-auto px-5 pb-10 pt-20" data-lenis-prevent>
          <p className="mb-5 text-lg">
            This browser cannot draw the 3D street, so here are its stops.
          </p>
          <div className="nb-card overflow-hidden">{list}</div>
        </div>
      )}

      {state === 'ready' && !open && (
        <>
          <Thumbstick onMove={(x, y) => gameRef.current?.setStick(x, y)} />
          <button
            type="button"
            onClick={() => gameRef.current?.horn()}
            className="nb-btn-sm absolute bottom-6 right-5 min-h-11 touch-manipulation select-none"
          >
            Horn
            <kbd className="hidden font-sans text-muted [@media(pointer:fine)]:inline">H</kbd>
          </button>

          <div className="pointer-events-none absolute inset-x-0 bottom-44 flex justify-center px-4 [@media(pointer:fine)]:bottom-6">
            {nearby && moved ? (
              <button
                type="button"
                onClick={() => visit(nearby)}
                className="nb-btn-primary pointer-events-auto max-w-full"
              >
                <span className="truncate">Stop at {nearby.label}</span>
                <kbd className="hidden rounded border border-on-primary/40 px-1.5 font-sans text-sm [@media(pointer:fine)]:inline">
                  E
                </kbd>
              </button>
            ) : (
              !moved && (
                <p className="rounded-lg bg-surface px-4 py-2.5 text-center">
                  <span className="[@media(pointer:coarse)]:hidden">
                    Drive with the arrow keys or WASD. Each shop is a project.
                  </span>
                  <span className="hidden [@media(pointer:coarse)]:inline">
                    Push the stick up to drive. Each shop is a project.
                  </span>
                </p>
              )
            )}
          </div>
        </>
      )}

      {open && <StopPanel key={open.id} stop={open} fun={fun} onClose={close} />}
    </main>
  );
}
