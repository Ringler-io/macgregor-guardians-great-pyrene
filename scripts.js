/* MacGregor Guardians — interest list form */
(function () {
  'use strict';

  var ENDPOINT = '/_ringler/collect/interest';
  var ENTRIES = '/_ringler/entries/interest';

  var form = document.getElementById('interest-form');
  var done = document.getElementById('interest-done');
  var errorEl = document.getElementById('interest-error');
  var submitBtn = document.getElementById('interest-submit');
  var countEl = document.getElementById('interest-count');
  var countText = document.getElementById('interest-count-text');
  var countDoneEl = document.getElementById('interest-count-done');
  var countDoneText = document.getElementById('interest-count-text-done');

  var count = null;

  function familiesLabel(n) {
    return n + (n === 1 ? ' family' : ' families') + ' on the interest list';
  }

  function renderCount() {
    if (count === null) return;
    var text = familiesLabel(count);
    if (countText) countText.textContent = text;
    if (countEl) countEl.hidden = false;
    if (countDoneText) countDoneText.textContent = text;
    if (countDoneEl) countDoneEl.hidden = false;
  }

  function showDone() {
    if (form) form.hidden = true;
    if (done) {
      done.hidden = false;
      renderCount();
    }
  }

  function showError(msg) {
    if (!errorEl) return;
    errorEl.textContent = msg || 'Something went wrong. Please try again or call 307-207-4976.';
    errorEl.hidden = false;
  }

  function loadEntries() {
    fetch(ENTRIES, { headers: { accept: 'application/json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('bad status');
        return res.json();
      })
      .then(function (data) {
        if (typeof data.count === 'number') {
          count = data.count;
          renderCount();
        }
        if (data.closed) {
          if (form) {
            form.innerHTML =
              '<h3 class="form-title">The interest list is closed</h3>' +
              '<p class="form-lede">We are not taking new sign-ups for future litters right now. Please call <a href="tel:+13072074976">307-207-4976</a> with any questions.</p>';
          }
          if (done) done.hidden = true;
        }
      })
      .catch(function () {
        /* Count is optional; leave it hidden if unavailable. */
      });
  }

  // No-JavaScript fallback returns to the page with ?sent=interest
  try {
    var params = new URLSearchParams(window.location.search);
    if (params.get('sent') === 'interest') {
      showDone();
      if (window.history && window.history.replaceState) {
        params.delete('sent');
        var qs = params.toString();
        window.history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : '') + window.location.hash);
      }
    }
  } catch (e) {
    /* ignore */
  }

  loadEntries();

  if (!form) return;

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (errorEl) errorEl.hidden = true;

    var hp = form.querySelector('input[name="_hp"]');
    if (hp && hp.value) return; // honeypot filled — quietly ignore

    var name = (form.elements['name'].value || '').trim();
    var phone = (form.elements['phone'].value || '').trim();
    var email = (form.elements['email'].value || '').trim();
    var interest = form.elements['interest-choice'] ? form.elements['interest-choice'].value : '';
    var message = (form.elements['message'].value || '').trim();

    if (!name) {
      showError('Please tell us your name.');
      form.elements['name'].focus();
      return;
    }

    var fullMessage = interest ? 'Interested in: ' + interest + (message ? '\n' + message : '') : message;

    var payload = {
      name: name,
      email: email,
      phone: phone,
      interest: interest,
      message: fullMessage
    };

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.add('is-sending');
    }

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          return { ok: res.ok, data: data };
        });
      })
      .then(function (result) {
        if (result.ok && result.data && result.data.ok !== false) {
          if (typeof count === 'number') count += 1;
          form.reset();
          showDone();
        } else {
          showError((result.data && result.data.error) || 'Something went wrong. Please try again or call 307-207-4976.');
        }
      })
      .catch(function () {
        showError('We could not send that just now. Please try again or call 307-207-4976.');
      })
      .then(function () {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove('is-sending');
        }
      });
  });
})();
