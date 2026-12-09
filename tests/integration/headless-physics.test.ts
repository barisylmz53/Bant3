import { describe, expect, it } from 'vitest';

describe('physics katmanı headless', () => {
  it('DOM olmadan Node ortamında yüklenir', async () => {
    expect(typeof (globalThis as { document?: unknown }).document).toBe('undefined');
    const physics = await import('../../src/physics');
    expect(physics.MATCH_TABLE.playingLength).toBeGreaterThan(0);
  });
});
