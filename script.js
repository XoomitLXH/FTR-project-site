'use strict';
const $ = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const player = $('.player');
const stages = [
  ['Segment objects', '1093 px  /  631 px', 'loc', 'SlimSAM highlights the cabinets and washer. The recorded boxes provide their widths.', '1093 px', '631 px'],
  ['Estimate depth', '1.89 m  /  1.57 m', 'depth', 'Probe the relative depth map. The trace uses 1.89 m for the cabinets and 1.57 m for the washer.', '1.89 m', '1.57 m'],
  ['Diagnose reversal', '0.479', 'fault', 'The function divides the washer by the cabinets. Swap the two arguments.', '2065 px·m', '989 px·m'],
  ['Repair ratio', '2.088', 'fix', 'Cabinets now come first. The result is within 3.2% of the reference ratio of 2.156.', '2065 px·m', '989 px·m']
];
const duration = 5000;
const probe = $('.probe');
const scene = $('.scene');
const depthMap = new Image();
let samples, pointer;
depthMap.onload = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(depthMap,0,0);
  samples = ctx.getImageData(0,0,256,192).data;
  if (stage === 1) moveProbe();
};
depthMap.src = 'assets/map13.png';
function moveProbe() {
  // The sampling path visits the two objects. The readout is normalized inverse depth.
  const t = elapsed/duration;
  const mix = (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, (t-.28)/.37)))) / 2;
  const a = 1 - mix;
  // Follow the cubic connecting both measurement points, then scan within each object.
  const sweep = Math.abs(2*mix - 1) ** 6;
  const [x,y] = pointer || [
    (210*a**3 + 3*308*mix*a*a + 3*132*mix*mix*a + 230*mix**3 + 35*sweep*Math.sin(t*20))/384,
    (35*a**3 + 3*81*mix*a*a + 3*157*mix*mix*a + 219*mix**3 + 9*sweep*Math.sin(t*27))/288
  ];
  probe.firstElementChild.style.left = (100*x)+'%';
  probe.firstElementChild.style.top = (100*y)+'%';
  const idx = 4*(Math.min(191,Math.floor(y*192))*256+Math.min(255,Math.floor(x*256)));
  if (samples) {
    const reading = 'Relative depth  '+(samples[idx]/255).toFixed(2);
    if (probe.lastElementChild.textContent !== reading) probe.lastElementChild.textContent = reading;
  }
}
scene.addEventListener('pointermove', event => {
  if (stage !== 1) return;
  const rect = scene.getBoundingClientRect();
  pointer = [Math.max(0,(event.clientX-rect.x)/rect.width), Math.max(0,(event.clientY-rect.y)/rect.height)];
  moveProbe();
});
scene.addEventListener('pointerleave', () => {pointer = null;});

let stage = 0, elapsed = 0, playing = !reduced.matches, visible = true, tick, last;
stages.forEach(([name, value, id], i) => {
  const row = document.createElement('button');
  row.className = 'row ' + id;
  row.innerHTML = '<span class="dot">'+(i+1)+'</span>'+name+'<b>'+value+'</b>';
  row.onclick = () => select(i);
  $('#steps').append(row);
  const part = document.createElement('button');
  part.setAttribute('aria-label', 'Jump to ' + name);
  part.innerHTML = '<span></span>';
  part.onclick = () => select(i);
  $('.timeline').append(part);
});
const segments = [...document.querySelectorAll('.timeline button')];
function progress() {
  if (stage === 1) moveProbe();
  segments[stage].firstChild.style.transform = 'scaleX(' + elapsed/duration + ')';
  $('#time').textContent = '0:' + String(Math.floor((stage*duration+elapsed)/1000)).padStart(2,'0') + ' / 0:20';
}
function highlightStep() {
  const list = $('#steps');
  const active = list.children[stage];
  list.style.setProperty('--start',active.offsetTop+'px');
  list.style.setProperty('--height',active.offsetHeight+'px');
}
new ResizeObserver(highlightStep).observe($('#steps'));
function render() {
  const [, , id, detail, a, b] = stages[stage];
  player.dataset.step = stage;
  pointer = null;
  $('#position').textContent = (stage+1) + ' / 4';
  $('#upper').textContent = a;
  $('#lower').textContent = b;
  [...$('#steps').children].forEach((row,i) => {
    row.querySelector('b').setAttribute('aria-hidden',i > stage);
    row.setAttribute('aria-pressed', i === stage);
    row.classList.toggle('pending', i > stage);
    segments[i].firstChild.style.transform = 'scaleX(' + Number(i < stage) + ')';
  });
  highlightStep();
  const equations = ['w = x₂ − x₁', 's = w × z', '989 / 2065 = 0.479', '2065 / 989 = 2.088'];
  const icon = stage > 1 ? '<img class="assistant" alt="" src="assets/robot-'+(stage === 2 ? 'diagnosis' : 'repair')+'.webp">' : '';
  const mark = stage > 1 ? '<img class="verdict" alt="" src="assets/'+(stage === 2 ? 'red-cross' : 'green-check')+'.webp">' : '';
  $('#explain').innerHTML = '<div class="'+id+'">'+icon+'<code>'+mark+equations[stage]+'</code><p>'+detail+'</p></div>';
  progress();
}
function select(i) {
  playing = false;
  stage = i;
  elapsed = 0;
  render();
  sync();
}
function frame(now) {
  elapsed += Math.max(0,now-last);
  last = now;
  if (elapsed >= duration) {
    elapsed %= duration;
    stage = (stage+1) % stages.length;
    render();
  } else progress();
  tick = requestAnimationFrame(frame);
}
function sync() {
  cancelAnimationFrame(tick);
  $('#toggle').setAttribute('aria-label', playing ? 'Pause replay' : 'Play replay');
  $('#toggle use').setAttribute('href', playing ? '#pause' : '#play');
  const active = playing && visible && !document.hidden && !$('dialog').open;
  player.classList.toggle('running', active);
  if (active) {
    last = performance.now();
    tick = requestAnimationFrame(frame);
  }
}
$('#toggle').onclick = () => { playing = !playing; sync(); };
document.addEventListener('visibilitychange', sync);
reduced.addEventListener('change', () => { if (reduced.matches) {playing = false; sync();} });
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(player);
render();
sync();

// The four examples follow the paper's qualitative figure, including its rounding.
const cases = [
  [144,'Fireplace','TV and stand beside a fireplace','Reference size',
    'If the TV and stand together are 2.7 m tall, how tall is the fireplace?',
    [['Reference','613 px × 2.64 m / 2.70 m'],['Focal length','599.7 px'],['Heights','2.68 m, 3.02 m']], '3.02 m','2.99 m','0.9%'],
  [138,'Bed','A chair and a bed seen through a bedroom door','Reference size',
    'If the chair is 0.8 m wide, how tall is the bed?',
    [['Reference','359 px × 2.64 m / 0.80 m'],['Focal length','1185.5 px'],['Heights','1.34 m, 1.08 m, 1.09 m']], '1.09 m','1.01 m','7.7%'],
  [25,'Wooden table','A wooden table beside a television on a glass stand','Compositional ratio',
    'How tall is the wooden table compared with the TV and TV table combined?',
    [['Wooden table','930 px·m'],['TV + TV table','584 + 1062 = 1646 px·m'],['Height ratio','930 / 1646']], '0.565','0.579','2.4%'],
  [13,'Cabinets','Wall cabinets above the washing machine','Compositional ratio',
    'How wide are the upper cabinets compared with the washing machine?',
    [['Cabinets','2065 px·m'],['Washing machine','989 px·m'],['Width ratio','2065 / 989']], '2.088','2.156','3.2%']
];
function blendScene() {
  const amount = +$('#blend').value;
  const photo = $('.photo');
  photo.style.setProperty('--depth', amount+'%');
  photo.querySelector('i').hidden = amount === 0 || amount === 100;
  $('#depthToggle').textContent = amount >= 50 ? 'Show RGB' : 'Show depth';
  photo.href = photo.querySelectorAll('img')[amount >= 50 ? 1 : 0].src;
  photo.dataset.alt = (amount >= 50 ? 'Relative depth · ' : '')+photo.querySelector('img').alt;
}
$('#blend').oninput = blendScene;
$('#depthToggle').onclick = () => {
  $('#blend').value = +$('#blend').value >= 50 ? 0 : 100;
  blendScene();
};
function showCase(index) {
  const [q,,alt,family,question,rows,prediction,gold,error] = cases[index];
  [...$('#cases').children].forEach((btn,i) => btn.setAttribute('aria-pressed', i===index));
  $('#record').innerHTML = `
    <a class="photo zoom" href="assets/q${q}.webp"><span class="layers" style="aspect-ratio:${q === 138 ? '3/4':'4/3'}"><img src="assets/q${q}.webp" alt="${alt}"><img class="depth-layer" src="assets/depth${q}.webp" alt=""><i></i></span><svg aria-hidden="true"><use href="#plus"/></svg></a>
    <article>
      <strong>q${q} · ${family}</strong>
      <h3>${question}</h3>
      <dl>${rows.map(([key,value]) => '<div><dt>'+key+'</dt><dd>'+value+'</dd></div>').join('')}</dl>
      <div class="answer"><span>Prediction<b class="green">${prediction}</b></span><span>Gold<b>${gold}</b></span><span>Relative error<b>${error}</b></span></div>
    </article>`;
  blendScene();
}
cases.forEach(([q,name],i) => {
  const btn = document.createElement('button');
  btn.innerHTML = '<img loading="lazy" alt="" src="assets/q'+q+'.webp"><span>'+name+'</span>';
  btn.onclick = () => showCase(i);
  $('#cases').append(btn);
});
showCase(0);

const dialog = $('dialog');
function zoom(large) {
  $('.viewer').classList.toggle('large',large);
  $('#enlarge').textContent = large ? 'Fit image' : 'Zoom in';
  $('.viewer').scrollTo(0,0);
}
document.addEventListener('click', event => {
    const link = event.target.closest('.zoom,.expand');
    if (!link) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    $('.viewer img').src = link.href;
    $('.viewer img').alt = link.dataset.alt || link.querySelector('img')?.alt || 'Omni3D-Bench paper figure with four recorded examples';
    $('#original').href = link.href;
    dialog.showModal();
    zoom(false);
    sync();
});
$('#close').onclick = () => dialog.close();
dialog.onclick = e => { if(e.target === dialog) dialog.close(); };
dialog.onclose = sync;
$('#enlarge').onclick = $('.viewer img').onclick = () => zoom(!$('.viewer').classList.contains('large'));

const links = [...document.querySelectorAll('nav a')];
function nav() {
  $('header').classList.toggle('shown',scrollY>$('.links').getBoundingClientRect().height+220);
  $('header').style.setProperty('--read', scrollY / Math.max(1, document.documentElement.scrollHeight-innerHeight));
  const current = links.filter(a => $(a.hash).getBoundingClientRect().top < innerHeight*0.35).pop();
  links.forEach(a => a.classList.toggle('current',current===a));
}
addEventListener('scroll',nav,{passive:true});
addEventListener('resize',nav);
nav();
