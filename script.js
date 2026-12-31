const $ = s => document.querySelector(s);
const canvas = $('#sky'), ctx = canvas.getContext('2d');
const card = $('#card'), closed = $('.closed'), message = $('.message');
const system = matchMedia('(prefers-reduced-motion: reduce)');
let calm = system.matches;
let w, h, flakes = [], sparks = [], frame, timers = [];

function resize() {
  if (w === innerWidth && h >= innerHeight) return; // панель браузера на телефоні
  const d = Math.min(devicePixelRatio || 1, 2);
  w = innerWidth; h = innerHeight;
  canvas.width = w * d; canvas.height = h * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  flakes = Array.from({ length: Math.min(140, w / 8) }, (_, i) => ({
    x: Math.random() * w, y: Math.random() * h,
    r: Math.random() * 1.8 + .6, v: Math.random() * .6 + .25, gold: i % 6 === 0
  }));
}

function dot(x, y, r, color, alpha) {
  ctx.globalAlpha = alpha; ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

function draw(t) {
  ctx.clearRect(0, 0, w, h);
  for (const f of flakes) {
    f.y = f.y > h ? -5 : f.y + f.v;
    f.x += Math.sin(t / 1200 + f.r * 9) * .25;
    dot(f.x, f.y, f.r, f.gold ? '#f3d27f' : '#fff', f.gold ? .4 + .5 * Math.abs(Math.sin(t / 500 + f.x)) : .6);
  }
  sparks = sparks.filter(s => s.life > 0);
  for (const s of sparks) {
    s.x += s.dx; s.y += s.dy; s.dy += .035; s.dx *= .985; s.life -= .012;
    dot(s.x, s.y, 2, s.color, Math.max(s.life, 0));
  }
  frame = requestAnimationFrame(draw);
}

function burst(x, y) {
  if (calm) return;
  const color = ['#ffe7a3', '#e8c675', '#6fe0bd', '#fff'][Math.random() * 4 | 0];
  for (let i = 0; i < 60 && sparks.length < 500; i++) {
    const a = Math.random() * Math.PI * 2, v = Math.random() * 3.5 + .8;
    sparks.push({ x, y, dx: Math.cos(a) * v, dy: Math.sin(a) * v, life: 1, color });
  }
}

function play() {
  timers.forEach(clearTimeout);
  closed.hidden = true; message.hidden = true; card.classList.remove('play');
  void card.offsetWidth; // перезапуск CSS-анімацій
  message.hidden = false; card.classList.add('play');
  $('#status').textContent = '';
  message.focus({ preventScroll: true });
  scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
  timers = [0, 350, 700, 1300, 2000].map(ms => setTimeout(() => burst(w * (.15 + Math.random() * .7), h * (.1 + Math.random() * .35)), ms));
}

async function copy() {
  const url = location.href.split('#')[0];
  try {
    await navigator.clipboard.writeText(url);
    $('#status').textContent = 'Посилання скопійовано';
  } catch {
    $('#status').textContent = 'Скопіюйте вручну: ' + url;
  }
}

function motion() {
  document.documentElement.classList.toggle('calm', calm);
  $('#motion').hidden = !system.matches;
  $('#motion').textContent = calm ? 'Увімкнути анімації' : 'Вимкнути анімації';
  cancelAnimationFrame(frame); sparks = [];
  if (calm) ctx.clearRect(0, 0, w, h);
  else frame = requestAnimationFrame(draw);
}

$('#open').addEventListener('click', play);
$('#replay').addEventListener('click', play);
$('#copy').addEventListener('click', copy);
addEventListener('pointerdown', e => { if (!message.hidden && !e.target.closest('button')) burst(e.clientX, e.clientY); });
addEventListener('resize', resize);
system.addEventListener('change', () => { calm = system.matches; motion(); });
$('#motion').addEventListener('click', () => { calm = !calm; motion(); if (!calm && !message.hidden) play(); });
resize(); motion();
