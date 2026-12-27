const $ = id => document.getElementById(id);
const folders = document.querySelectorAll('.folder');
const slots = $('clues').children;
const secret = folders.length - 1;
const found = new Set();
let started, timer, audio, sound = false;

// Short generated tones, only when sound is on
function beep(...notes) {
  if (!sound) return;
  audio = audio || new AudioContext();
  notes.forEach((f, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .09;
    o.frequency.value = f;
    g.gain.setValueAtTime(.08, t);
    g.gain.exponentialRampToValueAtTime(.001, t + .15);
    o.connect(g).connect(audio.destination);
    o.start(t); o.stop(t + .15);
  });
}
$('sound').onclick = () => {
  sound = !sound;
  $('sound').textContent = sound ? 'Sound on' : 'Sound off';
  $('sound').setAttribute('aria-pressed', sound);
  beep(520, 780);
};

const elapsed = () => {
  const s = Math.floor((Date.now() - started) / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// Red string joins the pinned clues
function drawString() {
  const base = $('cork').getBoundingClientRect();
  const points = [...$('clues').querySelectorAll('.got')].map(li => {
    const r = li.getBoundingClientRect();
    return `${r.left - base.left - 10 + r.width / 2},${r.top - base.top - 10}`;
  });
  document.querySelector('#string polyline').setAttribute('points', points.join(' '));
}
addEventListener('resize', drawString);

function collected(button) {
  button.disabled = true;
  button.textContent = 'Clue collected: ' + button.dataset.word;
}

function collect(i, button) {
  found.add(i);
  collected(button);
  folders[i].classList.add('done');
  folders[i].querySelector('em').textContent = 'Clue collected';
  if (i !== secret) {
    slots[i].textContent = button.dataset.word;
    slots[i].classList.add('got');
  }
  const main = [...found].filter(n => n !== secret).length;
  $('count').textContent = `${main} of ${secret} clues` + (found.has(secret) ? ' + bonus' : '');
  beep(660, 880);
  setTimeout(drawString, 600);
}

folders.forEach((folder, i) => folder.onclick = () => {
  if (!started) {
    started = Date.now();
    timer = setInterval(() => $('time').textContent = elapsed(), 1000);
  }
  $('paper').innerHTML = $('f' + i).innerHTML;
  const button = $('paper').querySelector('.clue');
  if (found.has(i)) collected(button);
  button.onclick = () => collect(i, button);
  $('viewer').showModal();
  $('viewer').scrollTop = 0;
  beep(220, 330);
});

$('key').onclick = () => { folders[secret].classList.add('shown'); beep(880, 990, 1180); };
$('close').onclick = () => $('viewer').close();
$('viewer').onclose = () => {
  const main = [...found].filter(n => n !== secret).length;
  if (main < secret || document.body.matches('.ready, .solved')) return;
  document.body.classList.add('ready');
  $('challenge').scrollIntoView();
};

document.querySelectorAll('#challenge button').forEach(b => b.onclick = () => {
  if (b.dataset.a !== '1') {
    $('hint').textContent = 'Not quite. Think like a problem solver and try again.';
    beep(200, 150);
    return;
  }
  clearInterval(timer);
  document.body.classList.replace('ready', 'solved');
  const rank = found.has(secret) ? 'Chief Detective' : 'Detective';
  $('rank').textContent = `Your rank: ${rank}. Solved in ${elapsed()}.` +
    (found.has(secret) ? '' : ' Find the key on the desk to become Chief Detective.');
  $('verdict').scrollIntoView();
  beep(523, 659, 784, 1046);
  for (let i = 0; i < 90; i++) {
    const c = document.createElement('i');
    c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = ['#ff8fa3', '#9b87f5', '#4fd1c5', '#ffc94d'][i % 4];
    c.style.animationDelay = Math.random() + 's';
    c.onanimationend = () => c.remove();
    document.body.append(c);
  }
});

$('mode').onclick = () => {
  const on = document.body.classList.toggle('resume');
  $('mode').textContent = on ? 'Back to the case' : 'Skip to resume view';
  $('mode').setAttribute('aria-pressed', on);
  if (!on) drawString();
};

// Police station briefing
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const brief = $('type').textContent;
$('intro').showModal();
if (!still) {
  let n = 0;
  $('type').textContent = '';
  const typing = setInterval(() => {
    $('type').textContent = brief.slice(0, ++n);
    if (n >= brief.length) clearInterval(typing);
  }, 30);
}
$('accept').onclick = () => $('intro').close();
$('loud').onclick = () => {
  if (!sound) $('sound').click();
  beep(600, 800, 600, 800);
  $('intro').close();
};
$('skip').onclick = () => { $('intro').close(); $('mode').click(); };

// Torch follows the pointer
addEventListener('pointermove', e => {
  $('torch').style.setProperty('--x', e.clientX + 'px');
  $('torch').style.setProperty('--y', e.clientY + 'px');
});

// Announce each new clue after the file is closed
let logged = 0;
$('viewer').addEventListener('close', () => {
  if (found.size === logged) return;
  logged = found.size;
  $('toast').textContent = `Evidence logged: ${logged}`;
  $('toast').classList.add('show');
  setTimeout(() => $('toast').classList.remove('show'), 1800);
});

// Interrogation room
let speaking;
document.querySelectorAll('[data-say]').forEach(b => b.onclick = () => {
  clearInterval(speaking);
  let n = 0;
  speaking = setInterval(() => {
    $('answer').textContent = b.dataset.say.slice(0, n += still ? 999 : 1);
    if (n >= b.dataset.say.length) clearInterval(speaking);
  }, 25);
});

// Remember collected clues between visits
try {
  JSON.parse(localStorage.getItem('clues') || '[]').forEach(i => collect(i, $('f' + i).querySelector('.clue').cloneNode()));
  logged = found.size;
  if ([...found].filter(n => n !== secret).length === secret) document.body.classList.add('ready');
  if (found.has(secret)) folders[secret].classList.add('shown');
} catch (e) {}
$('viewer').addEventListener('close', () => {
  try { localStorage.setItem('clues', JSON.stringify([...found])); } catch (e) {}
});
$('reset').onclick = () => {
  try { localStorage.removeItem('clues'); } catch (e) {}
  location.reload();
};

// Badge image
$('badge').onclick = () => {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = 900; c.height = 500;
  x.fillStyle = '#0d1230'; x.fillRect(0, 0, 900, 500);
  x.strokeStyle = '#ffd400'; x.lineWidth = 14; x.strokeRect(25, 25, 850, 450);
  x.textAlign = 'center'; x.fillStyle = '#ffd400'; x.font = 'bold 64px sans-serif';
  x.fillText('CASE SOLVED', 450, 170);
  x.fillStyle = '#fff'; x.font = '30px sans-serif';
  x.fillText('Who is Sai?', 450, 250);
  x.font = '24px sans-serif';
  x.fillText($('rank').textContent.split(' Find')[0], 450, 330);
  const a = document.createElement('a');
  a.href = c.toDataURL(); a.download = 'detective-badge.png'; a.click();
};

// Magnifying glass where you click
addEventListener('pointerdown', e => {
  if (still || document.querySelector('dialog[open]')) return;
  const p = document.createElement('span');
  p.className = 'print'; p.textContent = '🔎';
  p.style.left = e.clientX + 'px'; p.style.top = e.clientY + 'px';
  p.onanimationend = () => p.remove();
  document.body.append(p);
});
