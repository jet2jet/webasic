const special = new Map(
  Object.entries({ ArrowUp: 72, ArrowLeft: 75, ArrowRight: 77, ArrowDown: 80 })
);
export function keySequence(key: string): string {
  if (key.length === 1) {
    return key;
  }
  const number = Number(key.slice(1));
  const code = /^F([1-9]|1[0-2])$/.test(key)
    ? number + (number <= 10 ? 58 : 122)
    : special.get(key);
  return code == null ? '' : String.fromCharCode(0, code);
}
