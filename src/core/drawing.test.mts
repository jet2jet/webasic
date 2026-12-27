import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runBasic } from './execute.mts';
function paint(source: string, width = 151, height = 151) {
  const data = new Uint8ClampedArray(width * height * 4);
  runBasic(source, { createImage: () => ({ width, height, data }) });
  return (x: number, y: number) =>
    new DataView(data.buffer).getUint32((x + y * width) * 4);
}
void test('Paint Step tiles the four planes inside the circle at screen coordinates', () => {
  const pixel = paint(
    'Cls\nDim t As String = ""\nt = t + Chr$(&H55) + Chr$(&HFE) + Chr$(&HFF) + Chr$(&HFF)\n\nCircle (75, 75), 40, 10\nPaint Step(0, 0), t, 10'
  );
  for (let y = 65; y < 85; y++) {
    for (let x = 48; x < 104; x++) {
      assert.equal(
        pixel(x, y),
        x % 8 === 7 ? 0xff00ffff : x % 2 ? 0xffffffff : 0xffff00ff
      );
    }
  }
  assert.equal(pixel(35, 75), 0x00ff00ff);
  assert.equal(pixel(115, 75), 0x00ff00ff);
  assert.equal(pixel(75, 35), 0x00ff00ff);
  assert.equal(pixel(75, 115), 0x00ff00ff);
  assert.equal(pixel(34, 75), 0);
  assert.equal(pixel(0, 0), 0);
  // The legacy raster contains exactly 228 green pixels around this circle.
  let boundary = 0;
  for (let y = 0; y < 151; y++) {
    for (let x = 0; x < 151; x++) {
      if (pixel(x, y) === 0x00ff00ff) {
        boundary++;
      }
    }
  }
  assert.equal(boundary, 228);
});
void test('short final pattern rows are zero padded and repeat vertically', () => {
  const pixel = paint('paint (1,1),string$(4,255)+chr$(128),10', 8, 4);
  assert.equal(pixel(0, 1), 0x000080ff);
  assert.equal(pixel(1, 1), 0xff);
  assert.equal(pixel(0, 2), 0xffffffff);
  assert.equal(pixel(0, 3), pixel(0, 1));
});
void test('Paint validates pattern bytes and truncates after sixteen rows', () => {
  for (const pattern of ['""', 'chr$(256)']) {
    assert.throws(() => paint('paint (0,0),' + pattern), { code: 5 });
  }
  assert.equal(
    paint('paint (0,0),string$(64,255)+chr$(256),10', 2, 17)(1, 16),
    0xffffffff
  );
});
