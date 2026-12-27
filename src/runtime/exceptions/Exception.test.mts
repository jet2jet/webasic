import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as System from '../System.mts';
void test('derived exceptions forward every overload and preserve their identity', () => {
  const cause = new System.Exception('cause');
  assert.equal(cause.InnerException, null);
  for (const [name, ctor] of Object.entries(System)) {
    if (!name.endsWith('Exception') || typeof ctor !== 'function') {
      continue;
    }
    const ErrorType = ctor as new (...args: unknown[]) => System.Exception;
    assert.equal(new ErrorType().Name, name);
    for (const message of ['outer', new System.String('outer')]) {
      assert.equal(new ErrorType(message).Message, 'outer');
      const error = new ErrorType(message, cause);
      assert.ok(error instanceof Error);
      assert.ok(error instanceof System.Exception);
      assert.equal(error.InnerException, cause);
      assert.equal(error.InnerException.Message, 'cause');
      error.Message = 'changed';
      assert.equal(error.toString(), name + ': changed');
      assert.equal(Reflect.set(error, 'Name', 'other'), false);
    }
    assert.throws(() => new ErrorType(1), TypeError);
  }
  assert.ok(
    new System.OverflowException() instanceof System.ArithmeticException
  );
  assert.ok(
    new System.ArgumentNullException() instanceof System.ArgumentException
  );
});
