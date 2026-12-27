import {
  ClassOf,
  Generic as parameter,
  Interface,
} from './helper/Interface.mts';
import { Public } from './types/accessors.mts';
import BasicArray from './types/BasicArray.mts';
import GType from './types/GType.mts';
import Void from './types/Void.mts';

export const ICloneable = Interface('ICloneable')
  .Method(Public, Object, 'Clone')
  .EndInterface();
export const IEnumerator = Interface('IEnumerator')
  .Method(Public, Boolean, 'MoveNext')
  .Method(Public, Void, 'Reset')
  .Property(Public, Object, 'Current')
  .EndInterface();
export const IEnumerable = Interface('IEnumerable')
  .Method(Public, IEnumerator, 'GetEnumerator')
  .EndInterface();
export const ICollection = Interface('ICollection')
  .Implements(IEnumerable)
  .Property(Public, Number, 'Count')
  .Property(Public, Boolean, 'IsSynchronized')
  .Property(Public, Object, 'SyncRoot')
  .Method(Public, Void, 'CopyTo', [
    [BasicArray, 'array'],
    [Number, 'index'],
  ])
  .EndInterface();
export const IList = Interface('IList')
  .Implements(ICollection)
  .Method(Public, Number, 'Add', [[Object, 'value']])
  .Method(Public, Void, 'Clear')
  .Method(Public, Boolean, 'Contains', [[Object, 'value']])
  .Method(Public, Number, 'IndexOf', [[Object, 'value']])
  .Method(Public, Void, 'Insert', [
    [Number, 'index'],
    [Object, 'value'],
  ])
  .Method(Public, Boolean, 'Remove', [[Object, 'value']])
  .Method(Public, Void, 'RemoveAt', [[Number, 'index']])
  .Method(Public, Object, 'get_Item', [[Number, 'index']])
  .Method(Public, Void, 'set_Item', [
    [Number, 'index'],
    [Object, 'value'],
  ])
  .Property(Public, Boolean, 'IsReadOnly')
  .Property(Public, Boolean, 'IsFixedSize')
  .EndInterface();
const T = GType('T');
export const enumerator = Interface([parameter('T')], 'IEnumerator')
  .Implements(IEnumerator)
  .Property(Public, T, 'Current')
  .EndInterface();
export const enumerable = Interface([parameter('T')], 'IEnumerable')
  .Implements(IEnumerable)
  .Method(Public, ClassOf(enumerator, T), 'GetEnumerator')
  .EndInterface();
export const collection = Interface([parameter('T')], 'ICollection')
  .Implements(ClassOf(enumerable, T))
  .Implements(ICollection)
  .Method(Public, Number, 'Add', [[T, 'value']])
  .Method(Public, Void, 'Clear')
  .Method(Public, Boolean, 'Contains', [[T, 'value']])
  .Method(Public, Boolean, 'Remove', [[T, 'value']])
  .EndInterface();
export const list = Interface([parameter('T')], 'IList')
  .Implements(ClassOf(collection, T))
  .Implements(IList)
  .Method(Public, Number, 'IndexOf', [[T, 'value']])
  .Method(Public, Void, 'Insert', [
    [Number, 'index'],
    [T, 'value'],
  ])
  .Method(Public, T, 'get_Item', [[Number, 'index']])
  .Method(Public, Void, 'set_Item', [
    [Number, 'index'],
    [T, 'value'],
  ])
  .EndInterface();
