const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

const TODAY = '2026-11-26';
const req = (o) => Object.assign({ today: TODAY, eventId: 'E1', studentCode: 'S1001', seats: '1' }, o);

test('T1 normal reservation succeeds and lowers remaining seats', () => {
  const { result, state } = L.reserve(L.createInitialState(), req({}));
  assert.equal(result.code, 'RESERVED');
  assert.equal(result.remaining, 1);
  assert.equal(state.events[0].registered, 19);
});

test('T2 boundary: reserving exactly the remaining seats succeeds', () => {
  const { result } = L.reserve(L.createInitialState(), req({ seats: '2' }));
  assert.equal(result.code, 'RESERVED');
  assert.equal(result.remaining, 0);
});

test('T3 more seats than remaining is rejected', () => {
  const { result } = L.reserve(L.createInitialState(), req({ seats: '3' }));
  assert.equal(result.code, 'NOT_ENOUGH_SEATS');
});

test('T4 boundary: 0 seats is invalid', () => {
  assert.equal(L.reserve(L.createInitialState(), req({ seats: '0' })).result.code, 'INVALID_SEATS');
});

test('T5 boundary: 4 seats is too many', () => {
  assert.equal(L.reserve(L.createInitialState(), req({ seats: '4' })).result.code, 'TOO_MANY_SEATS');
});

test('T6 malformed student code (HTML) is rejected', () => {
  assert.equal(L.reserve(L.createInitialState(), req({ studentCode: '<b>S1</b>' })).result.code, 'INVALID_STUDENT_CODE');
});

test('T7 deadline passed is rejected', () => {
  assert.equal(L.reserve(L.createInitialState(), req({ eventId: 'E3' })).result.code, 'DEADLINE_PASSED');
});

test('T8 repeated reservation by the same student is rejected and changes nothing', () => {
  const first = L.reserve(L.createInitialState(), req({}));
  const second = L.reserve(first.state, req({}));
  assert.equal(second.result.code, 'DUPLICATE');
  assert.equal(second.state, first.state);
  assert.equal(second.state.events[0].registered, 19);
});

test('T9 full event is rejected', () => {
  assert.equal(L.reserve(L.createInitialState(), req({ eventId: 'E2' })).result.code, 'NOT_ENOUGH_SEATS');
});

test('T10 failed requests never mutate the input state', () => {
  const s = L.createInitialState();
  const snapshot = JSON.stringify(s);
  L.reserve(s, req({ seats: '9' }));
  L.reserve(s, req({ eventId: 'E2' }));
  assert.equal(JSON.stringify(s), snapshot);
});

test('sample data is copied, not shared', () => {
  const s = L.createInitialState();
  L.reserve(s, req({}));
  assert.equal(L.SAMPLE_EVENTS[0].registered, 18);
});

// ---- Regression tests added after the agentic code review ----
test('R1 impossible calendar date 2026-02-30 is rejected', () => {
  assert.equal(L.reserve(L.createInitialState(), req({ today: '2026-02-30' })).result.code, 'INVALID_DATE');
});

test('R2 impossible date 2026-00-00 cannot bypass the deadline rule', () => {
  assert.equal(L.reserve(L.createInitialState(), req({ today: '2026-00-00', eventId: 'E3' })).result.code, 'INVALID_DATE');
});

test('R3 boundary: reserving on the deadline day itself is allowed', () => {
  assert.equal(L.reserve(L.createInitialState(), req({ today: '2026-12-03' })).result.code, 'RESERVED');
});

test('R4 missing request returns INVALID_REQUEST instead of throwing', () => {
  assert.equal(L.validateRequest(null).code, 'INVALID_REQUEST');
  assert.equal(L.reserve(L.createInitialState(), undefined).result.code, 'INVALID_REQUEST');
});

test('R5 broken state returns INVALID_STATE instead of throwing', () => {
  assert.equal(L.reserve(null, req({})).result.code, 'INVALID_STATE');
  assert.equal(L.reserve({}, req({})).result.code, 'INVALID_STATE');
});
