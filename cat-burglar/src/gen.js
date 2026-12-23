import {rng} from './core.js';
// floor plan generator. grid chars: ' ' outside, '.' floor, '#' wall, 'D' door, 'L' locked door, props use lower/upper letters
export const TALL=new Set(['#','B','W','O','L','Y','V']),LOW=new Set(['b','t','c','d','w','p','q','s','v','f','n']);
export const solid=ch=>TALL.has(ch)||LOW.has(ch);
const KIT={home:[['b','W','s'],['c','t','B','v'],['d','W','p','n'],['B','d','p']],toy:[['w','B','w'],['n','B','q'],['d','p','w']],museum:[['O','p'],['q','q'],['O','q','p'],['q','B']],base:[['w','w','d'],['V','d','V'],['w','B','n'],['V','d','p']]};
export function gen(o){for(let k=0;k<400;k++){const l=attempt(o,o.seed*1000+k);if(l){l.tries=k;return l}}throw Error('no level')}
function attempt(o,seed){const R=rng(seed),ri=(a,b)=>a+Math.floor(R()*(b-a+1)),pk=a=>a[Math.floor(R()*a.length)];const[C0,R0]=o.size,cw=[],rh=[];for(let i=0;i<C0;i++)cw.push(ri(6,9));for(let i=0;i<R0;i++)rh.push(ri(5,7));
 const M=4,W=cw.reduce((a,b)=>a+b+1,1)+M*2,H=rh.reduce((a,b)=>a+b+1,1)+M*2+1,g=[...Array(H)].map(()=>Array(W).fill(' ')),rooms=[];let y=M;
 for(let r=0;r<R0;r++){let x=M;for(let c=0;c<C0;c++){for(let j=0;j<=rh[r]+1;j++)for(let i=0;i<=cw[c]+1;i++)g[y+j][x+i]=j===0||i===0||j===rh[r]+1||i===cw[c]+1?'#':'.';rooms.push({i:rooms.length,c,r,x:x+1,y:y+1,w:cw[c],h:rh[r],cx:x+1+(cw[c]>>1),cy:y+1+(rh[r]>>1),n:[],k:pk(KIT[o.kit])});x+=cw[c]+1}y+=rh[r]+1}
 const E=[];for(const a of rooms)for(const b of rooms)if(b.i>a.i&&(a.r===b.r&&b.c===a.c+1||a.c===b.c&&b.r===a.r+1))E.push([a,b,R()]);E.sort((p,q)=>p[2]-q[2]);const par=rooms.map((_,i)=>i),f=i=>par[i]===i?i:par[i]=f(par[i]),doors=[];
 for(const[a,b]of E){const j=f(a.i)!==f(b.i);if(!j&&R()>(o.loop??.55))continue;par[f(a.i)]=f(b.i);let x,yy,v;if(a.r===b.r){v=true;x=b.x-1;yy=ri(a.y+1,a.y+a.h-2)}else{v=false;yy=b.y-1;x=ri(a.x+1,a.x+a.w-2)}const d={x,y:yy,v,a:a.i,b:b.i,open:0,lock:false};doors.push(d);a.n.push([b.i,d]);b.n.push([a.i,d]);g[yy][x]='D'}
 const bot=rooms.filter(r=>r.r===R0-1),sr=pk(bot),fx=sr.cx,fy=sr.y+sr.h;const fd={x:fx,y:fy,v:false,a:sr.i,b:-1,open:0,lock:false,front:true};doors.push(fd);g[fy][fx]='D';
 const dist=s=>{const d=rooms.map(()=>99);d[s]=0;const q=[s];while(q.length){const u=q.shift();for(const[n]of rooms[u].n)if(d[n]>d[u]+1){d[n]=d[u]+1;q.push(n)}}return d};const ds=dist(sr.i),far=[...rooms].sort((a,b)=>ds[b.i]-ds[a.i]),tr=far[0];if(rooms.length>1&&tr===sr)return null;
 let keyRoom=null;if(o.lock){for(const[,d]of tr.n){d.lock=true;g[d.y][d.x]='L'}/* key reachable without the target room */const seen=new Set([sr.i]),q=[sr.i];while(q.length)for(const[n]of rooms[q.shift()].n)if(n!==tr.i&&!seen.has(n)){seen.add(n);q.push(n)}const c=rooms.filter(r=>seen.has(r.i)&&r!==sr);if(!c.length||seen.size<rooms.length-1)return null;keyRoom=c.sort((a,b)=>ds[b.i]-ds[a.i])[R()<.6?0:Math.min(1,c.length-1)]}
 const keep=new Set();for(const d of doors)for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)keep.add((d.x+i)+','+(d.y+j));for(const r of rooms)for(let j=-1;j<=0;j++)for(let i=-1;i<=1;i++)keep.add((r.cx+i)+','+(r.cy+j));
 const wallAdj=(r,x,yy)=>x===r.x||x===r.x+r.w-1||yy===r.y||yy===r.y+r.h-1;const free=(r,edge)=>{const l=[];for(let j=r.y;j<r.y+r.h;j++)for(let i=r.x;i<r.x+r.w;i++)if(g[j][i]==='.'&&!keep.has(i+','+j)&&(!edge||wallAdj(r,i,j)))l.push([i,j]);return l};
 // target pedestal against a wall
 const put=(r,ch,edge=true)=>{const l=free(r,edge);if(!l.length)return null;const p=pk(l);g[p[1]][p[0]]=ch;return p};
 const t=put(tr,'T');if(!t)return null;const ents={hide:[],treat:[],sleep:[],dog:[],cam:[],laser:[],guards:[],sw:null,key:null};
 if(keyRoom){ents.key=put(keyRoom,'k');if(!ents.key)return null}
 for(const r of rooms){const n=Math.round(r.w*r.h*(o.kit==='museum'?.13:.17));for(let i=0;i<n;i++)put(r,pk(r.k),o.kit!=='museum'||R()<.5);if(R()<.75){const p=put(r,'H');p&&ents.hide.push(p)}}
 const others=rooms.filter(r=>r!==sr&&r!==tr);const pool=(others.length?others:rooms).slice().sort(()=>R()-.5);
 for(let i=0;i<3;i++){const p=put(pool[i%pool.length]===keyRoom&&pool.length>3?pool[(i+3)%pool.length]:pool[i%pool.length],'*');if(!p)return null;ents.treat.push(p)}
 for(let i=0;i<(o.sleep||0);i++){const r=i===0&&!o.guards?tr:pool[(i+1)%pool.length],p=put(r,'z');if(p)ents.sleep.push(p)}for(let i=0;i<(o.dogs||0);i++){const p=put(pool[(i+2)%pool.length],'g',false);if(p)ents.dog.push(p)}
 for(let i=0;i<(o.cams||0);i++){const r=pool[i%pool.length];const cs=[[r.x,r.y,Math.PI*.25],[r.x+r.w-1,r.y,Math.PI*.75]];const c=pk(cs);if(!solid(g[c[1]][c[0]])&&g[c[1]][c[0]]!=='*')ents.cam.push({x:c[0],y:c[1],a:c[2]})}
 if(o.cams||o.lasers){ents.sw=put(sr,'e')||put(pool[0],'e')}
 if(o.lasers){const ld=doors.filter(d=>!d.lock&&!d.front&&d.a!==sr.i&&d.b!==sr.i).sort(()=>R()-.5).slice(0,o.lasers);for(const d of ld){d.laser=true;ents.laser.push({d,ph:R()*4})}}
 // guards patrol 3-4 rooms, never starting next to the player
 for(let i=0;i<(o.guards||0);i++){const st=rooms.filter(r=>r!==sr);let c=i===0?tr:pk(st);const path=[c.i];for(let s=0;s<ri(2,3);s++){const ns=rooms[path[path.length-1]].n.filter(([n,d])=>(!d.lock||path.length>0)&&!path.includes(n)&&(n!==sr.i||R()<.35));if(!ns.length)break;path.push(pk(ns)[0])}if(path.length<2&&rooms.length>2){const nn=rooms[path[0]].n.filter(([n])=>n!==sr.i);if(nn.length)path.push(pk(nn)[0])}ents.guards.push({rooms:path,chief:!!o.chief&&i===0})}
 // garden bushes
 for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(g[j][i]===' '&&R()<.07&&Math.abs(i-fx)>2)g[j][i]=R()<.5?'Y':'f';
 const L={g,W,H,rooms,doors,front:fd,start:[fx,Math.min(H-2,fy+3)],target:t,ents,o};
 // everything must be reachable (standing next to it counts)
 const d0=flood(L,L.start,true),ok=p=>[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>d0[(p[1]+b)*W+p[0]+a]>=0);if(!ok(t)||ents.treat.some(p=>!ok(p))||rooms.some(r=>d0[r.cy*W+r.cx]<0))return null;if(ents.key){const d1=flood(L,L.start,false);if(![[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>d1[(ents.key[1]+b)*W+ents.key[0]+a]>=0))return null}if(ents.sw&&!ok(ents.sw))return null;return L}
export const pass=(ch,keys)=>!(solid(ch)||'THkzge'.includes(ch)&&ch!=='g'||ch==='L'&&!keys)||ch==='L'&&keys;
export function flood(L,s,keys){const d=new Int16Array(L.W*L.H).fill(-1),q=[s[1]*L.W+s[0]];d[q[0]]=0;for(let h=0;h<q.length;h++){const u=q[h],x=u%L.W,y=u/L.W|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const i=x+a,j=y+b;if(i<0||j<0||i>=L.W||j>=L.H)continue;const v=j*L.W+i;if(d[v]<0&&pass(L.g[j][i],keys)){d[v]=d[u]+1;q.push(v)}}}return d}
export function route(L,s,t,cost){const W=L.W,N=W*L.H,D=new Float32Array(N).fill(1e9),P=new Int32Array(N).fill(-1),S=(s[1]|0)*W+(s[0]|0),G=(t[1]|0)*W+(t[0]|0);D[S]=0;const open=[S],inq=new Uint8Array(N);while(open.length){let bi=0;for(let i=1;i<open.length;i++)if(D[open[i]]<D[open[bi]])bi=i;const u=open.splice(bi,1)[0];if(inq[u])continue;inq[u]=1;if(u===G)break;const x=u%W,y=u/W|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const i=x+a,j=y+b;if(i<0||j<0||i>=W||j>=L.H)continue;const v=j*W+i;if(inq[v]||(!pass(L.g[j][i],true)&&v!==G))continue;if(cost&&L.g[j][i]==='L'&&cost.nokey)continue;const c=D[u]+1+(cost?cost(i,j):0);if(c<D[v]){D[v]=c;P[v]=u;open.push(v)}}}if(P[G]<0&&G!==S)return null;const r=[];for(let u=G;u!==S&&u>=0;u=P[u])r.push([u%W,u/W|0]);return r.reverse()}
export const JAIL=['##############','#..H#...#..*.#','#...#...#....#','#C..i..gi....#','#...#...#....#','#####D###.d..#','#....g...D...#','#.d......#..k#','#....t...#...#','#..B.....#.d.#','##############'];
