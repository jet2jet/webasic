import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  RunBasic,
  StopBasic,
  IsBasicRunning,
  SetNeedDoEvents,
  PreProcessBasicInputChar,
} from './api.mts';
import { getCurrentFileContext } from './context/fileContext.mts';
import BasicError from './error/BasicError.mts';

void test('replacing a suspended run cannot stop its successor', async () => {
  const a = RunBasic('do:loop');
  const b = RunBasic('doevents:print "new"');
  assert.ok(IsBasicRunning());
  assert.equal(getCurrentFileContext(), null);
  assert.equal(await a, '');
  assert.equal(await b, 'new\n');
  assert.equal(IsBasicRunning(), false);
});
void test('automatic event polling and cancellation', async () => {
  SetNeedDoEvents(true);
  try {
    let calls = 0;
    const text = await RunBasic('do:loop', {
      doevents() {
        calls++;
        StopBasic();
      },
    });
    assert.equal(calls, 1);
    assert.equal(text, '');
  } finally {
    SetNeedDoEvents(false);
  }
});
void test('keyboard event resumes through GoSub', async () => {
  const run = RunBasic(
    'on key(1) gosub key1:key(1) on:doevents:end\nkey1: print "F1":return'
  );
  assert.equal(PreProcessBasicInputChar('\0;'), true);
  assert.equal(await run, 'F1\n');
});
void test('error callbacks get the original source line', async () => {
  let reported: unknown;
  await RunBasic('print 1\nprint 1/0', {
    error(e) {
      reported = e;
    },
  });
  assert.ok(reported instanceof BasicError);
  assert.equal(reported.line, 2);
  assert.equal(reported.code, 11);
  assert.equal(IsBasicRunning(), false);
});
