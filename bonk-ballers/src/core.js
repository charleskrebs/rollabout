import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export {T};
export const TEST = location.hash.includes('test');
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t, rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0];
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const $=s=>document.querySelector(s);
export function rng(seed){let s=seed*2654435761>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
export const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* ---------- renderer ---------- */
const mkR=()=>{try{return new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}catch(e){const s=document.querySelector('#screen');s.className='on solid';s.innerHTML='<h2>3D is turned off</h2><p>This game needs 3D graphics (WebGL). Try Chrome or Edge, or turn on graphics acceleration in your browser settings, then reload.</p>';throw e}};
export const renderer=mkR();
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
export const scene=new T.Scene();
export const cam=new T.PerspectiveCamera(78,1,.06,900); cam.rotation.order='YXZ'; scene.add(cam);
export const isTouch=matchMedia('(pointer:coarse)').matches||location.hash.includes('touch');
let pr=Math.min(devicePixelRatio||1,isTouch?1.5:2);
function resize(){renderer.setPixelRatio(pr);renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
const grad=new T.DataTexture(new Uint8Array([120,120,120,255,195,195,195,255,255,255,255,255]),3,1);grad.needsUpdate=true;grad.minFilter=grad.magFilter=T.NearestFilter;
export const toon=(o={})=>new T.MeshToonMaterial({gradientMap:grad,...o});
export const vcMat=toon({vertexColors:true});
export const flashMat=new T.MeshBasicMaterial({color:0xffffff});
export const outMat=new T.MeshBasicMaterial({color:0x1b1030,side:T.BackSide});
export const hemi=new T.HemisphereLight(0xffffff,0x8877aa,1.5);scene.add(hemi);
export const sun=new T.DirectionalLight(0xffffff,2.2);sun.castShadow=true;sun.shadow.mapSize.set(isTouch?1024:2048,isTouch?1024:2048);
{const c=sun.shadow.camera;c.left=c.bottom=-38;c.right=c.top=38;c.near=1;c.far=140;sun.shadow.bias=-.0008;sun.shadow.normalBias=.04}
scene.add(sun,sun.target);
export const sunDir=V(.5,1,.35).normalize();
export function placeSun(p){sun.target.position.copy(p);sun.position.copy(p).addScaledVector(sunDir,70)}

/* ---------- geometry helpers ---------- */
export const box=(w,h,d,r)=>r?new RoundedBoxGeometry(w,h,d,3,r):new T.BoxGeometry(w,h,d);
export const sph=(r,a=16,b=12)=>new T.SphereGeometry(r,a,b), cyl=(a,b,h,s=14)=>new T.CylinderGeometry(a,b,h,s), cone=(r,h,s=14)=>new T.ConeGeometry(r,h,s), tor=(r,t,a=8,b=20,arc=Math.PI*2)=>new T.TorusGeometry(r,t,a,b,arc), cap=(r,l)=>new T.CapsuleGeometry(r,l,5,12);
const _o=new T.Object3D();
// parts: [geo,color,[x,y,z],[rx,ry,rz],scale]
export function merge(parts){
  return mergeGeometries(parts.map(([g,c,p=[0,0,0],r=[0,0,0],s=1])=>{
    g=g.index?g.toNonIndexed():g.clone();
    for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);
    _o.position.set(...p);_o.rotation.set(...r);Array.isArray(s)?_o.scale.set(...s):_o.scale.setScalar(s);_o.updateMatrix();g.applyMatrix4(_o.matrix);
    const col=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)col.toArray(a,i*3);
    g.setAttribute('color',new T.BufferAttribute(a,3));return g}))}
export function mesh(geo,mat=vcMat,shadow=true){const m=new T.Mesh(geo,mat);m.castShadow=shadow;m.receiveShadow=shadow;return m}
export function outline(geo,t=.035){ // inflated hull along position-averaged normals
  const g=geo.clone(),p=g.attributes.position,n=g.attributes.normal,m=new Map();
  const key=i=>`${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
  for(let i=0;i<p.count;i++){const k=key(i),v=m.get(k)||V();v.x+=n.getX(i);v.y+=n.getY(i);v.z+=n.getZ(i);m.set(k,v)}
  const ks=[];for(let i=0;i<p.count;i++)ks.push(key(i));m.forEach(v=>v.normalize());
  for(let i=0;i<p.count;i++){const v=m.get(ks[i]);p.setXYZ(i,p.getX(i)+v.x*t,p.getY(i)+v.y*t,p.getZ(i)+v.z*t)}
  const o=new T.Mesh(g,outMat);return o}
export function ctex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...rep)}return t}
export function dispose(o){o.traverse(c=>{if(c.geometry&&!c.geometry.keep)c.geometry.dispose();if(c.isInstancedMesh)c.dispose()});o.removeFromParent()}

/* ---------- sky ---------- */
const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new T.Color()},b:{value:new T.Color()},c:{value:new T.Color()},sd:{value:V(0,.3,-1).normalize()},sc:{value:new T.Color(0xffffff)},ss:{value:.02},stars:{value:0}},
 vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
 fragmentShader:`varying vec3 d;uniform vec3 a,b,c,sd,sc;uniform float ss,stars;
 float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
 void main(){vec3 n=normalize(d);float y=n.y;vec3 k=y>0.?mix(b,a,pow(clamp(y*1.6,0.,1.),.7)):mix(b,c,clamp(-y*3.,0.,1.));
 float s=dot(n,normalize(sd));k=mix(k,sc,smoothstep(1.-ss,1.-ss*.93,s));k+=sc*.35*pow(max(s,0.),10.)*step(.001,ss);
 if(stars>0.&&y>-.4){vec3 g=floor(n*90.);float r=h(g);vec3 f=fract(n*90.)-.5;k+=stars*step(.985,r)*smoothstep(.35,.0,length(f));}
 gl_FragColor=vec4(k,1.);
 #include <colorspace_fragment>
 }`});
export const sky=new T.Mesh(new T.SphereGeometry(400,32,20),skyMat);sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
export function setSky(o){const u=skyMat.uniforms;u.a.value.set(o.top);u.b.value.set(o.mid);u.c.value.set(o.low??o.mid);u.sc.value.set(o.sun??0xffffff);u.ss.value=o.sunSize??.02;u.sd.value.copy(o.sunAt??V(0,.35,-1)).normalize();u.stars.value=o.stars??0;
  scene.fog=new T.Fog(o.fog??o.mid,o.near??50,o.far??260);hemi.color.set(o.hemi??0xffffff);hemi.groundColor.set(o.ground??0x8877aa);hemi.intensity=o.hemiI??1.5;sun.color.set(o.light??0xffffff);sun.intensity=o.sunI??2.2}

/* ---------- audio ---------- */
let ac,master,musicBus,nb;export const audio={muted:store.get('rubber_mute',false),mood:0,on:false};
export function startAudio(){if(ac){ac.resume();return}try{ac=new (window.AudioContext||window.webkitAudioContext)();const comp=ac.createDynamicsCompressor();comp.connect(ac.destination);master=ac.createGain();master.gain.value=audio.muted?0:.5;master.connect(comp);musicBus=ac.createGain();musicBus.gain.value=.33;musicBus.connect(master);
  nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;nextT=ac.currentTime+.1;setInterval(music,60)}catch(e){ac=null}}
export function toggleMute(){audio.muted=!audio.muted;store.set('rubber_mute',audio.muted);if(master)master.gain.value=audio.muted?0:.5;return audio.muted}
export function tone(f0,f1,d,v=.3,type='sine',when=0,bus){if(!ac)return;const t=ac.currentTime+when,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(bus||master);o.start(t);o.stop(t+d+.02)}
export function noise(d,v=.3,f=1200,q=.8,type='lowpass',when=0,bus){if(!ac)return;const t=ac.currentTime+when,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b).connect(g).connect(bus||master);s.start(t,Math.random()*.5);s.stop(t+d+.02)}
export const sfx={
 stretch(){tone(180,620,.13,.16,'triangle');noise(.1,.1,2500,1,'bandpass')},
 snap(){tone(900,160,.09,.14,'square');noise(.05,.18,3500,1,'highpass')},
 hit(p=1){tone(170/p,45,.18,.55,'sine');noise(.1,.4,1500/p)},
 mega(){tone(120,28,.5,.8);noise(.4,.6,700);tone(500,70,.25,.2,'sawtooth')},
 boing(){tone(160,520,.09,.35,'sine');tone(520,210,.16,.3,'sine',.09)},
 charge(){tone(110,420,.5,.13,'triangle')},ready(){tone(880,900,.08,.2,'square')},
 hurt(){tone(320,80,.3,.4,'sawtooth');noise(.15,.3,900)},
 clang(){tone(1400,1100,.2,.16,'square');tone(2100,1900,.15,.1,'square')},
 boom(){noise(.7,.8,500);tone(90,25,.6,.8)},coin(){tone(1000,1000,.05,.13,'square');tone(1500,1500,.1,.13,'square',.05)},
 jump(){tone(220,440,.12,.16,'triangle')},land(){noise(.08,.2,500)},click(){tone(600,800,.05,.16,'square')},
 win(){[523,659,784,1047].forEach((f,i)=>tone(f,f,.22,.2,'square',i*.1))},lose(){[392,349,311,196].forEach((f,i)=>tone(f,f*.97,.3,.2,'triangle',i*.17))},
 superr(){tone(100,1400,.7,.3,'sawtooth');[784,988,1319].forEach((f,i)=>tone(f,f,.3,.2,'square',.45+i*.07))},thunder(){noise(1.6,.45,220);noise(.3,.3,900)}};
let nextT=0,step=0;
const PROG=[[0,7,10,3],[5,0,8,3],[0,3,7,5],[10,5,3,7]];
function music(){if(!ac||!audio.on||ac.state!=='running'){if(ac)nextT=Math.max(nextT,ac.currentTime+.05);return}
 while(nextT<ac.currentTime+.18){const w=Math.max(0,nextT-ac.currentTime),s=step%16,bar=(step/16|0)%8,m=audio.mood,root=55*Math.pow(2,[0,0,-4,-2,0,3,-4,-2][bar]/12)*(m>=2?.943:1),n=k=>root*Math.pow(2,k/12);
  if(s%4===0){tone(130,40,.13,.6,'sine',w,musicBus)}if(s%8===4)noise(.12,.35,1800,.7,'bandpass',w,musicBus);if(s%2===1||m>0)noise(.03,.12,7000,1,'highpass',w,musicBus);
  if([0,3,6,8,11,14].includes(s))tone(n(0),n(0),.15,.35,'sawtooth',w,musicBus);
  const pat=PROG[(bar+m)%4];if((s*5+bar)%(m>0?3:4)<2)tone(n(36+pat[s%4]-(m>1?12:0)),n(36+pat[s%4]-(m>1?12:0)),.1,.13,'square',w,musicBus);
  if(s===0)[12,m>1?15:16,19].forEach(k=>tone(n(k+12),n(k+12),.5,.08,'triangle',w,musicBus));
  nextT+=60/(m>1?150:m?140:126)/4;step++}}

/* ---------- input ---------- */
export const inp={x:0,z:0,k:{},punch:false,grab:false,block:false,jump:false,sup:false,lx:0,ly:0,locked:false,press:{},free:false,sens:store.get('rubber_sens',1)};
export const game={state:'menu',onPause(){},onKey(){}};
const canvas=renderer.domElement;
export const edge=(n,v)=>{if(v&&!inp[n])inp.press[n]=true;inp[n]=v};
export function took(n){const v=inp.press[n];inp.press[n]=false;return v}
export function clearInput(){Object.assign(inp,{x:0,z:0,punch:false,grab:false,block:false,jump:false,sup:false,run:false,kick:false,lx:0,ly:0});inp.k={};inp.press={}}
export function lock(){if(isTouch||TEST||game.noLock)return;try{const p=canvas.requestPointerLock();if(p&&p.catch)p.catch(()=>{inp.free=true})}catch(e){inp.free=true}}
document.addEventListener('pointerlockerror',()=>{inp.free=true});
document.addEventListener('pointerlockchange',()=>{const l=document.pointerLockElement===canvas;if(l)inp.free=false;if(inp.locked&&!l&&game.state==='play')game.onPause();inp.locked=l});
addEventListener('mousemove',e=>{if(isTouch||game.state!=='play')return;if(inp.locked||inp.free){inp.lx+=clamp(e.movementX,-250,250);inp.ly+=clamp(e.movementY,-250,250)}});
canvas.addEventListener('mousedown',e=>{if(isTouch||game.state!=='play')return;if(!inp.locked&&!game.noLock){lock();if(!inp.free)return}if(e.button===0)edge('punch',true);if(e.button===2)edge('kick',true)});
addEventListener('mouseup',e=>{if(isTouch)return;if(e.button===0)edge('punch',false);if(e.button===2)edge('kick',false)});
addEventListener('contextmenu',e=>e.preventDefault());
const KEY={KeyE:'grab',KeyF:'kick',KeyQ:'block',ShiftLeft:'run',ShiftRight:'run',Space:'jump'};
function mv(){const k=inp.k;inp.x=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0);inp.z=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0)}
addEventListener('keydown',e=>{if(e.repeat){if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();return}if(['Space','ArrowUp','ArrowDown'].includes(e.code)&&game.state==='play')e.preventDefault();inp.k[e.code]=true;if(KEY[e.code])edge(KEY[e.code],true);mv();if(e.code==='KeyM'){const m=toggleMute();toast(m?'🔇 Sound off':'🔊 Sound on')}if((e.code==='KeyP'||e.code==='Escape')&&game.state==='play')game.onPause();game.onKey(e.code)});
addEventListener('keyup',e=>{inp.k[e.code]=false;if(KEY[e.code])edge(KEY[e.code],false);mv()});
addEventListener('blur',()=>{clearInput();if(game.state==='play'&&!TEST)game.onPause()});
export function touchUI(btns){ // [[id,label,cls]]
 if(!isTouch)return;const r=document.createElement('div');r.id='touch';r.innerHTML='<div id="stick"><i></i></div><div id="tb">'+btns.map(b=>`<button data-b="${b[0]}" class="t-${b[0]}">${b[1]}</button>`).join('')+'</div>';document.body.append(r);
 const st=r.querySelector('#stick'),nb=st.querySelector('i');let sid=null,lid=null,lx,ly;
 st.addEventListener('pointerdown',e=>{sid=e.pointerId;st.setPointerCapture(sid);go(e)});
 const go=e=>{const b=st.getBoundingClientRect(),q=b.width/2;let x=(e.clientX-b.left-q)/q,y=(e.clientY-b.top-q)/q,l=Math.hypot(x,y);if(l>1){x/=l;y/=l}nb.style.transform=`translate(${x*q*.55}px,${y*q*.55}px)`;inp.x=x;inp.z=-y};
 st.addEventListener('pointermove',e=>{if(e.pointerId===sid)go(e)});const up=e=>{if(e.pointerId===sid){sid=null;inp.x=inp.z=0;nb.style.transform=''}};st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
 r.querySelectorAll('button').forEach(b=>{let id=null,px,py;b.addEventListener('pointerdown',e=>{id=e.pointerId;px=e.clientX;py=e.clientY;b.setPointerCapture(id);edge(b.dataset.b,true);b.classList.add('on')});b.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;inp.lx+=(e.clientX-px)*1.6;inp.ly+=(e.clientY-py)*1.6;px=e.clientX;py=e.clientY});const u=()=>{id=null;edge(b.dataset.b,false);b.classList.remove('on')};b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u)});
 canvas.addEventListener('pointerdown',e=>{lid=e.pointerId;lx=e.clientX;ly=e.clientY});canvas.addEventListener('pointermove',e=>{if(e.pointerId!==lid)return;inp.lx+=(e.clientX-lx)*2.2;inp.ly+=(e.clientY-ly)*2.2;lx=e.clientX;ly=e.clientY});canvas.addEventListener('pointerup',()=>lid=null)}

/* ---------- camera feel ---------- */
export const fx={shake:0,stop:0,slow:1,slowT:0,fov:78,kick:0,roll:0};
export const shake=a=>fx.shake=Math.min(1.2,Math.max(fx.shake,a));
export function look(p){const s=.0022*inp.sens;p.yaw-=inp.lx*s;p.pitch=clamp(p.pitch-inp.ly*s,-1.45,1.45);inp.lx=inp.ly=0}
export function setCam(p,dt,roll=0){fx.shake=Math.max(0,fx.shake-dt*2.6);fx.kick=damp(fx.kick,0,9,dt);fx.roll=damp(fx.roll,roll,8,dt);const s=fx.shake*fx.shake,t=performance.now()*.05;
 cam.position.copy(p.pos);cam.position.y+=p.eye;cam.rotation.set(p.pitch+Math.sin(t*1.3)*s*.05,p.yaw+Math.sin(t*1.7)*s*.05,fx.roll+Math.sin(t)*s*.05);
 const f=fx.fov+fx.kick;if(Math.abs(cam.fov-f)>.05){cam.fov=damp(cam.fov,f,12,dt);cam.updateProjectionMatrix()}cam.updateMatrixWorld()}

/* ---------- particles ---------- */
const PN=360,pm=new T.InstancedMesh(new T.IcosahedronGeometry(.13,0),new T.MeshBasicMaterial(),PN);pm.frustumCulled=false;pm.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(pm);
const ps=[...Array(PN)].map(()=>({l:0,p:V(),v:V(),g:0,s:1,m:1}));let pi=0;const _c=new T.Color(),_z=new T.Matrix4().makeScale(0,0,0);for(let i=0;i<PN;i++){pm.setMatrixAt(i,_z);pm.setColorAt(i,_c)}
export function burst(p,col,n=12,sp=8,o={}){for(let i=0;i<n;i++){const q=ps[pi];q.p.copy(p);q.v.set(rnd(-1,1),rnd(-.4,1.2),rnd(-1,1)).normalize().multiplyScalar(sp*rnd(.4,1));if(o.dir)q.v.addScaledVector(o.dir,sp);q.l=q.m=(o.life??.6)*rnd(.6,1.2);q.g=o.g??16;q.s=(o.size??1)*rnd(.6,1.5);pm.setColorAt(pi,_c.set(Array.isArray(col)?pick(col):col));pi=(pi+1)%PN}pm.instanceColor.needsUpdate=true}
const rings=[...Array(14)].map(()=>{const m=new T.Mesh(new T.RingGeometry(.82,1,36),new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false}));m.visible=false;m.l=0;scene.add(m);return m});let ri=0;
export function ring(p,col=0xffffff,size=4,life=.35,flat=false){const m=rings[ri++%14];m.position.copy(p);m.material.color.set(col);m.l=m.m=life;m.z=size;m.visible=true;flat?m.rotation.set(-Math.PI/2,0,0):m.lookAt(cam.position)}
const words={};['POW!','BAM!','WHAM!','BOING!','SNAP!','K.O.!','KABOOM!','SPLASH!','BONK!','CLANG!','PERFECT!','SMASH!','NICE!','HISSS!','CHOMP!','GONG!','SPLASH!','MEOW!','PURR!','ZZZ!','HUH?','HEY!','BUSTED!','YAY!','WOOF!','SQUEAK!','A CAT?!','SLAP!','KICK!','YEET!','CRASH!','OOF!','RIOT!','CHOMP!','ZAP!','ROAR!','MUTATE!','EVOLVE!','OOPS!','CRACK!','RETURNED!'].forEach((w,i)=>words[w]=null);
const WC={'OOPS!':'#ffe23f','RETURNED!':'#7dff9a','POW!':'#ffd23f','BAM!':'#ff5d8f','WHAM!':'#ff8a2b','BOING!':'#ff8fd6','SNAP!':'#7df9ff','K.O.!':'#ff4040','KABOOM!':'#ff6a00','SPLASH!':'#58c7ff','CLANG!':'#d5e0ee','PERFECT!':'#7dff9a','HISSS!':'#c6ff4a','GONG!':'#ffd23f','ZAP!':'#7df9ff','ROAR!':'#ff8a2b','CHOMP!':'#8dff7a','MEOW!':'#ffb347','PURR!':'#ff9ad0','HEY!':'#ff4040','BUSTED!':'#ff4040','HUH?':'#ffe23f','ZZZ!':'#9fd0ff','A CAT?!':'#ff8fd6','NICE!':'#7dff9a'};
function wtex(w){return words[w]||(words[w]=ctex(320,160,(g)=>{g.translate(160,80);g.rotate(-.08);g.font='84px Bangers,Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';const s=Math.min(1,270/g.measureText(w).width);g.scale(s,s);g.lineJoin='round';g.lineWidth=22;g.strokeStyle='#1b1030';g.strokeText(w,0,0);g.lineWidth=9;g.strokeStyle='#fff';g.strokeText(w,0,0);g.fillStyle=WC[w]||'#ffd23f';g.fillText(w,0,0)}))}
const wp=[...Array(10)].map(()=>{const s=new T.Sprite(new T.SpriteMaterial({transparent:true,depthTest:false,fog:false}));s.visible=false;s.l=0;s.renderOrder=20;scene.add(s);return s});let wi=0,wl=0;
export function word(w,p,size=1){const nw=performance.now();if(size<.8&&nw-wl<(TEST?0:130)||wp.filter(q=>q.l>.2).length>3&&size<1.1)return;wl=nw;const s=wp[wi++%10];s.material.map=wtex(w);s.material.needsUpdate=true;s.position.copy(p);s.position.y+=1;s.l=.6;s.z=size*clamp(p.distanceTo(cam.position)*.18,1.1,4);s.visible=true}
export function updFx(dt){for(let i=0;i<PN;i++){const q=ps[i];if(q.l<=0)continue;q.l-=dt;if(q.l<=0){pm.setMatrixAt(i,_z);continue}q.v.y-=q.g*dt;q.p.addScaledVector(q.v,dt);_o.position.copy(q.p);_o.rotation.set(q.l*9,q.l*7,0);_o.scale.setScalar(q.s*q.l/q.m*1.4);_o.updateMatrix();pm.setMatrixAt(i,_o.matrix)}pm.instanceMatrix.needsUpdate=true;
 for(const r of rings)if(r.l>0){r.l-=dt;const k=1-r.l/r.m;r.scale.setScalar(.2+r.z*Math.sqrt(k));r.material.opacity=1-k;r.visible=r.l>0}
 for(const s of wp)if(s.l>0){s.l-=dt;const k=1-s.l/.6,e=k<.2?k/.2*1.25:lerp(1.25,1,clamp((k-.2)*5,0,1));s.scale.set(2*e*s.z,e*s.z,1);s.material.opacity=k>.7?(1-k)/.3:1;s.position.y+=dt;s.visible=s.l>0}}

/* ---------- rubber arms ---------- */
export const skin={arm:'#ff5fa8',stripe:'#ffc2de',glove:'#ffd23f',cuff:'#7a3cff'};
const SEG=26,RAD=9;
let gloveMat=toon({color:skin.glove}),cuffMat=toon({color:skin.cuff}),armTex=null;
function mkArmTex(){return ctex(8,256,(g)=>{g.fillStyle=skin.arm;g.fillRect(0,0,8,256);g.fillStyle=skin.stripe;for(let i=0;i<8;i++)g.fillRect(0,i*32+8,8,9)})}
export function setSkin(s){Object.assign(skin,s);gloveMat.color.set(skin.glove);cuffMat.color.set(skin.cuff);armTex=mkArmTex();arms.forEach(a=>{a.tube.material.map=armTex;a.tube.material.needsUpdate=true})}
const fistG=merge([[box(.92,.86,.8,.26),'#fff',[0,0,0]],...[-.33,-.11,.11,.33].map(x=>[box(.235,.5,.42,.1),'#fff',[x,.14,-.38]]),...[-.33,-.11,.11,.33].map(x=>[box(.235,.34,.34,.1),'#eee',[x,-.2,-.36]]),[cap(.13,.34),'#fff',[-.46,-.1,-.2],[0,0,.5]]]);
const cuffG=merge([[tor(.36,.15,10,20),'#fff',[0,0,.52]],[cyl(.34,.3,.3),'#fff',[0,0,.45],[Math.PI/2,0,0]]]);
const handG=merge([[box(.9,.34,.8,.16),'#fff'],...[-.33,-.11,.11,.33].map(x=>[cap(.12,.5),'#fff',[x*1.3,.05,-.62],[Math.PI/2-.25,0,-x*.5]]),[cap(.13,.36),'#fff',[-.6,-.05,-.12],[Math.PI/2,0,.9]]]);
const _a=V(),_b=V(),_d=V(),_e=V(),_f=V(),_n=V(),_t=V(),_q=V(),_r=V();
export class Arm{
 constructor(side){this.side=side;this.state='idle';this.pos=V(0,-50,0);this.prev=V();this.vel=V();this.scale=1;this.fat=1;this.wob=0;this.t=Math.random()*9;this.target=V();this.power=0;this.dir=V(0,0,-1);this.wind=0;this.hits=new Set();this.speed=120;this.puff=0;
  const n=(SEG+1)*(RAD+1),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(n*3),3));const uv=new Float32Array(n*2),ix=[];
  for(let i=0;i<=SEG;i++)for(let j=0;j<=RAD;j++){uv[(i*(RAD+1)+j)*2]=j/RAD;uv[(i*(RAD+1)+j)*2+1]=i/SEG;if(i<SEG&&j<RAD){const a=i*(RAD+1)+j,b=a+RAD+1;ix.push(a,a+1,b,b,a+1,b+1)}}
  g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(ix);this.tube=new T.Mesh(g,toon({map:armTex,side:T.DoubleSide}));this.tube.frustumCulled=false;this.tube.castShadow=true;
  this.fist=new T.Group();const f=new T.Mesh(fistG,gloveMat),h=new T.Mesh(handG,gloveMat),c=new T.Mesh(cuffG,cuffMat),o=outline(fistG,.03);[f,h,c].forEach(m=>m.castShadow=true);f.add(o);this.fm=f;this.hm=h;h.visible=false;if(side<0)this.fist.scale.x=-1;this.fist.add(f,h,c);scene.add(this.tube,this.fist)}
 open(v){this.hm.visible=v;this.fm.visible=!v}
 rest(out,bob=0){const w=this.wind,t=this.t;out.set(this.side*(.52+w*.28+this.puff*.12),-.4+Math.sin(bob+(this.side>0?0:Math.PI))*.035+Math.sin(t*2)*.008+w*.12,-.92+w*.22);if(w>.1){out.x+=Math.sin(t*70)*.012*w;out.y+=Math.cos(t*61)*.012*w}return cam.localToWorld(out)}
 fire(target,speed,power=0){this.state='out';this.target.copy(target);this.speed=speed;this.power=power;this.hits.clear();this.outT=0;this.wind=0;this.open(false)}
 back(w=.5){this.state='back';this.wob=w;this.bt=0;this.from=this.pos.clone()}
 get busy(){return this.state!=='idle'&&this.state!=='wind'}
 update(dt,bob){this.t+=dt;this.prev.copy(this.pos);this.rest(_r,bob);const s=this.state;
  if(s==='idle'||s==='wind'){this.pos.copy(_r)}
  else if(s==='out'){this.outT+=dt;_d.copy(this.target).sub(this.pos);const l=_d.length(),m=this.speed*dt;if(l<=m){this.pos.copy(this.target);this.arrived=true}else this.pos.addScaledVector(_d,m/l)}
  else if(s==='back'){this.bt+=dt;const d=clamp(this.from.distanceTo(_r)/110,.09,.24),k=Math.min(1,this.bt/d);this.pos.lerpVectors(this.from,_r,k*k*(3-2*k));if(k>=1){this.state='idle';this.open(false);this.power=0;this.bounce=.22;return this.draw(dt)}}
  if(this.bounce>0){this.bounce-=dt;this.pos.addScaledVector(_e.set(0,0,-1).applyQuaternion(cam.quaternion),Math.sin(this.bounce*30)*.12*this.bounce/.22)}
  this.draw(dt)}
 draw(dt){const sh=cam.localToWorld(_a.set(this.side*.5,-.72,.12)),fp=this.pos;const D=sh.distanceTo(fp);
  const ts=(.27+Math.min(D,40)*.022)*(1+this.power*2.6)*(1+this.wind*.75)*(1+this.puff*.5)*this.fat;this.scale=damp(this.scale,ts,this.state==='out'?22:14,dt);
  _d.copy(fp).sub(sh).normalize();const fw=_e.set(0,0,-1).applyQuaternion(cam.quaternion),idle=this.state==='idle'||this.state==='wind';
  _q.set(this.side,-.3,0).applyQuaternion(cam.quaternion);
  const c1=_b.copy(sh).addScaledVector(idle?fw:_d,D*.35).addScaledVector(_q,Math.min(D*.06,.9)),dirF=this.dir.lerp(idle?_f.copy(fw).addScaledVector(_q,-.12):_d,1-Math.exp(-30*dt)).normalize();
  const c2=_f.copy(fp).addScaledVector(dirF,-D*.3-this.scale*.3);
  this.fist.position.copy(fp);this.fist.lookAt(_t.copy(fp).sub(dirF));
  const sc=this.scale;this.fist.scale.set(sc*(this.side<0?-1:1),sc,sc*(this.state==='out'?1.12:1));
  const end=_r.copy(fp).addScaledVector(dirF,-sc*.5);this.wob*=Math.exp(-7*dt);
  const P=this.tube.geometry.attributes.position.array,N=this.tube.geometry.attributes.normal.array,side=_n.set(1,0,0).applyQuaternion(cam.quaternion),up=V(0,1,0).applyQuaternion(cam.quaternion);
  const r0=.085*(1+this.puff*1.4),r1=sc*.27,thin=1/(1+D*.02);let px,py,pz;
  for(let i=0;i<=SEG;i++){const u=i/SEG,v=1-u,b0=v*v*v,b1=3*v*v*u,b2=3*v*u*u,b3=u*u*u;const w=Math.sin(u*Math.PI)*this.wob*Math.min(D*.09,1.6),wx=Math.sin(u*14-this.t*45)*w,wy=Math.cos(u*11-this.t*38)*w;
   const x=sh.x*b0+c1.x*b1+c2.x*b2+end.x*b3+side.x*wx+up.x*wy,y=sh.y*b0+c1.y*b1+c2.y*b2+end.y*b3+side.y*wx+up.y*wy,z=sh.z*b0+c1.z*b1+c2.z*b2+end.z*b3+side.z*wx+up.z*wy;
   if(i===0)_t.copy(c1).sub(sh).normalize();else _t.set(x-px,y-py,z-pz).normalize();px=x;py=y;pz=z;
   const A=_q.crossVectors(_t,up).normalize();if(A.lengthSq()<.5)A.copy(side);const Bx=A.y*_t.z-A.z*_t.y,By=A.z*_t.x-A.x*_t.z,Bz=A.x*_t.y-A.y*_t.x;const r=lerp(r0,r1,u*u)*lerp(1,thin,Math.sin(u*Math.PI));
   for(let j=0;j<=RAD;j++){const a=j/RAD*6.2832,c=Math.cos(a),s=Math.sin(a),k=(i*(RAD+1)+j)*3,nx=A.x*c+Bx*s,ny=A.y*c+By*s,nz=A.z*c+Bz*s;N[k]=nx;N[k+1]=ny;N[k+2]=nz;P[k]=x+nx*r;P[k+1]=y+ny*r;P[k+2]=z+nz*r}}
  this.tube.geometry.attributes.position.needsUpdate=this.tube.geometry.attributes.normal.needsUpdate=true}
}
export const arms=[];armTex=mkArmTex();arms.push(new Arm(-1),new Arm(1));
export function showArms(v){arms.forEach(a=>{a.tube.visible=a.fist.visible=v})}

/* ---------- goons ---------- */
export const TYPES={
 burglar:{body:'#2f3350',dark:'#1e2036',skin:'#ffcf9e',hat:'burglar',hatC:'#ff5a4e'},
 guard:{body:'#3d6fd8',dark:'#22336e',skin:'#e8b088',hat:'guard',hatC:'#22336e'},
 chief:{body:'#8a2f5e',dark:'#4d1a38',skin:'#c98a5b',hat:'guard',hatC:'#ffc93c',wide:1.25},
 inguard:{body:'#3d6fd8',dark:'#22336e',skin:'#ffcf9e',hat:'disg',hatC:'#22336e'},
 granny:{body:'#e58ac0',dark:'#a34f85',skin:'#ffd9bd',hat:'granny',hatC:'#e9e6f2'},
 sleepy:{body:'#7fb8e8',dark:'#4a7fb0',skin:'#c98a5b',hat:'beanie',hatC:'#7fb8e8'},
 runner:{body:'#36b5ff',dark:'#6a4bd6',skin:'#ffcf9e',hat:'beanie',hatC:'#ff4a5e'},
 dasher:{body:'#22c98a',dark:'#0f7a5a',skin:'#c98a5b',hat:'band',hatC:'#fff04f'},
 heavy:{body:'#8a5cf6',dark:'#4c2aa8',skin:'#ffbf8f',hat:'mohawk',hatC:'#ff4fa0',wide:1.5},
 shield:{body:'#7d8799',dark:'#434b5c',skin:'#ffd9b0',hat:'pot',hatC:'#b8c4d6'},
 bomber:{body:'#ff5a3c',dark:'#8f2412',skin:'#ffcf9e',hat:'bomb',hatC:'#222'},
 thrower:{body:'#ffb02e',dark:'#a35c00',skin:'#8d5a3b',hat:'cap',hatC:'#fff'},
 captain:{body:'#1f8f9c',dark:'#123c52',skin:'#ffb98a',hat:'captain',hatC:'#20283d',wide:1.35},
 robot:{body:'#e8862d',dark:'#40434f',skin:'#aeb9c9',hat:'robot',hatC:'#ff3b3b',wide:1.45},
 hero:{body:'#36b5ff',dark:'#2a3f8f',skin:'#ffcf9e',hat:'chef',hatC:'#ffffff'},
 bigyou:{body:'#7a2f9e',dark:'#2a1040',skin:'#b8e88a',hat:'chef',hatC:'#3a2f55'},
 rival:{body:'#1d1b2e',dark:'#0e0d18',skin:'#8ff0c0',hat:'horns',hatC:'#39ff9c',wide:1.05}};
const gc={};
function goonGeo(k){if(gc[k])return gc[k];const c=TYPES[k],w=c.wide||1,bot=c.hat==='robot',H=1.42;
 const p=[[cap(.34*w,.36),c.body,[0,.88,0],[0,0,0],[1,1,.85]],[cyl(.355*w,.355*w,.1),c.dark,[0,.68,0],[0,0,0],[1,1,.86]],[box(.14,.12,.05),'#ffd23f',[0,.68,.3*w]]];
 p.push(bot?[box(.74,.6,.62,.1),c.skin,[0,H+.12,0]]:[sph(.36,18,14),c.skin,[0,H+.1,0]]);
 for(const s of[-1,1]){p.push([sph(.095,10,8),bot?c.hatC:'#fff',[s*.135,H+.14,.3],[0,0,0],[1,1.15,.6]]);if(!bot)p.push([sph(.045,8,6),'#111',[s*.115,H+.13,.365]]);p.push([box(.19,.055,.06),bot?'#222':'#3a2116',[s*.14,H+.265,.335],[0,0,s*.42]])}
 p.push([box(.2,.055,.05),'#4a1526',[0,H-.06,.33]]);if(!bot)p.push([sph(.06,8,6),c.skin,[0,H+.05,.37]]);
 const h=c.hatC;switch(c.hat){
 case'burglar':case'disg':{const g=c.hat==='disg';if(g)p.push([cyl(.44,.38,.16),h,[0,H+.42,0]],[box(.5,.05,.3),'#15204a',[0,H+.34,.36]],[box(.12,.12,.03),'#ffd23f',[0,H+.44,.42]]);else p.push([new T.SphereGeometry(.385,16,8,0,6.29,0,1.35),h,[0,H+.15,-.02]],[tor(.36,.06,8,20),'#fff',[0,H+.24,-.01],[1.57,0,0]],...[.62,.9,1.14].map(y=>[tor(.335*w,.045,8,20),'#fff',[0,y,0],[1.57,0,0],[1,.86,1]]));
  p.push([box(.7,.17,.1,.04),'#14141f',[0,H+.13,.3]],[sph(.07,8,6),'#fff',[-.135,H+.13,.35]],[sph(.07,8,6),'#fff',[.135,H+.13,.35]],[sph(.035,6,5),'#111',[-.125,H+.13,.41]],[sph(.035,6,5),'#111',[.125,H+.13,.41]]);break}
 case'guard':p.push([cyl(.44,.38,.16),h,[0,H+.42,0]],[box(.5,.05,.3),'#15204a',[0,H+.34,.36]],[box(.12,.12,.03),'#fff',[0,H+.44,.42]],[box(.13,.15,.04),'#ffd23f',[-.16,1.05,.29*w]]);break;
 case'granny':p.push([sph(.37,12,9),h,[0,H+.2,-.08]],[sph(.2,10,8),h,[0,H+.58,-.16]],[tor(.11,.02,6,14),'#333',[-.14,H+.13,.38]],[tor(.11,.02,6,14),'#333',[.14,H+.13,.38]]);break;
 case'beanie':p.push([new T.SphereGeometry(.385,16,8,0,6.29,0,1.35),h,[0,H+.15,-.02]],[sph(.09,8,6),'#fff',[0,H+.56,-.02]]);break;
 case'band':p.push([cyl(.375,.375,.1),h,[0,H+.3,0]],[box(.08,.3,.04),h,[.1,H+.2,-.4],[.5,0,.3]],[cone(.2,.3,6),'#26150c',[0,H+.52,0]]);break;
 case'chef':p.push([cyl(.37,.35,.3),h,[0,H+.42,0]],[sph(.27,10,8),h,[-.2,H+.68,0]],[sph(.27,10,8),h,[.2,H+.68,0]],[sph(.3,10,8),h,[0,H+.74,.08]],[sph(.26,10,8),h,[0,H+.7,-.2]],[box(.42,.5,.06,.03),'#fff',[0,.86,.28*w]],[box(.3,.16,.1,.05),'#ff4f5e',[0,1.16,.3*w]]);break;
 case'mohawk':for(let i=0;i<5;i++)p.push([cone(.09,.34,6),h,[0,H+.5-Math.abs(i-2)*.05,.2-i*.1],[(2-i)*.35,0,0]]);break;
 case'pot':p.push([cyl(.4,.38,.34),h,[0,H+.38,0]],[box(.46,.06,.09),'#555',[.5,H+.4,0]]);break;
 case'bomb':p.push([sph(.4,16,12),h,[0,H+.42,-.05]],[cyl(.08,.08,.14),'#777',[0,H+.85,-.05]],[cyl(.02,.02,.2),'#d9b779',[.04,H+1,-.05],[0,0,-.4]]);break;
 case'cap':p.push([new T.SphereGeometry(.385,16,8,0,6.29,0,1.3),h,[0,H+.13,0]],[box(.44,.05,.34),'#ff4f5e',[0,H+.24,.42]]);break;
 case'captain':p.push([box(1.05,.36,.2,.09),h,[0,H+.52,.12]],[box(.75,.5,.2,.09),h,[0,H+.6,-.02]],[sph(.1,8,6),'#fff',[0,H+.58,.26]],[cone(.36,.6,9),'#5a2d16',[0,H-.24,.2],[Math.PI,0,0]],[box(1.02,.05,.24),'#ffd23f',[0,H+.7,.1]]);break;
 case'robot':p.push([cyl(.03,.03,.34),'#555',[0,H+.58,0]],[sph(.09),h,[0,H+.78,0]],[cyl(.12,.12,.9),'#555',[0,H+.1,0],[0,0,1.57]],[box(.5,.34,.1),'#2a2d38',[0,.98,.33]],[sph(.12),'#5df2ff',[0,.98,.4]]);break;
 case'horns':for(const s of[-1,1])p.push([cone(.1,.42,7),h,[s*.24,H+.5,0],[0,0,-s*.35]]);p.push([box(.62,.13,.1),'#0c0c14',[0,H+.13,.3]],[box(.18,.05,.04),h,[-.14,H+.13,.36]],[box(.18,.05,.04),h,[.14,H+.13,.36]],[box(.2,.75,.05),h,[.15,.72,-.42],[.35,0,.1]]);break}
 const body=merge(p);const arm=merge([[cap(.1*Math.sqrt(w),.34),c.body,[0,-.2,0]],[sph(.15*Math.sqrt(w),10,8),bot?c.dark:c.skin,[0,-.48,0]]]);const leg=merge([[cap(.12*Math.sqrt(w),.26),c.dark,[0,-.2,0]],[box(.24,.16,.38,.07),'#2a2030',[0,-.44,.06]]]);
 const out=outline(body,.03);[body,arm,leg,out.geometry].forEach(g=>g.keep=true);return gc[k]={body,arm,leg,out:out.geometry,w}}
const shieldG=merge([[cyl(.62,.62,.1,20),'#c9d4e6',[0,0,0],[1.57,0,0]],[tor(.6,.06),'#59657a'],[sph(.16),'#ffd23f',[0,0,.06]]]);shieldG.keep=true;
const blobM=new T.MeshBasicMaterial({color:0,transparent:true,opacity:.28,depthWrite:false});
export function makeGoon(type,scale=1){const g=goonGeo(type),r=new T.Group(),b=new T.Group();r.add(b);const w=g.w,m=(geo,x,y)=>{const q=new T.Mesh(geo,vcMat);q.castShadow=true;q.position.set(x,y,0);b.add(q);return q};
 const body=m(g.body,0,0),out=new T.Mesh(g.out,outMat);b.add(out);const o={type,root:r,b,parts:[body,m(g.arm,-.43*w,1.08),m(g.arm,.43*w,1.08),m(g.leg,-.17*w,.52),m(g.leg,.17*w,.52)],scale,flash:0,anim:Math.random()*6};
 if(type==='shield'){o.sh=new T.Mesh(shieldG,vcMat);o.sh.position.set(0,.95,.62);o.sh.castShadow=true;b.add(o.sh)}
 r.scale.setScalar(scale);return o}
export function animGoon(o,dt,pose,speed=1){const [bd,al,ar,ll,lr]=o.parts;o.anim+=dt*speed*2.1;const a=o.anim,s=Math.sin(a);
 if(pose==='run'){ll.rotation.x=s*1.1;lr.rotation.x=-s*1.1;al.rotation.set(-s*1.2-.4,0,-.25);ar.rotation.set(s*1.2-.4,0,.25);o.b.position.y=Math.abs(Math.cos(a))*.12;o.b.rotation.set(.16,0,s*.06)}
 else if(pose==='wind'){al.rotation.set(-2.7+s*.1,0,-.3);ar.rotation.set(-2.7-s*.1,0,.3);ll.rotation.x=.2;lr.rotation.x=-.2;o.b.rotation.set(-.2,0,0);o.b.position.y=0}
 else if(pose==='hit'){al.rotation.set(-1.3,0,0);ar.rotation.set(-1.3,0,0);o.b.rotation.set(.4,0,0)}
 else if(pose==='fly'){al.rotation.set(-2.2+s,0,-1.2);ar.rotation.set(-2.2-s,0,1.2);ll.rotation.x=.8+s*.5;lr.rotation.x=-.5-s*.5}
 else if(pose==='dizzy'){al.rotation.set(0,0,-.2);ar.rotation.set(0,0,.2);o.b.rotation.set(.15+Math.sin(a*.5)*.1,Math.sin(a*.3)*.3,Math.cos(a*.5)*.15);ll.rotation.x=lr.rotation.x=0;o.b.position.y=0}
 else{al.rotation.set(s*.08,0,-.15);ar.rotation.set(-s*.08,0,.15);ll.rotation.x=lr.rotation.x=0;o.b.rotation.set(0,0,0);o.b.position.y=Math.abs(s)*.03}
 if(o.flash>0){o.flash-=dt;const f=o.flash>0;o.parts.forEach(p=>p.material=f?flashMat:vcMat)}}

/* ---------- ui ---------- */
let tt;export function toast(h,ms=1800){const e=$('#toast');e.innerHTML=h;e.className='on';clearTimeout(tt);tt=setTimeout(()=>e.className='',ms)}
export function screenUI(html,cls=''){const e=$('#screen');e.innerHTML=html;e.className='on '+cls}
export function hideUI(){$('#screen').className=''}
export function hurtFlash(c='#ff2040'){const e=$('#hurt');e.style.setProperty('--c',c);e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}

/* ---------- loop ---------- */
export function run(update,after){let last=0,acc=0,fr=0,slow=0;const one=dt=>{let g=dt;if(fx.stop>0){fx.stop-=dt;g=dt*.03}else if(fx.slowT>0){fx.slowT-=dt;g=dt*fx.slow}update(g,dt);updFx(g||0)};
 const draw=()=>{sky.position.copy(cam.position);renderer.render(scene,cam);after&&after()};
 window.__t={step(n=1,dt=1/60){for(let i=0;i<n;i++)one(dt)},draw,inp,game,fx,cam,scene,renderer,arms};
 if(TEST){one(1/60);draw();return}
 const loop=t=>{requestAnimationFrame(loop);const raw=(t-last)/1000,dt=Math.min(.09,raw||.016);last=t;one(dt);draw();
  if(game.state==='play'&&raw<.5){acc+=raw;if(++fr>=90){if(acc/fr>1/42&&++slow>1){slow=0;if(pr>.8){pr=Math.max(.75,pr*.8);resize()}else if(renderer.shadowMap.enabled){renderer.shadowMap.enabled=false;scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)})}}else if(acc/fr<=1/42)slow=0;fr=acc=0}}};requestAnimationFrame(loop)}
