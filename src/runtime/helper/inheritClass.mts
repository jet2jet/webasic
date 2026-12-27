import type InheritanceData from '../types/InheritanceData.mts';
import type TypeClass from '../types/TypeClass.mts';

export default function inheritClass<T extends TypeClass>(
  classObj: T,
  inheritances: readonly TypeClass[]
): void {
  for (const c of inheritances) {
    const data: InheritanceData = { defClass: c };
    classObj._inheritance.push(data);
  }
}
