import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  Class,
  ClassOf,
  Generic,
  GType,
  Interface,
  Of,
  Public,
  System,
} from '../index.mts';
const { List, IList, IEnumerable, ICollection, IEnumerator } =
  System.Collections.Generic;
void test('closed generic contracts preserve identity and inheritance', () => {
  const Numbers = ClassOf(List, Number);
  const a = new Numbers([1, 2]);
  assert.equal(ClassOf(List, Number), Numbers);
  assert.ok(a instanceof List);
  assert.ok(a instanceof ClassOf(IList, Number));
  assert.ok(a instanceof ClassOf(ICollection, Number));
  assert.ok(a instanceof ClassOf(IEnumerable, Number));
  assert.ok(a instanceof System.Collections.IList);
  assert.ok(a.GetEnumerator() instanceof ClassOf(IEnumerator, Number));
  assert.ok(!(a instanceof ClassOf(IList, String)));
  assert.ok(new List(Of(Number)) instanceof Numbers);
  assert.throws(() => {
    // @ts-expect-error Lists enforce their element type at compile time and at runtime.
    new Numbers().Add('x');
  }, TypeError);
});
void test('list mutation, range checks and cloning', () => {
  const items = new List(Of(System.String), [
    new System.String('a'),
    new System.String('b'),
  ]);
  items.AddRange(items);
  assert.equal(items.IndexOf(new System.String('b'), 2, 2), 3);
  assert.equal(items.IndexOf(new System.String('b'), 2, 1), -1);
  const copy = items.Clone();
  copy.RemoveAt(0);
  assert.equal(items.Count, 4);
  assert.equal(copy.Count, 3);
  assert.ok(copy instanceof ClassOf(IList, System.String));
  assert.throws(
    () => Reflect.apply(items.set_Item.bind(items), items, [0, 3]),
    TypeError
  );
  assert.throws(
    () => Reflect.apply(items.Insert.bind(items), items, [0, 3]),
    TypeError
  );
  assert.throws(
    () =>
      Reflect.apply(items.AddRange.bind(items), items, [
        [new System.String('a'), 3],
      ]),
    TypeError
  );
  assert.equal(items.Count, 4);
});
void test('class contracts are checked and usable in overloads', () => {
  const IName = Interface('IName')
    .Property(Public, String, 'Name')
    .EndInterface();
  const Model = Class('Model')
    .Implements(IName)
    .Property(Public, String, 'Name', () => 'ok')
    .Constructor(Public, () => undefined)
    .EndClass();
  const Reader = Class('Reader').StaticMethod(
    Public,
    String,
    'Read',
    [[IName, 'item']],
    (item) => item.Name
  );
  assert.equal(Reader.Read(new Model()), 'ok');
  assert.throws(() => Reader.Read({ Name: 'unexpected' }), TypeError);
  assert.throws(() => Class('Missing').Implements(IName).EndClass(), TypeError);
});

void test('closed list interfaces infer the result of indexed access', () => {
  const Strings = ClassOf(IList, String);
  const reader = Class('Read').StaticMethod(
    Public,
    String,
    'First',
    [[Strings, 'items']],
    (items) => items.get_Item(0)
  );
  const strings = new List(Of(String), ['ok']);
  assert.equal(reader.First(strings), 'ok');
  assert.ok(strings instanceof System.ICloneable);
  assert.throws(() => {
    // @ts-expect-error An IList<number> cannot be used as IList<string>.
    reader.First(new List(Of(Number), [2]));
  }, TypeError);
});

void test('user-defined generic classes specialize constructors, methods and interfaces', () => {
  const T = GType('T');
  const IEcho = Interface([Generic('T')], 'IEcho')
    .Method(Public, T, 'Echo', [[T, 'item']])
    .EndInterface();
  const Echo = Class([Generic('T')], 'Echo')
    .Implements(IEcho)
    .Constructor(Public, [[T, 'initial']], () => undefined)
    .Method(Public, T, 'Echo', [[T, 'item']], (item) => item)
    .EndClass();
  const model = new Echo(Of(String), 'hello');
  const result: string = model.Echo('yes');
  assert.equal(result, 'yes');
  assert.ok(model instanceof ClassOf(IEcho, String));
  const Numeric = ClassOf(Echo, Number);
  const other = new Numeric(4);
  assert.ok(other instanceof Echo);
  assert.equal(other.Echo(2), 2);
  assert.throws(() => {
    // @ts-expect-error The specialization requires a numeric constructor argument.
    new Numeric('wrong');
  }, TypeError);
  assert.throws(() => {
    // @ts-expect-error A string specialization does not accept numbers.
    model.Echo(2);
  }, TypeError);
});

void test('interface contracts reject wrong parameter and return types', () => {
  const contract = Interface('IScale')
    .Method(Public, Number, 'Scale', [[Number, 'v']])
    .EndInterface();
  assert.throws(
    () =>
      Class('Bad')
        .Implements(contract)
        .Method(Public, Number, 'Scale', [[String, 'v']], (v) => v.length)
        .EndClass(),
    TypeError
  );
  assert.throws(
    () =>
      Class('Bad')
        .Implements(contract)
        .Method(Public, String, 'Scale', [[Number, 'v']], (v) => String(v))
        .EndClass(),
    TypeError
  );
});
