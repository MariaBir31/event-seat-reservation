/* User-facing output: reads the form, calls SeatLogic, renders the result. */
(function () {
  'use strict';
  var state = SeatLogic.createInitialState();

  var form = document.getElementById('reserve-form');
  var eventSelect = document.getElementById('event');
  var result = document.getElementById('result');
  var tableBody = document.getElementById('events-body');
  var resetBtn = document.getElementById('reset');

  function fillEvents() {
    eventSelect.innerHTML = '';
    state.events.forEach(function (e) {
      var opt = document.createElement('option');
      opt.value = e.id;
      opt.textContent = e.title + ' (' + e.date + ')';
      eventSelect.appendChild(opt);
    });
  }

  function renderTable() {
    tableBody.innerHTML = '';
    state.events.forEach(function (e) {
      var tr = document.createElement('tr');
      [e.title, e.date, e.deadline, e.capacity, e.registered, SeatLogic.remainingSeats(e)].forEach(function (val) {
        var td = document.createElement('td');
        td.textContent = String(val); // textContent: never interpreted as HTML
        tr.appendChild(td);
      });
      tableBody.appendChild(tr);
    });
  }

  function showResult(r) {
    result.className = 'result ' + (r.ok ? 'ok' : 'fail');
    result.textContent = (r.ok ? '✅ ' : '❌ ') + r.code + ' – ' + r.message;
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var out = SeatLogic.reserve(state, {
      today: document.getElementById('today').value,
      eventId: eventSelect.value,
      studentCode: document.getElementById('student').value,
      seats: document.getElementById('seats').value
    });
    state = out.state;
    showResult(out.result);
    renderTable();
  });

  resetBtn.addEventListener('click', function () {
    state = SeatLogic.createInitialState();
    result.className = 'result';
    result.textContent = 'Sample data restored. No reservation yet.';
    renderTable();
  });

  fillEvents();
  renderTable();
})();
