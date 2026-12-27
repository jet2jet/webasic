import type TypeClass from './TypeClass.mts';

export abstract class Attribute {
  private readonly name: string;
  constructor(name: string) {
    this.name = name;
  }
  public toString(): string {
    return `[${this.name}]`;
  }
}

// -------------------- simple attributes --------------------

class StaticAttributeClass extends Attribute {
  constructor() {
    super('StaticAttribute');
  }
}
export const StaticAttribute = new StaticAttributeClass();
export { StaticAttribute as Static };

class VirtualAttributeClass extends Attribute {
  constructor() {
    super('VirtualAttribute');
  }
}
export const VirtualAttribute = new VirtualAttributeClass();
export { VirtualAttribute as Virtual };

class AbstractAttributeClass extends Attribute {
  constructor() {
    super('AbstractAttribute');
  }
}
export const AbstractAttribute = new AbstractAttributeClass();
export { AbstractAttribute as Abstract };

class SealedAttributeClass extends Attribute {
  constructor() {
    super('SealedAttribute');
  }
}
export const SealedAttribute = new SealedAttributeClass();
export { SealedAttribute as Sealed };

class OptionalAttributeClass extends Attribute {
  constructor() {
    super('OptionalAttribute');
  }
}
export const OptionalAttribute = new OptionalAttributeClass();
export { OptionalAttribute as Optional };

class ByRefAttributeClass extends Attribute {
  constructor() {
    super('ByRefAttribute');
  }
}
export const ByRefAttribute = new ByRefAttributeClass();
export { ByRefAttribute as ByRef };

// -------------------- functions --------------------

export function hasAttr(
  arr: Attribute[] | null | undefined,
  attr: Attribute
): Attribute | null {
  if (arr == null) {
    return null;
  }
  for (const a of arr) {
    if (a === attr) {
      return attr;
    }
  }
  return null;
}

export function addAttrToClass(defClass: TypeClass, attr: Attribute): void {
  defClass['.$classAttr'].push(attr);
}
