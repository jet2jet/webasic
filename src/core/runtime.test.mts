import assert from 'node:assert/strict';
import { test } from 'node:test';
import BasicError from './error/BasicError.mts';
import { runBasic } from './execute.mts';

void test('System type names, UInt32 limits and typed array output', () => {
  const output = runBasic(`Cls
Print System.Int16.GetType()
Dim x As System.UInt32
x = 1
Print x, System.UInt32.MaxValue

Dim a(0 To 3) As Integer
Print a, a.ToString()`);
  assert.equal(
    output,
    'Int16\n 1             4294967295 \n[0,0,0,0]     [Object ArrayT]\n'
  );
});
void test('static values are numeric, case insensitive and usable in expressions', () => {
  assert.equal(
    runBasic(
      'Option Explicit:Dim n As System.UInt32:n=SYSTEM.UINT32.maxvalue:Print n.GetType();n-1;System.Int16.MinValue'
    ),
    'UInt32 4294967294 -32768 \n'
  );
  assert.equal(
    runBasic(
      'print System.String.GetType();System.Byte.MaxValue+1;System.UInt16.MinValue'
    ),
    'String 256  0 \n'
  );
});
void test('array output respects element defaults, bounds and updates', () => {
  assert.equal(
    runBasic(
      'dim a(-1 to 0,2 to 3) as integer:a(-1,3)=4:a(0,2)=-2:print a; a.Rank;a.Length;a.GetValue(-1,3)'
    ),
    '[[0,4],[-2,0]] 2  4  4 \n'
  );
  assert.equal(
    runBasic(
      'option base 1:dim a(2) as boolean:a(2)=true:print a;a.GetType();a.GetLowerBound(0)'
    ),
    '[False,True]ArrayT 1 \n'
  );
});
for (const [code, error] of [
  ['dim x as system.uint32:x=-1', 6],
  ['dim x as system.uint32:x=system.uint32.maxvalue+1', 6],
  ['system.uint32.maxvalue=2', 383],
  ['print system.int16.gettype(1)', 37],
  ['dim a(2):print a.GetValue(3)', 9],
  ['dim a(2):print a.constructor()', 18],
] as const) {
  void test(code, () =>
    assert.throws(
      () => runBasic(code),
      (e) => e instanceof BasicError && e.code === error
    )
  );
}

void test('structure fields and empty System values', () => {
  assert.equal(
    runBasic(
      'Cls:Type X:A As Long:End Type:Dim xx As X:xx.A=1:Print xx.A,xx.A.GetType():Dim c As String:Print c.GetType()'
    ),
    ' 1            Int32\nString\n'
  );
  assert.equal(
    runBasic(
      'dim b as bool, c as string,n as ushort:print b;b.gettype();c.length;c;n;n.gettype()'
    ),
    'FalseBoolean 0  0 UInt16\n'
  );
});
void test('nested structures have independent fields', () => {
  assert.equal(
    runBasic(
      'type X:a as long:end type:type Y:p as X:end type:dim i as Y,j as Y:i.p.a=3:print i.p.a;j.p.a;j.p.a.gettype()'
    ),
    ' 3  0 Int32\n'
  );
});
for (const statement of ['xx.B=2', 'print xx.B', 'print xx.B.GetType()']) {
  void test(statement, () =>
    assert.throws(
      () =>
        runBasic(
          'Structure X:A As Long:End Structure:Dim xx As X:' + statement
        ),
      { code: 438 }
    )
  );
}
