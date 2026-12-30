// One set of lit particles that reshapes itself into each project as the page scrolls.
// Every particle is a sphere shaded on the GPU; all shapes and blends live in the vertex shader.
import {ColorManagement,CustomBlending,OneFactor,ZeroFactor,WebGLRenderer,PerspectiveCamera,Scene,Points,BufferGeometry,BufferAttribute,ShaderMaterial,Vector2,Vector3,Matrix3,Matrix4,Euler} from 'three';

ColorManagement.enabled=false;
const TAU=Math.PI*2;
let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const G=0,B=1,C=2,L=3; // graphite, blue, coral, light
const fib=(i,n)=>{const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),a=i*2.399963;return[Math.cos(a)*r,y,Math.sin(a)*r]};
const g=(x,m,w)=>Math.exp(-(((x-m)/w)**2));
const ecg=u=>{const f=u-Math.floor(u+.5);return .16*g(f,-.2,.045)-.16*g(f,-.045,.016)+1.35*g(f,0,.022)-.34*g(f,.05,.02)+.34*g(f,.25,.065)};

function shapes(N,cols,rows){
  const out=Array.from({length:5},()=>new Float32Array(N*4));
  const put=(k,i,x,y,z,kind,size)=>{out[k].set([x,y,z,kind+Math.min(.99,size)],i*4)};
  // a random order, so neighbours in one shape come from everywhere in the last
  const ord=[...Array(N).keys()];for(let i=N-1;i;i--){const j=rnd()*(i+1)|0;[ord[i],ord[j]]=[ord[j],ord[i]]}

  // 0: a field, moved by a heartbeat in the shader
  for(let i=0;i<N;i++){const c=i%cols,r=i/cols|0;put(0,i,(c/(cols-1)-.5)*26,0,6.2-(r/(rows-1))*19,G,.5)}

  // 1: ten clients around one shared model; the untrusted one is cut off
  {const core=N*.24|0,link=N*.1|0,per=(N-core-link)/10|0,pos=[];
   for(let c=0;c<10;c++){const a=c/10*TAU+.2,bad=c==7,R=bad?3.45:2.4;pos.push([Math.cos(a)*R,Math.sin(a)*R,(c%2?.5:-.5),bad])}
   for(let q=0;q<N;q++){const i=ord[q];
    if(q<core){const p=fib(q,core);put(1,i,p[0]*.92,p[1]*.92,p[2]*.92,B,.5)}
    else if(q<core+link){const c=q%10,p=pos[c];if(p[3]){const f=fib(q%97,97);put(1,i,p[0]+f[0]*.46,p[1]+f[1]*.46,p[2]+f[2]*.46,C,.3);continue}
      const t=.4+rnd()*.42;put(1,i,p[0]*t,p[1]*t,p[2]*t,L,.24)}
    else{const k=q-core-link,c=k%10,p=pos[c],f=fib(k/10|0,per+1),s=.3+((c*37)%10)/10*.2;put(1,i,p[0]+f[0]*s,p[1]+f[1]*s,p[2]+f[2]*s,p[3]?C:G,.36)}}}

  // 2: a heartbeat; 59% of the particles are the part that could be removed
  {const pts=[],W=5.9,S=6000;let len=[0],px,py;for(let k=0;k<=S;k++){const x=(k/S-.5)*W,y=ecg((k/S)*2.4-.72)*1.75;if(k)len.push(len[k-1]+Math.hypot(x-px,y-py));pts.push([x,y]);px=x;py=y}
   const keep=N*.41|0;let k=0;
   for(let q=0;q<N;q++){const i=ord[q];
    if(q<keep){const d=q/keep*len[S];while(len[k]<d&&k<S)k++;const p=pts[k],a=q*2.4,r=.105*Math.sqrt(((q*7)%11)/11);put(2,i,p[0],p[1]+Math.cos(a)*r,Math.sin(a)*r*1.6,B,.5)}
    else{const x=(rnd()-.5)*W*1.02,d=rnd()**1.25;put(2,i,x+(rnd()-.5)*d*.7,-.95-d*2.6,(rnd()-.5)*(1+d),L,(.1+.22*rnd())*(1-d*.65))}}}

  // 3: a machined flange, with heat on the flaw
  {let P=[];const hole=[...Array(6)].map((_,k)=>[Math.cos(k*TAU/6+.3)*1.86,Math.sin(k*TAU/6+.3)*1.86]);
   const ring=(r,z,step)=>{const n=Math.max(8,TAU*r/step|0);for(let k=0;k<n;k++){const a=(k+(r*31%1))/n*TAU,x=Math.cos(a)*r,y=Math.sin(a)*r;if(r>1.35&&r<2.35&&hole.some(h=>Math.hypot(h[0]-x,h[1]-y)<.27))continue;P.push([x,y,z])}};
   for(let st=.05;;st*=1.03){P=[];
   for(let r=1.18;r<=2.5;r+=st)ring(r,0,st);for(let z=-st;z>-.5;z-=st)ring(2.5,z,st);
   for(let r=.56;r<=1.12;r+=st)ring(r,.62,st);for(let z=.62-st;z>0;z-=st){ring(1.12,z,st);ring(.56,z,st)}
   for(const h of hole)for(let z=0;z>-.36;z-=st)for(let k=0;k<26;k++){const a=k/26*TAU;P.push([h[0]+Math.cos(a)*.27,h[1]+Math.sin(a)*.27,z])}
   if(P.length<=N){P.st=st;break}}
   for(let q=0;q<N;q++){const i=ord[q],over=q>=P.length,p=over?P[rnd()*P.length|0]:P[q],d=Math.hypot(p[0]+.62,p[1]-1.78);
    put(3,i,p[0],p[1],p[2]+(d<.5&&p[2]>=0?.1*(1-d/.5):0),d<.5&&p[2]>-.1?C:d<.78&&p[2]>-.1?B:G,over?.02:Math.min(.6,P.st*7.6))}}

  // 4: four private document stacks and the shared centre
  {const core=N*.1|0,link=N*.05|0,rest=N-core-link,sheets=5,per=rest/(4*sheets)|0,w=Math.round(Math.sqrt(per*.74)),h=Math.ceil(per/w),at=[[-1.95,1.35],[1.95,1.35],[-1.95,-1.35],[1.95,-1.35]];
   for(let q=0;q<N;q++){const i=ord[q];
    if(q<core){const f=fib(q,core);put(4,i,f[0]*.5,f[1]*.5,f[2]*.5+.2,B,.42)}
    else if(q<core+link){const a=at[q%4],t=.3+rnd()*.32;put(4,i,a[0]*t,a[1]*t,.2,B,.2)}
    else{const k=q-core-link,s=Math.min(4*sheets-1,k/per|0),a=at[s%4],l=s/4|0,m=k-s*per,x=(m%w)/(w-1)-.5,y=(m/w|0)/(h-1)-.5;
      put(4,i,a[0]+x*1.5,a[1]+y*1.95,(l-2)*.3,l==sheets-1&&Math.abs(y%.25)<.03&&x<.2?B:G,l==sheets-1?.36:.27)}}}

  return out;
}

const vert=`
attribute vec4 a0,a1,a2,a3,a4;attribute float rnd;
uniform float uS,uT,uPx,uIn;uniform mat3 uR;uniform vec4 uOff;uniform vec2 uPtr,uAsp;uniform float uPtrOn;
varying vec3 vC;varying float vFog,vPx;
const vec3 GR=vec3(.17,.19,.22),BL=vec3(.085,.2,1.),CO=vec3(.93,.25,.13),LI=vec3(.69,.72,.75);
vec3 pal(float k){return k<.5?GR:k<1.5?BL:k<2.5?CO:LI;}
float gs(float x,float m,float w){x=(x-m)/w;return exp(-x*x);}
float beat(float u){float f=u-floor(u+.5);return .13*gs(f,-.2,.05)-.12*gs(f,-.05,.02)+gs(f,0.,.03)-.26*gs(f,.065,.026)+.27*gs(f,.26,.075);}
void one(int k,vec4 a,out vec3 p,out vec3 c,out float s){
  float kind=floor(a.w);s=a.w-kind;c=pal(kind);
  if(k==0){
    float row=a.z*.085,u=a.x*.115-uT*.16+.16*sin(row*3.+uT*.12);
    float far=smoothstep(-13.,-2.,a.z),h=beat(u+row*.5);
    float y=h*(1.25+.35*sin(a.z*.7+uT*.3))+.1*sin(a.x*.6+uT*.5)*cos(a.z*.5-uT*.35);
    p=vec3(a.x,y-2.55,a.z);c=mix(GR,BL,smoothstep(.12,.75,h));s=.42+.22*clamp(h,0.,1.);
  }else{
    vec3 o=a.xyz;
    if(k==1&&kind>2.5){float L=length(o);o*=(.96+mod(L-.96-uT*.55,1.01))/L;}                       // updates flow to the shared model
    if(k==2&&kind>.5&&kind<1.5){float g=gs(o.x,mod(uT*1.9,9.)-4.5,.42);s*=1.+.55*g;c=mix(c,vec3(.45,.6,1.),g*.8);} // a pulse runs along the trace
    if(k==3&&kind<.5){float g=gs(o.y,3.4-mod(uT*1.15,8.),.11);c=mix(c,vec3(.35,.5,1.),g*.9);}        // inspection scan
    if(k==4&&kind>.5&&s<.21){float L=length(o.xy);o.xy*=(.71+mod(L-.71-uT*.4,.76))/L;}               // summaries flow to the centre
    p=uR*o*uOff.w+uOff.xyz;s*=uOff.w;}
}
void main(){
  float s=clamp(uS,0.,4.);int i=int(min(floor(s),3.));float f=s-float(i);
  vec4 A=i==0?a0:i==1?a1:i==2?a2:a3,Z=i==0?a1:i==1?a2:i==2?a3:a4;
  vec3 p,q,c,d;float sa,sb;one(i,A,p,c,sa);one(i+1,Z,q,d,sb);
  float t=clamp(f*1.6-rnd*.55,0.,1.);t=t*t*t*(t*(t*6.-15.)+10.);
  float mid=sin(t*3.14159);
  vec3 w=mix(p,q,t);
  w+=mid*vec3(sin(rnd*41.+w.y*1.3),cos(rnd*57.+w.x*1.1),sin(rnd*23.+w.x))*vec3(.55,.45,.8);
  vC=mix(c,d,t);float size=mix(sa,sb,t)*(1.-.25*mid);
  vec4 v=modelViewMatrix*vec4(w,1.);
  vec4 o=projectionMatrix*v;
  vec2 dl=(o.xy/o.w-uPtr)*uAsp;float pd=exp(-dot(dl,dl)*26.)*uPtrOn;
  v.xy+=normalize(dl+1e-4)*pd*mix(.3,.07,clamp(uS,0.,1.));v.z+=pd*.4;
  o=projectionMatrix*v;gl_Position=o;
  vFog=smoothstep(11.5,24.5,-v.z);
  float in1=smoothstep(0.,1.,clamp(uIn*1.8-rnd*.8,0.,1.));
  vPx=uPx*size*.135*in1/-v.z;gl_PointSize=max(vPx,1.);
}`;
const frag=`
uniform vec3 uBg;varying vec3 vC;varying float vFog,vPx;
void main(){
  vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;float r=dot(p,p);
  float e=fwidth(sqrt(r))+.001,a=1.-smoothstep(1.-e,1.,sqrt(r));if(a<=0.||vPx<.25)discard;
  vec3 n=vec3(p,sqrt(max(0.,1.-r)));
  float key=max(0.,dot(n,normalize(vec3(-.45,.75,.55)))),sky=n.y*.5+.5;
  vec3 h=normalize(vec3(-.45,.75,.55)+vec3(0.,0.,1.));
  float sp=pow(max(0.,dot(n,h)),42.),rim=pow(1.-n.z,3.);
  vec3 c=vC*(.34+.5*sky*vec3(.94,.98,1.06)+.75*key)+sp*.42+rim*.13*sky;
  gl_FragColor=vec4(mix(c,uBg,vFog),a);
}`;

export function createScene(canvas,{only,motion,room}){
  const small=innerWidth<760,cols=small?96:170,rows=small?64:100,N=cols*rows;
  const gl=new WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  const bg=[.925,.933,.937];gl.setClearColor(0xeceeef,1);gl.outputColorSpace='srgb-linear';
  const cam=new PerspectiveCamera(34,1,.1,60);cam.position.set(0,.35,12);
  const geo=new BufferGeometry(),sh=shapes(N,cols,rows),r=new Float32Array(N).map(rnd);
  geo.setAttribute('position',new BufferAttribute(new Float32Array(N*3),3));
  sh.forEach((a,k)=>geo.setAttribute('a'+k,new BufferAttribute(a,4)));geo.setAttribute('rnd',new BufferAttribute(r,1));
  const U={uS:{value:only??0},uT:{value:0},uPx:{value:1},uIn:{value:motion?0:1},uR:{value:new Matrix3()},uOff:{value:new Vector3(0,0,0)},uPtr:{value:new Vector2()},uAsp:{value:new Vector2(1,1)},uPtrOn:{value:0},uBg:{value:new Vector3(...bg)}};
  U.uOff.value={x:0,y:0,z:0,w:1,isVector4:true,toArray(a=[],o=0){a[o]=this.x;a[o+1]=this.y;a[o+2]=this.z;a[o+3]=this.w;return a}};
  const mat=new ShaderMaterial({uniforms:U,vertexShader:vert,fragmentShader:frag,alphaToCoverage:true,blending:CustomBlending,blendSrc:OneFactor,blendDst:ZeroFactor,blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor});
  const pts=new Points(geo,mat);pts.frustumCulled=false;const world=new Scene();world.add(pts);
  let W=0,H=0,cap=2,target=only??0,cur=target,last=0,slow=0,run=true,ready=false,raf=0,t0,px=0,py=0,ptx=0,pty=0,on=0,onT=0,tx=0,ty=0,vx=0,vy=0,held=null;
  const M=new Matrix4(),E=new Euler();
  // resting angle of each shape, so each one faces the reader well
  const rest=[[0,0],[-.42,.3],[.06,-.3],[-.52,.42],[-.28,.5]];
  const size=()=>{W=canvas.clientWidth;H=canvas.clientHeight;if(!W||!H)return;gl.setPixelRatio(Math.min(devicePixelRatio||1,cap));gl.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();
    U.uPx.value=H*gl.getPixelRatio()/(2*Math.tan(17*Math.PI/180))*2;U.uAsp.value.set(W/H,1);
    const vw=2*12*Math.tan(17*Math.PI/180)*W/H,o=U.uOff.value;
    if(W<=900){// fit the shape into the free space above the text
      const u=vw/W,[a,b]=room();o.x=0;o.y=(H/2-(a+b)/2)*u;o.w=Math.max(.12,Math.min(vw/8.1,(b-a)*u/7.6))}else{o.x=vw*.235;o.y=.35;o.w=Math.min(1,vw*.47/6.3)}
    draw(performance.now())};
  // drag the shape to turn it; it coasts, then settles back
  if(motion&&matchMedia('(pointer:fine)').matches){
    addEventListener('pointerdown',e=>{if(e.button||cur<.5||e.pointerType=='touch'||e.target.closest('a,button,input,.card,.in,.solid,.top,.foot,.rail'))return;held=[e.clientX,e.clientY];document.documentElement.classList.add('grab');e.preventDefault()});
    addEventListener('pointermove',e=>{if(!held)return;vy=(e.clientX-held[0])*.007;vx=(e.clientY-held[1])*.007;ty+=vy;tx=Math.max(-1.2,Math.min(1.2,tx+vx));held=[e.clientX,e.clientY]});
    const up=()=>{held=null;document.documentElement.classList.remove('grab')};addEventListener('pointerup',up);addEventListener('pointercancel',up);addEventListener('blur',up)}
  const draw=now=>{if(!ready)return;const dt=Math.min(5,(now-last)/16.7||1);last=now;const k=r=>1-(1-r)**dt;
    if(motion){U.uT.value+=dt/60;t0??=now;U.uIn.value=Math.min(1,(now-t0)/1750);cur+=(target-cur)*k(.085);if(Math.abs(target-cur)<.004)cur=target;px+=(ptx-px)*k(.06);py+=(pty-py)*k(.06);on+=((held?0:onT)-on)*k(.06)}else cur=Math.round(target);
    if(!held){ty+=vy*dt;tx+=vx*dt;const f=.94**dt;vx*=f;vy*=f;tx+=-tx*k(.012);const r=Math.round(ty/TAU)*TAU;ty+=(r-ty)*k(.012)}
    U.uS.value=cur;const i=Math.min(3,Math.floor(cur)),f=cur-i,a=rest[i],b=rest[i+1],t=U.uT.value;
    E.set(a[0]+(b[0]-a[0])*f-py*.16+Math.sin(t*.32)*.05+tx,a[1]+(b[1]-a[1])*f+px*.26+Math.sin(t*.25)*.16+ty,0);
    U.uR.value.setFromMatrix4(M.makeRotationFromEuler(E));U.uPtr.value.set(px,py);U.uPtrOn.value=on;
    cam.position.x=px*.28;cam.position.y=.35+py*.12;cam.lookAt(0,0,0);gl.render(world,cam)};
  const loop=n=>{raf=0;if(!run)return;const gap=n-last;slow=gap>24&&gap<1500?slow+Math.min(12,gap/24):Math.max(0,slow-2);if(slow>45&&cap>.5){const d=gl.getPixelRatio();cap=d>1.5?1.5:d>1?1:d>.75?.75:.5;slow=0;size()}draw(n);raf=requestAnimationFrame(loop)};
  if(motion)addEventListener('pointermove',e=>{if(e.pointerType=='touch')return;ptx=e.clientX/W*2-1;pty=1-e.clientY/H*2;onT=1},{passive:true}),document.documentElement.addEventListener('pointerleave',()=>onT=0);
  new ResizeObserver(size).observe(canvas);size();
  const api={size,to(s){target=s;if(!motion)draw(0)},active(v){if(v==run&&raf)return;run=v;if(run&&motion&&ready&&!raf){last=performance.now();raf=requestAnimationFrame(loop)}},
    cost(n=30){const c=gl.getContext(),b=new Uint8Array(4),go=k=>{const t=performance.now();for(let i=0;i<k;i++)gl.render(world,cam);c.readPixels(0,0,1,1,c.RGBA,c.UNSIGNED_BYTE,b);return(performance.now()-t)/k};go(3);return go(n)},info:()=>({N,W,H,dpr:gl.getPixelRatio(),cur})};
  // compile without blocking the page, then start
  gl.debug.checkShaderErrors=false;const start=()=>{if(ready)return;ready=true;last=performance.now();draw(last);api.active(run)};
  gl.compileAsync(world,cam).then(start,start);canvas.addEventListener('webglcontextrestored',()=>draw(performance.now()));return api;
}
