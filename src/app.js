import {gsap} from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import {SplitText} from 'gsap/SplitText';
import Lenis from 'lenis';
import {createScene} from './scene.js';
import './charts.js';
import './more.js';
gsap.registerPlugin(ScrollTrigger,SplitText);
const root=document.documentElement,mode=root.dataset.motion,motion=mode=='on',alive=mode!='off',$$=s=>[...document.querySelectorAll(s)];

/* 3D scene, driven by scroll position */
const cv=document.querySelector('#scene');
if(cv)try{
  const only=cv.dataset.shape,bar=document.querySelector('.top'),cards=$$('.pin .card'),pin=document.querySelector('.case-top .in');
  const room=()=>{const a=bar.offsetHeight,b=pin?pin.getBoundingClientRect().top+scrollY:innerHeight-22-Math.max(...cards.map(c=>c.offsetHeight));return[a,b-8]};
  const scene=createScene(cv,{only:only?+only:undefined,motion:alive,room});window.__scene=scene;
  const steps=$$('[data-step]'),end=document.querySelector('.solid');let tops=[],stop=0;
  const measure=()=>{tops=steps.map(s=>s.getBoundingClientRect().top+scrollY);stop=end?end.getBoundingClientRect().top+scrollY:1e9};
  const at=()=>{const y=scrollY,h=innerHeight;if(!only){let s=0;tops.forEach((t,i)=>{const p=(y-(t-h*.92))/(h*.86);if(p>0)s=i+Math.min(1,p)});scene.to(s)}cv.style.transform=`translateY(${only?-y:Math.min(0,stop-y-h)}px)`;scene.active(y<stop+40)};
  measure();at();addEventListener('scroll',at,{passive:true});new ResizeObserver(()=>{measure();at()}).observe(document.body);document.fonts.ready.then(()=>scene.size());
}catch(e){console.warn('3D scene unavailable',e);root.classList.add('no3d')}

/* smooth scrolling and reveals */
if(motion){
  const lenis=new Lenis({lerp:.095,anchors:{offset:-72}});
  window.__lenis=lenis;lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(t=>lenis.raf(t*1000));gsap.ticker.lagSmoothing(0);
  document.fonts.ready.then(()=>{
    for(const h of $$('[data-split]')){
      SplitText.create(h,{type:'lines',mask:'lines',linesClass:'ln',autoSplit:true,onSplit:s=>gsap.from(s.lines,{yPercent:105,duration:1.1,ease:'expo.out',stagger:.09,scrollTrigger:{trigger:h,start:'top 90%',once:true}})});
    }
    for(const el of $$('[data-rise]'))gsap.from(el,{y:34,autoAlpha:0,duration:1.1,ease:'expo.out',delay:+el.dataset.rise||0,scrollTrigger:{trigger:el,start:'top 92%',once:true}});
    for(const el of $$('.t i'))gsap.from(el,{scaleX:0,transformOrigin:'left',duration:1.4,ease:'expo.out',scrollTrigger:{trigger:el,start:'top 94%',once:true}});
    for(const el of $$('[data-count]')){const to=+el.dataset.count,d=(el.dataset.count.split('.')[1]||'').length,o={v:0},f=v=>el.firstChild.nodeValue=v.toLocaleString('en',{minimumFractionDigits:d,maximumFractionDigits:d});
      gsap.fromTo(o,{v:0},{v:to,duration:1.6,ease:'expo.out',onUpdate:()=>f(o.v),scrollTrigger:{trigger:el,start:'top 94%',once:true}})}
  });
}
/* motion switch: 'calm' keeps the background moving but leaves the page itself still */
for(const b of $$('.motion')){const on=b.matches('.ask')?motion:alive;b.setAttribute('aria-pressed',on);if(!b.matches('.ask'))b.querySelector('span').textContent=on?'Motion on':'Motion off';b.addEventListener('click',()=>{try{localStorage.motion=on?'off':'on'}catch{}location.reload()})}
