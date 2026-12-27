abstract class Accessor {
  private readonly name: string;
  constructor(name: string) {
    this.name = name;
  }
  public toString(): string {
    return `[${this.name}]`;
  }
}

class PublicAccessor extends Accessor {
  constructor() {
    super('Public');
  }
}
export const Public = new PublicAccessor();

class ProtectedAccessor extends Accessor {
  constructor() {
    super('Protected');
  }
}
export const Protected = new ProtectedAccessor();

class PrivateAccessor extends Accessor {
  constructor() {
    super('Private');
  }
}
export const Private = new PrivateAccessor();

export function isAccessor(
  access: unknown
): access is typeof Public | typeof Protected | typeof Private {
  return access === Public || access === Protected || access === Private;
}

export type Accessors = typeof Public | typeof Protected | typeof Private;
