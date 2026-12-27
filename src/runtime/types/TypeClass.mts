import type AnyParameters from '../../types/AnyParameters.mts';
import type { MethodInfo } from '../helper/defineMethod.mts';
import type { Attribute } from './attributes.mts';
import type BaseType from './BaseType.mts';
import type { GTypeValue } from './GType.mts';
import type InheritanceData from './InheritanceData.mts';
import type Type from './Type.mts';

export type SpecializedTypeValue = TypeClass | GTypeValue;

interface TypeClassMetaData {
  GetType(): Type;
  _inheritance: InheritanceData[];
  '.$_stype': Type;
  '.$class_name': string;
  '.$memberInfos': never[];
  '.$vfList': never[];
  '.$classAttr': Attribute[];
  '.$friendClasses': TypeClass[];
  '.$specializedTypes': readonly SpecializedTypeValue[] | null;
  '.$isSpecializedClassDef'?: boolean;
  '.$baseClassDef'?: TypeClass;
  _getClassObj(): TypeClass;
  getFullName(): string;
  _parent: TypeClass | null;
  _isClassDef: boolean;
  _childClasses: TypeClass[];
  _methods: Record<string, MethodInfo>;
  _staticMethods: Record<string, MethodInfo>;
}

export default interface TypeClass<
  TThis extends BaseType = BaseType,
> extends TypeClassMetaData {
  new (...args: AnyParameters): TThis;
  prototype: TThis;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface Function extends TypeClassMetaData {}
}
