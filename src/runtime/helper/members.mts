// Keep the BASIC lookup table separate from JavaScript's prototype properties.
const names = new WeakMap<object, Map<string, string>>();
export function expose(target: object, name: string): void {
  const members = names.get(target) ?? new Map<string, string>();
  members.set(name.toLowerCase(), name);
  names.set(target, members);
}
export function member(target: object, name: string): string | undefined {
  let owner: object | null = target;
  while (owner != null) {
    const result = names.get(owner)?.get(name);
    if (result != null) {
      return result;
    }
    owner = Object.getPrototypeOf(owner) as object | null;
  }
  return undefined;
}

// Forward through the constructor so static storage and the method receiver are shared.
export function shareStatic(cls: { prototype: object }, key: string): void {
  const proto = cls.prototype;
  if (key in proto) {
    return;
  }
  expose(proto, key);
  Object.defineProperty(proto, key, {
    configurable: true,
    get() {
      const value: unknown = Reflect.get(cls, key);
      return typeof value === 'function' ? (value.bind(cls) as unknown) : value;
    },
  });
}
