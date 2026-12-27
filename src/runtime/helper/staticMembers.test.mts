import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Class, Public, Private, runBasic, System } from '../../index.mts';

void test('static constants and methods share storage and preserve the constructor receiver', () => {
  const Example = Class('Example')
    .Constructor(Public, function () {
      this.GetType();
    })
    .Const(Public, Number, 'Offset', 4)
    .StaticMethod(Public, Number, 'Add', [[Number, 'n']], function (n) {
      return this.Offset + n;
    })
    .StaticMethod(Private, String, 'Hidden', function () {
      return 'private';
    });
  const e = new Example();
  assert.equal(e.Offset, 4);
  assert.equal(e.Add(2), 6);
  assert.equal(Reflect.get(e, 'Hidden'), undefined);
  assert.equal(
    runBasic('dim e as new Example:print e.offset;e.add(2)', {
      classes: new Map([['Example', Example]]),
    }),
    ' 4  6 \n'
  );
});
void test('exact overload wins, and equal matches and data fields prefer the instance', () => {
  const Example = Class('Example')
    .Constructor(Public, function () {
      this.GetType();
    })
    .Const(Public, String, 'Name', 'static')
    .Property(Public, Number, 'Name', function () {
      return 7;
    })
    .Method(Public, String, 'Pick', [[System.ValueType, 'v']], function () {
      return 'base';
    })
    .StaticMethod(Public, String, 'Pick', [[System.Int32, 'v']], function () {
      return 'exact';
    })
    .StaticMethod(Public, String, 'Same', [[Number, 'v']], function () {
      return 'shared';
    })
    .Method(Public, String, 'Same', [[Number, 'v']], function () {
      return 'local';
    })
    .StaticMethod(Public, String, 'Same', [[String, 'v']], function () {
      return 'text';
    });
  const e = new Example();
  const n: number = e.Name;
  assert.equal(n, 7);
  assert.equal(Example.Name, 'static');
  assert.equal(e.Pick(new System.Int32()), 'exact');
  assert.equal(e.Pick(new System.Int16()), 'base');
  assert.equal(e.Same(1), 'local');
  assert.equal(e.Same('abc'), 'text');
  assert.equal(Example.Same(1), 'shared');
  assert.equal(
    runBasic(
      'dim e as new Example:dim n as long:print e.pick(n);e.same(1);e.same("abc");e.name;Example.name',
      { classes: new Map([['Example', Example]]) }
    ),
    'exactlocaltext 7 static\n'
  );
});
