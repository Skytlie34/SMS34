/* Медиаплеер.
   <div class="player" data-src="music/папка/Исполнитель - Название.mp3"></div>
   Название и исполнитель берутся из имени файла, обложка — из картинки
   с тем же именем (jpg/png/webp). */
(function () {
  var NOTE = '<svg class="note" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5 19 2v12.3a3.2 3.2 0 1 1-2-3V6.3L10 7.8V17a3.2 3.2 0 1 1-2-3z"/></svg>';
  var SPK = '<svg class="spk" viewBox="0 0 10 12" aria-hidden="true"><path d="M0 4h3l4-4v12L3 8H0z"/></svg>';
  var PLAY = '<svg viewBox="0 0 12 14" aria-hidden="true"><path d="M0 0l12 7-12 7z"/></svg>';
  var PAUSE = '<svg viewBox="0 0 12 14" aria-hidden="true"><path d="M0 0h4v14H0zM8 0h4v14H8z"/></svg>';
  var players = [], vol = 0.8;

  function fmt(s) {
    s = isFinite(s) ? Math.floor(s) : 0;
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }
  function closeAll() { players.forEach(function (p) { p.pop.classList.remove('open'); }); }

  function build(el) {
    var src = el.getAttribute('data-src') || '';
    var name = src.split('/').pop().replace(/\.[^.]+$/, '');
    try { name = decodeURIComponent(name); } catch (e) {}
    var parts = name.split(/\s+-\s+/);
    var artist = parts.length > 1 ? parts.shift() : (src ? '' : 'Artist Name');
    var title = parts.join(' - ') || 'Song Title';

    el.classList.add('pl');
    el.innerHTML =
      '<div class="pl-cover">' + NOTE + '<img alt="Обложка"></div>' +
      '<div class="pl-title"><span></span></div><div class="pl-artist"><span></span></div>' +
      '<div class="pl-bar"><i></i></div><div class="pl-time"></div>' +
      '<div class="pl-row">' +
        '<button class="pl-play" type="button" aria-label="Играть / пауза">' + PLAY + '</button>' +
        '<button class="pl-vol" type="button" aria-label="Громкость">' + SPK + '<span class="pl-bars"><b></b><b></b><b></b><b></b></span></button>' +
        '<div class="pl-pop"><div class="pl-vtrack"><i></i><u></u></div>' + SPK + '</div>' +
      '</div>';
    function q(s) { return el.querySelector(s); }
    q('.pl-title span').textContent = title;
    q('.pl-artist span').textContent = artist;

    var a = new Audio();
    a.preload = 'metadata';
    if (src) a.src = encodeURI(src);
    var play = q('.pl-play'), bar = q('.pl-bar'), fill = bar.firstChild, time = q('.pl-time'),
        pop = q('.pl-pop'), track = q('.pl-vtrack'), vfill = track.firstChild, thumb = track.lastChild,
        bars = el.querySelectorAll('.pl-bars b');
    if (!src) play.disabled = true;

    function tick() {
      var d = a.duration;
      fill.style.width = (d ? a.currentTime / d * 100 : 0) + '%';
      time.textContent = fmt(a.currentTime) + ' / ' + fmt(d);
    }
    function upd() {
      a.volume = vol;
      vfill.style.height = thumb.style.bottom = vol * 100 + '%';
      for (var i = 0; i < 4; i++) bars[i].classList.toggle('on', vol > i / 4);
    }
    // бегущая строка, если название / исполнитель не помещаются (только пока трек играет)
    function marquee() {
      var on = !a.paused && !a.ended;
      [q('.pl-title'), q('.pl-artist')].forEach(function (d) {
        var over = d.firstChild.offsetWidth - d.clientWidth;
        d.classList.remove('scroll');
        if (on && over > 1) {
          d.style.setProperty('--d', over + 'px');
          d.style.setProperty('--t', Math.max(3, over / 28) + 's');
          void d.offsetWidth;
          d.classList.add('scroll');
        }
      });
    }
    ['timeupdate', 'loadedmetadata', 'durationchange'].forEach(function (ev) { a.addEventListener(ev, tick); });
    a.addEventListener('play', function () { play.innerHTML = PAUSE; marquee(); });
    ['pause', 'ended'].forEach(function (ev) { a.addEventListener(ev, function () { play.innerHTML = PLAY; marquee(); }); });

    play.onclick = function () {
      if (a.paused) {
        players.forEach(function (p) { if (p.a !== a) p.a.pause(); });
        a.play().catch(function () {});
      } else a.pause();
    };
    bar.onclick = function (e) {
      var r = bar.getBoundingClientRect();
      if (isFinite(a.duration)) a.currentTime = (e.clientX - r.left) / r.width * a.duration;
    };
    q('.pl-vol').onclick = function () {
      var was = pop.classList.contains('open');
      closeAll();
      if (!was) pop.classList.add('open');
    };
    function setV(e) {
      var r = track.getBoundingClientRect();
      vol = Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height));
      players.forEach(function (p) { p.upd(); });
    }
    track.addEventListener('pointerdown', function (e) {
      track.setPointerCapture(e.pointerId);
      track.onpointermove = setV;
      setV(e);
    });
    track.addEventListener('pointerup', function () { track.onpointermove = null; });
    pop.lastChild.onclick = function () { vol = vol ? 0 : 0.8; players.forEach(function (p) { p.upd(); }); };

    // обложка: тот же путь, расширение jpg/png/webp
    var base = src.replace(/\.[^./]+$/, ''), exts = ['jpg', 'png', 'webp', 'jpeg'], img = q('.pl-cover img');
    (function next(i) {
      if (!src || i >= exts.length) return;
      img.onload = function () { q('.pl-cover').classList.add('has'); };
      img.onerror = function () { next(i + 1); };
      img.src = encodeURI(base) + '.' + exts[i];
    })(0);

    players.push({ el: el, a: a, pop: pop, upd: upd, mq: marquee });
    upd(); tick();
  }

  document.addEventListener('pointerdown', function (e) {
    players.forEach(function (p) { if (!p.el.contains(e.target)) p.pop.classList.remove('open'); });
  });
  window.addEventListener('resize', function () { players.forEach(function (p) { p.mq(); }); });
  window.addEventListener('hashchange', function () {
    players.forEach(function (p) { p.a.pause(); p.pop.classList.remove('open'); });
  });
  document.querySelectorAll('.player').forEach(build);
})();
