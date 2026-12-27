import assert from 'node:assert/strict';
import { test } from 'node:test';
import { closestBox, placeChip } from '../src/lib/dragging';

test('una ficha del banco ocupa el hueco y devuelve la que hubiera', () => {
  assert.deepEqual(placeChip({}, 2, 5), { 5: 2 });
  assert.deepEqual(placeChip({ 5: 0, 7: 1 }, 2, 5), { 5: 2, 7: 1 });
});

test('una ficha ya colocada se mueve, o se cambia con la del otro hueco', () => {
  assert.deepEqual(placeChip({ 1: 0 }, 0, 9), { 9: 0 });
  assert.deepEqual(placeChip({ 1: 0, 9: 2 }, 0, 9), { 1: 2, 9: 0 });
  assert.deepEqual(placeChip({ 1: 0, 9: 2 }, 0, 1), { 1: 0, 9: 2 });
});

test('se suelta en el hueco más cercano, con un margen', () => {
  const boxes = [
    { left: 0, right: 80, top: 0, bottom: 48 },
    { left: 90, right: 170, top: 0, bottom: 48 },
  ];
  assert.equal(closestBox(boxes, 40, 20), 0);
  assert.equal(closestBox(boxes, 87, 20), 1);
  assert.equal(closestBox(boxes, 40, 60), 0);
  assert.equal(closestBox(boxes, 40, 90), -1);
  assert.equal(closestBox([], 0, 0), -1);
});
