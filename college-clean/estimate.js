// Instant estimate for end of tenancy and move-in cleans.
// Prices come from the College Clean rate cards (1 bathroom included).
(function () {
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbyU3hkIF7jUZl2PdwXhljgIwEUl05ns6G_6B2SqTln3WK_v_Kitz7babttFk5neVn-Z/exec';
  var WA_NUMBER = '447410701654';

  var PRICES = {
    london:   { studio: 215, 1: 245, 2: 295, 3: 345, 4: 395, 5: 445, 6: 495, 7: 545 },
    midlands: { studio: 195, 1: 225, 2: 275, 3: 325, 4: 365, 5: 405, 6: 445, 7: 485 }
  };
  var AREA_NAMES = { london: 'London & Hertfordshire', midlands: 'Midlands & Cambridgeshire' };
  var EXTRA_BATH = { london: 50, midlands: 40 };
  var WC = 25;
  var RANGE = 0.10; // top of the range is 10% above the base price

  var form = document.getElementById('estimate-form');
  if (!form) return;

  var priceEl = document.getElementById('est-price');
  var detailEl = document.getElementById('est-detail');
  var notesEl = document.getElementById('est-notes');
  var statusEl = document.getElementById('est-status');
  var waBtn = document.getElementById('est-whatsapp');
  var submitBtn = form.querySelector('button[type="submit"]');

  function val(name) {
    var el = form.querySelector('[name="' + name + '"]:checked') || form.querySelector('select[name="' + name + '"]');
    return el ? el.value : '';
  }
  function checked(name) {
    var el = form.querySelector('input[name="' + name + '"]');
    return !!(el && el.checked);
  }
  function round5(n) { return Math.round(n / 5) * 5; }

  function estimate() {
    var area = val('area');
    var beds = val('bedrooms');
    var baths = parseInt(val('bath_count'), 10) || 1;
    var wcs = parseInt(val('wc_count'), 10) || 0;
    var r = { area: area, beds: beds, baths: baths, wcs: wcs, quoted: false };

    if (beds === '8+') { r.quoted = true; return r; }
    var base = PRICES[area][beds];
    r.low = base + (baths - 1) * EXTRA_BATH[area] + wcs * WC;
    r.high = round5(r.low * (1 + RANGE));
    return r;
  }

  function bedLabel(b) { return b === 'studio' ? 'Studio' : b + ' bed'; }

  function summary(r) {
    var parts = [bedLabel(r.beds), r.baths + (r.baths >= 4 ? '+' : '') + ' bath'];
    if (r.wcs) parts.push(r.wcs + ' WC');
    return parts.join(' · ');
  }

  function priceText(r) {
    return r.quoted ? 'Quoted from photos' : '£' + r.low + '–£' + r.high;
  }

  function serviceName() {
    return val('service') === 'movein' ? 'Move-In Clean' : 'End of Tenancy Clean';
  }

  function extrasList() {
    var x = [];
    if (checked('carpets')) x.push('carpet steam cleaning');
    if (checked('furnished')) x.push('fully furnished');
    return x;
  }

  function update() {
    var r = estimate();
    priceEl.textContent = priceText(r);
    detailEl.textContent = serviceName() + ' · ' + summary(r) + ' · ' + AREA_NAMES[r.area];

    var notes = [];
    if (r.quoted) notes.push('Properties with 8 or more bedrooms are priced individually.');
    if (checked('carpets')) notes.push('Carpet steam cleaning is added once we’ve seen the rooms.');
    if (checked('furnished')) notes.push('Fully furnished properties are confirmed from photos.');
    notesEl.innerHTML = notes.map(function (n) { return '<li>' + n + '</li>'; }).join('');
    notesEl.style.display = notes.length ? 'block' : 'none';

    var msg = 'Hi College Clean, I’d like a fixed price for a ' + serviceName().toLowerCase() + '.\n' +
      'Property: ' + summary(r) + '\n' +
      'Area: ' + AREA_NAMES[r.area] + '\n' +
      'Website estimate: ' + priceText(r) + '\n' +
      (extrasList().length ? 'Extras: ' + extrasList().join(', ') + '\n' : '') +
      'Postcode:\nDate needed:\n(I’ll send a few photos)';
    waBtn.href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg);
  }

  form.addEventListener('change', update);
  update();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }

    var r = estimate();
    var data = new URLSearchParams();
    data.append('name', form.querySelector('[name="name"]').value);
    data.append('phone', form.querySelector('[name="phone"]').value);
    data.append('postcode', form.querySelector('[name="postcode"]').value);
    data.append('preferred_date', form.querySelector('[name="preferred_date"]').value);
    data.append('website', form.querySelector('[name="website"]').value);
    data.append('service', serviceName());
    data.append('bedrooms', bedLabel(r.beds));
    data.append('bathrooms', r.baths + (r.wcs ? ' + ' + r.wcs + ' WC' : ''));
    data.append('quoted_price', priceText(r) + ' (website estimate, ' + AREA_NAMES[r.area] + ')');
    data.append('message', 'Instant estimate request.' + (extrasList().length ? ' Extras: ' + extrasList().join(', ') + '.' : ''));
    data.append('page', window.location.pathname + '#estimate');

    submitBtn.disabled = true;
    var label = submitBtn.innerHTML;
    submitBtn.textContent = 'Sending…';

    fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', body: data })
      .then(function () {
        statusEl.className = 'est-status est-status--ok';
        statusEl.innerHTML = 'Thanks, we’ve got your details and will confirm your fixed price shortly. ' +
          'To speed it up, <a href="' + waBtn.href + '" target="_blank" rel="noopener">send us a few photos on WhatsApp</a>.';
        form.querySelector('[name="name"]').value = '';
        form.querySelector('[name="phone"]').value = '';
      })
      .catch(function () {
        statusEl.className = 'est-status est-status--err';
        statusEl.innerHTML = 'Sorry, that didn’t send. Please call <a href="tel:07410701654">07410 701654</a> or ' +
          '<a href="' + waBtn.href + '" target="_blank" rel="noopener">message us on WhatsApp</a>.';
      })
      .finally(function () {
        submitBtn.disabled = false;
        submitBtn.innerHTML = label;
      });
  });
})();
