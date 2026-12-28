import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GUIDE_GAP, placeGuideCard } from '../src/lib/guidePlacement';

test('la tarjeta de la guía va debajo si cabe y, si no, encima', () => {
  assert.equal(placeGuideCard({ top: 80, bottom: 400 }, 170, 844), 400 + GUIDE_GAP);
  assert.equal(placeGuideCard({ top: 700, bottom: 770 }, 170, 844), 700 - GUIDE_GAP - 170);
});

test('la tarjeta de la guía nunca se sale de la pantalla', () => {
  for (const screen of [320, 375, 568, 844])
    for (let top = -300; top <= screen + 100; top += 20)
      for (const height of [50, 200, 400]) {
        const place = placeGuideCard({ top, bottom: top + height }, 170, screen);
        assert.ok(place >= GUIDE_GAP && place + 170 <= screen - GUIDE_GAP, `${screen} ${top} ${height}`);
      }
});
