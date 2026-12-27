import assert from 'node:assert/strict';
import { test } from 'node:test';
import Exception from '../exceptions/Exception.mts';
import { Public, Private } from '../types/accessors.mts';
import BasicArray from '../types/BasicArray.mts';
import Class, { ConstructorArg, ParentCtorArgs } from './Class.mts';

void test('constructor overloads, forwarding and recursive references', () => {
  const inner = new Exception();
  const e = new Exception('outer', inner);
  assert.ok(e instanceof Error);
  assert.equal(e.Message, 'outer');
  assert.equal(e.InnerException, inner);
  assert.equal(new Exception('abc').Name, 'Exception');
  assert.throws(() => Reflect.construct(Exception, [1]), TypeError);
});
void test('method overloads and access checks', () => {
  const Example = Class('Example')
    .Inherits(Error)
    .Constructor(
      Public,
      [[String, 'text']],
      function () {
        this.name = 'Example';
      },
      ParentCtorArgs(Error, [ConstructorArg('text')])
    )
    .Method(Private, String, 'secret', function () {
      return this.message;
    })
    .Method(Public, String, 'read', function () {
      return this.secret();
    })
    .Method(Public, String, 'read', [[Number, 'n']], function (n) {
      return this.message.repeat(n);
    });
  const instance = new Example('a');
  assert.equal(instance.read(), 'a');
  assert.equal(instance.read(3), 'aaa');
  assert.throws(() => instance.secret(), TypeError);
  assert.throws(() => {
    // @ts-expect-error A boolean is not a valid overload.
    instance.read(true);
  });
});
void test('nonzero and negative lower bounds', () => {
  const a = new BasicArray<number>([2, 3], [-1, 1]);
  a.SetValue(5, -1, 3);
  assert.equal(a.GetValue(-1, 3), 5);
  assert.throws(() => a.GetValue(1, 3));
});
