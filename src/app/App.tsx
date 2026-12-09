import { useEffect, useRef } from 'react';
import { MATCH_TABLE } from '../physics';
import { drawTable } from '../render/drawTable';

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 520;

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) drawTable(ctx, MATCH_TABLE);
  }, []);

  return (
    <main className="app">
      <h1>Bant3</h1>
      <p data-testid="status">Faz 0: altyapı hazır. Fizik motoru henüz yok.</p>
      <canvas
        ref={canvasRef}
        data-testid="table-canvas"
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        aria-label="Bilardo masası"
      />
    </main>
  );
}
