// Instant estimate for end of tenancy and move-in cleans.
// Prices come from the College Clean rate cards (1 bathroom included).
(function () {
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbyU3hkIF7jUZl2PdwXhljgIwEUl05ns6G_6B2SqTln3WK_v_Kitz7babttFk5neVn-Z/exec';
  var WA_NUMBER = '447410701654';

  var PRICES = {
    london:   { 1: 245, 2: 295, 3: 345, 4: 395, 5: 445, 6: 495, 7: 545 },
    midlands: { 1: 235, 2: 285, 3: 335, 4: 385, 5: 435, 6: 485, 7: 525 }
  };
  var AREA_NAMES = { london: 'London, Herts & Cambridge', midlands: 'Peterborough & the Midlands' };
  var EXTRA_BATH = { london: 50, midlands: 45 };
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
    var el = form.querySelector('[name="' + name + '"]:checked') ||
             form.querySelector('input[type="hidden"][name="' + name + '"]');
    if (!el) return '';
    if (name === 'bedrooms' && el.value === '8') return '8+';
    return el.value;
  }

  // Plus / minus counters
  Array.prototype.forEach.call(form.querySelectorAll('.stepper'), function (st) {
    var min = parseInt(st.dataset.min, 10), max = parseInt(st.dataset.max, 10);
    var input = st.querySelector('input'), out = st.querySelector('output');
    var btns = st.querySelectorAll('.stepper__btn');
    function render() {
      var v = parseInt(input.value, 10);
      out.textContent = v === max ? st.dataset.plus : v;
      btns[0].disabled = v <= min;
      btns[1].disabled = v >= max;
    }
    Array.prototype.forEach.call(btns, function (b) {
      b.addEventListener('click', function () {
        var v = Math.min(max, Math.max(min, parseInt(input.value, 10) + parseInt(b.dataset.step, 10)));
        input.value = v;
        render();
        update();
      });
    });
    render();
  });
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

  function bedLabel(b) { return b + ' bed'; }

  function summary(r) {
    var parts = [bedLabel(r.beds), r.baths + (r.baths >= 4 ? '+' : '') + ' bath'];
    if (r.wcs) parts.push(r.wcs + (r.wcs >= 3 ? '+' : '') + ' WC');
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

    var msg = 'Hi College Clean, I’d like a fixed price for my ' + serviceName().toLowerCase() + '.\n' +
      'Property: ' + summary(r) + '\n' +
      'Area: ' + AREA_NAMES[r.area] + '\n' +
      'Website estimate: ' + priceText(r) + '\n' +
      (extrasList().length ? 'Extras: ' + extrasList().join(', ') + '\n' : '') +
      'Postcode:\nDate needed:\n(I’ll send a few photos)';
    waBtn.href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg);
  }

  form.addEventListener('change', update);
  update();

  var scopeToggle = document.getElementById('est-scope-toggle');
  var scope = document.getElementById('est-scope');
  scopeToggle.addEventListener('click', function () {
    scope.hidden = !scope.hidden;
    scopeToggle.setAttribute('aria-expanded', String(!scope.hidden));
    scopeToggle.textContent = scope.hidden ? 'See what’s included' : 'Hide what’s included';
  });

  var toggle = document.getElementById('est-callback-toggle');
  var callback = document.getElementById('est-callback');
  toggle.addEventListener('click', function () {
    callback.hidden = !callback.hidden;
    toggle.setAttribute('aria-expanded', String(!callback.hidden));
    if (!callback.hidden) callback.querySelector('input').focus();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (callback.hidden) return;
    if (!form.checkValidity()) { form.reportValidity(); return; }

    var r = estimate();
    var data = new URLSearchParams();
        data.append('phone', form.querySelector('[name="phone"]').value);
        data.append('website', form.querySelector('[name="website"]').value);
    data.append('service', serviceName());
    data.append('bedrooms', bedLabel(r.beds));
    data.append('bathrooms', r.baths + (r.wcs ? ' + ' + r.wcs + ' WC' : ''));
    data.append('quoted_price', priceText(r) + ' (website estimate, ' + AREA_NAMES[r.area] + ')');
    data.append('message', 'Call back requested from the instant estimate.' + (extrasList().length ? ' Extras: ' + extrasList().join(', ') + '.' : ''));
    data.append('page', window.location.pathname + '#estimate');

    submitBtn.disabled = true;
    var label = submitBtn.innerHTML;
    submitBtn.textContent = 'Sending…';

    fetch(ENDPOINT, { method: 'POST', mode: 'no-cors', body: data })
      .then(function () {
        statusEl.className = 'est-status est-status--ok';
        statusEl.innerHTML = 'Thanks, we’ll call you back shortly. To speed things up, ' +
          '<a href="' + waBtn.href + '" target="_blank" rel="noopener">send us a few photos on WhatsApp</a>.';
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
