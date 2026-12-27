import { Builtins, text } from '../helper/builtinMethods.mts';
import { defineClassAttrsWithTypeObject } from '../helper/classMetadata.mts';
import BaseType from './BaseType.mts';
import type TypeClass from './TypeClass.mts';

export default class Type extends BaseType<typeof Type> {
  public readonly '.$referringDefClass': TypeClass;

  private readonly _typeName: string;

  constructor(typeName: string) {
    super();
    this._typeName = typeName;
  }

  public get_Name(): string {
    return this._typeName;
  }

  public _getClassObj(): TypeClass {
    return this['.$referringDefClass'];
  }
}

defineClassAttrsWithTypeObject(new Type('BaseType'), BaseType, 'BaseType');
const _typeType = new Type('Type');
defineClassAttrsWithTypeObject(_typeType, Type, 'Type', BaseType);

new Builtins(Type.prototype).method('get_Name', text);
