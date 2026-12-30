// Predator and prey simulation, churn dots, project rail
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const still=document.documentElement.dataset.motion=='off';

const fit=(c,draw)=>{const go=()=>{const d=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(!w)return;c.width=w*d;c.height=h*d;const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);draw(x,w,h)};new ResizeObserver(go).observe(c);return go};
const onView=(el,f)=>new IntersectionObserver(e=>f(e[0].isIntersecting)).observe(el);

const pp=$('[data-pinn]');
if(pp){
  const c=$('canvas',pp),r=$('input',pp),o=$('output',pp),T=40,n=800;let S=[],t=0,vis=false,raf=0,last=0;
  const solve=()=>{const f=(x,y)=>[1.1*x-.4*x*y,-.4*y+.1*x*y],h=T/n;let x=+r.value,y=5;S=[[x,y]];
    for(let i=0;i<n;i++){const a=f(x,y),b=f(x+h/2*a[0],y+h/2*a[1]),d=f(x+h/2*b[0],y+h/2*b[1]),e=f(x+h*d[0],y+h*d[1]);x+=h/6*(a[0]+2*b[0]+2*d[0]+e[0]);y+=h/6*(a[1]+2*b[1]+2*d[1]+e[1]);S.push([x,y])}o.textContent=r.value};
  const draw=fit(c,(g,w,h)=>{const m=Math.max(...S.flat())*1.06,X=i=>6+i/n*(w-12),Y=v=>h-10-v/m*(h-24),k=still?n:Math.floor(t);
    g.clearRect(0,0,w,h);g.strokeStyle='#d9dde0';g.beginPath();g.moveTo(0,h-9.5);g.lineTo(w,h-9.5);g.stroke();
    ['#1f3bff','#e2452f'].forEach((col,q)=>{for(const[a,b,al]of[[0,n,.2],[0,k,1]]){g.globalAlpha=al;g.strokeStyle=col;g.lineWidth=2.25;g.lineJoin='round';g.beginPath();for(let i=a;i<=b;i++)g[i==a?'moveTo':'lineTo'](X(i),Y(S[i][q]));g.stroke()}
      g.globalAlpha=1;if(!still){g.fillStyle='#fff';g.beginPath();g.arc(X(k),Y(S[k][q]),7,0,7);g.fill();g.fillStyle=col;g.beginPath();g.arc(X(k),Y(S[k][q]),5,0,7);g.fill()}})});
  const loop=now=>{raf=0;if(!vis)return;t=(t+Math.min(50,now-last)*.085)%n;last=now;draw();raf=requestAnimationFrame(loop)};
  r.addEventListener('input',()=>{solve();draw()});solve();draw();
  if(!still)onView(c,v=>{vis=v;if(v&&!raf){last=performance.now();raf=requestAnimationFrame(loop)}});
}

const ch=$('[data-churn]');
if(ch){
  let s=11;const rnd=()=>(s=s*16807%2147483647)/2147483647,N=7043,F=new Set();while(F.size<263)F.add(rnd()*N|0);const D=[...F];let p=still?1:0;
  const draw=fit(ch,(g,w,h)=>{const cols=Math.ceil(Math.sqrt(N*w/h)),rows=Math.ceil(N/cols),q=Math.min((w-6)/cols,(h-6)/rows),r=q*.3;
    g.clearRect(0,0,w,h);g.save();g.translate(3,3);g.fillStyle='#c3c9ce';for(let i=0;i<N;i++)g.fillRect((i%cols)*q+q/2-r,(i/cols|0)*q+q/2-r,2*r,2*r);
    g.fillStyle='#1f3bff';for(let k=0;k<D.length*p;k++){const i=D[k];g.beginPath();g.arc((i%cols)*q+q/2,(i/cols|0)*q+q/2,q*.75,0,7);g.fill()}g.restore()});
  draw();if(!still){let done=false;onView(ch,v=>{if(!v||done)return;done=true;const t0=performance.now(),go=n=>{p=Math.min(1,(n-t0)/1500);draw();p<1&&requestAnimationFrame(go)};requestAnimationFrame(go)})}
}

/* project rail on the home page */
const rail=$('.rail');
if(rail){const st=$$('[data-step]'),b=$$('button',rail),off=t=>t.getBoundingClientRect().top+scrollY;
  b.forEach((x,i)=>x.addEventListener('click',()=>{const y=off(st[i])+innerHeight*.12;window.__lenis?window.__lenis.scrollTo(y,{duration:1.6}):scrollTo(0,y)}));
  const up=()=>{const m=scrollY+innerHeight*.5;let k=-1;st.forEach((x,i)=>{if(off(x)<=m)k=i});const last=st[st.length-1];rail.classList.toggle('on',k>=0&&off(last)+last.offsetHeight>scrollY+innerHeight*.7);b.forEach((x,i)=>i==k?x.setAttribute('aria-current','true'):x.removeAttribute('aria-current'))};
  addEventListener('scroll',up,{passive:true});addEventListener('resize',up);up()}
