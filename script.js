'use strict';
const $ = selector => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const duration = 5000;
// Geometry is expressed in the original image plane scaled to a 384 px long edge.
// The repair examples apply STR faults to the paper's recorded measurements.
const cases = [
  {
    q:144, name:'Fireplace', alt:'TV and stand beside a fireplace', family:'Reference size',
    question:'If the TV and stand together are 2.7 m tall, how tall is the fireplace?',
    answer:['3.02 m','2.99 m','0.9%'],
    labels:[['TV + stand',44,19],['Fireplace',82,78]],
    measure:'M100 86h10m-5 0v116m-5 0h10 M280 97h10m-5 0v134m-5 0h10',
    path:'M163 123 C220 52 256 220 344 154',
    stages:[
      ['Segment objects','613 px','h = y₂ − y₁','The TV and stand form one reference. Their combined height is 613 pixels in the recorded detection.','613 px',''],
      ['Estimate depth','2.64 m','f = h × z / H','The reference is 2.70 m tall and 2.64 m from the camera. Use both to calibrate the image.','2.64 m',''],
      ['Find missing scale','px·m','H = h × z','The faulty function omits focal length. Pixel height times depth still carries a pixel unit.','2.70 m','?'],
      ['Restore scale','3.02 m','H = h × z / f','At f = 599.7 px, the two heights are 2.68 and 3.02 m. The upper median selects 3.02 m.','2.70 m','3.02 m']
    ]
  },
  {
    q:138, name:'Bed', alt:'A chair and a bed seen through a bedroom door', family:'Reference size',
    question:'If the chair is 0.8 m wide, how tall is the bed?',
    answer:['1.09 m','1.01 m','7.7%'],
    labels:[['Chair',25,25],['Bed',81,68]],
    measure:'M40 116v10m0-5h59m0-5v10 M196 118h10m-5 0v87m-5 0h10',
    path:'M75 153 C103 255 181 67 248 165',
    stages:[
      ['Segment objects','359 px','w = x₂ − x₁','Use the width of the partly hidden chair as the reference for the height of the bed.','359 px',''],
      ['Estimate depth','2.64 m','f = w × z / W','The chair is 0.80 m wide and 2.64 m away. The trace gives a focal length of 1185.5 px.','2.64 m',''],
      ['Find missing scale','px·m','H = h × z','Without the focal length, none of the three bed detections yields a height in meters.','0.80 m','?'],
      ['Restore scale','1.09 m','H = h × z / f','The corrected heights are 1.34, 1.08 and 1.09 m. Their median gives the bed height.','0.80 m','1.09 m']
    ]
  },
  {
    q:25, name:'Wooden table', alt:'A wooden table beside a television on a glass stand', family:'Compositional ratio',
    question:'How tall is the wooden table compared with the TV and TV table combined?',
    answer:['0.565','0.579','2.4%'],
    labels:[['Table',18,81],['TV + stand',68,35]],
    measure:'M18 68h10m-5 0v137m-5 0h10 M359 1h10m-5 0v212m-5 0h10',
    path:'M65 128 C170 215 192 41 253 43 S338 153 275 173',
    stages:[
      ['Segment objects','3 objects','A / (B + C)','The wooden table is the target. The TV and its glass stand form the comparison group.','',''],
      ['Estimate depth','1646 px·m','584 + 1062 = 1646','Weight each extent by its depth. The TV and stand contribute 584 and 1062 px·m.','',''],
      ['Diagnose reversal','1.770','1646 / 930 ≈ 1.770','The function divides the TV group by the wooden table. The question asks for the opposite order.','930','1646'],
      ['Repair ratio','0.565','930 / 1646 ≈ 0.565','Put the wooden table in the numerator. Its height is about 56.5% of the combined height.','930','1646']
    ]
  },
  {
    q:13, name:'Cabinets', alt:'Wall cabinets above the washing machine', family:'Compositional ratio',
    question:'How wide are the upper cabinets compared with the washing machine?',
    answer:['2.088','2.156','3.2%'],
    labels:[['Cabinets',46,31],['Washer',65,55]],
    measure:'M104 49v10m0-5h218.6m0-5v10M171 263v10m0-5h126.2m0-5v10',
    path:'M210 35 C308 81 132 157 230 219',
    stages:[
      ['Segment objects','1093 px  /  631 px','w = x₂ − x₁','SlimSAM highlights the cabinets and washer. The recorded boxes provide their widths.','1093 px','631 px'],
      ['Estimate depth','1.89 m  /  1.57 m','s = w × z','Probe the relative depth map. The trace uses 1.89 m for the cabinets and 1.57 m for the washer.','1.89 m','1.57 m'],
      ['Diagnose reversal','0.479','989 / 2065 ≈ 0.479','The function divides the washer by the cabinets. Swap the two arguments.','2065 px·m','989 px·m'],
      ['Repair ratio','2.088','2065 / 989 ≈ 2.088','Cabinets now come first. The result is within 3.2% of the reference ratio of 2.156.','2065 px·m','989 px·m']
    ]
  }
];

const dialog = $('dialog');
const hero = $('#demo .player');
const record = hero.cloneNode(true);
record.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
$('#record').append(record);
const sceneBox = document.createElement('a');
sceneBox.className = 'photo zoom';
sceneBox.innerHTML = '<svg aria-hidden="true"><use href="#plus"/></svg>';
record.querySelector('.scene').before(sceneBox);
sceneBox.append(record.querySelector('.scene'));
record.querySelector('.scene').classList.add('layers');
record.querySelector('.distance').classList.add('depth-layer');
record.querySelector('.scene').insertAdjacentHTML('beforeend','<span class="divider"></span>');

function createReplay(player) {
  const find = selector => player.querySelector(selector);
  const scene = find('.scene'), probe = find('.probe'), path = find('.marker-path');
  const list = find('.replay-steps'), timeline = find('.timeline'), toggle = find('.replay-toggle');
  const isTask = player === record;
  let stage, elapsed, playing, visible = false, tick, last, samples, pointer, current, length;
  const rows = [], bars = [];
  const tones = ['loc','depth','fault','fix'];
  tones.forEach((tone,i) => {
    const row = document.createElement('button');
    row.className = 'row '+tone;
    const bar = document.createElement('button');
    bar.innerHTML = '<span></span>';
    row.onclick = bar.onclick = () => {
      playing = false;
      stage = i;
      elapsed = 0;
      render();
      sync();
    };
    list.append(row);
    timeline.append(bar);
    rows.push(row);
    bars.push(bar);
  });

  function load(data) {
    current = data;
    const {q,alt,question,family,labels,stages} = data;
    const portrait = q === 138;
    const w = portrait ? 288 : 384, h = portrait ? 384 : 288;
    if (isTask) {
      player.classList.toggle('portrait',portrait);
      find('.question strong').textContent = 'q'+q+' · '+family;
      find('.question h2').textContent = question;
      scene.style.aspectRatio = w+'/'+h;
      Object.assign(scene.firstElementChild,{src:'assets/q'+q+'.webp',alt,width:w,height:h});
      find('.segmentation').src = 'assets/segments'+(q===13?'':q)+'.webp';
      Object.assign(find('.distance'),{src:'assets/depth'+q+'.webp',alt:'Relative depth · '+alt});
      find('.overlay').setAttribute('viewBox','0 0 '+w+' '+h);
      find('.measure path').setAttribute('d',data.measure);
      path.setAttribute('d',data.path);
      labels.forEach(([name,x,y],i) => {
        const label = find(i?'.lower':'.upper');
        label.firstChild.nodeValue = name+' ';
        label.style.left = x+'%';
        label.style.top = y+'%';
      });
    }
    length = path.getTotalLength();
    find('.markers').innerHTML = (q===25 ? [0,.56,1] : [0,1]).map(t => {
      const {x,y} = path.getPointAtLength(t*length);
      return '<circle cx="'+x+'" cy="'+y+'" r="4"/>';
    }).join('');
    samples = null;
    probe.lastElementChild.textContent = '';
    const map = new Image();
    map.onload = () => {
      if (data !== current) return;
      const canvas = document.createElement('canvas');
      canvas.width = map.width;
      canvas.height = map.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(map,0,0);
      samples = ctx.getImageData(0,0,map.width,map.height);
      if (stage===1) moveProbe();
    };
    map.src = 'assets/map'+q+'.png';
    stages.forEach(([name,value],i) => {
      rows[i].innerHTML = '<span class="dot">'+(i+1)+'</span>'+name+'<b>'+value+'</b>';
      bars[i].setAttribute('aria-label','Jump to '+name);
    });
    elapsed = stage = 0;
    playing = !reduced.matches;
    render();
    sync();
  }
  function moveProbe() {
    const t = elapsed/duration;
    const fraction = (1-Math.cos(Math.PI*Math.max(0,Math.min(1,(t-.22)/.56))))/2;
    const point = path.getPointAtLength(length*fraction);
    const view = find('.overlay').viewBox.baseVal;
    const sweep = Math.abs(2*fraction-1)**6;
    const [x,y] = pointer || [(point.x+12*sweep*Math.sin(t*20))/view.width,
                              (point.y+6*sweep*Math.sin(t*27))/view.height];
    probe.firstElementChild.style.left = 100*x+'%';
    probe.firstElementChild.style.top = 100*y+'%';
    if (samples) {
      const {width,height,data} = samples;
      const idx = 4*(Math.min(height-1,Math.floor(y*height))*width+Math.min(width-1,Math.floor(x*width)));
      const reading = 'Relative depth  '+(data[idx]/255).toFixed(2);
      if (probe.lastElementChild.textContent !== reading) probe.lastElementChild.textContent = reading;
    }
  }
  scene.onpointermove = event => {
    if (stage !== 1) return;
    const rect = scene.getBoundingClientRect();
    pointer = [Math.max(0,(event.clientX-rect.x)/rect.width),Math.max(0,(event.clientY-rect.y)/rect.height)];
    moveProbe();
  };
  scene.onpointerleave = () => {pointer = null;};
  function progress() {
    if (stage === 1) moveProbe();
    bars[stage].firstChild.style.transform = 'scaleX('+elapsed/duration+')';
    find('.replay-time').textContent = '0:'+String(Math.floor((stage*duration+elapsed)/1000)).padStart(2,'0')+' / 0:20';
  }
  function highlightStep() {
    list.style.setProperty('--start',rows[stage].offsetTop+'px');
    list.style.setProperty('--height',rows[stage].offsetHeight+'px');
  }
  new ResizeObserver(highlightStep).observe(list);
  function render() {
    const [,,equation,detail,a,b] = current.stages[stage];
    player.dataset.step = stage;
    pointer = null;
    if (isTask) {
      player.classList.remove('comparing');
      $('#blend').value = stage===1 ? 100 : 0;
      blendScene();
    }
    find('.replay-position').textContent = (stage+1)+' / 4';
    find('.replay-upper').textContent = a;
    find('.replay-lower').textContent = b;
    rows.forEach((row,i) => {
      row.querySelector('b').setAttribute('aria-hidden',i > stage);
      row.setAttribute('aria-pressed',i === stage);
      row.classList.toggle('pending',i > stage);
      bars[i].firstChild.style.transform = 'scaleX('+Number(i<stage)+')';
    });
    highlightStep();
    const icon = stage > 1 ? '<img class="assistant" alt="" src="assets/robot-'+(stage===2?'diagnosis':'repair')+'.webp">' : '';
    const mark = stage > 1 ? '<img class="verdict" alt="" src="assets/'+(stage===2?'red-cross':'green-check')+'.webp">' : '';
    find('.replay-explain').innerHTML = '<div class="'+tones[stage]+'">'+icon+'<code>'+mark+equation+'</code><p>'+detail+'</p></div>';
    progress();
  }
  function frame(now) {
    elapsed += Math.max(0,now-last);
    last = now;
    if (elapsed >= duration) {
      elapsed %= duration;
      stage = (stage+1)%4;
      render();
    } else progress();
    tick = requestAnimationFrame(frame);
  }
  function sync() {
    cancelAnimationFrame(tick);
    toggle.setAttribute('aria-label',playing?'Pause replay':'Play replay');
    toggle.querySelector('use').setAttribute('href',playing?'#pause':'#play');
    const active = playing && visible && !document.hidden && !dialog.open;
    player.classList.toggle('running',active);
    if (active) {
      last = performance.now();
      tick = requestAnimationFrame(frame);
    }
  }
  toggle.onclick = () => {
    if (player.classList.contains('comparing')) render();
    playing = !playing;
    sync();
  };
  function compare() {
    playing = false;
    player.classList.add('comparing');
    sync();
    blendScene();
  }
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',() => {if(reduced.matches){playing=false;sync();}});
  new IntersectionObserver(([entry]) => {visible = entry.isIntersecting;sync();}).observe(player);
  return {load,sync,compare};
}

const intro = createReplay(hero), replay = createReplay(record);
function sync() { intro.sync(); replay.sync(); }
intro.load(cases[3]);
function blendScene() {
  const amount = +$('#blend').value;
  sceneBox.style.setProperty('--depth', amount+'%');
  sceneBox.querySelector('.divider').hidden = amount===0 || amount===100;
  $('#depthToggle').textContent = amount>=50 ? 'Show RGB' : 'Show depth';
  const target = sceneBox.querySelector(amount>=50 ? '.distance' : '.scene > img');
  sceneBox.href = target.src;
  sceneBox.dataset.alt = target.alt;
  sceneBox.setAttribute('aria-label','Enlarge '+target.alt);
}
$('#blend').oninput = replay.compare;
$('#depthToggle').onclick = () => {
  $('#blend').value = +$('#blend').value>=50 ? 0 : 100;
  replay.compare();
};
function showCase(index) {
  [...$('#cases').children].forEach((btn,i) => btn.setAttribute('aria-pressed',i===index));
  replay.load(cases[index]);
  $('.answer').innerHTML = cases[index].answer.map((value,i) =>
    '<span>'+['Prediction','Gold','Relative error'][i]+'<b class="'+(i?'':'green')+'">'+value+'</b></span>').join('');
}
cases.forEach(({q,name},i) => {
  const btn = document.createElement('button');
  btn.innerHTML = '<img loading="lazy" alt="" src="assets/q'+q+'.webp"><span>'+name+'</span>';
  btn.onclick = () => showCase(i);
  $('#cases').append(btn);
});
showCase(0);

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
