import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runBasic } from './execute.mts';
void test('nearest unmatched If owns Else across statement separators', () => {
  for (const [a, b, n] of [
    [1, 0, 2],
    [1, 1, 1],
    [0, 1, 3],
  ] as const) {
    assert.equal(
      runBasic(
        'if ' + a + ' then if ' + b + ' then print 1 else print 2 else print 3'
      ),
      ' ' + n + ' \n'
    );
  }
  assert.equal(
    runBasic(
      'if 0 then print 1 else if 1 then print "a";:print "b" else print 3'
    ),
    'ab\n'
  );
});
for (const code of [
  'if 1 then else print 2',
  'sub change(time$):end sub',
  'select case 1:case else bad:end select',
  'while:wend',
  'if 1 then print 2 else',
  'if 1 then print 1 else print 2 else print 3',
  'if 1 then:else bad:end if',
  'select case 1:case else:case 2:end select',
]) {
  void test(code, () => assert.throws(() => runBasic(code), { code: 2 }));
}
for (const code of [
  'date$="abc"',
  'time$="xyz"',
  'let timer=1',
  'dim sin',
  'const true=0',
  'for len=1 to 2:next',
]) {
  void test(code, () => assert.throws(() => runBasic(code), { code: 383 }));
}
