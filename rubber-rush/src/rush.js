import * as C from './core.js';import {ARENAS} from './arenas.js';
const {T,V,clamp,lerp,rnd,pick,damp,$,inp,game,fx,sfx,cam,scene,arms,Arm,burst,ring,word,toast,took,shake}=C;
const P={pos:V(0,0,8),vel:V(),yaw:0,pitch:0,eye:1.65,ground:true,hp:5,inv:0,bob:0,puff:100,puffOn:false,puffT:0,sup:0,supT:0,combo:0,comboT:0,score:0,best:0,ko:0};
const base=()=>({len:26,dmg:1,snap:1,chargeT:.75,hp:5,dbl:0,fire:0,ric:0,puffCost:42,spike:0,boom:0,supLen:5,fist:1,vamp:0,thr:1});let S=base();
let wave=0,arena,aGroup,aTick,goons=[],shots=[],boss=null,queue=[],spawnT=0,maxAlive=6,phase='idle',phT=0,held=null,heldT=0,taken={},time=0,endless=false,fires=[];
const best=C.store.get('rubberrush_best',{score:0,wave:0});
const UP=[['len','🦒','Long Arms','Punches reach a lot farther',()=>S.len+=9,3,'#7df9ff'],['fist','🥊','Big Fists','Bigger fists that hit more goons',()=>{S.fist+=.35},3,'#ffd23f'],['dmg','💥','Hard Knuckles','Every punch does +1 damage',()=>S.dmg++,3,'#ff8a2b'],['snap','⚡','Quick Snap','Arms fly out and snap back faster',()=>S.snap+=.35,3,'#fff04f'],['chg','🌀','Tight Winding','Giant punches charge way faster',()=>S.chargeT*=.65,2,'#b78bff'],['dbl','👊','Double Trouble','Each tap throws both fists',()=>S.dbl=1,1,'#ff5fa8'],['fire','🔥','Hot Hands','Punches set goons on fire',()=>S.fire++,2,'#ff6a3c'],['ric','🎱','Bank Shot','Fists bounce to another goon',()=>S.ric++,2,'#7dff9a'],['hp','❤️','Extra Bouncy','+1 max heart and a full heal',()=>{S.hp++;P.hp=S.hp},3,'#ff6b7d'],['spike','🎈','Super Balloon','Balloon lasts longer and launches harder',()=>{S.puffCost*=.6;S.spike++},2,'#ff8fd6'],['boom','💣','Shockwave Fist','Full giant punches explode',()=>S.boom=1,1,'#ff9a3f'],['sup','🌟','Overstretch','Super lasts 2 seconds longer',()=>S.supLen+=2,2,'#ffe27a'],['thr','🤾','Goon Bowling','Thrown goons do double damage',()=>S.thr*=2,2,'#58c7ff']];
const SUP=[...Array(10)].map((_,i)=>{const a=new Arm(i%2?1:-1);a.tube.visible=a.fist.visible=false;return a});
const holdRing=(()=>{const m=new T.Mesh(new T.RingGeometry(.94,1,48),new T.MeshBasicMaterial({color:0xff3b3b,transparent:true,opacity:.8,side:T.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.visible=false;scene.add(m);return m})();
const wave3=(()=>{const m=new T.Mesh(C.tor(1,.12,6,48),new T.MeshBasicMaterial({color:0xffd23f}));m.rotation.x=-Math.PI/2;m.visible=false;scene.add(m);return m})();
const beam=new T.Mesh(C.box(.35,.35,40),new T.MeshBasicMaterial({color:0xff3b5c}));beam.geometry.translate(0,0,20);beam.visible=false;scene.add(beam);
const bArm=new T.Group(),bTube=new T.Mesh(C.cyl(.28,.28,1,10),C.toon({color:0x39ff9c})),bFist=C.mesh(C.merge([[C.box(1.5,1.4,1.4,.4),'#1d1b2e'],[C.box(1.2,.3,.4,.1),'#39ff9c',[0,.2,.6]]]));bTube.geometry.rotateX(Math.PI/2);bArm.add(bTube,bFist);bArm.visible=false;scene.add(bArm);
const SG={bottle:C.merge([[C.cyl(.16,.16,.5),'#4fd07a'],[C.cyl(.06,.09,.3),'#4fd07a',[0,.36,0]],[C.cyl(.165,.165,.2),'#fff']]),ball:C.merge([[C.sph(.6),'#23232f'],[C.sph(.14),'#8890a8',[-.25,.35,.35]]]),rocket:C.merge([[C.cyl(.26,.26,1.1),'#fff',[0,0,0],[1.57,0,0]],[C.cone(.26,.5),'#ff4f5e',[0,0,.8],[1.57,0,0]],[C.box(.9,.08,.4),'#ff4f5e',[0,0,-.45]],[C.box(.08,.9,.4),'#ff4f5e',[0,0,-.45]]])};
const _v=V(),_w=V(),_l=V(),ce=V();
const center=(g,o=ce)=>o.copy(g.pos).setY(g.pos.y+.95*g.o.scale);
const lookDir=(o=_l)=>o.set(0,0,-1).applyQuaternion(cam.quaternion);

/* ----- world ----- */
function setArena(k){if(aGroup)C.dispose(aGroup);arena=ARENAS[k]();aGroup=new T.Group();scene.add(aGroup);aTick=arena.build(aGroup);C.audio.mood=arena.mood;P.pos.set(0,0,arena.R*.35);P.vel.set(0,0,0);P.yaw=0;P.pitch=0;C.placeSun(V())}
const arenaFor=w=>{const c=(w-1)%15;return c<4?'beach':c===4?'ship':c<9?'neon':c===9?'factory':c<14?'canyon':'moon'};
const HPS={runner:1,dasher:1,heavy:6,shield:3,bomber:1,thrower:2},SPD={runner:5.6,dasher:9.4,heavy:3.7,shield:4.6,bomber:7,thrower:4.4};
function spawn(type,at){const sc=type==='heavy'?1.55:rnd(.94,1.1),o=C.makeGoon(type,sc);scene.add(o.root);const lv=Math.floor((wave-1)/5);
 const g={type,o,pos:V(),vel:V(),hp:HPS[type]+(type==='heavy'?lv*3:lv>0&&type!=='bomber'?Math.floor(lv*.7):0),st:'spawn',t:0,face:0,spin:V(),burn:0,cd:rnd(1,2.5),spd:SPD[type]*rnd(.92,1.1)*(1+Math.min(wave,25)*.014),hit:new Set()};
 if(at){g.pos.copy(at);g.st='run'}else{const a=rnd(6.28);g.pos.copy(arena.edge(a));const inx=_v.set(-g.pos.x,0,-g.pos.z).normalize();const vy=arena.grav<12?8:14;g.vel.copy(inx).multiplyScalar(arena.grav<12?4:7).setY(vy);if(arena.splash)burst(g.pos.clone().setY(-1),arena.splash,14,7)}
 goons.push(g);return g}
const BOSS={ship:['captain','CAPTAIN BARNACLE',150,['balls','charge','slam'],'Punch his cannonballs back at him!'],factory:['robot','CRUSHER 3000',280,['laser','rockets','slam','charge'],'Jump the laser! Punch the rockets!'],moon:['rival','SNAPJAW',480,['arm','slam','charge','clones'],'He stretches too! Balloon up to stop his punches']};
function spawnBoss(k){const[b,name,hp,atk,tip]=BOSS[k],o=C.makeGoon(b,3);scene.add(o.root);boss={type:b,boss:true,name,o,pos:V(0,22,-arena.R*.4),vel:V(),hp:hp*(1+Math.floor((wave-1)/15)*.9),st:'drop',t:0,face:0,atk,ai:0,n:0,spd:4.2,hit:new Set(),burn:0,spin:V(),data:{},adds:6};boss.max=boss.hp;goons.push(boss);$('#boss').style.display='block';$('#bn').textContent=name;hud();toast(name+'<small>'+tip+'</small>',2400)}
function startWave(w){wave=w;const k=arenaFor(w);if(!arena||arena.key!==k||w===1){setArena(k);arena.key=k}clearFoes();phase='intro';phT=1.4;queue=[];P.puff=100;
 if(w%5===0){maxAlive=4;toast('⚠️ BOSS ⚠️<small>'+arena.name+'</small>',1500)}
 else{const n=6+Math.floor(w*2.3),pool=['runner','runner','runner'];if(w>1)pool.push('dasher');if(w>2)pool.push('heavy');if(w>3)pool.push('bomber','thrower');if(w>5)pool.push('shield','dasher');if(w>7)pool.push('bomber','heavy');if(w>11)pool.push('shield','thrower','heavy');for(let i=0;i<Math.min(n,46);i++)queue.push(pick(pool));if(w===2)queue[1]='dasher';if(w===3)queue[2]='heavy';if(w===4)queue[2]='bomber';if(w===6)queue[1]='shield';maxAlive=Math.min(5+w*.9,17);
  const tip={1:'Tap to punch. Hold to wind up a GIANT punch',2:'Grab a goon ('+(C.isTouch?'hold GRAB':'right click or E')+'), swing him, let go to throw',3:'Hold '+(C.isTouch?'BALLOON':'Q')+' to puff up like a balloon and bounce everyone off',4:'Bomb-heads explode. Grab one and throw it back!',6:'Shields block taps. Giant-punch them or grab the shield away'}[w];toast('WAVE '+w+'<small>'+(tip||arena.name)+'</small>',tip?3600:1800)}hud()}
function clearFoes(){goons.forEach(g=>C.dispose(g.o.root));goons=[];shots.forEach(s=>C.dispose(s.m));shots=[];boss=null;held=null;wave3.visible=beam.visible=bArm.visible=holdRing.visible=false;$('#boss').style.display='none'}
function removeGoon(g){C.dispose(g.o.root);goons.splice(goons.indexOf(g),1);if(held===g)held=null}

/* ----- hits ----- */
function addCombo(n=1){P.combo+=n;P.comboT=2.8;P.best=Math.max(P.best,P.combo);if(P.supT<=0){const was=P.sup;P.sup=Math.min(100,P.sup+3.4*n);if(was<100&&P.sup>=100){sfx.superr();toast('🌟 SUPER READY! 🌟<small>'+(C.isTouch?'Tap SUPER':'Press F')+'</small>')}}
 const e=$('#combo');if(P.combo>1){e.innerHTML=P.combo+'<small>HIT COMBO</small>';e.style.opacity=1;e.style.fontSize='';e.animate([{transform:'rotate(-6deg) scale(1.35)'},{transform:'rotate(-6deg) scale(1)'}],140)}}
function hitGoon(g,dmg,dir,pow=0,src='punch'){if(g.st==='dead'||g.hp<=0&&g.st==='fly')return false;const c=center(g).clone();
 if(g.o.sh&&src==='punch'&&pow<.45&&g.st!=='fly'){sfx.clang();word('CLANG!',c,.8);burst(c,'#fff',6,6);g.pos.addScaledVector(dir,.7);addCombo(0);return true}
 if(g.o.sh&&(pow>=.45||src!=='punch')){g.o.sh.visible=false;g.o.sh=null;burst(c,'#c9d4e6',14,10)}
 if(g.boss&&(g.st==='drop'))return false;if(g.boss&&g.st==='dizzy')dmg*=2;if(g.boss&&P.supT>0)dmg*=.35;
 g.hp-=dmg;g.o.flash=.09;addCombo();P.score+=Math.round(10*dmg*(1+P.combo*.05));
 const big=pow>.4||dmg>=4,dead=g.hp<=0;sfx[big?'mega':'hit'](1+pow);burst(c,['#ffd23f','#fff','#ff5fa8'],big?22:9,big?14:8);ring(c,big?0xffd23f:0xffffff,big?5:2.4,.28);shake(big?.75:.28);fx.stop=Math.max(fx.stop,big?.085:P.supT>0?0:.035);fx.kick=big?-6:-1.5;
 if(S.fire&&src==='punch'){g.burn=2.2}
 if(big||dead||Math.random()<.4)word(dead&&Math.random()<.4?'K.O.!':big?pick(['WHAM!','SMASH!']):pick(['POW!','BAM!','BONK!']),c,big?1.5:1);
 if(g.boss){hud();if(dead)bossDown(g,dir);else if(big&&g.st==='walk')g.pos.addScaledVector(dir,.8);return true}
 const kb=(8+pow*22+(dead?7:0))*(g.type==='heavy'&&!dead?.35:1);
 if(g.type==='heavy'&&!dead&&pow<.4){g.pos.addScaledVector(dir,.25);if(g.st==='wind'){g.st='run';g.cd=.6}return true}
 g.vel.set(dir.x*kb,5+pow*8+(dead?4:0),dir.z*kb);g.st='fly';g.t=0;g.hit.clear();g.pw=pow;g.spin.set(rnd(-9,9),rnd(-9,9),rnd(-9,9));if(dead){P.ko++;P.score+=50}
 if(g.type==='bomber'&&dead)g.fuse=.75;hud();return true}
function boom(p,r,dmg,hurtP=true){sfx.boom();shake(1);burst(p,['#ff6a00','#ffd23f','#fff','#5a4a5a'],38,17,{size:1.7});ring(p,0xff8a2b,r*1.3,.4);ring(p,0xffffff,r,.3,true);word('KABOOM!',p,1.6);
 for(const g of[...goons])if(g.st!=='dead'&&center(g).distanceTo(p)<r+(g.boss?1.5:0)&&g!==held){_v.copy(g.pos).sub(p).setY(0).normalize();hitGoon(g,dmg,_v.clone(),.6,'boom')}
 if(hurtP&&P.pos.distanceTo(p)<r*.62)hurt(1,p)}
function hurt(n,from){if(P.inv>0||phase==='done'||game.state!=='play')return false;if(P.puffOn){bounceFx();return false}P.hp-=n;P.inv=1.1;P.combo=0;$('#combo').style.opacity=0;sfx.hurt();shake(.9);C.hurtFlash();if(from){_v.copy(P.pos).sub(from).setY(0).normalize();P.vel.addScaledVector(_v,9)}hud();if(P.hp<=0)gameOver();return true}
function bounceFx(){sfx.boing();word('BOING!',cam.position.clone().addScaledVector(lookDir(),4),1);shake(.4)}
function bossDown(g,dir){g.st='fly';g.vel.set(dir.x*14,20,dir.z*14);g.spin.set(5,3,6);g.t=0;phase='bossdown';phT=3.4;P.ko++;P.score+=2000;fx.slow=.25;fx.slowT=1.1;sfx.mega();sfx.win();word('SMASH!',center(g).clone(),3);burst(center(g),['#ffd23f','#ff5fa8','#7df9ff','#fff'],80,22,{size:2});shake(1.2);$('#boss').style.display='none';shots.forEach(s=>s.dead=true);beam.visible=bArm.visible=wave3.visible=holdRing.visible=false;for(const q of[...goons])if(q!==g&&q.st!=='dead'){q.hp=1;hitGoon(q,9,V(rnd(-1,1),0,rnd(-1,1)).normalize(),.5,'boom')}toast('K.O.!<small>'+g.name+' is down</small>',2600)}

/* ----- aiming ----- */
const ray=new T.Raycaster();
function aim(range,cone=.12,skip){const d=lookDir(),e=cam.position;let b=null,bs=1e9;for(const g of goons){if(g===held||g===skip||g.st==='dead'||(g.st==='fly'&&g.hp<=0))continue;center(g,_v).sub(e);const l=_v.length();if(l>range+1.5)continue;const a=Math.acos(clamp(_v.dot(d)/l,-1,1)),lim=(C.isTouch?cone*1.9:cone)+.75*g.o.scale/l;if(a<lim){const s=a*l*.6+l*.12;if(s<bs){bs=s;b=g}}}
 for(const s of shots){if(s.refl||s.dead)continue;_v.copy(s.pos).sub(e);const l=_v.length();if(l>range)continue;const a=Math.acos(clamp(_v.dot(d)/l,-1,1));if(a<cone*1.3+.9/l){const q=a*l*.6+l*.06-1;if(q<bs){bs=q;b=s}}}return b}
function aimPoint(range,tgt,spd){const o=V();if(tgt){if(tgt.shot)o.copy(tgt.pos);else center(tgt,o);const t=o.distanceTo(cam.position)/spd;o.addScaledVector(tgt.vel||V(),t*.8);return o}lookDir(o).multiplyScalar(range).add(cam.position);if(o.y<.15&&arena.inside(o.x,o.z)){const k=(cam.position.y-.15)/(cam.position.y-o.y);o.sub(cam.position).multiplyScalar(k).add(cam.position)}return o}
let side=0,chg=0,tgtNow=null;
function freeArm(){const a=arms[side%2],b=arms[(side+1)%2];const r=!a.busy&&a!==heldArm?a:!b.busy&&b!==heldArm?b:null;if(r)side=arms.indexOf(r)+1;return r}
let heldArm=null,grabArm=null;
function punch(pow){const a=freeArm();if(!a)return false;const spd=(105+pow*30)*S.snap;fireArm(a,pow,spd,aim(S.len));if(S.dbl&&pow<.3){const b=freeArm();if(b)setTimeout(()=>{if(!b.busy&&game.state==='play')fireArm(b,0,spd,aim(S.len,.3,tgtNow)||aim(S.len))},C.TEST?0:60)}return true}
function fireArm(a,pow,spd,t){a.pos.copy(a.rest(_v));a.fire(aimPoint(S.len*(1+pow*.25),t,spd),spd,pow*(.7+S.fist*.3));a.home=t;a.rawPow=pow;a.ric=S.ric;a.arrived=false;a.fat=.8+S.fist*.2;sfx.stretch();if(pow>.5){sfx.mega();fx.kick=9;shake(.4)}}
function armHits(a){const pw=a.rawPow||0,r=.32+a.scale*.62;const seg=_w.copy(a.pos).sub(a.prev),L=seg.length()||1e-4;seg.divideScalar(L);let stop=false;
 const near=c=>{const k=clamp(_v.copy(c).sub(a.prev).dot(seg),0,L);return _v.copy(a.prev).addScaledVector(seg,k).distanceTo(c)};
 for(const s of shots){if(s.refl||s.dead||a.hits.has(s))continue;if(near(s.pos)<r+.8){a.hits.add(s);reflect(s);if(pw<.4)stop=true}}
 const hits=[];for(const g of goons){if(g===held||a.hits.has(g)||g.st==='dead'||(g.st==='fly'&&g.hp<=0))continue;const c=center(g),d=near(c),cr=(g.boss?.75:.5)*g.o.scale;let ok=d<r+cr;if(!ok&&g.o.scale>1.3){c.y+=.75*g.o.scale;ok=near(c)<r+.4*g.o.scale;if(!ok){c.y-=1.2*g.o.scale;ok=near(c)<r+.3*g.o.scale}}if(ok)hits.push([_v.copy(center(g)).sub(a.prev).lengthSq(),g])}
 hits.sort((x,y)=>x[0]-y[0]);const dir=seg.clone().setY(0).normalize();
 for(const[,g]of hits){a.hits.add(g);const dm=S.dmg+Math.round(pw*(4+S.dmg*1.5));hitGoon(g,dm,dir.clone().addScaledVector(_v.copy(g.pos).sub(P.pos).setY(0).normalize(),pw>.3?.7:.2).normalize(),pw);if(pw<.35||g.boss){stop=true;if(a.ric>0&&!g.boss){let n=null,b=11;for(const q of goons)if(!a.hits.has(q)&&q.st!=='dead'&&q.hp>0&&q!==held){const d=q.pos.distanceTo(g.pos);if(d<b){b=d;n=q}}if(n){a.ric--;a.target.copy(center(n));a.home=n;stop=false;word('BOING!',center(g).clone(),.8);sfx.boing()}}break}}
 return stop}
function reflect(s){s.refl=true;s.life=4;const t=boss&&boss.st!=='drop'?boss:goons.filter(g=>g.st!=='dead'&&g!==held).sort((a,b)=>a.pos.distanceTo(s.pos)-b.pos.distanceTo(s.pos)).find(g=>g.type==='thrower')||aim(60,.4);const d=t&&!t.shot?center(t).clone().sub(s.pos).normalize():lookDir().clone();s.vel.copy(d).multiplyScalar(36);s.grav=0;s.tg=t;sfx.clang();word('BONK!',s.pos,1);burst(s.pos,'#fff',10,9);shake(.3);addCombo()}
function shoot(kind,from,vel,o={}){const m=C.mesh(SG[kind]);m.geometry.keep=true;if(o.s)m.scale.setScalar(o.s);scene.add(m);shots.push({shot:true,kind,m,pos:from.clone(),vel:vel.clone(),grav:o.grav??12,life:o.life??6,home:o.home||0,r:o.r||.7})}
function lob(from,to,t,g){return V((to.x-from.x)/t,(to.y-from.y)/t+.5*g*t,(to.z-from.z)/t)}

/* ----- player ----- */
function updPlayer(dt){C.look(P);const f=_v.set(-Math.sin(P.yaw),0,-Math.cos(P.yaw)),r=_w.set(Math.cos(P.yaw),0,-Math.sin(P.yaw));const l=Math.max(1,Math.hypot(inp.x,inp.z)),sp=P.puffOn?4:8.4;const wx=(f.x*inp.z+r.x*inp.x)/l*sp,wz=(f.z*inp.z+r.z*inp.x)/l*sp;const k=P.ground?12:4;P.vel.x=damp(P.vel.x,wx,k,dt);P.vel.z=damp(P.vel.z,wz,k,dt);
 if(took('jump')&&P.ground){P.vel.y=arena.grav<12?7:9.2;P.ground=false;sfx.jump()}P.vel.y-=arena.grav*dt*(P.vel.y<0?1.15:1);P.pos.addScaledVector(P.vel,dt);if(P.pos.y<=0){if(!P.ground&&P.vel.y<-6)sfx.land();P.pos.y=0;P.vel.y=0;P.ground=true}if(boss&&boss.pos.y<3&&!['drop','fly','dead'].includes(boss.st)){_l.copy(P.pos).sub(boss.pos).setY(0);const l=_l.length()||.01;if(l<2.9){if(l<.1)_l.set(0,0,1);P.pos.addScaledVector(_l,(2.9-l)/l)}}arena.clampP(P.pos,.7);
 const hs=Math.hypot(P.vel.x,P.vel.z);if(P.ground)P.bob+=dt*hs*1.35;P.inv=Math.max(0,P.inv-dt);
 // balloon
 const w=inp.block&&P.puff>(P.puffOn?0:12);if(w&&!P.puffOn){P.puffT=0;sfx.tone;C.tone(200,460,.18,.25,'triangle')}P.puffOn=w;if(w){P.puff-=S.puffCost*dt;P.puffT+=dt}else P.puff=Math.min(100,P.puff+20*dt);
 $('#puffv').style.opacity=w?1:0;arms.forEach(a=>a.puff=damp(a.puff,w?1:0,14,dt));
 if(P.comboT>0){P.comboT-=dt;if(P.comboT<=0){P.combo=0;$('#combo').style.opacity=0}}
 C.setCam(P,dt,-inp.x*.012+(arena.roll?Math.sin(time*.7)*.035:0));cam.position.y+=Math.abs(Math.sin(P.bob))*.05;cam.updateMatrixWorld()}
function updArms(dt){tgtNow=aim(S.len);$('#cross').className=tgtNow?'hot':'';const ce2=$('#chg');
 if(took('sup')&&P.sup>=100&&P.supT<=0){P.supT=S.supLen;sfx.superr();toast('🌟 RUBBER BARRAGE! 🌟',1300);dropHeld(false);chg=0}
 if(P.supT>0){P.supT-=dt;P.sup=Math.max(0,P.supT/S.supLen*100);barT-=dt;fx.fov=88;while(barT<=0){barT+=.036;const a=SUP.find(q=>q.state==='idle');if(!a)break;const c=goons.filter(g=>g.st!=='dead'&&!(g.st==='fly'&&g.hp<=0)&&center(g).sub(cam.position).normalize().dot(lookDir())>.72&&g.pos.distanceTo(P.pos)<S.len+6);let p;if(c.length){p=center(pick(c),V());p.x+=rnd(-.6,.6);p.y+=rnd(-.5,.6)}else{p=lookDir(V()).multiplyScalar(rnd(12,20));p.x+=rnd(-4,4);p.y+=rnd(-2,3);p.z+=rnd(-4,4);p.add(cam.position)}a.tube.visible=a.fist.visible=true;a.fire(p,150,.12);a.rawPow=.1;a.ric=0;a.home=null;a.arrived=false;a.pos.copy(a.rest(_v));if(Math.random()<.5)sfx.stretch()}if(P.supT<=0){P.sup=0;fx.fov=78;took('punch')}}
 for(const a of SUP)if(a.state!=='idle'){a.update(dt,0);if(a.state==='out'&&(armHits(a)||a.arrived)){a.arrived=false;a.back(.4)}if(a.state==='idle')a.tube.visible=a.fist.visible=false}
 // tap / hold
 const pr=took('punch');if(P.supT<=0&&!P.puffOn){if(held&&pr){dropHeld(true)}else{if(pr){chg=0;chA=true}if(inp.punch&&chA){const was=chg;chg+=dt/S.chargeT;if(was<.24&&chg>=.24)sfx.charge();if(was<1&&chg>=1){sfx.ready();ring(arms[side%2].pos,0xff5fa8,.8,.2)}}else if(chA){const pw=chg<.28?0:clamp(chg,0,1);if(punch(pw)||!pw){}else{chA=true;return armStep(dt)}chA=false;chg=0}}}else if(P.puffOn){chA=false;chg=0}
 armStep(dt);const c=clamp((chg-.2)/.8,0,1);ce2.style.opacity=c>0?1:0;ce2.style.setProperty('--p',c*100);ce2.className=chg>=1?'full':'';fx.fov=P.supT>0?88:78-c*7;
 // grab
 if(took('grab')&&!held&&!grabArm&&!P.puffOn&&P.supT<=0){const a=freeArm();if(a){const t=aim(S.len,.17);fireArm(a,0,125*S.snap,t&&!t.shot?t:null);a.open(true);a.grab=true;grabArm=a}}
 if(held){heldT+=dt;if(!inp.grab||heldT>5)dropHeld(true)}}
let barT=0,chA=false;
function armStep(dt){const next=arms[side%2].busy?arms[(side+1)%2]:arms[side%2];for(const a of arms){a.wind=damp(a.wind,a===next&&chA&&!a.busy?clamp((chg-.15)/.85,0,1)*S.fist:0,18,dt);
  if(a===heldArm){if(held){a.pos.copy(center(held));a.prev.copy(a.pos);a.draw(dt)}continue}
  if(a.state==='out'&&a.home&&a.home.st!=='dead'&&!a.home.dead){if(a.home.shot)a.target.lerp(a.home.pos,.5);else if(!(a.rawPow>.3))a.target.lerp(center(a.home),.45)}
  a.update(dt,P.bob);if(a.state==='out'){if(a.grab){if(tryGrab(a)||a.arrived){a.arrived=false;if(!held){a.back(.6);grabArm=null}a.grab=false}}
   else if(armHits(a)||a.arrived){a.arrived=false;if(a.rawPow>=.99&&S.boom)boom(a.pos.clone(),4.5,3,false);a.back(.5+a.rawPow);sfx.snap()}}}}
function tryGrab(a){let b=null,bd=1.7;for(const g of goons){if(g.st==='dead'||g.hp<=0)continue;const d=center(g).distanceTo(a.pos)-(g.o.scale-1)*.8;if(d<bd){bd=d;b=g}}if(!b)return false;grabArm=null;
 if(b.o.sh){b.o.sh.visible=false;b.o.sh=null;sfx.clang();word('SNAP!',center(b).clone());burst(center(b),'#c9d4e6',14,9);addCombo();b.st='dizzy';b.t=1;a.back(.8);return true}
 if(b.boss||b.type==='heavy'){const d=center(b).clone().sub(P.pos).setY(0),l=d.length();d.normalize();P.vel.copy(d).multiplyScalar(Math.min(26,l*3)).setY(5);P.ground=false;P.sling=b;P.slingT=.6;P.inv=Math.max(P.inv,.7);sfx.boing();word('STRETCH!',center(b).clone());a.back(1);return true}
 held=b;heldArm=a;heldT=0;b.st='held';b.vel.set(0,0,0);a.state='hold';a.open(true);b.o.b.rotation.set(0,0,0);sfx.snap();C.tone(300,700,.1,.2,'square');return true}
function dropHeld(thr){if(!held)return;const g=held,a=heldArm;held=null;heldArm=null;a.back(1);if(thr){const t=aim(40,.2,g),d=t&&!t.shot?center(t).clone().sub(center(g)).normalize():lookDir().clone();g.vel.copy(d).multiplyScalar(34).addScaledVector(g.sw||V(),.25);g.vel.y+=2;g.st='fly';g.t=0;g.thrown=true;g.pw=.5;g.hit.clear();g.spin.set(12,4,8);g.hp-=1;if(g.hp<=0){P.ko++;P.score+=50}if(g.type==='bomber')g.fuse=1.2;sfx.stretch();fx.kick=5;addCombo()}else{g.st='run'}}

/* ----- goons ----- */
function updGoons(dt,edt){let atk=0;for(const g of goons)if(g.st==='wind')atk++;let warn=null,wd=99;
 for(const g of[...goons]){if(!goons.includes(g))continue;const o=g.o;g.t+=edt;const dx=P.pos.x-g.pos.x,dz=P.pos.z-g.pos.z,d=Math.hypot(dx,dz)||.01;
  if(g.burn>0&&g.st!=='dead'){g.burn-=edt;g.bt=(g.bt||0)-edt;if(g.bt<=0){g.bt=.12;burst(center(g),['#ff6a00','#ffd23f'],2,3,{g:-6})}g.bd=(g.bd||0)+edt;if(g.bd>.7){g.bd=0;if(g.hp>S.fire||g.boss){g.hp-=S.fire*.6;hud();if(g.boss&&g.hp<=0)bossDown(g,V(0,0,-1))}else if(g.st!=='fly')hitGoon(g,S.fire,_v.set(-dx/d,0,-dz/d).clone(),0,'fire')}}
  if(g.boss&&g.st!=='fly'){updBoss(g,edt,dx,dz,d);o.root.position.copy(g.pos);continue}
  const want=Math.atan2(dx,dz);let pose='run',sp=1;
  if(g.st==='spawn'){g.vel.y-=arena.grav*edt;g.pos.addScaledVector(g.vel,edt);g.face=want;pose='fly';if(g.vel.y<0&&g.pos.y<=0){if(arena.inside(g.pos.x,g.pos.z)){g.pos.y=0;g.st='run'}else if(g.pos.y<-2)g.pos.copy(arena.edge(rnd(6.28))).multiplyScalar(.8).setY(0),g.st='run'}}
  else if(g.st==='run'){g.face+=Math.atan2(Math.sin(want-g.face),Math.cos(want-g.face))*Math.min(1,edt*8);let s=g.spd,mx=dx/d,mz=dz/d;const keep=g.type==='thrower'?11:0;if(keep&&d<keep+2){s=d<keep-3?-g.spd*.8:0;pose=s?'run':'idle'}
   if(g.type==='dasher'){const z=Math.sin(time*4+g.cd*9)*.9;mx+=-dz/d*z;mz+=dx/d*z}
   for(const q of goons)if(q!==g&&q.st==='run'){const ex=g.pos.x-q.pos.x,ez=g.pos.z-q.pos.z,e=ex*ex+ez*ez;if(e<2.2&&e>.0001){const k=.9/Math.sqrt(e);mx+=ex*k*.55;mz+=ez*k*.55}}
   const R=1.75*Math.max(1,o.scale*.85);if(d>R||s<0){g.pos.x+=mx*s*edt;g.pos.z+=mz*s*edt}sp=Math.max(.4,Math.abs(s)/3.4);arena.clampP(g.pos,.5);g.cd-=edt;
   if(g.type==='bomber'){if(d<2.3){g.st='wind';g.t=0}}
   else if(keep){if(g.cd<=0&&d<24){g.st='wind';g.t=0}}
   else if(d<R+.5&&P.pos.y<1.6&&g.cd<=0&&atk<3){g.st='wind';g.t=0;atk++}}
  else if(g.st==='wind'){pose='wind';sp=2;g.face=want;if(d<wd){wd=d;warn=g}
   if(g.type==='bomber'){o.flash=Math.sin(g.t*40)>0?.05:0;if(g.t>.65){const p=center(g).clone();removeGoon(g);boom(p,4.6,3);P.ko++;continue}}
   else if(g.type==='thrower'){if(g.t>.6){const f=center(g,V());f.y+=.7;const t=clamp(d/15,.4,1.5);shoot('bottle',f,lob(f,_v.copy(P.pos).setY(P.pos.y+1.2),t,12));g.st='run';g.cd=rnd(2.2,3.6);sfx.stretch()}}
   else if(g.t>(g.type==='dasher'?.38:.55)){if(d<2.7*Math.max(1,o.scale*.8)&&P.pos.y<1.7){if(!hurt(g.type==='heavy'?2:1,g.pos))pushOff(g)}g.st='run';g.cd=rnd(.9,1.6)}}
  else if(g.st==='held'){pose='fly';sp=3;const L=lookDir().clone(),dist=6.5,tx=cam.position.x+L.x*dist,ty=Math.max(1.2,cam.position.y+L.y*dist),tz=cam.position.z+L.z*dist;const c=center(g);const k=Math.min(1,dt*13),ox=c.x,oy=c.y,oz=c.z;const nx=lerp(ox,tx,k),ny=lerp(oy,ty,k),nz=lerp(oz,tz,k);g.sw=(g.sw||V()).set((nx-ox)/Math.max(dt,.001),(ny-oy)/Math.max(dt,.001),(nz-oz)/Math.max(dt,.001));g.pos.set(nx,ny-.95*o.scale,nz);g.face=Math.atan2(-L.x,-L.z)+Math.PI;const v=g.sw.length();if(heldT>.25&&v>7)for(const q of goons)if(q!==g&&q.st!=='dead'&&!(q.st==='fly'&&q.hp<=0)&&center(q).distanceTo(g.pos)<1.5+q.o.scale*.6&&(q.lastSw||0)<time){q.lastSw=time+.35;hitGoon(q,1+S.dmg,g.sw.clone().setY(0).normalize(),.35,'swing')}}
  else if(g.st==='dizzy'){pose='dizzy';if(g.t>1.6)g.st='run'}
  else if(g.st==='fly'){pose='fly';sp=3;g.vel.y-=arena.grav*edt;g.pos.addScaledVector(g.vel,edt);o.b.rotation.x+=g.spin.x*edt;o.b.rotation.z+=g.spin.z*edt;o.root.rotation.y+=g.spin.y*edt;const v=g.vel.length();
   if(v>9&&g.t<1.5)for(const q of goons)if(q!==g&&q!==held&&q.st!=='dead'&&q.st!=='fly'&&!g.hit.has(q)&&center(q).distanceTo(center(g,_l))<.9+q.o.scale*.7){g.hit.add(q);if(g.fuse){g.fuse=.001}else{hitGoon(q,(g.thrown?2*S.thr:1)+(g.pw>.4?1:0),g.vel.clone().setY(0).normalize(),g.thrown?.5:.15,'domino');if(q.boss)g.vel.multiplyScalar(-.3)}}
   if(g.fuse){g.fuse-=edt;if(g.fuse<=0){const p=center(g).clone();removeGoon(g);boom(p,5,g.thrown?6*S.thr:4,false);continue}}
   if(g.pos.y<0&&arena.inside(g.pos.x,g.pos.z)&&g.pos.y>-2){g.pos.y=0;if(g.hp<=0&&!g.boss){if(g.t>.25){poof(g);continue}}if(g.vel.y<-5){sfx.land();burst(g.pos,'#ffffff88',5,4)}g.vel.y*=-.35;g.vel.x*=.6;g.vel.z*=.6;if(Math.abs(g.vel.y)<2.2&&g.hp>0){g.st='dizzy';g.t=1.1;g.thrown=false;o.root.rotation.set(0,0,0);if(!goons.includes(g))continue}}
   if(g.pos.y<-5||g.t>4){if(arena.splash&&g.pos.y<-3){burst(g.pos.clone().setY(-1),arena.splash,26,13);word('SPLASH!',g.pos.clone().setY(1),1.4)}if(g.hp>0){P.ko++;P.score+=100;addCombo()}if(g.boss){g.o.root.visible=false;g.st='dead';continue}poof(g,true);continue}
   C.animGoon(o,edt,pose,sp);o.root.position.copy(g.pos);continue}
  if(P.puffOn&&d<2.6*Math.max(1,o.scale*.8)&&P.pos.y<2.2&&['run','wind'].includes(g.st)){if(g.type==='bomber'){g.hp=0;g.st='fly';g.t=0;g.fuse=.5;g.thrown=true;g.vel.set(-dx/d*22,9,-dz/d*22);bounceFx();continue}pushOff(g)}
  C.animGoon(o,edt,pose,sp);o.root.rotation.y=g.face;o.root.position.copy(g.pos)}
 // off-screen warning
 const w=$('#warn');if(warn&&wd<9){const a=Math.atan2(warn.pos.x-P.pos.x,-(warn.pos.z-P.pos.z))+P.yaw,n=Math.atan2(Math.sin(a),Math.cos(a));w.style.opacity=Math.abs(n)>.75?1:0;w.style.transform=`rotate(${n}rad)`}else w.style.opacity=0;
 // slingshot body slam
 if(P.sling){P.slingT-=dt;const g=P.sling;if(!goons.includes(g)||P.slingT<0||g.hp<=0)P.sling=null;else if(P.pos.clone().setY(0).distanceTo(_v.copy(g.pos).setY(0))<1.6+g.o.scale*.6){const dr=g.pos.clone().sub(P.pos).setY(0).normalize();hitGoon(g,S.dmg*3,dr,.5,'slam');P.vel.copy(dr).multiplyScalar(-9).setY(6);P.sling=null}}}
function pushOff(g){const d=g.pos.clone().sub(P.pos).setY(0).normalize();if(g.type==='heavy'&&!S.spike&&g.hp>1){g.pos.addScaledVector(d,1.4);g.st='dizzy';g.t=.4;bounceFx();return}const perfect=P.puffT<.25;hitGoon(g,1+S.spike,d,.4+S.spike*.2,'puff');bounceFx();if(perfect){fx.slow=.35;fx.slowT=.35;toast('PERFECT BOUNCE!',700);P.puff=Math.min(100,P.puff+25);P.score+=100}}
function poof(g,quiet){if(!quiet){burst(center(g),['#fff','#e6dcff',C.TYPES[g.type].body],14,7);ring(center(g),0xffffff,2,.3)}if(g.type==='heavy'&&Math.random()<.35&&P.hp<S.hp){P.hp++;toast('+1 ❤️',900);sfx.coin();hud()}removeGoon(g)}

/* ----- bosses ----- */
function updBoss(g,dt,dx,dz,d){const o=g.o,D=g.data,want=Math.atan2(dx,dz);const turn=k=>g.face+=Math.atan2(Math.sin(want-g.face),Math.cos(want-g.face))*Math.min(1,dt*k);let pose='idle',sp=1;const rage=g.hp<g.max*.45;
 const go=s=>{g.st=s;g.t=0};const dizzy=t=>{go('dizzy');D.dz=t;word('BONK!',center(g).clone(),1.6)};
 if(g.st==='drop'){g.pos.y-=30*dt;pose='fly';if(g.pos.y<=0){g.pos.y=0;go('walk');sfx.boom();shake(1.1);ring(g.pos.clone().setY(.1),0xffd23f,10,.6,true);burst(g.pos,['#fff','#c9b89a'],40,16)}}
 else if(g.st==='walk'){turn(5);if(d>5.5){g.pos.x+=dx/d*g.spd*dt;g.pos.z+=dz/d*g.spd*dt;pose='run';sp=.8}g.ai+=dt;if(d<4.6&&g.ai>.3&&(g.cc=(g.cc||0)-dt)<=0){go('swat')}else if(g.ai>(rage?1.1:1.9)){g.ai=0;const a=g.atk[g.n++%g.atk.length];go(a);D.i=0;D.p=P.pos.clone();if(a==='charge')toast('Dodge sideways!',800)}}
 else if(g.st==='swat'){pose='wind';sp=2;turn(6);if(g.t>.6){ring(g.pos.clone().setY(1.5),0xff5d5d,6,.3,true);if(d<6.2&&P.pos.y<2){if(!hurt(1,g.pos)&&P.puffOn){dizzy(2.2);bounceFx()}}if(g.st==='swat')go('walk');g.cc=1.6}}
 else if(g.st==='dizzy'){pose='dizzy';sp=1.5;if(Math.random()<dt*9)burst(center(g).clone().setY(6.4),'#ffd23f',1,3);if(g.t>D.dz)go('walk')}
 else if(g.st==='charge'){if(g.t<.75){pose='wind';sp=3;turn(9);D.dir=_v.set(dx/d,0,dz/d).clone()}else{pose='run';sp=4;g.pos.addScaledVector(D.dir,(rage?25:20)*dt);if(Math.random()<.4)burst(g.pos,'#fff',2,4);if(d<3&&P.pos.y<2.6){if(P.puffOn){bounceFx();dizzy(2.6);P.vel.copy(D.dir).multiplyScalar(14)}else if(hurt(1,g.pos))go('walk')}if(arena.clampP(g.pos,1.6)){shake(.7);sfx.boom();dizzy(2.4)}else if(g.t>2.4)go('walk')}}
 else if(g.st==='slam'){if(g.t<.6){pose='wind';D.p=P.pos.clone().setY(0);D.f=g.pos.clone()}else if(g.t<1.5){pose='fly';const k=(g.t-.6)/.9;g.pos.lerpVectors(D.f,D.p,k);g.pos.y=Math.sin(k*Math.PI)*8;holdRing.visible=true;holdRing.position.set(D.p.x,.07,D.p.z);holdRing.scale.setScalar(3.6);D.r=0}
  else{if(!D.r){D.r=2.5;g.pos.y=0;holdRing.visible=false;sfx.boom();shake(1.1);burst(g.pos,['#fff','#ffd23f'],34,15);if(d<3.6)hurt(1,g.pos);wave3.visible=true;D.hit=false}pose='dizzy';D.r+=dt*15;wave3.position.set(g.pos.x,.25,g.pos.z);wave3.scale.set(D.r,D.r,2.6);if(!D.hit&&Math.abs(d-D.r)<.9&&P.pos.y<.55){D.hit=true;hurt(1,g.pos)}if(D.r>30){wave3.visible=false;D.r=0;dizzy(1.3)}}}
 else if(g.st==='balls'){pose='wind';sp=2;turn(6);if(g.t>.55){g.t=.12;const f=center(g,V());f.y+=2.6;const t=clamp(d/13,.7,1.6);shoot('ball',f,lob(f,_v.set(P.pos.x+P.vel.x*t*.4,1,P.pos.z+P.vel.z*t*.4),t,14),{grav:14,r:1});sfx.boom();if(++D.i>=(rage?6:4))go('walk')}}
 else if(g.st==='rockets'){pose='wind';turn(6);if(g.t>.5){g.t=0;const f=center(g,V());f.y+=3;f.x+=rnd(-2,2);shoot('rocket',f,V(rnd(-5,5),6,rnd(-5,5)),{grav:0,home:rage?12.5:10,life:7,r:1});sfx.stretch();if(++D.i>=(rage?5:3))go('walk')}}
 else if(g.st==='laser'){if(g.t<.9){pose='wind';D.a=want+1.6;beam.visible=Math.sin(g.t*40)>0;beam.scale.set(.25,.25,1)}else{pose='idle';beam.visible=true;beam.scale.set(1,1,1);const w=rage?3.1:2.4,pa=D.a;D.a-=w*dt;const rel=Math.atan2(Math.sin(want-D.a),Math.cos(want-D.a)),rp=Math.atan2(Math.sin(want-pa),Math.cos(want-pa));if(rp<0&&rel>=0&&rel<1||Math.abs(rel)<.03)if(P.pos.y<.62)hurt(1,g.pos);if(Math.random()<.5){const l=rnd(3,20);burst(_v.set(g.pos.x+Math.sin(D.a)*l,.5,g.pos.z+Math.cos(D.a)*l),'#ff3b5c',1,4)}if(g.t>.9+Math.PI*2/w*1.35){beam.visible=false;dizzy(1.8)}}beam.position.set(g.pos.x,.55,g.pos.z);beam.rotation.y=D.a;g.face=g.t<.9?g.face:D.a}
 else if(g.st==='arm'){turn(g.t<.55?9:0);const f=center(g,V());f.y+=1;if(g.t<.6){pose='wind';sp=2;D.p=P.pos.clone().setY(P.pos.y+1.2);bArm.visible=true;setBArm(f,_v.copy(f).lerp(D.p,.14).add(_w.set(0,1,0)))}else if(g.t<.75){const k=(g.t-.6)/.15;setBArm(f,_v.copy(f).lerp(D.p,k));D.hit=false;D.done=false}else{if(!D.done){D.done=true;shake(.5);sfx.hit(1.6);burst(D.p,['#39ff9c','#fff'],14,9);if(P.pos.clone().setY(P.pos.y+1.2).distanceTo(D.p)<1.9){if(P.puffOn){bounceFx();toast('BLOCKED! Hit him now!',1200);bArm.visible=false;dizzy(3);return}hurt(1,g.pos)}}const k=clamp((g.t-.75)/.3,0,1);setBArm(f,_v.copy(D.p).lerp(f,k*.86));if(k>=1){g.t=.15;bArm.visible=false;if(++D.i>=(rage?5:3))go('walk')}}}
 else if(g.st==='clones'){pose='wind';if(g.t>.8){for(let i=0;i<3;i++)if(goons.length<10)spawn(pick(['dasher','dasher','bomber','shield']));toast('SNAPJAW calls his crew!',900);go('walk')}}
 if(!['charge','slam'].includes(g.st)||g.pos.y===0)arena.clampP(g.pos,1.5);
 if(g.st!=='arm')bArm.visible=false;C.animGoon(o,dt,pose,sp);o.root.rotation.y=g.face}
function setBArm(a,b){bTube.position.copy(a).lerp(b,.5);bTube.lookAt(b);bTube.scale.set(1,1,a.distanceTo(b));bFist.position.copy(b);bFist.lookAt(_w.copy(b).multiplyScalar(2).sub(a));bFist.scale.setScalar(1.15)}

function updShots(dt,edt){for(const s of[...shots]){s.life-=edt;const q=s.refl?dt:edt;if(s.home&&!s.refl){_v.copy(cam.position).sub(s.pos).normalize().multiplyScalar(s.home);s.vel.lerp(_v,Math.min(1,edt*2.6))}if(s.refl&&s.tg&&s.tg.hp>0){_v.copy(center(s.tg)).sub(s.pos).normalize().multiplyScalar(40);s.vel.lerp(_v,Math.min(1,dt*8))}
 s.vel.y-=s.grav*q;s.pos.addScaledVector(s.vel,q);s.m.position.copy(s.pos);if(s.kind==='rocket'){s.m.lookAt(_v.copy(s.pos).add(s.vel));if(Math.random()<.5)burst(s.pos,['#ffd23f','#ff6a00'],1,2,{g:0})}else{s.m.rotation.x+=q*9;s.m.rotation.z+=q*5}
 let die=s.dead||s.life<=0;if(!die&&s.refl){for(const g of goons)if(g!==held&&g.st!=='dead'&&!(g.st==='fly'&&g.hp<=0)&&center(g).distanceTo(s.pos)<1+g.o.scale*.8){hitGoon(g,s.kind==='bottle'?3:6,s.vel.clone().setY(0).normalize(),.5,'shot');die=true;break}}
 else if(!die){const dp=s.pos.distanceTo(_v.copy(P.pos).setY(P.pos.y+1.1));if(P.puffOn&&dp<2.4){bounceFx();reflect(s);continue}if(dp<s.r+.4){hurt(1,s.pos);die=true}}
 if(!die&&s.pos.y<.2&&arena.inside(s.pos.x,s.pos.z)){die=true;if(s.kind!=='bottle'){sfx.boom();shake(.4)}}if(die||s.pos.y<-8){burst(s.pos,s.kind==='bottle'?['#4fd07a','#fff']:['#ffd23f','#ff6a00','#555'],s.kind==='bottle'?8:18,8);C.dispose(s.m);shots.splice(shots.indexOf(s),1)}}}

/* ----- flow ----- */
function flow(dt){phT-=dt;if(phase==='intro'){if(phT<=0){phase='fight';if(wave%5===0)spawnBoss(arena.key)}}
 else if(phase==='fight'){spawnT-=dt;const alive=goons.length;if(queue.length&&spawnT<=0&&alive<maxAlive){spawn(queue.pop());spawnT=rnd(.25,Math.max(.35,1.1-wave*.04))}
  if(boss){boss.addT=(boss.addT??7)-dt;if(boss.addT<=0){boss.addT=8;if(goons.length<4)for(let i=0;i<2;i++)spawn(pick(wave>9?['runner','dasher','bomber','thrower']:['runner','dasher','bomber']))}}
  else if(!queue.length&&!alive){phase='clear';phT=1.1;P.score+=wave*100;sfx.win();toast('WAVE CLEAR!<small>+'+wave*100+'</small>',1100)}}
 else if((phase==='clear'||phase==='bossdown')&&phT<=0){if(phase==='bossdown'&&wave===15&&!endless)return victory();P.hp=Math.min(S.hp,P.hp+(phase==='bossdown'?2:1));phase='pick';pickUp()}}
function pickUp(){setState('pick');const av=UP.filter(u=>(taken[u[0]]||0)<u[5]);const c=[];while(c.length<3&&av.length)c.push(av.splice(Math.random()*av.length|0,1)[0]);if(!c.length)return next();cards=c;C.screenUI(`<h2>Pick a power</h2><div class="cards">${c.map((u,i)=>`<button class="card" style="--c:${u[6]}" data-i="${i}"><span>${u[1]}</span><b>${u[2]}</b><small>${u[3]}</small></button>`).join('')}</div><p class="s">${C.isTouch?'Tap one':'Click one or press 1, 2 or 3'}</p>`);document.querySelectorAll('.card').forEach(b=>b.onclick=()=>choose(+b.dataset.i))}
let cards=[];function choose(i){const u=cards[i];if(!u||game.state!=='pick')return;taken[u[0]]=(taken[u[0]]||0)+1;u[4]();sfx.coin();cards=[];next()}
function next(){setState('play');C.lock();startWave(wave+1)}
function setState(s){game.state=s;const p=s==='play';C.clearInput();$('#hud').className=(p||s==='pick'?'on':'')+(C.isTouch?' touch':'');const t=$('#touch');if(t)t.className=p?'on':'';C.audio.on=p||s==='pick';if(p)C.hideUI();else if(document.pointerLockElement)document.exitPointerLock()}
function hud(){$('#hearts').innerHTML=[...Array(S.hp)].map((_,i)=>`<span class="${i<P.hp?'':'e'}">❤️</span>`).join('');$('#sc').innerHTML=P.score.toLocaleString()+'<br><small>BEST '+Math.max(best.score,P.score).toLocaleString()+'</small>';$('#wv').innerHTML='WAVE '+wave+'<small>'+(arena?arena.name:'')+'</small>';if(boss)$('#bh').style.width=Math.max(0,boss.hp/boss.max*100)+'%'}
function saveBest(){const n=P.score>best.score;best.score=Math.max(best.score,P.score);best.wave=Math.max(best.wave,wave);C.store.set('rubberrush_best',best);return n}
function newGame(w=1){C.startAudio();S=base();taken={};endless=false;Object.assign(P,{hp:5,inv:0,puff:100,sup:0,supT:0,combo:0,score:0,best:0,ko:0});heldArm=grabArm=null;arms.forEach(a=>{a.state='idle';a.power=0;a.open(false);a.fat=1});arena=null;fx.fov=78;C.showArms(true);setState('play');C.lock();startWave(w)}
const stats=()=>`<div class="row"><p>🏆 Score<br><b>${P.score.toLocaleString()}</b></p><p>👊 K.O.s<br><b>${P.ko}</b></p><p>🔥 Best combo<br><b>${P.best}</b></p><p>🌊 Wave<br><b>${wave}</b></p></div>`;
function gameOver(){const n=saveBest();sfx.lose();fx.slow=.2;fx.slowT=.5;setState('over');C.screenUI(`<h1>SNAPPED!</h1>${stats()}<p>${n?'🎉 New best score!':'Best score: '+best.score.toLocaleString()}</p><div class="row"><button class="btn" id="a">Try again</button><button class="btn alt" id="b">Menu</button></div>`);$('#a').onclick=()=>newGame();$('#b').onclick=menu}
function victory(){const n=saveBest();setState('over');sfx.win();C.screenUI(`<h1>RUBBER LEGEND!</h1><p>You beat Snapjaw on the moon. Nobody stretches like you! 🌙</p>${stats()}${n?'<p>🎉 New best score!</p>':''}<div class="row"><button class="btn" id="a">Keep going (endless)</button><button class="btn alt" id="b">Menu</button></div>`);$('#a').onclick=()=>{endless=true;phase='pick';pickUp()};$('#b').onclick=menu}
function pause(){setState('pause');C.screenUI(`<h2>Paused</h2><div class="row"><button class="btn" id="a">Keep fighting</button><button class="btn alt" id="b">Quit to menu</button></div><p><label>Look speed <input type="range" id="se" min=".3" max="2.5" step=".1" value="${inp.sens}"></label></p><div class="row"><button class="btn sm alt" id="m">${C.audio.muted?'Sound: off':'Sound: on'}</button></div>`);$('#a').onclick=()=>{setState('play');C.lock()};$('#b').onclick=()=>{saveBest();menu()};$('#m').onclick=e=>e.target.textContent=C.toggleMute()?'Sound: off':'Sound: on';$('#se').oninput=e=>{inp.sens=+e.target.value;C.store.set('rubber_sens',inp.sens)}}
game.onPause=pause;game.onKey=c=>{if(game.state==='pick'&&/^Digit[123]$/.test(c))choose(+c[5]-1);if(c==='Enter'&&game.state==='menu')newGame()};$('#pausebtn').onclick=pause;
const KEYS=C.isTouch?[['Left stick','Move'],['Drag the screen','Look around'],['PUNCH','Tap = quick, hold = GIANT'],['GRAB','Hold to swing a goon, let go to throw'],['BALLOON','Bounce everything off you'],['SUPER','When the pink bar is full']]:[['Click','Quick stretchy punch'],['Hold click','Wind up a GIANT punch'],['Right click or E','Grab and swing, let go to throw'],['Q or Shift','Balloon block'],['F','Super, when the bar is full'],['WASD + Space','Move and jump']];
let mt=0;function menu(){setState('menu');clearFoes();wave=1;setArena('beach');arena.key='beach';phase='idle';mt=0;arms.forEach(a=>{a.state='idle';a.open(false)});heldArm=grabArm=null;for(let i=0;i<7;i++){const g=spawn(['runner','dasher','heavy','shield','bomber','thrower','runner'][i],V(-6+i*2,0,-3-Math.abs(i-3)*-.7));g.o.root.position.copy(g.pos)}C.screenUI(`<h1>Rubber Rush</h1><p>Your arms are rubber. They're running straight at you. Stretch!</p><button class="btn" id="a">Play</button><div class="keys">${KEYS.map(k=>`<div><b>${k[0]}</b>${k[1]}</div>`).join('')}</div><p class="s">${best.score?`Best: ${best.score.toLocaleString()} points, wave ${best.wave}. `:''}3 bosses, 15 waves, then endless. By Isaac Krebs and Claude Opus 5.6</p>`);$('#a').onclick=()=>newGame()}
C.touchUI([['punch','PUNCH'],['grab','GRAB'],['jump','JUMP'],['block','BALLOON'],['sup','SUPER']]);
function update(dt,raw){time+=dt;aTick&&aTick(dt,P);const st=game.state;
 if(st==='play'){const edt=P.supT>0?dt*.35:dt;updPlayer(dt);updArms(dt);updGoons(dt,edt);updShots(dt,edt);if(game.state==='play')flow(dt);const e=$('#sup');e.firstChild.style.width=P.sup+'%';e.className='bar'+(P.sup>=100||P.supT>0?' full':'');$('#sl').textContent=P.sup>=100?(C.isTouch?'SUPER READY!':'SUPER READY! Press F'):'SUPER';$('#puff').firstChild.style.width=P.puff+'%'}
 else if(st==='menu'){mt+=raw;P.pos.set(Math.sin(mt*.25)*2,0,6.5);P.yaw=Math.sin(mt*.25)*.28;P.pitch=-.03;C.setCam(P,raw);arms.forEach((a,i)=>{if(a.state==='idle'&&Math.sin(mt*1.7+i*3)>.985){a.pos.copy(a.rest(_v));a.fire(V(rnd(-5,5),rnd(3,4.5),-7),90);a.arrived=false}a.update(raw,mt*3);if(a.state==='out'&&a.arrived){a.arrived=false;a.back(.8)}});for(const g of goons){C.animGoon(g.o,raw,g.type==='bomber'?'wind':'run',.8);g.o.root.rotation.y=Math.atan2(P.pos.x-g.pos.x,P.pos.z-g.pos.z)}}
 else{C.setCam(P,raw);arms.forEach(a=>{if(a!==heldArm)a.update(raw,P.bob);if(a.state==='out')a.back(.3)})}}
window.__r={P,get S(){return S},get goons(){return goons},get boss(){return boss},get shots(){return shots},get wave(){return wave},get phase(){return phase},get held(){return held},newGame,choose,startWave,spawn,setArena,center,hud,arms,setState};
(document.fonts?document.fonts.load('20px Bangers').catch(()=>{}):Promise.resolve()).then(()=>{menu();C.run(update)});
