import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, Script } from 'node:vm';
import { runBasic } from './execute.mts';

// The legacy scripts require non-strict globals. Isolate each run from the application and other tests.
const files = ['stdlib', 'error', 'core'].map((name) => {
  return new URL(
    '../../reference/original/webasic.' + name + '.js',
    import.meta.url
  );
});
const scripts = files.every((file) => existsSync(file))
  ? files.map(
      (file) =>
        new Script(readFileSync(file, 'utf8'), { filename: file.pathname })
    )
  : [];
const runner = new Script(`
 BasicInitialize();
 var result='';
 RunBasic(source,{
 output:function(packet){
 if(packet.op===1)result+=packet.text;
 return {col:packet.col+String(packet.text).length,row:packet.row};
 },
 error:function(error){throw error;}
 });
 result;
`);
function original(source: string): string {
  const ctx = createContext({
    source,
    setTimeout: (fn: () => void) => fn(),
    clearTimeout: () => undefined,
  });
  for (const script of scripts) {
    script.runInContext(ctx, { timeout: 3000 });
  }
  return runner.runInContext(ctx, { timeout: 3000 }) as string;
}
// Reference scripts are gitignored. Always verify the captured outputs on a clean checkout.
for (const [source, expected] of [
  ['Print 1+2', ' 3 \n'],
  ['Print System.Int32.MaxValue.GetType()', 'Int32\n'],
  ['Dim s As String\ns="abc"\nPrint s.Clone()', 'abc\n'],
  ['Print Left$("abcd",2);Mid$("abcd",2,2)', 'abbc\n'],
  ['For i=1 To 3\nPrint i;\nNext i', ' 1  2  3 '],
  ['Dim x As Long\nPrint x.GetType()', 'Int32\n'],
  [
    'Type Point\nx As Long\nEnd Type\nDim p(2) As Point\np(1).x=5\nPrint p(1).x',
    ' 5 \n',
  ],
  ['Print "a";Str$(123)', 'a 123\n'],
  ['Print 3 Mod 2', ' 1 \n'],
  ['Print 1<2', 'True\n'],
  ['Print System.UInt32.MaxValue', ' 4294967295 \n'],
  ['Dim a(2) As Integer\na(1)=42\nPrint a(1)', ' 42 \n'],
] as const) {
  void test('original JS output: ' + source.split('\n')[0], () => {
    if (scripts.length) {
      assert.equal(original(source), expected);
    }
    assert.equal(runBasic(source), expected);
  });
}
