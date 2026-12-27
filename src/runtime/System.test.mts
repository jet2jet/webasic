import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DefDelegate, runBasic, Class, Public, System } from '../index.mts';

void test('runtime numeric types preserve precision and range', () => {
  assert.equal(new System.Int16(1.9).valueOf(), 1);
  assert.equal(System.UInt32.MaxValue.valueOf(), 4294967295);
  assert.throws(() => new System.Byte(256), System.OverflowException);
  assert.equal(new System.Single(1.2).valueOf(), Math.fround(1.2));
  assert.equal(System.Math.Cos(new System.Double()).valueOf(), 1);
  assert.equal(new System.Int32(2).GetType().get_Name(), 'Int32');
});
void test('typed properties, static methods and distinct return types', () => {
  const Box = Class<{ value: number }>('Box')
    .Constructor(Public, function () {
      this.value = 0;
    })
    .Property(
      Public,
      Number,
      'Value',
      function () {
        return this.value;
      },
      function (n) {
        this.value = n;
      }
    )
    .Method(Public, String, 'read', function () {
      return String(this.Value);
    })
    .Method(Public, Number, 'read', [[Number, 'offset']], function (n) {
      return this.Value + n;
    })
    .StaticMethod(
      Public,
      System.Int32,
      'parse',
      [[System.String, 's']],
      function (s) {
        return new System.Int32(Number(s.valueOf()));
      }
    )
    .EndClass();
  const b = new Box();
  b.Value = 4;
  const text: string = b.read();
  const number: number = b.read(1);
  assert.equal(text, '4');
  assert.equal(number, 5);
  assert.equal(Box.parse(new System.String('3')).valueOf(), 3);
  assert.throws(() => Reflect.set(b, 'Value', 'wrong'), TypeError);
});
void test('runtime string constructor forwarding', () => {
  const inner = new System.Exception(new System.String('cause'));
  const e = new System.Exception(new System.String('outer'), inner);
  assert.equal(e.message, 'outer');
  assert.equal(e.InnerException, inner);
});

void test('BASIC instantiates registered classes and invokes public members', () => {
  const Counter = Class<{ count: number }>('Counter')
    .Constructor(Public, [[Number, 'initial']], function (n) {
      this.count = n;
    })
    .Property(
      Public,
      Number,
      'Value',
      function () {
        return this.count;
      },
      function (v) {
        this.count = v;
      }
    )
    .Method(Public, Number, 'Add', [[Number, 'n']], function (n) {
      return (this.count += n);
    })
    .StaticMethod(Public, Number, 'Twice', [[Number, 'n']], function (n) {
      return 2 * n;
    });
  const host = { classes: new Map([['Counter', Counter]]) };
  assert.equal(
    runBasic(
      'dim c as new Counter(3):c.Value=Counter.Twice(c.Value):print c.Add(2)',
      host
    ),
    ' 8 \n'
  );
  assert.throws(() =>
    runBasic('dim c as new Counter(1):print c.constructor()', host)
  );
  assert.equal(
    runBasic(
      'print System.Math.Sign(-3);System.Math.Cos(0);System.String.Compare("a","A",true)'
    ),
    '-1  1  0 \n'
  );
});

void test('enumerators detect invalidation and copy to bounded arrays', () => {
  const list = new System.Collections.Generic.List<number>([1, 2]);
  const enumerator = list.GetEnumerator();
  assert.ok(enumerator.MoveNext());
  assert.equal(enumerator.Current, 1);
  list.Insert(1, 3);
  assert.throws(() => enumerator.MoveNext(), System.InvalidOperationException);
  assert.deepEqual([...list], [1, 3, 2]);
  const a = new System.Array<number>([3], [1]);
  list.CopyTo(a, 1);
  assert.equal(a.GetValue(2), 3);
});
void test('events isolate subscribers and remove by target and method', () => {
  const handler = DefDelegate(Public, Number, 'Handler', [[Number, 'n']]);
  const Source = Class('Source')
    .Constructor(Public, function () {
      this.GetType();
    })
    .Const(Public, Number, 'Offset', 2)
    .Event(Public, 'Change', handler);
  const a = new Source(),
    b = new Source();
  const target = {
    add(this: void, n: number) {
      return n + Source.Offset;
    },
    twice(this: void, n: number) {
      return n * 2;
    },
  };
  a.Change.AddHandler(target, target.add);
  a.Change.AddHandler(target, target.twice);
  assert.equal(a.Change.Invoke(5), 10);
  assert.equal(b.Change.Invoke(5), undefined);
  a.Change.RemoveHandler(target, target.twice);
  assert.equal(a.Change.Invoke(5), 7);
  assert.throws(
    () => Reflect.apply(a.Change.Invoke.bind(a.Change), a.Change, ['bad']),
    TypeError
  );
});

void test('array copies respect overlap, bounds and element type', () => {
  const a = System.Array.CreateInstance(System.String, [4], [1]);
  a.SetValue(new System.String('one'), 1);
  a.SetValue(new System.String('two'), 2);
  const original = a.Clone();
  System.Array.Copy(a, 1, a, 2, 3);
  assert.equal(a.GetValue(3)?.valueOf(), 'two');
  assert.equal(original.GetValue(3), null);
  assert.throws(() => {
    // @ts-expect-error Numeric values are not accepted by a string array.
    a.SetValue(new System.Int32(5), 1);
  }, System.ArrayTypeMismatchException);
});
