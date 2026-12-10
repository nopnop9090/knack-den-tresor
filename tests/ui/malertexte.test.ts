import { describe, expect, it } from 'vitest';
import { MALER } from '../../src/engine/data';
import { MALERTEXTE } from '../../src/ui/malertexte';

describe('Malertexte (DEV-004)', () => {
  it('ein eigenes Porträt je Maler, in der Reihenfolge der Malerliste', () => {
    expect(MALERTEXTE).toHaveLength(MALER.length);
    MALER.forEach((m, i) => expect(MALERTEXTE[i]!.toLowerCase()).toContain(m.toLowerCase()));
  });
});
