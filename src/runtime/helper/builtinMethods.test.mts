import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WeBASIC, System, runBasic } from '../../index.mts';
import { Builtins, number, text } from './builtinMethods.mts';
void test('a signature checks arguments before calling and checks the selected return type', () => {
  let calls = 0;
  const target = {
    convert(v: unknown) {
      calls++;
      return v;
    },
  };
  new Builtins(target)
    .method('convert', number, number)
    .method('convert', number, text);
  assert.throws(() => target.convert(false), TypeError);
  assert.equal(calls, 0);
  assert.throws(() => target.convert('bad'), /return type/);
  assert.equal(calls, 1);
  assert.equal(target.convert(5), 5);
});
void test('built-in JS methods reject wrong arguments and invalid return values', () => {
  const s = new System.String('a');
  assert.equal(s.Compare(s, s), 0);
  assert.throws(
    () =>
      Reflect.apply(System.String.Compare.bind(System.String), System.String, [
        'a',
        'b',
      ]),
    TypeError
  );
  assert.throws(
    () => Reflect.apply(System.Math.Cos.bind(System.Math), System.Math, [1]),
    TypeError
  );
  assert.throws(() => Reflect.apply(s.Clone.bind(s), s, [1]), TypeError);
  assert.throws(
    () => Reflect.apply(s.valueOf.bind({ _text: 1 }), s, []),
    /return type/
  );
  const list = new System.Collections.ArrayList([1]);
  assert.throws(
    () => Reflect.apply(list.RemoveAt.bind(list), list, ['0']),
    TypeError
  );
  assert.equal(list.Count, 1);
  const a = new System.Array([1]);
  assert.throws(() => Reflect.apply(a.GetValue.bind(a), a, ['0']), TypeError);
});
void test('BASIC System namespace, static and instance constants', () => {
  assert.equal(
    runBasic('Dim S As System.Int16\nPrint System.Int32.MinValue'),
    '-2147483648 \n'
  );
  assert.equal(
    runBasic(
      'Option Explicit:dim s as System.Int16:print s.MaxValue;s.MinValue;s.GetType()'
    ),
    ' 32767 -32768 Int16\n'
  );
  assert.throws(() => runBasic('dim s as system.int16:s.maxvalue=3'), {
    code: 383,
  });
  assert.equal(new System.Int32().MaxValue, System.Int32.MaxValue);
  assert.equal(new System.EventArgs().Empty, System.EventArgs.Empty);
});
void test('floating point special fields preserve type and support instance methods', () => {
  assert.equal(System.Double.Epsilon.valueOf(), Number.EPSILON);
  assert.equal(System.Single.Epsilon.valueOf(), Math.fround(1.40239846e-45));
  const x = new System.Single();
  assert.equal(x.IsNaN(x.NaN).valueOf(), true);
  assert.equal(x.PositiveInfinity.valueOf(), Infinity);
  assert.equal(System.Double.NegativeInfinity.valueOf(), -Infinity);
  assert.throws(
    () =>
      Reflect.apply(
        System.Single.IsInfinity.bind(System.Single),
        System.Single,
        [new System.Double()]
      ),
    TypeError
  );
  assert.equal(
    runBasic(
      'dim d as system.double:d=System.Double.NaN:print d.IsNaN(d);d.IsInfinity(d.PositiveInfinity);System.Single.IsNegativeInfinity(System.Single.NegativeInfinity);d.Epsilon.GetType()'
    ),
    'TrueTrueTrueDouble\n'
  );
});

void test('static methods through a BASIC variable enforce types before invocation', () => {
  assert.equal(
    runBasic('dim s as system.string:print s.Compare("abc","ABC",true)'),
    ' 0 \n'
  );
  assert.throws(() => runBasic('print System.String.Compare(1,2)'), {
    code: 13,
  });
  assert.throws(() => runBasic('print System.Math.Cos("1")'), { code: 13 });
  assert.equal(
    runBasic(
      'dim a(1) as integer,b(1) as integer:a(0)=7:a.Copy(a,b,2):a(0)=4:print b;System.Int16.MaxValue'
    ),
    '[7,0] 32767 \n'
  );
});

void test('WeBASIC scope validates optional drawing parameters and host return values', () => {
  const scope = new WeBASIC.Scope();
  scope.Locate(undefined, 4);
  assert.equal(scope.Pos(), 4);
  assert.throws(
    () => Reflect.apply(scope.PSet.bind(scope), scope, [0, 0, 'red']),
    TypeError
  );
  const invalid = new WeBASIC.Scope({ inputc: () => 42 as unknown as string });
  assert.throws(() => invalid.InKey$(), /return type/);
});
