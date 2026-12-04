(function () {
  var mb = document.querySelector('.menu-btn'), nv = document.getElementById('site-nav');
  if (mb && nv) mb.addEventListener('click', function () {
    var o = nv.classList.toggle('open'); mb.setAttribute('aria-expanded', o); mb.textContent = o ? 'Close' : 'Menu';
  });
  var CFG = window.VINE_CONFIG || {};
  if (CFG.DONATE_URL) document.querySelectorAll('[data-giving]').forEach(function (el) { el.hidden = false; });
  document.querySelectorAll('[data-give]').forEach(function (a) {
    if (CFG.DONATE_URL) { a.href = CFG.DONATE_URL; a.target = '_blank'; a.rel = 'noopener'; }
  });
  var slot = document.getElementById('give-embed');
  if (slot && CFG.DONATE_EMBED) {
    var f = document.createElement('iframe');
    f.src = CFG.DONATE_EMBED; f.title = 'Give to The Vine Cares';
    f.style.cssText = 'width:100%;height:640px;border:0;border-radius:16px';
    slot.appendChild(f);
    document.querySelectorAll('[data-give]').forEach(function (a) { a.style.display = 'none'; });
  }
  var EMBEDS = { help: CFG.HELP_FORM_EMBED, involved: CFG.INVOLVED_FORM_EMBED };
  document.querySelectorAll('form[data-form]').forEach(function (form) {
    var src = EMBEDS[form.dataset.form];
    if (!src) return;
    var box = document.createElement('div');
    box.id = form.id; box.style.cssText = form.getAttribute('style');
    var safety = form.querySelector('.vc-safety');
    if (safety) box.appendChild(safety);
    var f = document.createElement('iframe');
    f.className = 'vc-embed'; f.src = src; f.loading = 'lazy';
    f.title = form.dataset.form === 'help' ? 'Request a call' : 'Tell us how you would like to serve';
    box.appendChild(f);
    form.replaceWith(box);
  });
  if (CFG.JOY_GIFT_URL) document.querySelectorAll('[data-joy-gift]').forEach(function (a) { a.href = CFG.JOY_GIFT_URL; a.target = '_blank'; a.rel = 'noopener'; a.hidden = false; });
  document.querySelectorAll('form[data-form]').forEach(function (form) {
    var status = form.querySelector('.vc-status');
    function say(t) { status.textContent = t; }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.querySelector('[name=website]').value) return;
      var data = new FormData(form);
      if (!form.checkValidity()) { form.reportValidity(); return; }
      if (form.dataset.form === 'help' && !data.get('phone') && !data.get('email')) {
        say('Please add a phone number or an email so we can reach you.'); return;
      }
      var btn = form.querySelector('button[type=submit]');
      function fallback() {
        var lines = [];
        data.forEach(function (v, k) { if (['website', '_subject', 'form_type'].indexOf(k) < 0 && v) lines.push(k.replace(/_/g, ' ') + ': ' + v); });
        location.href = 'mailto:' + CFG.FORM_EMAIL + '?subject=' + encodeURIComponent(data.get('_subject')) +
          '&body=' + encodeURIComponent(lines.join('\n'));
        say('Your email app should open with your request ready to send. If it does not, email us at ' + CFG.FORM_EMAIL + '.');
        btn.disabled = false;
      }
      if (CFG.SUPABASE_URL && CFG.SUPABASE_KEY) {
        var v = function (k) { var x = (data.get(k) || '').toString().trim(); return x || null; };
        var table, row;
        if (form.dataset.form === 'help') {
          table = 'help_requests';
          row = { first_name: v('first_name'), last_name: v('last_name'), phone: v('phone'), email: v('email'),
                  who: v('who'), needs: data.getAll('needs'), message: v('message'), consent: data.get('consent') === 'yes' };
        } else {
          table = 'involvement_requests';
          row = { first_name: v('first_name'), last_name: v('last_name'), email: v('email'), phone: v('phone'),
                  interest: v('interest'), organization: v('organization'), message: v('message'), consent: data.get('consent') === 'yes' };
        }
        btn.disabled = true; say('Sending...');
        fetch(CFG.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/' + table, {
          method: 'POST',
          headers: { apikey: CFG.SUPABASE_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
          body: JSON.stringify(row)
        }).then(function (r) {
          if (!r.ok) throw new Error('bad');
          form.reset(); btn.disabled = false;
          say(form.dataset.form === 'help'
            ? 'Thank you. We received your request and will reach out within two business days.'
            : 'Thank you. We received your note and will be in touch soon.');
        }).catch(function () { btn.disabled = false; say('Something went wrong. Please email us at ' + CFG.FORM_EMAIL + '.'); });
        return;
      }
      if (!CFG.FORM_ENDPOINT) { fallback(); return; }
      btn.disabled = true; say('Sending...');
      fetch(CFG.FORM_ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
        .then(function (r) {
          if (!r.ok) throw new Error('bad');
          form.reset(); btn.disabled = false;
          say('Thank you. We received your request and will be in touch soon.');
        }).catch(function () { btn.disabled = false; say('Something went wrong. Please email us at ' + CFG.FORM_EMAIL + '.'); });
    });
  });
})();
