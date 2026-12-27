'use strict';

// Small button groups retain keyboard focus when the associated view changes.
function choices(id, renderView, initial = 0) {
  const items = [...$(id).querySelectorAll('button')];
  function select(index) {
    items.forEach((item, i) => item.setAttribute('aria-pressed', i === index));
    renderView(index);
  }
  items.forEach((item, i) => { item.onclick = () => select(i); });
  select(initial);
  return select;
}

choices('#repair', fixed => {
  const numerator = fixed ? 'bed_px × bed_depth' : 'bed_length';
  const denominator = fixed ? 'bed_length' : 'bed_px × bed_depth';
  $('#calculation').className = fixed ? 'valid' : 'invalid';
  $('#calculation').innerHTML = `
    <div class="equation"><span>focal =</span><span class="fraction"><span>${numerator}</span><span>${denominator}</span></span><b>${fixed ? 'px' : '1/px'}</b></div>
    <div class="equation"><span>length =</span><span class="fraction"><span>chair_px × chair_depth</span><span>focal</span></span><b>${fixed ? 'm' : 'px²·m'}</b></div>
    <p><img class="verdict" src="assets/${fixed ? 'green-check':'red-cross'}.webp" alt=""><b>${fixed ? 'Valid length.' : 'Invalid units.'}</b> ${fixed ? 'Dividing the chair’s depth-weighted width by a focal length in pixels leaves meters.' : 'The inverted scale divides by inverse pixels. Two pixel factors remain in the answer.'}</p>`;
});

const steps = [
  ['Find a shared call', 'Different questions can fail inside the same function. FTR groups their nested traces by the operation they share.', 'Width of A relative to B', 'Height of C relative to D', 'measure_ratio(target, reference)'],
  ['Check the argument order', 'The trace shows that the reference became the numerator. Reversing the division gives the ratio requested by the caller.', 'Requested · target / reference', 'Observed · reference / target', 'Diagnosis · inverted ratio'],
  ['Keep the interface', 'The language model writes function skeletons. Each can expose choices about which detections to keep and how to combine their depth-weighted extents.', 'Select object instances', 'Aggregate each group', 'return target / reference'],
  ['Run each configuration', 'FTR evaluates the alternatives on development questions. For each STR fault, all methods use the same 30 questions for selection.', 'Candidate implementations', 'Development answers', 'Rank by accuracy'],
  ['Check before reuse', 'Three critics vote on the candidate. On Omni3D, installation requires panel approval, a preserved interface and a gain in development accuracy. Later callers can reuse the revised function.', 'Units  ·  Scope  ·  Sanity', 'Interface + accuracy check', 'Update the shared library']
];
const selectStep = choices('#workflow', i => {
  const [title, body, ...lines] = steps[i];
  $('#stepDetail').innerHTML = `<div><h3>${title}</h3><p>${body}</p>
    <button id="nextStep">${i === 4 ? 'Start again ↺' : 'Next step →'}</button></div>
    <div class="flow"><img src="assets/${['robot-diagnosis','robot-diagnosis','robot-repair','gear','robot-repair'][i]}.webp" alt="">${lines.map(line => '<span>'+line+'</span>').join('')}</div>`;
  $('#nextStep').onclick = () => {
    selectStep((i + 1) % steps.length);
    $('#nextStep').focus({preventScroll:true});
  };
});

// Paper, held-out repair on STR. Aggregate values are independent of rounded fault cells.
const systems = [
  ['Molmo-7B', [0,0,0,0,0,0,-3.75,0,0], -.417, 2.0, 0],
  ['LLaVA-OneVision-7B', [0,0,0,.043,0,0,-1.25,0,0], -.134, 3.0, 0],
  ['Qwen2-VL-7B', [0,.25,0,0,0,0,-4.75,0,0], -.500, 1.8, 0],
  ['GPT-4o', [1,.25,.73,1,1,0,0,1,1], .665, 17.9, 5],
  ['Qwen3-VL-32B', [1,1,.73,1,1,1,0,1,1], .859, 20.6, 7],
  ['FTR + GPT-4o', [1,1,.80,1,1,0,0,1,1], .756, 18.7, 6],
  ['FTR + Qwen3-VL-32B', [1,1,.77,1,1,1,.50,1,1], .919, 20.9, 7]
];
const faults = [
  ['Focal length omitted','Reference size','The function skips the focal length when converting an image extent to a metric length.'],
  ['Ratio inverted','Ratio','The function divides the reference by the target, reversing the order of the requested ratio.'],
  ['Default parameter only','Reference size','The function uses the default parameter even when the caller specifies a different one.'],
  ['Silent abstention','Both families','The function returns no measurement without raising an error.'],
  ['Calibration inverted','Reference size','The reference length and depth-weighted image extent trade places in the focal length calculation.'],
  ['Centimeters returned as meters','Both families','The function returns a value in centimeters where the caller expects meters.'],
  ['Wrong instance aggregation','Both families','The smallest target replaces the median for size. For ratios, the largest contribution replaces the sum.'],
  ['Depth fixed at one meter','Reference size','The function substitutes a constant one-meter depth for the measured depth.'],
  ['Depth term omitted','Reference size','The measurement drops the depth term from the calculation.']
];
const metrics = [
  ['Mean recovery',1, v => v.toFixed(3), 'Mean normalized recovery across nine faults. A value of 1 restores all accuracy lost to the fault.'],
  ['Mean accuracy',25, v => v.toFixed(1)+'%', 'Absolute answer accuracy on held-out images, averaged across faults. The axis runs from 0 to 25%.'],
  ['Faults repaired',9, v => v+'/9', 'Number of faults with at least 95% of the lost accuracy restored.']
];
let model = 6, fault = 6;
function inspectFault() {
  const [title, family, why] = faults[fault];
  const [name, values] = systems[model];
  $('#faultDetail').innerHTML = `<div><strong>F${fault+1} · ${family}</strong><h4>${title}</h4><p>${why}</p></div>
    <div class="score"><span>${name}</span><b>${values[fault].toFixed(3)}</b>Normalized recovery</div>`;
}
function pickModel(i) {
  model = i;
  document.querySelectorAll('#strTable tbody button, #compare button').forEach(button => {
    button.setAttribute('aria-pressed', +button.dataset.model === i);
  });
  inspectFault();
}
choices('#metric', metric => {
  const [label, max, format, note] = metrics[metric];
  $('#metricNote').textContent = note;
  $('#compare').innerHTML = `<div class="axis"><span>${format(max)}</span><span>0</span></div>` +
    [3,4].map(index => {
      const diff = systems[index+2][metric+2] - systems[index][metric+2];
      const gain = [diff.toFixed(3), diff.toFixed(1)+' pp', diff.toFixed(0)+' fault'][metric];
      return `<div class="pair"><div class="columns">${[index,index+2].map((id, type) => {
        const [name] = systems[id], value = systems[id][metric+2];
        return `<button data-model="${id}" aria-pressed="${id===model}" aria-label="${name}, ${label} ${format(value)}. Inspect faults" style="--size:${100*value/max}%">
          <b>${format(value)}</b><i></i></button>`;
      }).join('')}</div><b>${systems[index][0]}</b><span>${diff ? '+'+gain : 'No change'}</span></div>`;
    }).join('');
  $('#compare').querySelectorAll('button').forEach(btn => {
    btn.onclick = () => {
      pickModel(+btn.dataset.model);
      $('#faults').scrollIntoView({block:'start'});
      $('#faultPicker [aria-pressed="true"]').focus({preventScroll:true});
    };
  });
});

// Each table uses native headers and a stable sort. The colored bars share a zero baseline.
function sortable(target, label, columns, start, decorate) {
  const host = $(target);
  let current = start, direction = -1, rows = [];
  host.innerHTML = `<div class="scroll-table" tabindex="0" role="region" aria-label="${label}"><table aria-label="${label}">
    <thead><tr>${columns.map(text => '<th scope="col"><button>'+text+'</button></th>').join('')}</tr></thead><tbody></tbody></table></div>`;
  const heads = [...host.querySelectorAll('th')];
  function draw() {
    heads.forEach((th,i) => th.setAttribute('aria-sort', i !== current ? 'none' : direction > 0 ? 'ascending' : 'descending'));
    const sorted = [...rows].sort((a,b) => direction * (current === 0 ? a[0].localeCompare(b[0]) : a[current]-b[current]));
    const max = Math.max(...rows.map(row => Number(row[current])));
    host.querySelector('tbody').innerHTML = sorted.map(row =>
      '<tr>'+columns.map((_,i) => {
        const v = row[i];
        const tag = i === 0 ? 'th' : 'td';
        const bar = i === current && i > 0 && v > 0 ? ' style="--width:'+ (100*v/max) +'%"' : '';
        return '<'+tag+bar+'>'+decorate(row,i)+'</'+tag+'>';
      }).join('')+'</tr>').join('');
  }
  heads.forEach((th,i) => th.firstChild.onclick = () => {
    direction = i === current ? -direction : i === 0 || columns[i] === 'Tokens/q' ? 1 : -1;
    current = i;
    draw();
  });
  return data => { rows = data; draw(); };
}
const strRows = sortable('#strTable','STR repair by model',['Model','Fault R','Mean R','Accuracy','Repaired'],1,
  (row,i) => {
    const id = systems.findIndex(s => s[0] === row[0]);
    if (!i) return `<button data-model="${id}" aria-pressed="${id===model}">${row[0]}</button>`;
    if (i === 1) return `<b class="${row[i]<0?'negative':row[i]>=.95?'green':''}">${row[i].toFixed(3)}</b>`;
    return metrics[i-2][2](row[i]);
  });
$('#strTable').onclick = e => {
  const btn = e.target.closest('[data-model]');
  if (btn) pickModel(+btn.dataset.model);
};
$('#faultPicker').innerHTML = faults.map(([name],i) => `<button title="${name}" aria-label="F${i+1} · ${name}">F${i+1}</button>`).join('');
choices('#faultPicker', i => {
  fault = i;
  inspectFault();
  $('#strTable thead th:nth-child(2) button').textContent = 'F'+(i+1)+' R';
  strRows(systems.map(([name,values,...rest])=>[name,values[i],...rest]));
}, fault);

// Omni3D-Bench methods, followed by exposure splits and round decomposition.
const methods = [
  ['Qwen3-VL-32B',30.1,62.7,61.6,30.0,11.1,814],
  ['GPT-4o',28.1,66.7,57.2,28.1,8.2,956],
  ['Molmo-7B',26.3,58.7,58.1,25.7,7.4,1247],
  ['Qwen2-VL-7B',22.2,58.7,36.0,14.3,9.6,1058],
  ['LLaVA-OneVision-7B',18.0,58.7,12.8,11.4,10.0,4900],
  ['VisProg',25.1,62.7,44.2,17.1,10.7,2328],
  ['ViperGPT',25.0,57.3,45.3,22.9,10.0,4348],
  ['VADAR',29.9,56.0,57.6,21.7,15.9,5090],
  ['TVP',33.3,60.0,61.6,24.3,19.3,128727],
  ['FTR (best of 20)',35.4,66.7,62.4,31.4,19.3,10575]
];
const rank = sortable('#ranking','Omni3D-Bench accuracy',['Method','Overall','Yes/no','Choice','Count','Float','Tokens/q'],1,
  (row,i) => {
    const value = !i ? row[i] : i===6 ? row[i].toLocaleString('en-US') : row[i].toFixed(1);
    return row === methods[9] ? '<b class="green">'+value+'</b>' : value;
  });
choices('#family', i => rank(i === 0 ? methods : i === 1 ? methods.slice(0,5) : methods.slice(5)));
const partitions = [
  [['All questions',500,28.40,34.26,.53],['Feedback',165,12.22,21.98,2.36],['No feedback',164,11.52,19.53,2.05]],
  [['All questions',500,28.40,34.25,.51],['Feedback',164,11.65,22.96,2.08],['No feedback',165,12.06,18.55,2.41],['No image feedback',84,12.19,22.38,3.44]]
];
choices('#split', i => {
  $('#transfer').innerHTML = [...partitions[i],['Fixed route',171,60.23,60.23,0]].map(([name,n,a,b,sd]) =>
    `<div><span>${name}<small>n = ${n}</small></span><div>
      <div><i style="--width:${a}%"></i>${a.toFixed(2)}%</div>
      <div><i style="--width:${b}%"></i>${b.toFixed(2)}% ± ${sd.toFixed(2)}</div>
    </div><b class="green">${b-a > 0 ? '+' : ''}${(b-a).toFixed(2)} pp</b></div>`).join('');
  $('#splitNote').textContent = 'Means over 20 seeds, with standard deviations for round two. Changes are in percentage points. '+
    (i ? '“No image feedback” is a subset of questions without feedback. Its size is averaged across seeds.' : 'All questions about the same image stay together. Fixed-route questions bypass library construction.');
});
const rounds = [[28.4,33.9,34.3,34.2,34.2],[21.4,30.6,31.1,31.1,31.1],[8.9,16.6,17.2,17.2,17.2],[11.9,20.2,20.8,20.7,20.7],[60.2,60.2,60.2,60.2,60.2]];
choices('#cohort', i => {
  $('#rounds').innerHTML = rounds[i].map((value,r) => `<div><b>${value.toFixed(1)}%</b><i style="--size:${value*2}px"></i>L${r}</div>`).join('');
});
const ablations = [
  ['Direct construction',.379,2.95,.094,.67],['Diagnosis only',.495,3.60,.127,1.11],
  ['Geometry guidance only',.406,3.30,.090,1.00],['Without feedback revision',.530,4.65,.103,1.01],
  ['Without candidate search',.658,5.85,.128,1.19],['Full FTR',.719,6.30,.148,1.23]
];
sortable('#ablation','STR ablations',['Variant','Mean R','Repaired / 9'],1, (row,i) =>
  !i ? row[0] : row[i].toFixed(4-i)+' ± '+row[i+2].toFixed(4-i))(ablations);
