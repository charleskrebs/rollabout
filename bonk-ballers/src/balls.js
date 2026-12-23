// Every ball in the game: looks, stats, traits, supers (the super code lives in bonk.js)
import * as C from './core.js';
const {T,V,merge,mesh,toon,vcMat,sph,cone,cyl,box,tor,outline,ctex}=C;

/* ---- stick things onto a unit ball. a = angle around (0 = face), e = height angle ---- */
const Y=V(0,1,0),q=new T.Quaternion(),eu=new T.Euler();
const dir=(a,e)=>V(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));
function spike(a,e,h,r,c,lean=0,sides=7){const d=dir(a,e),t=dir(a+lean,e+.15);eu.setFromQuaternion(q.setFromUnitVectors(Y,t));const p=d.multiplyScalar(.86).addScaledVector(t,h/2);return[cone(r,h,sides),c,[p.x,p.y,p.z],[eu.x,eu.y,eu.z]]}
const at=(a,e,k=1)=>{const d=dir(a,e).multiplyScalar(k);return[d.x,d.y,d.z]};
const ACC={
 spiky:c=>[...Array(5)].map((_,i)=>spike(-1.1+i*.55,.95,.75,.3,c,-.3)).concat([...Array(6)].map((_,i)=>spike(1.5+i*.65,.55,.8,.33,c,.2)),[spike(0,1.45,.95,.36,c,.4)]),
 swoop:c=>[spike(.25,1,.9,.34,c,1),spike(-.35,1.05,.8,.32,c,.9),spike(.9,.75,.9,.33,c,.9),spike(2,.7,.9,.4,c,.4),spike(3.1,.6,.9,.42,c,.2),spike(4.3,.7,.8,.4,c,-.3),spike(0,1.5,.8,.4,c,.8)],
 flame:(c,c2)=>[spike(0,1.5,1.35,.5,c),spike(.9,1.05,.95,.38,c),spike(-.9,1.05,.95,.38,c),spike(2.3,1,1.05,.42,c),spike(-2.3,1,1.05,.42,c),spike(0,1.15,.7,.27,c2),spike(.35,1.5,1,.25,c2)],
 mohawk:c=>[...Array(6)].map((_,i)=>spike(i<3?0:Math.PI,i<3?.75+i*.32:1.45-(i-3)*.32,.7,.26,c,0,5)),
 bun:(c,c2)=>[[sph(1.03,16,8),c,[0,.02,-.03],[-.35,0,0],[1,1,1]].map((v,i)=>i===0?new T.SphereGeometry(1.05,18,8,0,6.3,0,1.05):v),[sph(.38,12,10),c,[0,1.25,-.15]],[tor(.26,.07),c2,[0,1.05,-.13],[1.57,0,0]]],
 band:(c)=>[[tor(1.0,.1,6,28),c,[0,.38,0],[1.57,0,0],[.96,.96,1.3]],[box(.16,.62,.06),c,[.95,.2,-.45],[0,0,.7]],[box(.16,.75,.06),c,[1.05,.02,-.4],[0,0,1.1]]],
 horns:c=>[-1,1].flatMap(s=>[spike(s*1.05,.7,.75,.3,c,s*.35,8),[cone(.16,.6,8),c,[s*1.38,1.12,.42],[0,0,s*.12]]]),
 bighorns:c=>[-1,1].flatMap(s=>[spike(s*1.15,.6,.95,.38,c,s*.3,8),[cone(.22,.95,8),c,[s*1.55,1.25,.35],[0,0,s*-.15]]]),
 crown:(c,c2)=>[[cyl(.58,.55,.3,12),c,[0,1.02,0]],...[...Array(6)].map((_,i)=>[cone(.14,.4,4),c,[Math.sin(i*1.047)*.5,1.32,Math.cos(i*1.047)*.5]]),...[0,1,2].map(i=>[sph(.09,8,6),c2,[Math.sin((i-1)*.8)*.58,1.02,Math.cos((i-1)*.8)*.58]])],
 leaf:(c)=>[[cyl(.05,.07,.4,6),'#5a3a22',[0,1.1,0]],[sph(.3,10,8),c,[.26,1.3,0],[0,0,.4],[1.1,.35,.6]],[sph(.24,10,8),c,[-.22,1.27,0],[0,0,-.4],[1.1,.35,.6]]],
 flower:(c,c2)=>[...[...Array(6)].map((_,i)=>[sph(.26,10,8),c,[.55+Math.sin(i*1.047)*.3,.95+Math.cos(i*1.047)*.25,.4],[0,.5,0],[1,1,.5]]),[sph(.18,10,8),c2,[.6,.96,.52]],...[...Array(8)].map((_,i)=>spike(1.2+i*.56,.4,.55,.34,c,0,8))],
 ears:c=>[-1,1].map(s=>[sph(.34,12,10),c,[s*.72,.82,0]]),
 catears:(c,c2)=>[-1,1].flatMap(s=>[spike(s*.75,.85,.7,.32,c,0,4),spike(s*.6,.8,.5,.18,c2,0,4)]),
 antenna:(c,c2)=>[-1,1].flatMap(s=>[[cyl(.05,.05,.6,6),c,[s*.36,1.18,0],[0,0,-s*.35]],[sph(.17,10,8),c2,[s*.47,1.5,0]]]),
 bell:(c,c2)=>[[cyl(.2,.95,.5,18),c2,[0,.98,0]],[tor(.2,.07),c2,[0,1.32,0]],[tor(.98,.09,6,26),c2,[0,-.1,0],[1.57,0,0]],...[...Array(8)].map((_,i)=>[sph(.1,8,6),c,at(i*.785,-.1,1.05)])],
 fuse:(c,c2)=>[[cyl(.3,.34,.25,12),'#555b70',[0,1.02,0]],[cyl(.05,.05,.5,6),c,[.06,1.32,0],[0,0,-.3]],[new T.IcosahedronGeometry(.2,0),c2,[.16,1.6,0]]],
 drips:(c,c2)=>[...[...Array(9)].map((_,i)=>[sph(.2,8,8),i%2?c:c2,at(i*.7,.55-(i%3)*.22,.98),[0,0,0],[1,1.7,1]]),spike(.6,1.3,.5,.4,c),spike(-1.4,1.2,.4,.4,c2)],
 beanie:(c,c2)=>[[new T.SphereGeometry(1.06,18,8,0,6.3,0,.95),c,[0,.03,0]],[tor(.86,.13,8,22),c2,[0,.62,0],[1.57,0,0]],[sph(.24,10,8),c2,[0,1.25,0]]],
 beak:(c,c2)=>[[cone(.2,.42,4),c,[0,-.12,1.12],[1.57,.78,0]],[sph(.4,10,8),c2,[1,-.05,0],[0,0,.5],[.3,1,.7]],[sph(.4,10,8),c2,[-1,-.05,0],[0,0,-.5],[.3,1,.7]]],
 crystals:(c,c2)=>[...[...Array(9)].map((_,i)=>spike(1.1+i*.52,.2+(i%3)*.45,.6+(i%2)*.35,.25,i%2?c:c2,0,5)),spike(0,1.4,.9,.3,c2,0,5),spike(.7,1.1,.6,.22,c,0,5),spike(-.7,1.1,.6,.22,c,0,5)],
 bolts:c=>[-1,1].flatMap(s=>[spike(s*.8,.9,.7,.3,c,s*.5,4),[cone(.2,.6,4),c,[s*1.25,1.45,.3],[0,0,s*.5]]]).concat([spike(3.1,.9,.9,.36,c,.4,4),spike(2.3,.5,.8,.36,c,-.4,4),spike(4,.5,.8,.36,c,.4,4)]),
 magnet:(c,c2)=>[[tor(.62,.2,8,18,Math.PI),c,[0,1.0,0]],[cyl(.2,.2,.24,10),c2,[.62,.94,0]],[cyl(.2,.2,.24,10),c2,[-.62,.94,0]]],
 cubes:(c,c2)=>[[.8,.9,.3],[-.9,.7,-.2],[.2,1.2,-.4],[-.4,1.15,.35],[1.1,.1,-.4],[-1.05,-.2,.1]].map((p,i)=>[box(.34-(i%3)*.06,.34-(i%3)*.06,.34-(i%3)*.06),i%2?c:c2,p]),
 phones:(c,c2)=>[[tor(1.1,.1,8,22,Math.PI),c,[0,.08,0]],[cyl(.42,.42,.3,16),c2,[1.05,0,0],[0,0,1.57]],[cyl(.42,.42,.3,16),c2,[-1.05,0,0],[0,0,1.57]],[cyl(.22,.22,.36,12),c,[1.08,0,0],[0,0,1.57]],[cyl(.22,.22,.36,12),c,[-1.08,0,0],[0,0,1.57]],...[-1,0,1,2,3].map(i=>spike(i===3?3.1:i*.7,1.1,.6,.26,c2,.4))],
 ring:(c,c2)=>[[tor(1.55,.13,4,40),c,[0,0,0],[1.3,.25,0],[1,1,.35]],[tor(1.82,.08,4,40),c2,[0,0,0],[1.3,.25,0],[1,1,.35]]],
 ghost:c=>[...[...Array(8)].map((_,i)=>[cone(.3,.7,8),c,[Math.sin(i*.785)*.68,-.85,Math.cos(i*.785)*.68],[Math.PI,0,0]]),[cone(.3,.8,10),c,[.12,1.2,-.1],[-.2,0,-.35]]],
 clock:(c,c2)=>[[cyl(.13,.13,.3,10),c,[0,1.08,0]],[tor(.2,.06),c,[0,1.36,0]],[sph(.32,12,10),c2,[.62,1.02,0]],[sph(.32,12,10),c2,[-.62,1.02,0]],[tor(1.02,.08,6,30),c,[0,0,0],[0,1.57,0]]],
 disk:(c,c2)=>[[tor(1.6,.28,3,44),c,[0,0,0],[1.35,0,0],[1,1,.2]],[tor(2.0,.12,3,44),c2,[0,0,0],[1.35,0,0],[1,1,.2]],spike(.9,.9,.7,.28,c2,.3),spike(-.9,.9,.7,.28,c2,-.3)],
 halo:(c)=>[[tor(.55,.09,8,24),c,[0,1.45,0],[1.45,0,0]]],
 lamp:(c,c2)=>[[cyl(.55,.72,.22,14),c,[0,.98,0]],[cyl(.36,.36,.55,12),c2,[0,1.32,0]],...[0,1,2,3].map(i=>[cyl(.05,.05,.6,6),c,[Math.sin(i*1.571+.78)*.42,1.34,Math.cos(i*1.571+.78)*.42]]),[cone(.6,.45,14),c,[0,1.8,0]],[sph(.1,8,6),c2,[0,2.06,0]]],
 pages:(c,c2)=>[...[...Array(7)].map((_,i)=>{const a=-1.05+i*.35;return[box(.05,.95,.8),i%2?c:'#dfe9f5',[Math.sin(a)*1.22,Math.cos(a)*1.22,-.05],[0,0,-a]]}),[cyl(.09,.09,1.5,6),'#ffc23d',[1.02,.35,.3],[.5,0,.55]],[cone(.09,.24,6),'#2b2f4a',[.56,1.06,.71],[.5,0,.55]],[cyl(.1,.1,.18,8),c2,[1.45,-.33,-.09],[.5,0,.55]]],
 jaw:(c,c2)=>[[box(1.35,.42,.75,.12),c,[0,-.6,.72],[.15,0,0]],...[-.48,-.17,.17,.48].map((x,i)=>[cone(i%3?.1:.15,i%3?.26:.42,5),c2,[x,-.3+(i%3?0:.06),1.0]]),...[-1,1].flatMap(s=>[[box(.5,.5,.6,.1),c,[s*.95,.3,-.1],[0,0,s*.4]],[box(.4,.4,.5,.1),c,[s*.8,-.55,-.45],[0,0,s*.7]]])],
 wings:(c)=>[-1,1].flatMap(s=>[0,1,2].map(i=>[cone(.2,1.1-i*.2,4),c,[s*(1.35-i*.08),.45-i*.35,-.35],[0,0,-s*(.9+i*.35)],[1,1,.4]])),
};

/* ---- painted faces ---- */
function face(f,eye,mouth,ink='#1b1030'){return ctex(320,256,(g)=>{
 g.lineCap=g.lineJoin='round';g.strokeStyle=ink;
 for(const s of[-1,1]){const x=160+s*62,y=112;g.save();g.translate(x,y);
  const white=(w,h)=>{g.beginPath();g.ellipse(0,0,w,h,0,0,7);g.fillStyle='#fff';g.fill();g.lineWidth=8;g.stroke()};
  const iris=(w,h,dy=6)=>{g.save();g.beginPath();g.ellipse(0,0,36,48,0,0,7);g.clip();g.beginPath();g.ellipse(-s*7,dy,w,h,0,0,7);const L=g.createLinearGradient(0,-h,0,h);L.addColorStop(0,ink);L.addColorStop(.45,f);L.addColorStop(1,'#fff');g.fillStyle=L;g.fill();g.lineWidth=5;g.stroke();g.beginPath();g.ellipse(-s*7,dy,w*.42,h*.5,0,0,7);g.fillStyle=ink;g.fill();g.fillStyle='#fff';g.beginPath();g.arc(-s*7-9,dy-h*.42,9,0,7);g.arc(-s*7+9,dy+h*.4,5,0,7);g.fill();g.restore()};
  const brow=(a,y=-50,w=15)=>{g.save();g.translate(0,y);g.rotate(-s*a);g.beginPath();g.moveTo(-34,0);g.lineTo(34,0);g.lineWidth=w;g.stroke();g.restore()};
  if(eye==='hero'){white(33,42);iris(23,31);brow(-.38)}
  else if(eye==='cute'){white(34,44);iris(27,37,4);g.lineWidth=7;g.beginPath();g.moveTo(s*26,-34);g.lineTo(s*44,-46);g.stroke();g.fillStyle='#ff7aa8aa';g.beginPath();g.ellipse(s*30,58,22,12,0,0,7);g.fill()}
  else if(eye==='angry'){g.beginPath();g.moveTo(-s*34,6);g.lineTo(s*36,-34);g.quadraticCurveTo(s*44,30,0,34);g.quadraticCurveTo(-s*30,32,-s*34,6);g.fillStyle='#fff';g.fill();g.lineWidth=8;g.stroke();g.save();g.clip();g.beginPath();g.arc(-s*2,8,17,0,7);g.fillStyle=f;g.fill();g.lineWidth=5;g.stroke();g.beginPath();g.arc(-s*2,8,7,0,7);g.fillStyle=ink;g.fill();g.restore();brow(-.52,-26,17)}
  else if(eye==='glow'){g.shadowColor=f;g.shadowBlur=26;g.beginPath();g.moveTo(-s*34,14);g.lineTo(s*40,-34);g.quadraticCurveTo(s*34,32,-s*34,14);g.fillStyle=f;g.fill();g.fill();g.shadowBlur=0;g.lineWidth=6;g.stroke();g.fillStyle='#fff';g.beginPath();g.ellipse(s*8,0,10,8,0,0,7);g.fill()}
  else if(eye==='cool'){white(34,40);iris(22,30,10);g.beginPath();g.rect(-42,-50,84,42);g.save();g.clip();g.beginPath();g.ellipse(0,0,38,46,0,0,7);g.fillStyle=ink;g.fill();g.restore();brow(-.1,-8,11)}
  else if(eye==='dot'){g.beginPath();g.ellipse(0,0,19,27,0,0,7);g.fillStyle=ink;g.fill();g.fillStyle='#fff';g.beginPath();g.arc(-6,-10,8,0,7);g.fill();g.fillStyle='#ff7aa8aa';g.beginPath();g.ellipse(s*22,40,20,11,0,0,7);g.fill()}
  else if(eye==='star'){white(35,44);g.beginPath();for(let i=0;i<10;i++){const r=i%2?11:27,a=i*.628-1.57;g.lineTo(Math.cos(a)*r-s*4,Math.sin(a)*r+3)}g.closePath();g.fillStyle=f;g.fill();g.lineWidth=5;g.stroke();brow(-.25)}
  else if(eye==='pixel'){g.fillStyle=f;for(const[a,b]of[[-1,-2],[0,-2],[-1,-1],[0,-1],[-1,0],[0,0],[s>0?1:-2,1]])g.fillRect(a*17,b*17+8,16,16)}
  else if(eye==='lash'){white(33,38);iris(24,31,6);g.lineWidth=9;g.beginPath();g.moveTo(-s*34,-16);g.quadraticCurveTo(0,-54,s*44,-22);g.stroke();for(const k of[0,1]){g.beginPath();g.moveTo(s*(28+k*10),-34+k*10);g.lineTo(s*(42+k*10),-52+k*12);g.stroke()}brow(-.2,-62,8)}
  g.restore()}
 g.save();g.translate(160,194);g.lineWidth=9;g.strokeStyle=ink;
 const M={smile(){g.beginPath();g.arc(0,-16,30,.5,2.64);g.stroke()},grin(){g.beginPath();g.moveTo(-40,-10);g.quadraticCurveTo(0,4,40,-14);g.quadraticCurveTo(24,38,-6,34);g.quadraticCurveTo(-34,26,-40,-10);g.fillStyle='#fff';g.fill();g.stroke();g.lineWidth=4;g.beginPath();g.moveTo(-34,8);g.lineTo(34,6);g.stroke()},open(){g.beginPath();g.moveTo(-32,-12);g.quadraticCurveTo(0,-2,32,-12);g.quadraticCurveTo(28,38,0,38);g.quadraticCurveTo(-28,38,-32,-12);g.fillStyle='#8a1236';g.fill();g.save();g.clip();g.fillStyle='#ff6a8a';g.beginPath();g.ellipse(0,34,22,14,0,0,7);g.fill();g.restore();g.stroke()},fang(){g.beginPath();g.moveTo(-36,2);g.quadraticCurveTo(0,20,36,-6);g.stroke();g.beginPath();g.moveTo(12,8);g.lineTo(20,28);g.lineTo(28,2);g.fillStyle='#fff';g.fill();g.lineWidth=5;g.stroke()},flat(){g.beginPath();g.moveTo(-20,4);g.lineTo(20,0);g.stroke()},o(){g.beginPath();g.ellipse(0,6,12,15,0,0,7);g.fillStyle='#8a1236';g.fill();g.stroke()},zig(){g.beginPath();for(let i=0;i<7;i++)g.lineTo(-42+i*14,i%2?14:-4);g.stroke()},mask(){},none(){}};M[mouth]();g.restore()})}
const PAT={
 none(){},spots(g,c){g.fillStyle=c;for(let i=0;i<26;i++){g.beginPath();g.arc((i*97)%512,30+(i*61)%200,9+(i*7)%16,0,7);g.fill()}},
 stripes(g,c){g.fillStyle=c;for(let i=0;i<8;i++)g.fillRect(i*64,0,26,256)},band(g,c){g.fillStyle=c;g.fillRect(0,150,512,34)},low(g,c){g.fillStyle=c;g.fillRect(0,160,512,96)},
 mask(g,c){g.fillStyle=c;g.fillRect(0,0,512,86);g.fillRect(0,142,512,114)},cracks(g,c){g.strokeStyle=c;g.lineWidth=9;g.lineCap='round';for(let i=0;i<12;i++){let x=(i*47)%512,y=20+(i*71)%200;g.beginPath();g.moveTo(x,y);for(let k=0;k<4;k++){x+=((i*k*31)%60)-22;y+=((i*17+k*23)%44)-16;g.lineTo(x,y)}g.stroke()}},
 swirl(g,c){g.strokeStyle=c;g.lineWidth=15;for(let i=0;i<7;i++){g.beginPath();for(let x=0;x<=512;x+=16)g.lineTo(x,i*40+Math.sin(x*.0245+i)*14);g.stroke()}},
 stars(g,c){g.fillStyle=c;for(let i=0;i<60;i++){g.beginPath();g.arc((i*137)%512,(i*89)%256,2+(i%4)*1.6,0,7);g.fill()}},
 grid(g,c){g.strokeStyle=c;g.lineWidth=5;for(let i=0;i<=16;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,256);g.stroke()}for(let i=0;i<=8;i++){g.beginPath();g.moveTo(0,i*32);g.lineTo(512,i*32);g.stroke()}},
 facets(g,c){for(let i=0;i<16;i++)for(let j=0;j<8;j++)if((i*3+j*5)%4<2){g.fillStyle=c;g.beginPath();g.moveTo(i*32,j*32);g.lineTo(i*32+32,j*32+(j%2?0:32));g.lineTo(i*32,j*32+32);g.fill()}},
 lined(g,c){g.fillStyle=c;for(let i=1;i<9;i++)g.fillRect(0,i*28,512,4);g.fillStyle='#ff6a7a';g.fillRect(40,0,6,256);g.fillRect(300,0,6,256)},
 dial(g,c){g.fillStyle=c;for(let i=0;i<24;i++)g.fillRect(i*21.3,118,5,20)}};

/* id, name, colour, pattern, pattern colour, face[iris,eyes,mouth,ink], accessories, hp, pow, spd, traits, super name, blurb */
const b=(id,n,c,pat,pc,f,ac,hp,pow,spd,tr,su,sd,o={})=>({id,n,c,pat,pc,f,ac,hp,pow,spd,tr,su,sd,...o});
export const BALLS=[
 b('rokko','Rokko','#ff7a3c','band','#ffd23f',['#ff5a1f','hero','grin'],[['spiky','#3a2a5c'],['band','#fff']],100,5.96,1,['comeback'],'FULL SEND','Rockets straight at the other ball for a huge hit'),
 b('boingo','Boingo','#8be84a','swirl','#c9ff7a',['#2fbf5a','cute','open'],[['antenna','#3f8f2a','#ff5fa8']],100,7.8,1.2,['bouncy'],'PINBALL PANIC','Goes crazy fast and bounces everywhere'),
 b('pebb','Pebb','#a9adb8','spots','#8c91a0',['#7a6a50','dot','smile'],[['leaf','#5fd05a']],130,5.25,.84,['tough'],'ROCK DROP','Jumps up and slams down on them'),
 b('kata','Kata','#f1f1fa','mask','#2b2f4a',['#ff3355','angry','mask'],[['band','#ff3355']],92,6.78,1.12,['dodge'],'SHADOW SWARM','3 shadow copies join the fight'),
 b('petal','Petal','#ffc0dc','none','#fff',['#ff5fa8','lash','smile'],[['flower','#ff7ac0','#ffd23f']],98,6.62,1,['bloom'],'PETAL STORM','A ring of petals shreds anything close'),
 b('bambu','Bambu','#ffffff','low','#2c2f3d',['#3aa84a','dot','open'],[['ears','#2c2f3d'],['leaf','#5fd05a']],120,5.8,.9,['grow'],'BAMBOO CAGE','Traps them in a bamboo cage'),
 b('gong','Master Gong','#e8b23a','band','#a8701a',['#c98a1a','cool','zig'],[['bell','#a8701a','#f5cf5a']],125,5.2,.92,['gong'],'GRAND GONG','3 giant sound waves. Dash through them!',{boss:1}),
 b('cinder','Cinder','#ff5a2a','swirl','#ff9a3a',['#ffb52a','hero','fang'],[['flame','#ffb52a','#fff0a0']],94,8.11,1.08,['burn'],'METEOR SHOWER','Rains 9 meteors'),
 b('fuse','Fuse','#3b3f58','none','#fff',['#ff4040','star','grin','#0d0a18'],[['fuse','#d8c08a','#ffb52a']],100,9.07,.95,['boomer'],'BIG BADA BOOM','Three, two, one, KABOOM!',{white:1}),
 b('slagg','Slagg','#5c3340','cracks','#ff7a2a',['#ffb52a','glow','zig'],[['drips','#ff7a2a','#ffb52a']],118,7.11,.88,['lava'],'LAVA PARTY','Splashes lava all over the floor'),
 b('volkor','Volkor','#c92a3a','cracks','#ffb52a',['#ffe23f','glow','zig'],[['bighorns','#3b2430'],['mohawk','#ffb52a']],122,5.66,.96,['rage'],'ERUPTION','Fires a blast of fireballs, twice',{boss:1}),
 b('flurry','Flurry','#e4f7ff','spots','#bfe9ff',['#4ac0ff','cute','smile'],[['beanie','#4a7dff','#ffffff']],98,5.77,1.04,['chill'],'BIG FREEZE','Freezes them solid'),
 b('skatte','Skatte','#2f3f6a','low','#ffffff',['#ffb52a','dot','none'],[['beak','#ffb52a','#24305a'],['swoop','#5ac8ff']],90,7.81,1.24,['slick'],'ICE COMBO','6 super fast dashes in a row',{white:1}),
 b('shard','Shard','#9ad8ff','facets','#cdf0ff',['#7a5cff','angry','flat'],[['crystals','#7ab8ff','#d8c8ff']],104,6.03,.98,['reflect'],'CRYSTAL VOLLEY','Shoots 6 homing crystals'),
 b('brrr','Queen Brrr','#b8e4ff','swirl','#ffffff',['#7a5cff','lash','smile'],[['crown','#ffd23f','#ff5fa8'],['crystals','#e8f8ff','#a8dcff']],116,5.98,1,['armor','chill'],'ICE COURT','Icicles fall and everything slows down',{boss:1}),
 b('volt','Volt','#ffe23f','none','#fff',['#3a8bff','hero','grin'],[['bolts','#fff7b0']],90,8.54,1.18,['zap'],'THUNDER RUSH','6 lightning strikes'),
 b('maggo','Maggo','#c04aff','band','#8a2ad0',['#ff4a6a','cool','fang'],[['magnet','#ff4a5a','#e8ecf5']],108,6.93,.94,['pull'],'SLINGSHOT','Yanks them in and launches them at a wall'),
 b('glitch','Glitch','#24c9a8','grid','#5dffe0',['#e8fff8','pixel','flat','#0c2a30'],[['cubes','#ff4ad0','#5dffe0']],98,7.6,1.06,['blink'],'COPYCAT','Steals THEIR super and uses it'),
 b('quake','DJ Quake','#4a2a8a','stripes','#6a3ac0',['#ff4ad0','star','open'],[['phones','#5dffb0','#ff4ad0']],118,7.11,1,['beat'],'BASS DROP','The whole floor becomes a speaker',{boss:1,white:1}),
 b('orbi','Orbi','#ff9a5c','stripes','#ffc48a',['#5a3aff','cute','smile'],[['ring','#ffe0a0','#c98aff']],106,7.01,1,['moon'],'MOON PARTY','5 moons spin around and smack them'),
 b('wisp','Wisp','#d8ccff','none','#fff',['#7a5cff','cute','o'],[['ghost','#c4b2ff']],90,4.81,1.12,['phase'],'BOO!','Turns into a ghost. Can\'t be hit, hits double'),
 b('tikk','Tikk','#fff3d8','dial','#6a4a2a',['#d08a2a','cool','flat'],[['clock','#c98a3a','#f0c060']],98,5.06,1.02,['revive'],'TIME STOP','Stops time for everyone else'),
 b('nulla','Nulla','#1a1030','stars','#b98cff',['#ff5ae0','glow','fang','#060312'],[['disk','#ff7ae0','#7a5cff']],118,5.56,1.02,['drain'],'BLACK HOLE','Opens a black hole that sucks them in',{boss:1,white:1}),
 b('lumo','Lumo','#ffffff','stripes','#ff4a5a',['#ffb52a','star','grin'],[['lamp','#2b3358','#ffe23f']],108,6.5,1.02,['laser'],'MEGA BEAM','Charges up, then blasts a giant laser that follows them',{ladder:5}),
 b('flipp','Flipp','#fffaf0','lined','#9cc8f2',['#2a6adf','cool','grin','#1f2547'],[['pages','#ffffff','#ff6a8a']],98,5.4,1.16,['flip'],'PAGE TURNER','Draws its path, zooms through it, and traps them flat on a page',{prize:19}),
 b('grumble','Grumble','#767d92','cracks','#5dffb0',['#5dffb0','glow','none','#141826'],[['crown','#ffd23f','#ff3a5a'],['jaw','#565c70','#fff3d8']],132,4.9,.86,['tough'],'CHOMP','Swallows them whole, then spits them into a wall',{raid:1,white:1}),
 b('blazer','Blazer','#ff3a2a','swirl','#ffe23f',['#ffe23f','hero','grin'],[['flame','#ff7a1a','#fff0a0'],['band','#1b1030']],108,4.17,1.1,['comeback','burn'],'INFERNO SEND','Two flaming rocket hits in a row',{mix:['rokko','cinder']}),
 b('kabo','Kaboingo','#ff8ad0','spots','#ffe23f',['#ff3a8a','star','open'],[['fuse','#8be84a','#ffe23f'],['antenna','#8a2a6a','#8be84a']],104,7.8,1.22,['bouncy','boomer'],'CHAIN REACTION','Every single bounce EXPLODES',{mix:['boingo','fuse']}),
 b('geo','Geodon','#6a6478','facets','#b06aff',['#d08aff','angry','zig'],[['crystals','#b06aff','#ff8ae8'],['horns','#d8d0ea']],126,3.93,.92,['tough','reflect'],'DIAMOND DROP','Slams down and crystals fly out',{mix:['pebb','shard']}),
 b('shade','Shade','#3a2a5c','mask','#1b1030',['#5dffe0','glow','mask'],[['band','#5dffe0'],['ghost','#4a3a7a']],98,4.6,1.18,['dodge','phase'],'GHOST ARMY','5 ghost copies attack',{mix:['kata','wisp'],white:1}),
 b('snow','Thundersnow','#8aa8d8','swirl','#dff0ff',['#ffe23f','hero','fang'],[['bolts','#ffe23f'],['beanie','#3a5ab0','#dff0ff']],104,6.98,1.14,['chill','zap'],'STORM OF ALL STORMS','Lightning AND ice at once',{mix:['volt','flurry']}),
 b('cosmo','Cosmo','#2a1a6a','stars','#ffffff',['#ffd23f','star','grin'],[['ring','#5dffe0','#ff7ae0'],['halo','#ffe23f'],['wings','#fff']],122,5.83,1.1,['moon','drain'],'BIG BANG','Makes a whole universe. On top of them.',{mix:['orbi','nulla'],white:1})];
export const BY={};BALLS.forEach(d=>BY[d.id]=d);
export const FUSE=BALLS.filter(d=>d.mix);
export const TR={comeback:['Comeback','Hits 60% harder when low on health'],bouncy:['Extra Bouncy','Wall bounces power up your hits twice as much'],tough:['Tough','Takes 22% less damage'],dodge:['Shadow Step','Dodges a hit every 6 seconds'],bloom:['Bloom','Heals a little on every wall bounce'],grow:['Growing','Gets bigger and stronger over time'],gong:['Bonk Bell','Every 3rd hit makes them dizzy'],burn:['Hot','Hits set them on fire'],boomer:['Short Fuse','Explodes every 8 bounces'],lava:['Drippy','Leaves lava when it bounces'],rage:['Rage','Gets stronger the more it is hurt'],chill:['Chilly','Hits slow them down'],slick:['Slick','Dashes refill way faster'],reflect:['Mirror','Bounces back 25% of damage'],armor:['Ice Armor','Blocks a hit every 7 seconds'],zap:['Static','Zaps them when they get close'],pull:['Magnetic','Pulls them closer'],blink:['Lag','Teleports when it dashes'],beat:['On Beat','Sends out a pulse to the beat'],moon:['Moon Buddy','A moon spins around and hits them'],phase:['Spooky','Turns see-through for a moment'],revive:['Second Chance','Comes back once with 30% health'],flip:['Frame Rate','Dash again fast and it gets quicker every time'],laser:['Lights On','Fires a mini laser every 5 wall bounces'],drain:['Hungry','Drains health when close']};

/* ---- build the 3D ball ---- */
const cache={};
export function geoOf(d){if(cache[d.id])return cache[d.id];
 const tex=ctex(512,256,(g,w,h)=>{g.fillStyle=d.c;g.fillRect(0,0,w,h);PAT[d.pat](g,d.pc)});
 const parts=d.ac.flatMap(([k,...c])=>ACC[k](...c)),ag=merge(parts);ag.keep=1;const ol=outline(ag,.05).geometry;ol.keep=1;
 const big=['phase'].includes(d.tr[0]);
 return cache[d.id]={body:toon({map:tex}),face:new T.MeshBasicMaterial({map:face(...d.f),transparent:true,polygonOffset:true,polygonOffsetFactor:-2}),ag,ol,big}}
const SG=sph(1,30,22);SG.keep=1;const OG=sph(1.055,24,16);OG.keep=1;const FG=new T.SphereGeometry(1.008,24,18,Math.PI/2-.98,1.96,.72,1.56);FG.keep=1;
export function makeBall(d){const g=geoOf(d),root=new T.Group(),b=new T.Group();b.rotation.order='YXZ';root.add(b);
 const m=mesh(SG,g.body),a=mesh(g.ag),f=new T.Mesh(FG,g.face),o=new T.Mesh(OG,C.outMat),o2=new T.Mesh(g.ol,C.outMat);b.add(o,m,a,o2,f);
 return{root,b,m,a,f,o,o2,mats:[g.body,vcMat],flash(on){m.material=on?C.flashMat:g.body;a.material=on?C.flashMat:vcMat;f.visible=!on}}}

/* ---- portraits for menus ---- */
export const PIC={};
export function portraits(){const S=256,rt=new T.WebGLRenderTarget(S,S,{samples:4}),sc=new T.Scene(),cm=new T.PerspectiveCamera(30,1,.1,50);sc.add(new T.HemisphereLight(0xffffff,0x9a88cc,1.7));const l=new T.DirectionalLight(0xffffff,2.2);l.position.set(3,5,6);sc.add(l);
 const buf=new Uint8Array(S*S*4),lut=new Uint8Array(256);for(let i=0;i<256;i++){const v=i/255;lut[i]=255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)}
 const cc=new T.Color(),ca=C.renderer.getClearAlpha();C.renderer.getClearColor(cc);C.renderer.setClearColor(0,0);
 for(const d of BALLS){const o=makeBall(d);o.root.position.y=-.2;o.b.rotation.set(-.08,-.3,0);sc.add(o.root);const w=d.ac.some(a=>['ring','disk'].includes(a[0]));cm.position.set(0,.5,w?7.6:6.1);cm.lookAt(0,.12,0);C.renderer.setRenderTarget(rt);C.renderer.clear();C.renderer.render(sc,cm);C.renderer.readRenderTargetPixels(rt,0,0,S,S,buf);
  const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),im=g.createImageData(S,S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const s=((S-1-y)*S+x)*4,t=(y*S+x)*4,al=buf[s+3];for(let k=0;k<3;k++)im.data[t+k]=lut[al?Math.min(255,buf[s+k]*255/al|0):0];im.data[t+3]=al}g.putImageData(im,0,0);PIC[d.id]=c.toDataURL();o.root.removeFromParent()}
 C.renderer.setRenderTarget(null);C.renderer.setClearColor(cc,ca);rt.dispose()}
