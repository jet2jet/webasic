import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Class, Public, runBasic } from '../index.mts';
import { Delegate } from './Delegate.mts';
void test('Combine accepts a list or a pair and flattens multicast delegates in order', () => {
  const log: string[] = [];
  const a = new Delegate((n: number) => {
    log.push('a');
    return n;
  });
  const b = new Delegate((n: number) => {
    log.push('b');
    return n + 1;
  });
  const c = a.Combine([Delegate.Combine(a, b), b]);
  assert.equal(c.Invoke(2), 3);
  assert.deepEqual(log, ['a', 'b', 'b']);
  assert.deepEqual(c.GetInvocationList(), [a, b, b]);
  assert.equal(Delegate.Combine([a]), a);
  for (const args of [[], [[]], [[a, null]], [a], [a, {}], [a, b, a]]) {
    assert.throws(
      () => Reflect.apply(Delegate.Combine.bind(Delegate), Delegate, args),
      TypeError
    );
  }
});

void test('BASIC passes a delegate array to the static overload', () => {
  const calls: number[] = [];
  const Factory = Class('Factory')
    .Constructor(Public, function () {
      this.GetType();
    })
    .StaticMethod(Public, Delegate, 'Make', [[Number, 'n']], function (n) {
      return new Delegate(() => {
        calls.push(n);
        return n;
      });
    });
  const result = runBasic(
    'dim a(1 to 2) as object:a(1)=Factory.Make(1):a(2)=Factory.Make(2):print System.Delegate.Combine(a).Invoke()',
    { classes: new Map([['Factory', Factory]]) }
  );
  assert.equal(result, ' 2 \n');
  assert.deepEqual(calls, [1, 2]);
});
