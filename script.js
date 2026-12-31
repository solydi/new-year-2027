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

let audio, beat, step = 0, loud = true;

function tone(type, from, to, len, vol) {
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(audio.destination);
  o.start(t); o.stop(t + len);
}

function music() {
  clearInterval(beat);
  $('#sound').textContent = loud ? '🔊 Біт увімкнено' : '🔇 Біт вимкнено';
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!loud || !Audio) return;
  audio ||= new Audio(); audio.resume();
  beat = setInterval(() => {
    if (document.hidden) return;
    const i = step++ % 32;
    if (i % 2 === 0) tone('sine', 150, 45, .2, .5);
    else {
      const bass = [55, 55, 65.4, 49][i / 8 | 0] * 2;
      tone('sawtooth', bass, bass, .18, .09);
      tone('square', 7000, 5000, .04, .025);
    }
    if ([2, 5, 7].includes(i % 8)) {
      const n = [440, 523, 659, 784][(i / 2 | 0) % 4];
      tone('triangle', n, n, .15, .1);
    }
  }, 234);
}

function slam(text) {
  const el = $('#slam');
  el.textContent = text; el.className = '';
  void el.offsetWidth;
  el.className = 'go';
}

function volley(n) {
  for (let i = 0; i < n; i++) burst(w * (.1 + Math.random() * .8), h * (.08 + Math.random() * .6));
}

function reveal() {
  message.hidden = false; card.classList.add('play');
  message.focus({ preventScroll: true });
  volley(6);
  timers.push(setInterval(() => volley(2), 940));
}

function play() {
  timers.forEach(clearTimeout); timers = [];
  closed.hidden = true; message.hidden = true; card.classList.remove('play');
  $('#status').textContent = '';
  music();
  scrollTo({ top: 0 });
  if (calm) return reveal();
  ['3', '2', '1', 'ПОГНАЛИ!'].forEach((text, i) => timers.push(setTimeout(() => { slam(text); volley(i === 3 ? 5 : 1); }, i * 700)));
  timers.push(setTimeout(reveal, 2800));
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
$('#sound').addEventListener('click', () => { loud = !loud; music(); });
document.addEventListener('visibilitychange', () => { if (audio) document.hidden ? audio.suspend() : audio.resume(); });
