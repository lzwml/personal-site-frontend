import test from 'node:test';
import assert from 'node:assert/strict';
import { captureCode } from './qq-login';

test('accepts only the expected QQ authorization callback', () => {
  assert.equal(captureCode('auth://tauth.qq.com/?code=abc123&state=x'), 'abc123');
  assert.equal(captureCode('https://tauth.qq.com/?code=abc123'), 'abc123');
  assert.equal(captureCode('https://openmobile.qq.com/oauth?redirect=tauth.qq.com&code=abc123'), 'abc123');
  assert.equal(captureCode('https://other.example/?code=abc123'), null);
  assert.equal(captureCode('auth://tauth.qq.com/?state=x'), null);
});
