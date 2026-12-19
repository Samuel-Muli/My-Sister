import assert from 'node:assert/strict';
import test from 'node:test';
import '../scripts/calendar.js';


const check = date => birthdayAt(date, { month: 4, day: 7 });
test('count down to local midnight without showing zero too early', () => {
  assert.deepEqual(check(new Date(2026, 3, 5, 20, 14, 8)).parts, [1, 3, 45, 52]);
  assert.deepEqual(check(new Date(2026, 3, 6, 23, 59, 59, 999)).parts, [0, 0, 0, 1]);
});
test('optional fine timer keeps milliseconds in sync', () => {
  const before = new Date(2027, 3, 6, 23, 59, 59, 983);
  assert.deepEqual(birthdayAt(before, { month: 4, day: 7 }, true).parts, [0, 0, 0, 0, 17]);
});
test('celebrate for the entire local birthday, including leap years', () => {
  for (const year of [2025, 2026, 2028, 2030]) {
    assert.equal(check(new Date(year, 3, 7)).celebrating, true);
    assert.equal(check(new Date(year, 3, 7, 23, 59, 59, 999)).celebrating, true);
    assert.equal(check(new Date(year, 3, 8)).date.getFullYear(), year + 1);
  }
});
test('cross December and handle a configured February 29', () => {
  assert.equal(check(new Date(2026, 11, 31)).date.getFullYear(), 2027);
  const leap = { month: 2, day: 29 };
  assert.equal(birthdayAt(new Date(2027, 1, 28), leap).celebrating, true);
  assert.equal(birthdayAt(new Date(2028, 1, 28), leap).celebrating, false);
});
