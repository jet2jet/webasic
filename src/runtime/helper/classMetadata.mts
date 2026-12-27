import type AnyParameters from '../../types/AnyParameters.mts';
import type BaseType from '../types/BaseType.mts';
import type Type from '../types/Type.mts';
import type TypeClass from '../types/TypeClass.mts';
import { Builtins } from './builtinMethods.mts';
import { _setInternalProperty } from './defineProperty.mts';
import inheritClass from './inheritClass.mts';

export function defineClassAttrsWithTypeObject<
  T extends { new (...args: AnyParameters): BaseType; prototype: BaseType },
  TBase extends BaseType,
>(
  t: Type,
  classObj: T,
  typeName: string,
  parent: TypeClass | null = null
): asserts classObj is T & TypeClass<InstanceType<T>> {
  const tc = classObj as unknown as TypeClass<InstanceType<T>>;
  _setInternalProperty(t, '.$referringDefClass', tc);
  tc.GetType = () => t;
  tc.prototype.GetType = () => t;
  new Builtins(tc).method('GetType', (value) => value === t);
  new Builtins(tc.prototype).method('GetType', (value) => value === t);
  _setInternalProperty(tc, '.$class_name', typeName);
  _setInternalProperty(tc, '.$_stype', t);
  _setInternalProperty(tc, '.$memberInfos', []); // array of _InternalMemberInfo
  _setInternalProperty(tc, '.$vfList', []);
  // _setInternalProperty(tc, ".$classAttr", attrs ? appendArrayToArray([], attrs) : []);
  _setInternalProperty(tc, '.$friendClasses', []);
  _setInternalProperty(tc, '.$specializedTypes', null);
  _setInternalProperty(tc, '.$classAttr', []);

  _setInternalProperty(tc, '_getClassObj', () => tc);

  _setInternalProperty(tc.prototype, '.$class_name', typeName);
  _setInternalProperty(tc.prototype, '.$parentConsMode', false);
  _setInternalProperty(tc.prototype, '.$defClass', tc);
  _setInternalProperty(tc.prototype, '.$forceClass', tc);
  _setInternalProperty(tc, 'getFullName', function (this: TypeClass<TBase>) {
    let r = '';
    if (
      this._parent != null &&
      typeof this._parent.getFullName === 'function'
    ) {
      r = this._parent.getFullName() + '.';
    }
    return r + this['.$class_name'];
  });
  tc.toString = function () {
    return '[DefClass ' + this.getFullName() + ']';
  };
  _setInternalProperty(tc, '_isClassDef', true);
  _setInternalProperty(tc, '_parent', parent);
  // _inheritance === [<object{defClass, parentCtorArgs}>]
  // t._inheritance = [{ defClass: System.Object, parentCtorArgs: null }];
  _setInternalProperty(tc, '_inheritance', []);
  // _childClasses === [defClass, ...]
  _setInternalProperty(tc, '_childClasses', []);
  // used by InheritClass
  // t._getPrototypeMode = false;
  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
  _setInternalProperty(tc, '_methods', Object.create(null));
  // // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  // tc._methods['.$methodList'] = Object.create(null);
  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
  _setInternalProperty(tc, '_staticMethods', Object.create(null));
  // // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  // tc._staticMethods['.$methodList'] = Object.create(null);

  if (parent != null) {
    inheritClass(tc, [parent]);
  }
}
