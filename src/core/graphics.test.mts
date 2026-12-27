import assert from 'node:assert/strict';
import { test } from 'node:test';
import BasicError from './error/BasicError.mts';
import { Interpreter, runBasic } from './execute.mts';

void test('draw, fill and erase inside a clipped image', () => {
  const data = new Uint8ClampedArray(8 * 8 * 4);
  const pixel = (x: number, y: number) =>
    Array.from(data.slice(4 * (8 * y + x), 4 * (8 * y + x + 1)));
  runBasic(
    'line (1,1)-(6,6),15,b:paint (2,2),12,15:pset (3,3),10:preset (4,4)',
    { createImage: () => ({ width: 8, height: 8, data }) }
  );
  assert.deepEqual(pixel(0, 0), [0, 0, 0, 0]);
  assert.deepEqual(pixel(1, 1), [255, 255, 255, 255]);
  assert.deepEqual(pixel(2, 2), [255, 0, 0, 255]);
  assert.deepEqual(pixel(3, 3), [0, 255, 0, 255]);
  assert.deepEqual(pixel(4, 4), [0, 0, 0, 255]);
});
void test('circle and relative line coordinates', () => {
  const dirty: number[][] = [];
  runBasic('circle (4,4),3:line -step(2,0),2', {
    putImage: (_, r) => dirty.push(r),
  });
  assert.deepEqual(dirty, [
    [1, 1, 7, 7],
    [4, 4, 3, 1],
  ]);
});
void test('On Key dispatch and key text', () => {
  const basic = new Interpreter({
    doevents: () => {
      assert.equal(basic.keys.input('\0;'), true);
      assert.equal(basic.keys.input('\0<'), 'next');
    },
  });
  assert.equal(
    basic.run(
      'key 2,"next":on key(1) gosub hit:key(1) on:doevents:print 2:end\nhit: print 1;:return'
    ),
    ' 1  2 \n'
  );
});
void test('async loop yields and stops, then resets state', async () => {
  const basic = new Interpreter();
  const pending = basic.runAsync('option explicit:do:loop');
  basic.stop();
  assert.equal(await pending, '');
  assert.equal(basic.run('print a'), ' 0 \n');
});

for (const statement of [
  'Circle 1,2,3',
  'Circle (1,2)',
  'Circle (1,2,3),4',
  'Circle (1,),2',
  'Paint 1,2',
  'PSet 1,2',
  'PreSet Step 1,2',
  'Line 1,2-(3,4)',
  'Line (1,2)-3,4',
  'Line (1,2)(3,4)',
]) {
  void test('syntax error before execution: ' + statement, () => {
    assert.throws(
      () => runBasic('End\n' + statement),
      (e) =>
        e instanceof BasicError && e.name === 'Syntax Error' && e.line === 2
    );
  });
}

void test('Cls clears both the current raster and a canvas retained between runs', () => {
  const canvas = new Uint8ClampedArray(4 * 3 * 4);
  const vm = new Interpreter({
    createImage: () => ({
      width: 4,
      height: 3,
      data: new Uint8ClampedArray(canvas.length),
    }),
    putImage(image) {
      canvas.set(image.data);
    },
  });
  vm.run('PSet (2,1),12');
  assert.ok(canvas.some(Boolean));
  assert.equal(vm.run('Cls:Print Pos(0);Csrlin'), ' 1  1 \n');
  assert.ok(canvas.every((v) => v === 0));
  assert.equal(vm.run('Print "old":PSet (3,2),15:Cls:Print "new"'), 'new\n');
  assert.ok(canvas.every((v) => v === 0));
});
