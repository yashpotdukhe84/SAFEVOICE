const {test} = require('node:test');
const assert = require('node:assert/strict');
const {isValidPhone, normalizePhone, canArm} = require('../src/safety/validation.ts');
test('normalizes international number', () => assert.equal(normalizePhone(' +91 (98765) 43210 '), '+919876543210'));
test('rejects invalid contacts', () => {
  for (const number of ['', '112', '1234567', '1234567890123456', '+91abc12345', '12345,67890']) assert.equal(isValidPhone(number), false);
});
test('valid contact and consent gate', () => {
  assert.equal(canArm('+919876543210', false, true), true);
  assert.equal(canArm('+919876543210', true, true), false);
  assert.equal(canArm('+919876543210', false, false), false);
});
