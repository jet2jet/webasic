import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Class, Public, System, runBasic } from '../index.mts';
void test('BASIC calls boxed overloads and keeps typed results', () => {
  const box = Class<{ v: InstanceType<typeof System.Int32> }>('Box')
    .Constructor(Public, [[System.Int32, 'n']], function (n) {
      this.v = n;
    })
    .Property(
      Public,
      System.Int32,
      'Value',
      function () {
        return this.v;
      },
      function (n) {
        this.v = n;
      }
    )
    .Method(Public, String, 'pick', [[System.Int16, 'i']], function () {
      return 'short';
    })
    .Method(Public, String, 'pick', [[System.Int32, 'i']], function () {
      return 'long';
    })
    .StaticMethod(
      Public,
      System.Int32,
      'parse',
      [[System.String, 's']],
      function (s) {
        return new System.Int32(Number(s.valueOf()));
      }
    );
  const host = { classes: new Map([['Box', box]]) };
  assert.equal(
    runBasic(
      'dim b as new Box(1):b.value=4:dim i as integer:print b.value;b.pick(i);b.pick(b.value);Box.parse("5").Clone().GetType().Name',
      host
    ),
    ' 4 shortlongInt32\n'
  );
  assert.throws(() => runBasic('dim b as new Box(1):print b.pick("x")', host), {
    code: 10001,
  });
});
void test('collections, chained getters and type metadata', () => {
  assert.equal(
    runBasic(
      'dim l as new system.collections.arraylist:l.add("abc"):l.item(0)="def":print l.clone().item(0).Length;l.count; l.GetType().Name'
    ),
    ' 3  1 ArrayList\n'
  );
  assert.equal(
    runBasic(
      'dim l as new system.collections.generic.list:l.add(5):dim it as object:it=l.GetEnumerator():print it.MoveNext();it.Current'
    ),
    'True 5 \n'
  );
  assert.equal(
    runBasic(
      'dim a(1) as long:a.SetValue(42,1):print a.GetValue(1).Clone().GetType().Name;a(1);len(a(1))'
    ),
    'Int32 42  4 \n'
  );
  assert.equal(
    runBasic(
      'x=System.UInt32.MaxValue:print x.GetType().Name;system.math.sign(1).gettype();cint(2).GetType()'
    ),
    'UInt32Int32Int16\n'
  );
});
void test('chaining cannot access unregistered members', () => {
  for (const code of [
    'dim s as string:print s.clone().constructor()',
    'print system.int32.maxvalue._value',
    'print system.int32.gettype()._getClassObj()',
  ]) {
    assert.throws(() => runBasic(code), { code: 18 });
  }
});
