(function () {
  'use strict';
  var order = JSON.parse(document.getElementById('order').textContent);
  var byId = {};
  order.forEach(function (o) { byId[o.id] = o; });
  var siteTitle = document.title;
  var LS = 'shd-level', LEVELS = ['essential', 'expanded', 'full'];
  var body = document.body, main = document.getElementById('main');
  var lastGuide = 'start';

  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function visible(el) { return el.getClientRects().length > 0; }
  function currentPage() { return document.getElementById('p-' + body.dataset.page); }

  /* footnotes: only list the notes whose reference is on screen for the chosen path */
  function syncNotes() {
    var page = currentPage();
    if (!page) return;
    $$('.notes', page).forEach(function (list) {
      var any = false;
      $$('li[data-fn]', list).forEach(function (li) {
        var refs = $$('.fnref[data-fn="' + li.dataset.fn + '"]', page);
        var show = refs.some(visible);
        li.hidden = !show;
        any = any || show;
      });
      list.hidden = !any;
    });
  }

  function setLevel(level, animate) {
    var page = currentPage();
    var wasHidden = animate && page && body.dataset.level ? $$('[data-tier]', page).filter(function (e) { return !visible(e); }) : [];
    if (level) body.dataset.level = level; else delete body.dataset.level;
    $$('[data-set-level]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.setLevel === level)); });
    try { if (level) localStorage.setItem(LS, level); } catch (e) { /* storage unavailable */ }
    var shown = wasHidden.filter(visible);
    shown.filter(function (e) { return !shown.some(function (o) { return o !== e && o.contains(e); }); })
      .forEach(function (e) { e.classList.remove('reveal'); void e.offsetWidth; e.classList.add('reveal'); });
    $$('.fnpop').forEach(function (p) { if (!visible(p)) p.remove(); });
    syncNotes();
  }

  function show(id, keepScroll) {
    if (!byId[id]) id = 'start';
    var info = byId[id];
    $$('.page').forEach(function (p) { p.hidden = p.id !== 'p-' + id; });
    body.dataset.page = id;
    body.dataset.sec = String(info.sec);
    var tab = id === 'templates' || id === 'sources' || id === 'about' ? id : 'guide';
    if (tab === 'guide') lastGuide = id;
    $$('[data-nav]').forEach(function (a) {
      if (a.dataset.nav === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    $$('[data-navsec]').forEach(function (li) { li.classList.toggle('on', Number(li.dataset.navsec) === info.sec); });
    $$('[data-msec]').forEach(function (a) { a.classList.toggle('on', Number(a.dataset.msec) === info.sec); });
    $$('[data-tab]').forEach(function (a) {
      var on = a.dataset.tab === tab;
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      if (a.dataset.tab === 'guide') a.setAttribute('href', '#/' + lastGuide);
    });
    document.title = id === 'start' ? siteTitle : info.title + ' · ' + siteTitle;
    syncNotes();
    if (!keepScroll) { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
  }

  function route(first) {
    var id = (location.hash || '').replace(/^#\/?/, '');
    show(id, first === true && !id);
  }

  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var lvBtn = t.closest('[data-set-level]');
    if (lvBtn) { setLevel(lvBtn.dataset.setLevel, true); return; }

    var fn = t.closest('.fnref');
    if (fn) {
      var sup = fn.parentNode, open = sup.nextElementSibling;
      if (open && open.classList.contains('fnpop')) { open.remove(); return; }
      var note = currentPage().querySelector('.notes li[data-fn="' + fn.dataset.fn + '"]');
      if (!note) return;
      var pop = document.createElement('span');
      pop.className = 'fnpop';
      pop.setAttribute('role', 'note');
      pop.innerHTML = note.innerHTML;
      sup.parentNode.insertBefore(pop, sup.nextSibling);
      return;
    }

    var zoom = t.closest('.zoom');
    var lb = document.getElementById('lb');
    if (zoom && lb.showModal) {
      var img = zoom.querySelector('img'), big = lb.querySelector('img');
      big.src = img.src; big.alt = img.alt;
      lb.showModal();
      return;
    }
    if (t.closest('#lb')) lb.close();
  });

  window.addEventListener('hashchange', route);

  var saved = null;
  try { saved = localStorage.getItem(LS); } catch (e) { /* storage unavailable */ }
  setLevel(LEVELS.indexOf(saved) >= 0 ? saved : null, false);
  route(true);
})();
