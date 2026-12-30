import {HF,TX} from './data.js';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const still=document.documentElement.dataset.motion=='off';

/* tooltip: any element with data-tip */
const tip=document.body.appendChild(Object.assign(document.createElement('div'),{id:'tip'}));tip.setAttribute('role','status');
const place=(x,y)=>{const w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=Math.max(8,Math.min(innerWidth-w-8,x-w/2))+'px';tip.style.top=(y-h-16<8?y+20:y-h-16)+'px'};
document.addEventListener('pointerover',e=>{const t=e.target.closest?.('[data-tip]');if(t){tip.textContent=t.dataset.tip;tip.classList.add('on');place(e.clientX,e.clientY)}else tip.classList.remove('on')});
document.addEventListener('pointermove',e=>{if(tip.classList.contains('on'))place(e.clientX,e.clientY)});
document.addEventListener('focusin',e=>{const t=e.target.closest?.('[data-tip]');if(t){tip.textContent=t.dataset.tip;tip.classList.add('on');const b=t.getBoundingClientRect();place(b.x+b.width/2,b.y)}else tip.classList.remove('on')});

/* Hybrid Fair against seven baselines */
for(const el of $$('[data-chart=hf]')){
  const ML={LR:'Logistic regression',MLP:'Neural network',RF:'Random forest',XGB:'XGBoost'},metrics={f1:'F1',auc_pr:'AUC-PR',precision:'Precision',recall:'Recall'};
  el.innerHTML=`<div class="seg" role="group" aria-label="Metric">${Object.entries(metrics).map(([k,v])=>`<button type="button" data-m="${k}">${v}</button>`).join('')}</div>
  <div class="key"><span><i class="big" style="--c:var(--k1)"></i>Hybrid Fair</span><span><i style="--c:var(--k2)"></i>Six other methods</span><span>Vertical line: FedAvg, the standard method</span></div>
  <div class="plot">${HF.f1.map((r,i)=>`<div class="pr"><div class="nm"><b>${ML[r.model]}</b> <span>${r.ds}</span></div><div class="tr">${Object.keys(r.v).filter(k=>k!='FedAvg').map(k=>`<span class="d${k=='Hybrid Fair'?' h':''}" data-r="${i}" data-k="${k}"></span>`).join('')}</div><div class="val"></div></div>`).join('')}
  <div class="axis"><span></span><div></div></div></div><p class="note" aria-live="polite"></p>`;
  const dark=!!el.closest('.on-blue');el.style.setProperty('--k1',dark?'#fff':'var(--blue)');el.style.setProperty('--k2',dark?'#ffffff80':'#a89aa1');
  const set=m=>{
    const rows=HF[m],pc=(r,k)=>(r.v[k]/r.v.FedAvg-1)*100,all=rows.flatMap(r=>Object.keys(r.v).map(k=>pc(r,k)));
    const lo=Math.min(...all),hi=Math.max(...all),st=hi-lo>45?20:hi-lo>22?10:5,a=Math.floor(lo/st)*st,b=Math.ceil(hi/st)*st,X=v=>(v-a)/(b-a)*100+'%';
    el.style.setProperty('--z',X(0));let wins=0;
    $$('.d',el).forEach(d=>{const r=rows[d.dataset.r],k=d.dataset.k,p=pc(r,k);d.style.left=X(p);d.dataset.tip=`${k}: ${metrics[m]} ${r.v[k].toFixed(3)}, ${p>=0?'+':'−'}${Math.abs(p).toFixed(1)}% against FedAvg (${r.v.FedAvg.toFixed(3)})`});
    $$('.val',el).forEach((v,i)=>{const r=rows[i],p=pc(r,'Hybrid Fair'),top=Object.entries(r.v).every(([k,x])=>k=='Hybrid Fair'||x<r.v['Hybrid Fair']);wins+=top;v.innerHTML=`${p>=0?'+':'−'}${Math.abs(p).toFixed(1)}%<small>${top?'highest of all 8':'not the highest'}</small>`});
    const t=[];for(let v=a;v<=b+.01;v+=st)t.push(v);const skip=el.clientWidth<520&&t.length>5?2:1;
    $('.axis div',el).innerHTML=t.filter((v)=>(Math.round(v/st))%skip==0).map(v=>`<span style="left:${X(v)}">${v==0?'0':(v>0?'+':'−')+Math.abs(v)+'%'}</span>`).join('');
    $('.note',el).textContent=`Hybrid Fair has the highest ${metrics[m]} in ${wins} of 8 combinations. Every dot is a mean over ten seeds, shown as change against FedAvg. Hover or tap a dot for its value.`;
    $$('.seg button',el).forEach(b=>b.setAttribute('aria-pressed',b.dataset.m==m));
  };
  $('.seg',el).addEventListener('click',e=>e.target.dataset.m&&set(e.target.dataset.m));set('f1');
}

/* ECG: every parameter is a dot */
const BLOCKS=[['Feed-forward',4240,'#1f3bff'],['Attention',1088,'#e2452f'],['Everything else',1315,'#0f8f7a']];
const VAR=[ // name, parameters, accuracy, dots removed from [feed-forward, attention], flash, ram, macs
 ['Full model',6643,98.66,[0,0],28300,33012,563998],
 ['Share query and key',6371,98.68,[0,272],27172,33012,563998],
 ['Physics filter in attention',5859,98.33,[0,784],24804,14004,307438],
 ['One shared attention row',5635,98.58,[0,1008],24316,33012,533374],
 ['Narrow the feed-forward',3699,98.49,[2944,0],16644,33028,369694],
 ['Physics filter in feed-forward',2707,98.44,[3936,0],12664,32500,313774],
 ['Physics filter in both',1923,97.85,[3936,784],9172,13492,57214]];
for(const el of $$('[data-chart=cut]')){
  const full=el.hasAttribute('data-hw'),f=n=>n.toLocaleString('en');
  el.innerHTML=`<div class="cut"><div><canvas role="img" aria-label="6,643 dots, one for each parameter of the model. Dots drop out as parts are removed."></canvas><div class="names">${BLOCKS.map(b=>`<span><i style="--c:${b[2]}"></i>${b[0]}, ${f(b[1])}</span>`).join('')}</div></div>
  <div class="side"><dl class="read" aria-live="polite"><div><dt>Parameters left</dt><dd id="cp"></dd><p id="cpp"></p></div><div><dt>Accuracy</dt><dd id="ca"></dd><p id="cap"></p></div></dl>
  <div class="opts" role="radiogroup" aria-label="What to remove">${VAR.map((v,i)=>`<label><input type="radio" name="cut" id="cut${i}" value="${i}"${i==5?' checked':''}>${v[0]}<span>${i?'−'+Math.round((1-v[1]/6643)*100)+'%':''}</span></label>`).join('')}</div></div></div>${full?'<div class="hw"></div>':''}`;
  const cv=$('canvas',el),c=cv.getContext('2d');let dots=[],W,H,rad,raf=0;
  // a fixed shuffle, so removed dots are scattered through their block
  let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const rank=BLOCKS.map(b=>{const a=[...Array(b[1]).keys()];for(let i=a.length-1;i;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a});
  let cur=VAR[0];
  const lay=()=>{const d=Math.min(devicePixelRatio||1,2);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;c.setTransform(d,0,0,d,0,0);
    const s=Math.sqrt(W*H/6643)*.985,nx=Math.floor(W/s);rad=s*.36;let i=0;const old=dots;dots=[];
    BLOCKS.forEach((b,bi)=>{for(let k=0;k<b[1];k++,i++)dots.push({b:bi,q:rank[bi][k],hx:(i%nx+.5)*s,hy:((i/nx|0)+.5)*s,y:old[i]?.y??0,v:0,t:0,off:old[i]?.off??false})});paint()};
  const paint=()=>{c.clearRect(0,0,W,H);c.fillStyle='#eadfe2';c.beginPath();for(const p of dots)if(p.off){c.moveTo(p.hx+rad*.5,p.hy);c.arc(p.hx,p.hy,rad*.5,0,7)}c.fill();
    BLOCKS.forEach((b,bi)=>{c.fillStyle=b[2];c.beginPath();for(const p of dots)if(p.b==bi&&(!p.off||p.y<H-p.hy+20)){const y=p.hy+p.y;c.moveTo(p.hx+rad,y);c.arc(p.hx,y,rad,0,7)}c.fill()})};
  let prev=0;const tick=now=>{const dt=prev?Math.min(4,(now-prev)/16.7):1;prev=now;let live=false;for(const p of dots){if(p.t>0){p.t-=dt;live=true;continue}
      if(p.off){if(p.y<H-p.hy+20){p.v+=.9*dt;p.y+=p.v*dt;live=true}}else if(p.y){p.v=0;p.y*=.8**dt;if(p.y<.4)p.y=0;live=true}}
    paint();raf=live?requestAnimationFrame(tick):0;if(!live)prev=0};
  const set=(v,instant)=>{cur=v;for(const p of dots){const off=p.q<(v[3][p.b]??0);if(off!=p.off){p.off=off;p.v=0;p.t=off?p.q%26:0;if(instant)p.y=off?1e4:0;else if(!off)p.y=Math.min(p.y,H)}}
    if(instant)paint();else if(!raf)raf=requestAnimationFrame(tick);
    $('#cp',el).textContent=f(v[1]);$('#cpp',el).textContent=`of 6,643`;$('#ca',el).textContent=v[2].toFixed(2)+'%';
    const d=v[2]-98.66;$('#cap',el).textContent=v===VAR[0]?'mean of 15 seeds':`full model: 98.66%`;
    if(full)$('.hw',el).innerHTML=[['Flash',4,'B'],['Working memory',5,'B'],['Arithmetic',6,'MACs']].map(([n,i,un])=>{const p=v[i]/VAR[0][i]*100;return`<div class="bar"><span>${n}</span><div class="t"><i style="--w:${Math.min(100,p).toFixed(1)}%"></i></div><b>${p.toFixed(p<99.9&&p>9.95?0:p<9.95?1:0)}% <small>${f(v[i])} ${un}</small></b></div>`}).join('')};
  new ResizeObserver(lay).observe(cv);lay();set(VAR[5],true);
  el.addEventListener('change',e=>e.target.name=='cut'&&set(VAR[e.target.value],still));
}

/* ECG: all eleven variants */
for(const el of $$('[data-chart=scatter]')){
  const P=[['Full model',6643,98.66,1],['Share query and key',6371,98.68,1],['Low rank, r = 12',6003,98.57],['Physics filter, attention',5859,98.33],['Shared circulant',5635,98.58],['Low rank, r = 8',4851,98.55],['Low rank, r = 4',3699,98.49],['Low rank, r = 2',3123,98.46],['Physics filter, feed-forward (bounded)',2707,98.44],['Physics filter, feed-forward (unbounded)',2707,98.47],['Free depthwise filter',2723,98.47],['Physics filter in both',1923,97.85,1]];
  const x=v=>(v-1400)/5600*100+'%',y=v=>(v-97.6)/1.3*100+'%';
  el.innerHTML=[97.6,98,98.4,98.8].map(v=>`<div class="g" style="bottom:${y(v)}"><span>${v}%</span></div>`).join('')+[2000,4000,6000].map(v=>`<span class="x" style="left:${x(v)}">${v.toLocaleString('en')}${v==4000?' parameters':''}</span>`).join('')+P.map(p=>`<span class="p${p[3]?' h':''}" style="left:${x(p[1])};bottom:calc(${y(p[2])} - 18px)" data-tip="${p[0]}: ${p[1].toLocaleString('en')} parameters, ${p[2].toFixed(2)}%"></span>`).join('')+
  `<span class="l" style="right:4%;bottom:calc(${y(98.68)} + 16px)">Full model, 98.66%</span><span class="l" style="left:calc(${x(1923)} + 18px);bottom:calc(${y(97.85)} - 9px)">71% removed, 97.85%</span>`;
}

/* on-chain rounds */
for(const el of $$('[data-chart=tx]')){
  const i=+el.dataset.i,mx=Math.max(...TX.map(t=>t[i]));
  el.innerHTML=TX.map(t=>`<a href="https://sepolia.etherscan.io/tx/0x${t[4]}" target="_blank" rel="noopener" style="--h:${t[i]/mx*100}%" aria-label="Round ${t[0]}, open transaction" data-tip="Round ${t[0]}: ${t[1].toLocaleString('en')} gas, confirmed in ${t[2]} s, block ${t[3]}"></a>`).join('');
  el.insertAdjacentHTML('afterend',`<div class="cn" aria-hidden="true">${TX.map(t=>`<span>${t[0]}</span>`).join('')}</div>`);
}

/* inspection lens */
for(const el of $$('.lens')){
  const mv=(x,y)=>{el.style.setProperty('--x',x+'%');el.style.setProperty('--y',y+'%')};
  el.addEventListener('pointermove',e=>{const b=el.getBoundingClientRect();mv((e.clientX-b.x)/b.width*100,(e.clientY-b.y)/b.height*100)});
  el.addEventListener('pointerleave',()=>mv(62,35));
}

/* Dirichlet split: a real sampler, invented topics */
for(const el of $$('[data-chart=dir]')){
  const topics=['Contracts','Billing','Support','Policy','Research'],K=4,grid=$('.grid',el),sl=$('input',el),out=$('output',el);let seed=11;
  grid.innerHTML='<span></span>'+[1,2,3,4].map(k=>`<span class="c">Client ${k}</span>`).join('')+topics.map(t=>`<span class="r">${t}</span>`+Array(K).fill('<div class="cell"><i></i></div>').join('')).join('');
  const cells=$$('.cell',grid);
  const draw=()=>{const al=10**sl.value;let s=seed*7919%2147483647;const R=()=>(s=s*16807%2147483647)/2147483647,nr=()=>Math.sqrt(-2*Math.log(R()))*Math.cos(2*Math.PI*R());
    const gam=a=>{if(a<1)return gam(a+1)*R()**(1/a);const d=a-1/3,c=1/Math.sqrt(9*d);for(;;){const x=nr(),v=(1+c*x)**3;if(v>0&&Math.log(R())<.5*x*x+d-d*v+d*Math.log(v))return d*v}};
    topics.forEach((t,i)=>{const g=Array.from({length:K},()=>gam(al)),q=g.reduce((a,b)=>a+b)||1;g.forEach((v,k)=>{const c=cells[i*K+k],p=v/q;c.firstChild.style.setProperty('--s',Math.sqrt(p).toFixed(3));c.dataset.tip=`Client ${k+1} holds ${Math.round(p*100)}% of the ${t.toLowerCase()} documents`})});
    out.textContent=al<1?al.toFixed(2):al.toFixed(1)};
  sl.addEventListener('input',draw);$('button',el).addEventListener('click',()=>{seed++;draw()});draw();
}

/* copy email */
$('#copy')?.addEventListener('click',async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText('ripunjaysharma789@gmail.com');b.textContent='Copied'}catch{b.textContent='ripunjaysharma789@gmail.com'}setTimeout(()=>b.textContent='Copy address',2400)});
