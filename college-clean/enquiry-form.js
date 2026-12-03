// Sends website enquiries to the College Clean Google Sheet (Apps Script web app).
(function () {
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbyU3hkIF7jUZl2PdwXhljgIwEUl05ns6G_6B2SqTln3WK_v_Kitz7babttFk5neVn-Z/exec';
  var PHONE = '07410 701654';
  var WHATSAPP = 'https://wa.me/447410701654';

  var form = document.getElementById('enquiry-form');
  if (!form) return;
  var status = document.getElementById('form-status');
  var button = form.querySelector('button[type="submit"]');

  function show(msg, ok) {
    status.style.display = 'block';
    status.style.background = ok ? '#E6F4EA' : '#FDECEA';
    status.style.color = ok ? '#1E6B34' : '#8A1C12';
    status.innerHTML = msg;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    var data = new URLSearchParams(new FormData(form));
    data.append('page', window.location.pathname);

    button.disabled = true;
    var label = button.innerHTML;
    button.textContent = 'Sending…';

    // Apps Script doesn't send CORS headers, so the response can't be read.
    // A completed request means the enquiry reached the sheet.
    fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', body: data })
      .then(function () {
        form.reset();
        show('Thanks, we’ve got your enquiry and will be in touch within a few hours.', true);
      })
      .catch(function () {
        show('Sorry, that didn’t send. Please call <a href="tel:07410701654">' + PHONE +
             '</a> or <a href="' + WHATSAPP + '" target="_blank" rel="noopener">message us on WhatsApp</a>.', false);
      })
      .finally(function () {
        button.disabled = false;
        button.innerHTML = label;
      });
  });
})();
