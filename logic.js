/*
 * Core logic for the Student Event Seat Reservation feature.
 * Pure functions only: no DOM, no network, no storage.
 * Works in the browser (global "SeatLogic") and in Node (module.exports).
 */
(function (root) {
  'use strict';

  var MAX_SEATS_PER_REQUEST = 3;
  var STUDENT_CODE_PATTERN = /^S\d{4}$/;
  var DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

  // Fictional sample data (no real people or events).
  var SAMPLE_EVENTS = [
    { id: 'E1', title: 'Intro to AI Workshop', date: '2026-12-05', deadline: '2026-12-03', capacity: 20, registered: 18 },
    { id: 'E2', title: 'Hackathon Kick-off', date: '2026-12-10', deadline: '2026-12-08', capacity: 50, registered: 50 },
    { id: 'E3', title: 'Career Fair Prep', date: '2026-11-28', deadline: '2026-11-25', capacity: 30, registered: 10 }
  ];

  function createInitialState() {
    return {
      events: SAMPLE_EVENTS.map(function (e) { return Object.assign({}, e); }),
      reservations: []
    };
  }

  // ---------- Input validation ----------
  // Fix 1 (review finding F1): the regex alone accepted impossible dates such as
  // 2026-02-30 or 2026-00-00, and 2026-00-00 even bypassed the deadline rule.
  function isRealDate(text) {
    if (!DATE_PATTERN.test(text)) return false;
    var y = Number(text.slice(0, 4)), m = Number(text.slice(5, 7)), d = Number(text.slice(8, 10));
    var dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function validateRequest(request) {
    // Fix 2 (review finding F2): a missing request returns a validation error instead of throwing.
    if (!request || typeof request !== 'object') {
      return { ok: false, code: 'INVALID_REQUEST', message: 'Request data is missing.' };
    }
    var code = String(request.studentCode == null ? '' : request.studentCode).trim();
    if (!STUDENT_CODE_PATTERN.test(code)) {
      return { ok: false, code: 'INVALID_STUDENT_CODE', message: 'Student code must look like S1234 (S + 4 digits).' };
    }
    var seatsText = String(request.seats == null ? '' : request.seats).trim();
    var seats = Number(seatsText);
    if (seatsText === '' || !Number.isInteger(seats) || seats < 1) {
      return { ok: false, code: 'INVALID_SEATS', message: 'Seats must be a whole number of at least 1.' };
    }
    if (seats > MAX_SEATS_PER_REQUEST) {
      return { ok: false, code: 'TOO_MANY_SEATS', message: 'You can reserve at most ' + MAX_SEATS_PER_REQUEST + ' seats per request.' };
    }
    var today = String(request.today == null ? '' : request.today).trim();
    if (!isRealDate(today)) {
      return { ok: false, code: 'INVALID_DATE', message: 'Today must be a real calendar date in YYYY-MM-DD format.' };
    }
    return { ok: true, value: { studentCode: code, seats: seats, eventId: request.eventId, today: today } };
  }

  // ---------- Core rules ----------
  function remainingSeats(event) {
    return event.capacity - event.registered;
  }

  /**
   * Try to reserve seats. Returns { result, state }.
   * The input state is never mutated; a new state is returned only on success.
   */
  function reserve(state, request) {
    // Fix 2 (review finding F3): a broken state returns a structured failure instead of throwing.
    if (!state || !Array.isArray(state.events) || !Array.isArray(state.reservations)) {
      return { result: failure('INVALID_STATE', 'Event data is not available. Please reset the sample data.'), state: state };
    }
    var v = validateRequest(request);
    if (!v.ok) return { result: failure(v.code, v.message), state: state };
    var req = v.value;

    var event = state.events.find(function (e) { return e.id === req.eventId; });
    if (!event) return { result: failure('UNKNOWN_EVENT', 'Please choose an event from the list.'), state: state };

    if (req.today > event.deadline) {
      return { result: failure('DEADLINE_PASSED', 'Registration for "' + event.title + '" closed on ' + event.deadline + '.'), state: state };
    }
    var duplicate = state.reservations.some(function (r) {
      return r.eventId === event.id && r.studentCode === req.studentCode;
    });
    if (duplicate) {
      return { result: failure('DUPLICATE', req.studentCode + ' already has a reservation for this event.'), state: state };
    }
    var left = remainingSeats(event);
    if (req.seats > left) {
      return { result: failure('NOT_ENOUGH_SEATS', 'Only ' + left + ' seat(s) left for "' + event.title + '".', left), state: state };
    }

    var newEvents = state.events.map(function (e) {
      return e.id === event.id ? Object.assign({}, e, { registered: e.registered + req.seats }) : e;
    });
    var newState = {
      events: newEvents,
      reservations: state.reservations.concat([{ eventId: event.id, studentCode: req.studentCode, seats: req.seats }])
    };
    return {
      result: { ok: true, code: 'RESERVED', message: req.seats + ' seat(s) reserved for ' + req.studentCode + ' at "' + event.title + '".', remaining: left - req.seats },
      state: newState
    };
  }

  function failure(code, message, remaining) {
    var r = { ok: false, code: code, message: message };
    if (remaining !== undefined) r.remaining = remaining;
    return r;
  }

  var api = {
    MAX_SEATS_PER_REQUEST: MAX_SEATS_PER_REQUEST,
    SAMPLE_EVENTS: SAMPLE_EVENTS,
    createInitialState: createInitialState,
    isRealDate: isRealDate,
    validateRequest: validateRequest,
    remainingSeats: remainingSeats,
    reserve: reserve
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SeatLogic = api;
})(this);
