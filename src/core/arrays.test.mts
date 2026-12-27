import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runBasic } from './execute.mts';
void test('Preserve copies only overlapping coordinates', () => {
  assert.equal(
    runBasic(
      'dim a() as integer:redim a(-1 to 2):a(1)=42:a(-1)=9:redim preserve a(0 to 4):print a:redim preserve a(0 to 1):print a'
    ),
    '[0,42,0,0,0]\n[0,42]\n'
  );
  assert.equal(
    runBasic('dim a(1,1):a(1,1)=8:redim preserve a(2,2):print a(1,1);a(2,2)'),
    ' 8  0 \n'
  );
  assert.throws(() => runBasic('dim a(1):redim preserve a(2,2)'), { code: 9 });
});
void test('structure elements own independent arrays across assignments and resizing', () => {
  const code =
    'type node:items(2) as integer:end type:dim a(2) as node:a(1).items(2)=8:a(0)=a(1):a(1).items(2)=5:redim preserve a(3):print a(0).items(2);a(1).items(2);a(3).items(2)';
  assert.equal(runBasic(code), ' 8  5  0 \n');
  assert.throws(
    () => runBasic('type node:x as long:end type:dim a(1) as node:a(1).bad=5'),
    { code: 438 }
  );
});

void test('resize a field and pass individual structures by value or reference', () => {
  assert.equal(
    runBasic(
      'type node:data() as long:end type:sub change(byval a as node,byref b as node):a.data(0)=8:b.data(0)=9:end sub:dim n(1) as node:redim n(0).data(1):n(0).data(0)=1:redim preserve n(0).data(2):n(1)=n(0):call change(n(0),n(1)):print n(0).data;n(1).data'
    ),
    '[1,0,0][9,0,0]\n'
  );
});
