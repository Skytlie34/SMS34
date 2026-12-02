/* Змейка: семейство кабанов. Страница #zmeika. Отдельный файл, ни от чего не зависит.
   Управление: стрелки или WASD (работает и на русской раскладке), на телефоне — свайпы.
   Плавность: логика ходит по клеткам, а кабаны ПЛАВНО скользят между ними (CSS transition).
   Нажатия запоминаются в очереди (до 2), поэтому быстрые повороты не теряются. */
(function () {
  var N = 10;
  var boardEl = document.getElementById('zboard');
  if (!boardEl) return;
  var msgEl = document.getElementById('zmsg'), scoreEl = document.getElementById('zscore');
  var cells = [];
  for (var i = 0; i < N * N; i++) {
    var c = document.createElement('div');
    c.className = 'zc';
    boardEl.appendChild(c);
    cells.push(c);
  }
  var layer = document.createElement('div');   // слой со спрайтами кабанов поверх поля
  layer.className = 'zlayer';
  boardEl.after(layer);

  var DIRS = {
    ArrowUp: [0, -1], KeyW: [0, -1],
    ArrowDown: [0, 1], KeyS: [0, 1],
    ArrowLeft: [-1, 0], KeyA: [-1, 0],
    ArrowRight: [1, 0], KeyD: [1, 0]
  };
  var snake, els, dir, queue, carrot, score, timer, state; // state: idle | run | over | win

  function idx(p) { return p[1] * N + p[0]; }
  function same(a, b) { return a[0] === b[0] && a[1] === b[1]; }
  function opposite(a, b) { return a[0] === -b[0] && a[1] === -b[1]; }

  function place(el, p) { el.style.setProperty('--x', p[0]); el.style.setProperty('--y', p[1]); }
  function sprite(p, cls) {
    var el = document.createElement('div');
    el.className = 'zs ' + cls;
    place(el, p);
    layer.appendChild(el);
    return el;
  }

  function placeCarrot() {
    var free = [];
    for (var y = 0; y < N; y++) {
      for (var x = 0; x < N; x++) {
        if (!snake.some(function (s) { return s[0] === x && s[1] === y; })) free.push([x, y]);
      }
    }
    carrot = free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }

  function show(title, hint) { msgEl.innerHTML = title ? title + '<small>' + hint + '</small>' : ''; }

  function render() {   // морковка и счётчик (кабаны — отдельные спрайты)
    cells.forEach(function (c) { c.className = 'zc'; });
    if (carrot) cells[idx(carrot)].classList.add('carrot');
    scoreEl.textContent = score;
  }

  function reset() {
    clearTimeout(timer);
    snake = [[5, 4], [5, 5], [5, 6]];   // голова + двое кабанчиков, как в макете
    dir = [0, -1]; queue = []; score = 0; state = 'idle';
    layer.innerHTML = '';
    els = snake.map(function (p, i) { return sprite(p, i ? 'body' : 'head'); });
    placeCarrot();
    show('');
    render();
  }

  function delay() { return Math.max(110, 220 - score * 6); } // с каждой морковкой чуть быстрее

  function tick() {
    if (queue.length) dir = queue.shift();
    var h = snake[0], n = [h[0] + dir[0], h[1] + dir[1]];
    var eat = carrot && same(n, carrot);
    var body = eat ? snake : snake.slice(0, -1);   // хвост освобождает клетку, если не едим
    if (n[0] < 0 || n[1] < 0 || n[0] >= N || n[1] >= N || body.some(function (s) { return same(s, n); })) {
      state = 'over';
      show('Игра окончена', 'Нажми стрелку');
      return;
    }
    var tail = snake[snake.length - 1];
    snake.unshift(n);
    if (eat) { score++; placeCarrot(); els.push(sprite(tail, 'body')); } else snake.pop();
    var d = delay();
    layer.style.setProperty('--tick', d + 'ms');   // скольжение длится ровно один ход
    els.forEach(function (el, i) { place(el, snake[i]); });
    render();
    if (!carrot) { state = 'win'; show('Фига ты ГОЙ!', 'Нажми стрелку'); return; }
    timer = setTimeout(tick, d);
  }

  function press(d) {
    if (state === 'over' || state === 'win') reset();
    if (state === 'idle') {                         // первое нажатие запускает игру сразу
      if (opposite(d, dir)) return;
      if (!same(d, dir)) queue.push(d);
      state = 'run';
      tick();
      return;
    }
    var last = queue.length ? queue[queue.length - 1] : dir;
    if (same(d, last) || opposite(d, last) || queue.length >= 2) return;
    queue.push(d);
  }

  document.addEventListener('keydown', function (e) {
    var d = DIRS[e.code];
    if (!d || location.hash !== '#zmeika' || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    press(d);
  });

  // свайпы на телефоне; тап по полю после проигрыша — заново
  var t0 = null;
  boardEl.addEventListener('touchstart', function (e) { t0 = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  boardEl.addEventListener('touchend', function (e) {
    if (!t0) return;
    var dx = e.changedTouches[0].clientX - t0[0], dy = e.changedTouches[0].clientY - t0[1];
    t0 = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) { if (state === 'over' || state === 'win') reset(); return; }
    press(Math.abs(dx) > Math.abs(dy) ? [dx > 0 ? 1 : -1, 0] : [0, dy > 0 ? 1 : -1]);
  });

  window.addEventListener('hashchange', reset);   // при входе и выходе игра начинается заново
  reset();
})();
