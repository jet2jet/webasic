import type Type from './Type.mts';
import type TypeClass from './TypeClass.mts';

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
class BaseType<T = unknown> {
  public readonly '.$__instanceType'!: T;

  public toString(): string {
    const type = this.GetType();
    return `[Object ${type.get_Name()}]`;
  }

  public GetType(): Type {
    const ctor = this.constructor;
    if ('GetType' in ctor && typeof ctor.GetType === 'function') {
      return ctor.GetType();
    }
    return (BaseType as TypeClass).GetType();
  }
}

// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
interface BaseType {
  '.$class_name': string;
  '.$parentConsMode': boolean;
  '.$defClass': TypeClass;
  '.$forceClass': TypeClass;
}

export default BaseType;
