import type AnyParameters from '../../types/AnyParameters.mts';
import type BaseType from '../types/BaseType.mts';
import Type from '../types/Type.mts';
import type TypeClass from '../types/TypeClass.mts';
import { defineClassAttrsWithTypeObject } from './classMetadata.mts';
export { defineClassAttrsWithTypeObject };
export default function defineClassAttrs<
  T extends { new (...args: AnyParameters): TBase; prototype: TBase },
  TBase extends BaseType,
>(
  classObj: T,
  typeName: string,
  parent: TypeClass | null = null
): asserts classObj is T & TypeClass<TBase> {
  const t = new Type(typeName);
  defineClassAttrsWithTypeObject(t, classObj, typeName, parent);
}
