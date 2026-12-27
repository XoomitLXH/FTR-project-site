'use strict';
const $ = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const player = $('.player');
const stages = [
  ['Localize objects', '1093 px  /  631 px', 'loc', 'Compare the widths of the two detected regions in the original image.', '1093 px', '631 px'],
  ['Read depth', '1.89 m  /  1.57 m', 'depth', 'Multiply each width by its depth. The cabinets are farther from the camera.', '1.89 m', '1.57 m'],
  ['Diagnose reversal', '0.479', 'fault', '989 / 2065 gives 0.479. The function puts the washer first, reversing the requested ratio.', '2065 px·m', '989 px·m'],
  ['Repair ratio', '2.088', 'fix', '2065 / 989 gives 2.088. The repaired function is within 3.2% of the reference ratio of 2.156.', '2065 px·m', '989 px·m']
];
const duration = 5000;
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
  segments[stage].firstChild.style.transform = 'scaleX(' + elapsed/duration + ')';
  $('#time').textContent = '0:' + String(Math.floor((stage*duration+elapsed)/1000)).padStart(2,'0') + ' / 0:20';
}
function render() {
  const [, , id, detail, a, b] = stages[stage];
  player.dataset.step = stage;
  $('#position').textContent = (stage+1) + ' / 4';
  $('#upper').textContent = a;
  $('#lower').textContent = b;
  [...$('#steps').children].forEach((row,i) => {
    row.querySelector('b').setAttribute('aria-hidden',i > stage);
    row.setAttribute('aria-pressed', i === stage);
    row.classList.toggle('pending', i > stage);
    segments[i].firstChild.style.transform = 'scaleX(' + Number(i < stage) + ')';
  });
  const code = ['width = right − left','value = width × depth','− return washer / cabinets','+ return cabinets / washer'];
  $('#explain').innerHTML = '<div class="'+id+'"><code>'+code[stage]+'</code><p>'+detail+'</p></div>';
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
function showCase(index) {
  const [q,,alt,family,question,rows,prediction,gold,error] = cases[index];
  [...$('#cases').children].forEach((btn,i) => btn.setAttribute('aria-pressed', i===index));
  $('#record').innerHTML = `
    <div class="photo"><img src="assets/q${q}.webp" alt="${alt}"></div>
    <article>
      <strong>q${q} · ${family}</strong>
      <h3>${question}</h3>
      <dl>${rows.map(([key,value]) => '<div><dt>'+key+'</dt><dd>'+value+'</dd></div>').join('')}</dl>
      <div class="answer"><span>Prediction<b class="green">${prediction}</b></span><span>Gold<b>${gold}</b></span><span>Relative error<b>${error}</b></span></div>
    </article>`;
}
cases.forEach(([q,name],i) => {
  const btn = document.createElement('button');
  btn.innerHTML = '<img loading="lazy" alt="" src="assets/q'+q+'.webp"><span>'+name+'</span>';
  btn.onclick = () => showCase(i);
  $('#cases').append(btn);
});
showCase(0);

const results = [['All questions',28.40,34.26],['Feedback',12.22,21.98],['No feedback',11.52,19.53]];
for (const [label,empty,refined] of results) {
  $('#bars').insertAdjacentHTML('beforeend', `<div><b>${label}</b><div>${[empty,refined].map(value =>
    '<div><i style="width:'+value*2.3+'%"></i>'+value.toFixed(2)+'%</div>').join('')}</div></div>`);
}
const dialog = $('dialog');
function zoom(large) {
  $('.viewer').classList.toggle('large',large);
  $('#enlarge').textContent = large ? 'Fit image' : 'Zoom in';
  $('.viewer').scrollTo(0,0);
}
document.querySelectorAll('.zoom,.expand').forEach(link => {
  if (link.classList.contains('zoom')) link.insertAdjacentHTML('beforeend','<svg aria-hidden="true"><use href="#plus"/></svg>');
  link.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    $('.viewer img').src = link.href;
    $('.viewer img').alt = link.querySelector('img')?.alt || 'Omni3D-Bench paper figure with four recorded examples';
    $('#original').href = link.href;
    dialog.showModal();
    zoom(false);
    sync();
  };
});
$('#close').onclick = () => dialog.close();
dialog.onclick = e => { if(e.target === dialog) dialog.close(); };
dialog.onclose = sync;
$('#enlarge').onclick = $('.viewer img').onclick = () => zoom(!$('.viewer').classList.contains('large'));

const links = [...document.querySelectorAll('nav a')];
function nav() {
  $('header').classList.toggle('shown',scrollY>$('.links').getBoundingClientRect().height+220);
  const current = links.filter(a => $(a.hash).getBoundingClientRect().top < innerHeight*0.35).pop();
  links.forEach(a => a.classList.toggle('current',current===a));
}
addEventListener('scroll',nav,{passive:true});
addEventListener('resize',nav);
nav();
