import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ConsoleBuffer } from './consoleBuffer.mts';
import { Interpreter } from './core/execute.mts';

void test('INPUT follows Locate and Print, then advances the shared cursor', async () => {
  const screen = new ConsoleBuffer();
  const answers = ['ABC', '12'];
  const positions: number[][] = [];
  const vm = new Interpreter({
    output: (packet) => screen.write(packet),
    input(message, complete, scope, showMark) {
      const edit = screen.beginInput(scope, message, showMark, complete);
      positions.push([scope.Csrlin(), scope.Pos()]);
      queueMicrotask(() => {
        const value = answers.shift()!;
        edit.submit(value);
      });
    },
  });
  await vm.runAsync(
    'Locate 3,5:Print "X";:Input "A";a$:Input "B:",b$:Print a$;b$;Csrlin;Pos(0)'
  );
  assert.deepEqual(positions, [
    [3, 9],
    [4, 3],
  ]);
  assert.deepEqual(screen.text.split('\n').slice(2, 5), [
    '    XA? ABC',
    'B:12',
    'ABC12 5  9 ',
  ]);
});

void test('editing at an existing position preserves the cells outside the edit', () => {
  const screen = new ConsoleBuffer();
  screen.write({ op: 1, row: 0, col: 0, text: 'abcdef' });
  const preview = (value: string) => {
    const [prefix, suffix] = screen.around(0, 2, value.length);
    return (prefix + value + suffix).split('\n')[0];
  };
  assert.equal(preview('XY'), 'abXYef');
  assert.equal(preview('X'), 'abXdef');
  assert.equal(preview(''), 'abcdef');
  assert.equal(screen.text.split('\n')[0], 'abcdef');
});

void test('bottom row input wraps without moving the status message', () => {
  const screen = new ConsoleBuffer();
  screen.write({ op: 3, row: 0, col: 0, text: 'status' });
  const [prefix, suffix] = screen.around(23, 58, 4);
  assert.equal(prefix, '\n'.repeat(22) + ' '.repeat(58));
  assert.equal(suffix, '\nstatus');
  const pos = screen.write({ op: 1, row: 23, col: 58, text: 'abcd\n' });
  assert.deepEqual(pos, { row: 23, col: 0 });
  assert.deepEqual(screen.text.split('\n').slice(-4), [
    ' '.repeat(58) + 'ab',
    'cd',
    '',
    'status',
  ]);
});

void test('stopping a pending input closes the editor without submitting', async () => {
  let cancelled = 0;
  const vm = new Interpreter({
    input(_message, _complete, _scope, showMark) {
      assert.equal(showMark, true);
    },
    cancelInput() {
      cancelled++;
    },
  });
  const run = vm.runAsync('Input a$:Print "unexpected"');
  vm.stop();
  assert.equal(await run, '');
  assert.equal(cancelled, 1);
});
