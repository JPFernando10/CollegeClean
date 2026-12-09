// Instant estimate for College Clean.
// End of tenancy / move-in: price lists by area (1 bathroom included).
// Carpets & upholstery: priced per item, £75 minimum.
// After-builders: always quoted from photos.
(function () {
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbyU3hkIF7jUZl2PdwXhljgIwEUl05ns6G_6B2SqTln3WK_v_Kitz7babttFk5neVn-Z/exec';
  var WA_NUMBER = '447410701654';

  var PRICES = {
    london:   { 1: 245, 2: 305, 3: 365, 4: 415, 5: 475, 6: 525, 7: 575 },
    midlands: { 1: 235, 2: 285, 3: 335, 4: 385, 5: 435, 6: 485, 7: 525 }
  };
  var AREA_NAMES = { london: 'London, Herts & Cambridge', midlands: 'Peterborough & the Midlands' };
  var AREA_SHORT = { london: 'London area', midlands: 'Midlands' };
  var EXTRA_BATH = { london: 50, midlands: 45 };
  var WC = { london: 35, midlands: 25 };
  var RANGE = 0.10; // top of the range is 10% above the base price

  var CARPET_ITEMS = [
    { name: 'c_single', price: 50, one: 'single bedroom',     many: 'single bedrooms' },
    { name: 'c_double', price: 60, one: 'double bedroom',     many: 'double bedrooms' },
    { name: 'c_living', price: 60, one: 'living room',        many: 'living rooms' },
    { name: 'c_hall',   price: 30, one: 'hall/landing',       many: 'halls/landings' },
    { name: 'c_stairs', price: 45, one: 'staircase',          many: 'staircases' },
    { name: 'm_single', price: 55, one: 'single mattress',    many: 'single mattresses' },
    { name: 'm_double', price: 70, one: 'double mattress',    many: 'double mattresses' },
    { name: 'm_king',   price: 90, one: 'king-size mattress', many: 'king-size mattresses' },
    { name: 'u_chair',  price: 65, one: 'armchair',           many: 'armchairs' },
    { name: 'u_2',      price: 75, one: '2-seater sofa',      many: '2-seater sofas' },
    { name: 'u_3',      price: 95, one: '3-seater sofa',      many: '3-seater sofas' },
    { name: 'u_4',      price: 135, one: '4-seater sofa',     many: '4-seater sofas' },
    { name: 'r_small',  price: 35, one: 'small rug',          many: 'small rugs' },
    { name: 'r_large',  price: 55, one: 'large rug',          many: 'large rugs' }
  ];
  var CARPET_MIN = 75;
  var ADDON_CARPETS = [
    { name: 'a_single', price: 50, one: 'single bedroom', many: 'single bedrooms' },
    { name: 'a_double', price: 60, one: 'double bedroom', many: 'double bedrooms' },
    { name: 'a_living', price: 60, one: 'living room',    many: 'living rooms' },
    { name: 'a_hall',   price: 30, one: 'hall/landing',   many: 'halls/landings' },
    { name: 'a_stairs', price: 45, one: 'staircase',      many: 'staircases' }
  ];

  var SERVICE_NAMES = {
    eot: 'End of Tenancy Clean',
    movein: 'Move-In Clean',
    carpets: 'Carpet & Upholstery Clean',
    builders: 'After-Builders Clean'
  };

  var form = document.getElementById('estimate-form');
  if (!form) return;

  var priceEl = document.getElementById('est-price');
  var detailEl = document.getElementById('est-detail');
  var notesEl = document.getElementById('est-notes');
  var statusEl = document.getElementById('est-status');
  var waBtn = document.getElementById('est-whatsapp');
  var submitBtn = form.querySelector('button[type="submit"]');
  var propertyBox = document.getElementById('est-property');
  var carpetBox = document.getElementById('est-carpet-items');
  var addonsBox = document.getElementById('est-addons');
  var areaBox = document.getElementById('est-area');
  var scopeToggle = document.getElementById('est-scope-toggle');
  var scope = document.getElementById('est-scope');

  function val(name) {
    var el = form.querySelector('[name="' + name + '"]:checked') ||
             form.querySelector('input[type="hidden"][name="' + name + '"]');
    if (!el) return '';
    if (name === 'bedrooms' && el.value === '8') return '8+';
    return el.value;
  }
  function num(name) { return parseInt(val(name), 10) || 0; }
  function checked(name) {
    var el = form.querySelector('input[type="checkbox"][name="' + name + '"]');
    return !!(el && el.checked);
  }
  function round5(n) { return Math.round(n / 5) * 5; }
  function service() { return val('service'); }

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

  function carpetLines() {
    var lines = [];
    CARPET_ITEMS.forEach(function (it) {
      var n = num(it.name);
      if (n) lines.push({ label: n + ' ' + (n === 1 ? it.one : it.many), cost: n * it.price });
    });
    return lines;
  }

  function estimate() {
    var svc = service();
    var r = { svc: svc, area: val('area') };

    if (svc === 'carpets') {
      var lines = carpetLines();
      var total = lines.reduce(function (t, l) { return t + l.cost; }, 0);
      r.lines = lines;
      r.empty = !lines.length;
      r.minApplied = total > 0 && total < CARPET_MIN;
      r.low = Math.max(total, CARPET_MIN);
      return r;
    }

    r.beds = val('bedrooms');
    r.baths = num('bath_count') || 1;
    r.wcs = num('wc_count');
    if (svc === 'builders' || r.beds === '8+') { r.quoted = true; return r; }
    r.low = PRICES[r.area][r.beds] + (r.baths - 1) * EXTRA_BATH[r.area] + r.wcs * WC[r.area];
    r.addon = [];
    if (checked('carpets')) {
      ADDON_CARPETS.forEach(function (it) {
        var n = num(it.name);
        if (n) { r.addon.push(n + ' ' + (n === 1 ? it.one : it.many)); r.low += n * it.price; }
      });
    }
    r.high = round5(r.low * (1 + RANGE));
    return r;
  }

  function summary(r) {
    if (r.svc === 'carpets') {
      return r.empty ? 'nothing added yet' : r.lines.map(function (l) { return l.label; }).join(', ');
    }
    var parts = [r.beds + ' bed', r.baths + (r.baths >= 4 ? '+' : '') + ' bath'];
    if (r.wcs) parts.push(r.wcs + (r.wcs >= 3 ? '+' : '') + ' WC');
    return parts.join(' · ');
  }

  function priceText(r) {
    if (r.quoted) return 'Quoted from photos';
    return 'From £' + r.low;
  }

  function extrasList(r) {
    if (!((r.svc === 'eot' || r.svc === 'movein') && checked('carpets'))) return [];
    return r.addon && r.addon.length ? ['carpet steam cleaning: ' + r.addon.join(', ')] : ['carpet steam cleaning'];
  }

  function update() {
    var r = estimate();
    var svc = r.svc;
    var isCarpets = svc === 'carpets';

    propertyBox.hidden = isCarpets;
    areaBox.hidden = isCarpets;
    carpetBox.hidden = !isCarpets;
    addonsBox.hidden = svc !== 'eot' && svc !== 'movein';
    document.getElementById('est-addon-carpets').hidden = !checked('carpets');
    scopeToggle.hidden = svc !== 'eot' && svc !== 'movein';
    if (scopeToggle.hidden) scope.hidden = true;

    priceEl.innerHTML = r.quoted ? 'Quoted from photos'
      : '<span class="est-price__from">from</span>£' + r.low;
    detailEl.textContent = isCarpets ? SERVICE_NAMES[svc] :
      summary(r) + ' · ' + AREA_SHORT[r.area] + (r.addon && r.addon.length ? ' · incl. carpets' : '');

    var notes = [];
    if (svc === 'builders') notes.push('After-builders cleans vary with the work done, so we price them from photos.');
    if (r.beds === '8+' && svc !== 'builders') notes.push('Properties with 8 or more bedrooms are priced individually.');
    if (r.minApplied) notes.push('£75 minimum booking applies.');
    notesEl.innerHTML = notes.map(function (n) { return '<li>' + n + '</li>'; }).join('');
    notesEl.style.display = notes.length ? 'block' : 'none';


    var msg = 'Hi College Clean, I’d like a fixed price for my ' + SERVICE_NAMES[svc].toLowerCase() + '.\n' +
      (isCarpets ? 'Items: ' + summary(r) + '\n' : 'Property: ' + summary(r) + '\nArea: ' + AREA_NAMES[r.area] + '\n') +
      (svc === 'builders' ? 'Work done:\n' : '') +
      'Website estimate: ' + priceText(r) + '\n' +
      (extrasList(r).length ? 'Extras: ' + extrasList(r).join(', ') + '\n' : '') +
      'Postcode:\nDate needed:\n(I’ll send a few photos)';
    waBtn.href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg);
  }

  form.addEventListener('change', update);
  update();

  // Service card links preselect their service in the estimator
  Array.prototype.forEach.call(document.querySelectorAll('[data-service]'), function (link) {
    link.addEventListener('click', function () {
      var radio = form.querySelector('input[name="service"][value="' + link.dataset.service + '"]');
      if (radio) { radio.checked = true; update(); }
    });
  });

  // Hide the floating WhatsApp button while the estimator is on screen,
  // so it doesn't cover the price panel on phones.
  var floatBtn = document.querySelector('.wa-float');
  if (floatBtn && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      floatBtn.classList.toggle('wa-float--hidden', entries[0].isIntersecting);
    }, { threshold: 0.15 }).observe(document.getElementById('estimate'));
  }

  scopeToggle.addEventListener('click', function () {
    scope.hidden = !scope.hidden;
    scopeToggle.setAttribute('aria-expanded', String(!scope.hidden));
    scopeToggle.textContent = scope.hidden ? 'See what’s included' : 'Hide what’s included';
  });

  var moreToggle = document.getElementById('est-more-toggle');
  var more = document.getElementById('est-mattresses');
  moreToggle.addEventListener('click', function () {
    more.hidden = false;
    moreToggle.hidden = true;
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
    var isCarpets = r.svc === 'carpets';
    var data = new URLSearchParams();
    data.append('phone', form.querySelector('[name="phone"]').value);
    data.append('website', form.querySelector('[name="website"]').value);
    data.append('service', SERVICE_NAMES[r.svc]);
    data.append('bedrooms', isCarpets ? '' : r.beds + ' bed');
    data.append('bathrooms', isCarpets ? '' : r.baths + (r.wcs ? ' + ' + r.wcs + ' WC' : ''));
    data.append('quoted_price', priceText(r) + ' (website estimate' + (isCarpets ? '' : ', ' + AREA_NAMES[r.area]) + ')');
    data.append('message', 'Call back requested from the instant estimate.' +
      (isCarpets && !r.empty ? ' Items: ' + summary(r) + '.' : '') +
      (extrasList(r).length ? ' Extras: ' + extrasList(r).join(', ') + '.' : ''));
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
