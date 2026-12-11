import { describe, expect, it } from 'vitest';
import { MATCH_TABLE } from '../../physics';
import { cameraPose, fromScene, toScene } from './camera';

describe('3D kamera', () => {
  it('masa ↔ sahne dönüşümü tersinir, merkez sahne merkezinde', () => {
    expect(toScene(MATCH_TABLE, { x: 1.42, y: 0.71 })).toEqual([0, 0, 0]);
    const [x, , z] = toScene(MATCH_TABLE, { x: 0.3, y: 1.1 });
    const back = fromScene(MATCH_TABLE, x, z);
    expect(back.x).toBeCloseTo(0.3, 12);
    expect(back.y).toBeCloseTo(1.1, 12);
  });

  it('arka kamera topun gerisinde ve yukarıda, nişan yönüne bakar', () => {
    const ball = { x: 1, y: 0.7 };
    const pose = cameraPose('behind', MATCH_TABLE, ball, 0, 2, 50);
    const b = toScene(MATCH_TABLE, ball);
    expect(pose.position[0]).toBeLessThan(b[0]);
    expect(pose.position[1]).toBeGreaterThan(0.2);
    expect(pose.target[0]).toBeGreaterThan(b[0]);
  });

  it('üst kamera masayı ortalar ve yeterince yüksekte', () => {
    const pose = cameraPose('top', MATCH_TABLE, { x: 1, y: 1 }, 0, 16 / 9, 45);
    expect(pose.target).toEqual([0, 0, 0]);
    expect(pose.position[1]).toBeGreaterThan(2);
  });
});
