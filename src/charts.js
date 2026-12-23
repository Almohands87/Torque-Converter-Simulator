/* ---------- 12. Units ---------- */
const U={us:false};
const uT=v=>U.us?`${f0(v*0.737562)}\u00a0lb·ft`:`${f0(v)}\u00a0N·m`,uTn=v=>U.us?v*0.737562:v,uTs=()=>U.us?'lb·ft':'N·m';
const uP=k=>{const q=U.us?k*1.34102:k;return (q<9.95?q.toFixed(1):f0(q))+(U.us?'\u00a0hp':'\u00a0kW');};
const uV=k=>U.us?`${f0(k/1.609344)}\u00a0mph`:`${f0(k)}\u00a0km/h`,uKn=K=>f0(U.us?K*1.164397:K),uKs=()=>U.us?'rpm/√lb·ft':'rpm/√N·m';
const tS=()=>`${f0(Math.round(uTn(S.Tt))-Math.round(uTn(S.Tp)))} ${uTs()}`; // stator share, consistent with the rounded turbine and impeller figures
const uC=t=>U.us?`${f0(t*1.8+32)}\u00a0°F`:`${f0(t)}\u00a0°C`,uCn=t=>U.us?t*1.8+32:t;
const uD=d=>`${f0(d)} mm · ${f1(d/25.4)} in`;

/* ---------- 13. Charts ---------- */
const dot=(ctx,x,y,col,r)=>{ctx.beginPath();ctx.arc(x,y,r+2,0,TAU);ctx.fillStyle=C.bg;ctx.fill();ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=col;ctx.fill();};
const nice=v=>[50,100,150,200,250,300,400,500,600,700,800,1000,1200,1400,1600,2000].find(q=>q>=v)||2400;
const tickStep=m=>[10,20,25,50,100,200,250,500].find(s=>m/s<=5.01)||500;
function axes(ctx,m,W,H,xt,yt,X,Y,xl,yl){
  ctx.strokeStyle=C.grid;ctx.lineWidth=1;ctx.font=`500 13px ${FONT}`;ctx.fillStyle=C.mute;
  for(const t of yt){const y=Math.round(Y(t[0]))+0.5;ctx.beginPath();ctx.moveTo(m.l,y);ctx.lineTo(m.l+W,y);ctx.stroke();ctx.textAlign='right';ctx.textBaseline='middle';ctx.fillText(t[1],m.l-7,y);}
  ctx.textAlign='center';ctx.textBaseline='top';for(const t of xt)ctx.fillText(t[1],X(t[0]),m.t+H+7);
  ctx.strokeStyle=C.mute;ctx.beginPath();ctx.moveTo(m.l,m.t+H+0.5);ctx.lineTo(m.l+W,m.t+H+0.5);ctx.stroke();
  if(xl){ctx.textAlign='right';ctx.fillText(xl,m.l+W,m.t+H+24);}
  if(yl){ctx.textAlign='left';ctx.textBaseline='bottom';ctx.fillText(yl,4,m.t-9);}
}
function hover(ctx,x,m,H,c,lines){
  ctx.strokeStyle=C.mute;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+0.5,m.t);ctx.lineTo(x+0.5,m.t+H);ctx.stroke();
  ctx.font=`600 13.5px ${FONT}`;const bw=Math.max(...lines.map(l=>ctx.measureText(l).width))+18,bh=lines.length*18+12,bx=x+bw+12>c.w?x-bw-8:x+8;
  ctx.fillStyle=C.bg;ctx.strokeStyle=C.line;ctx.beginPath();ctx.roundRect(bx,m.t+4,bw,bh,7);ctx.fill();ctx.stroke();
  ctx.fillStyle=C.ink;ctx.textAlign='left';ctx.textBaseline='top';lines.forEach((l,i)=>ctx.fillText(l,bx+9,m.t+11+i*18));
}
let YM=500;const stallBox=c=>{const m={l:46,r:20,t:32,b:44},W=c.w-m.l-m.r,H=c.h-m.t-m.b;return {m,W,H,X:n=>m.l+n/8000*W,Y:t=>m.t+H*(1-clamp(t,0,YM*1.03)/YM)};};
function fitYM(){const d=nice(uTn(E.pk)*1.22);YM=U.us?d/0.737562:d;}
function drawStall(c){
  const ctx=c.ctx;ctx.clearRect(0,0,c.w,c.h);const {m,W,H,X,Y}=stallBox(c),top=uTn(YM),st=tickStep(top),yt=[];for(let t=0;t<=top+0.1;t+=st)yt.push([U.us?t/0.737562:t,f0(t)]);
  axes(ctx,m,W,H,c.w<460?[[0,'0'],[2000,'2,000'],[4000,'4,000'],[6000,'6,000'],[8000,'8,000']]:[0,1,2,3,4,5,6,7,8].map(q=>[q*1000,q?`${q},000`:'0']),yt,X,Y,'Engine speed, rpm',`Torque, ${uTs()}`);
  ctx.save();ctx.beginPath();ctx.rect(m.l,m.t-3,W,H+3);ctx.clip();
  const line=(fn,col,lw,dash,to)=>{ctx.setLineDash(dash||[]);ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.lineJoin='round';ctx.beginPath();for(let n=0;n<=to;n+=40){const t=fn(n),y=m.t+H*(1-t/YM);ctx.lineTo(X(n),y);if(t>YM*1.1)break;}ctx.stroke();ctx.setLineDash([]);};
  ctx.fillStyle=rgba(C.imp,0.08);ctx.beginPath();ctx.moveTo(X(400),Y(0));for(let n=400;n<=E.red;n+=50)ctx.lineTo(X(n),Y(tFull(n)));ctx.lineTo(X(E.red),Y(0));ctx.fill();
  if(RV.k!=='same')line(n=>(n/RV.met.K0)**2,C.mute,1.7,[6,5],8000);
  line(n=>(n/MET.K0)**2,C.ink,2.4,null,8000);line(tFull,rgba(C.imp,1),2.8,null,E.red);
  if(E.red%1000){ctx.setLineDash([3,4]);ctx.strokeStyle=rgba(C.imp,0.7);ctx.lineWidth=1.6;ctx.beginPath();for(let n=E.red;n<=Math.min(8000,Math.ceil(E.red/1000)*1000);n+=20)ctx.lineTo(X(n),Y(tFull(n)));ctx.stroke();ctx.setLineDash([]);}
  ctx.strokeStyle=rgba(C.imp,0.6);ctx.setLineDash([3,4]);ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(X(E.red)+0.5,Y(tFull(E.red)));ctx.lineTo(X(E.red)+0.5,Y(0));ctx.stroke();ctx.setLineDash([]);
  ctx.restore();
  const sT=s=>Math.min(tFull(s),YM),lab=(K,t0,name,left)=>{const t=Math.min(t0,(7900/K)**2),n=K*Math.sqrt(t);tag(ctx,X(n)+(left?-9:9),Y(t),name,null,left?'end':'start',c);};
  const loose=RV.k!=='same'&&RV.met.K0>MET.K0;
  if(RV.k!=='same'){lab(RV.met.K0,YM*0.94,RV.n,!loose);if(RV.met.stall<7990)dot(ctx,X(RV.met.stall),Y(sT(RV.met.stall)),C.mute,3.5);}
  lab(MET.K0,YM*0.94,RV.k==='same'?'Converter at stall':'Your design',loose||RV.k==='same');
  const ne=S.we*RPMK;if(ne>600){ctx.beginPath();ctx.arc(X(Math.min(ne,8000)),Y(Math.max(0,S.Te)),5,0,TAU);ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.stroke();const right=ne>MET.stall*0.75;tag(ctx,X(Math.min(ne,7600))+(right?10:-10),Math.min(Y(Math.max(0,S.Te))+(right?16:-16),m.t+H-13),'now',null,right?'start':'end',c);}
  if(MET.stall<7990){dot(ctx,X(MET.stall),Y(sT(MET.stall)),rgba(C.atf,1),6);ctx.strokeStyle=rgba(C.atf,1);ctx.setLineDash([4,4]);ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(X(MET.stall)+0.5,Y(sT(MET.stall))+9);ctx.lineTo(X(MET.stall)+0.5,m.t+H);ctx.stroke();ctx.setLineDash([]);tag(ctx,X(MET.stall)+(MET.stall<5600?7:-7),m.t+H-16,`Stall ${f0(MET.stall)} rpm`,C.atf,MET.stall<5600?'start':'end',c);}
  if(c.hx!==null&&dragI<0&&c.hx>m.l&&c.hx<m.l+W){const n=(c.hx-m.l)/W*8000;hover(ctx,c.hx,m,H,c,[`${f0(n)} rpm`,`engine ${n<=E.red?uT(tFull(n)):'past the limiter'}`,`converter takes ${uT((n/MET.K0)**2)}`]);}
}
function drawCur(c){
  const ctx=c.ctx,w=c.w,h=c.h;ctx.clearRect(0,0,w,h);const m={l:46,r:14,t:32,b:44},gap=40,W=w-m.l-m.r,H1=(h-m.t-m.b-gap)/2,cur=MET.cur,rv=RV.k==='same'?null:RV.met.cur;
  const tm=Math.max(2.5,Math.ceil(Math.max(MET.TR0,rv?RV.met.TR0:0)*2+0.1)/2),X=s=>m.l+s*W,m2={l:m.l,r:m.r,t:m.t+H1+gap,b:m.b},Y1=t=>m.t+H1-(t-0.5)/(tm-0.5)*H1,Y2=e=>m2.t+H1-e*H1,y1=[];
  for(let t=0.5;t<=tm+1e-6;t+=0.5)y1.push([t,t.toFixed(1)]);
  axes(ctx,m,W,H1,[],y1,X,Y1,null,'Torque ratio, ×');axes(ctx,m2,W,H1,[0,.2,.4,.6,.8,1].map(q=>[q,q?q.toFixed(1):'0']),[[0,'0'],[.5,'50%'],[1,'100%']],X,Y2,'Speed ratio, turbine ÷ impeller','Efficiency');
  const sc=MET.srC;ctx.fillStyle=rgba(C.sta,C.dark?0.12:0.08);ctx.fillRect(X(sc),m.t,W*(1-sc),H1);ctx.fillRect(X(sc),m2.t,W*(1-sc),H1);
  const pl=(q,Y,i,col,lw,d)=>{ctx.setLineDash(d||[]);ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.lineJoin='round';ctx.beginPath();for(const p of q)ctx.lineTo(X(p[0]),Y(p[i]));ctx.stroke();ctx.setLineDash([]);};
  pl([[0,0,0],[1,1,1]],Y2,2,C.mute,1.2,[2,4]);if(rv){pl(rv,Y1,1,C.mute,1.7,[6,5]);pl(rv,Y2,2,C.mute,1.7,[6,5]);}pl(cur,Y1,1,C.ink,2.4);pl(cur,Y2,2,C.ink,2.4);
  const cp=sc>0.99?'stator never freewheels':sc<0.02?'stator always free':`stator lets go at ${f2(sc)}`;tag(ctx,X(sc)-(sc>0.4?6:-6),m.t+12,cp,C.sta,sc>0.4?'end':'start',c);
  const plain=()=>tag(ctx,X(0.27),Y2(0.27)+17,'without a stator',null,'start',c),on=S.drive&&!S.locked&&S.wt*RPMK>5,s=S.locked?1:Math.min(S.sr,0.996);
  if(on||S.locked){const i=Math.min(99,Math.floor(s*100)),f=s*100-i,a=cur[i],b=cur[i+1]||a,tr=S.locked?1:lerp(a[1],b[1],f),ef=S.locked?1:lerp(a[2],b[2],f),col=rgba(S.locked?C.lock:C.atf,1),rt=X(s)>m.l+W-90;
    ctx.strokeStyle=C.mute;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(X(s)+0.5,Y1(tr));ctx.lineTo(X(s)+0.5,m2.t+H1);ctx.stroke();plain();dot(ctx,X(s),Y1(tr),col,5.5);dot(ctx,X(s),Y2(ef),col,5.5);
    tag(ctx,X(s)+(rt?-10:10),Y1(tr)+(tr>1.5?20:-18),S.locked?'lock-up':`now ×${f2(tr)}`,null,rt?'end':'start',c);tag(ctx,X(s)+(rt?-10:10),Y2(ef)+22,`${f0(ef*100)}%`,null,rt?'end':'start',c);}else plain();
  if(c.hx!==null&&c.hx>m.l&&c.hx<m.l+W){const q=(c.hx-m.l)/W,i=Math.min(99,Math.floor(q*100)),f=q*100-i,a=cur[i],b=cur[i+1];hover(ctx,c.hx,m,H1*2+gap,c,[`speed ratio ${f2(q)}`,`torque ×${f2(lerp(a[1],b[1],f))}`,`efficiency ${f0(lerp(a[2],b[2],f)*100)}%`]);}
}
let LA=null,LB=null;
function drawLog(c){
  const ctx=c.ctx;ctx.clearRect(0,0,c.w,c.h);if(!LB)return;const m={l:52,r:14,t:46,b:44},W=c.w-m.l-m.r,H=c.h-m.t-m.b,A=LA&&RV.k!=='same'?LA:null;
  const tE=Math.max(LB.end[0],A?A.end[0]:0),tM=Math.ceil(tE+0.2),nM=Math.ceil(Math.max(LB.top,A?A.top:0,E.red)/1000)*1000,X=t=>m.l+t/tM*W,Y=n=>m.t+H*(1-n/nM),xs=c.w<520?4:2,xt=[],yt=[];
  for(let t=0;t<=tM;t+=xs)xt.push([t,String(t)]);for(let n=0;n<=nM;n+=nM>6000||H<230?2000:1000)yt.push([n,f0(n)]);
  axes(ctx,m,W,H,xt,yt,X,Y,'Time from release, s','rpm');
  const L=LB.log;ctx.fillStyle=rgba(C.atf,C.dark?0.22:0.15);ctx.beginPath();for(const q of L)ctx.lineTo(X(q[0]),Y(q[1]));for(let i=L.length-1;i>=0;i--)ctx.lineTo(X(L[i][0]),Y(Math.min(L[i][2],nM)));ctx.fill();
  const ln=(G0,i,col,lw,d)=>{ctx.setLineDash(d||[]);ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.lineJoin='round';ctx.beginPath();for(const q of G0)ctx.lineTo(X(q[0]),Y(Math.min(q[i],nM)));ctx.stroke();ctx.setLineDash([]);};
  if(A){ln(A.log,1,C.mute,1.6,[6,4]);ln(A.log,2,C.mute,1.6,[2,4]);}
  ln(L,2,rgba(C.tur,1),2.4);ln(L,1,rgba(C.imp,1),2.4);
  ctx.font=`600 13px ${FONT}`;ctx.textBaseline='bottom';LB.sp.forEach((p,i)=>{if(c.w<520&&(i===1||i===3))return;const x=X(p[0]+LB.t0);ctx.strokeStyle=C.mute;ctx.lineWidth=1;ctx.setLineDash([2,3]);ctx.beginPath();ctx.moveTo(x+0.5,m.t-4);ctx.lineTo(x+0.5,m.t+H);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=C.mute;ctx.textAlign=i===LB.sp.length-1?'right':'center';ctx.fillText(MARKS[i][0],x+(i===LB.sp.length-1?8:0),m.t-7);});
  const at=S.play?S.play.t:null;if(at!==null){const x=X(Math.min(at,tM));ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,m.t);ctx.lineTo(x,m.t+H);ctx.stroke();}
  if(c.hx!==null&&c.hx>m.l&&c.hx<m.l+W){const t=(c.hx-m.l)/W*tM,q=L[Math.min(L.length-1,Math.round(t/0.02))];if(t<=LB.end[0]+0.05)hover(ctx,c.hx,m,H,c,[`${f2(q[0])} s, gear ${q[6]}`,`engine ${f0(q[1])} rpm`,`turbine ${f0(q[2])} rpm`,`slip ${f0(100*Math.max(0,1-q[2]/q[1]))}%`,`torque ×${f2(q[5])}`,uV(q[3])]);}
}

const clockT=s=>s<90?`${f0(s)}\u00a0s`:`${s<600?f1(s/60).replace('.0',''):f0(s/60)}\u00a0min`;
function forecast(k,sec){const T={...TF},n=S.we*RPMK,N=150,dt=sec/N,m=(D.D/265)**3,o=[[0,T.c,T.s]];for(let i=1;i<=N;i++){for(let j=0;j<3;j++)heatStep(T,S.heat,S.qg||1,n,S.kmh||0,dt/3,k,m);o.push([i*dt,Math.min(T.c,400),Math.min(T.s,400)]);}return o;}
const passT=(k=K)=>{const T={...TF},n=S.we*RPMK,m=(D.D/265)**3;if(T.c>=LIMC||T.s>=LIMS)return 0;const e=settleT(S.heat,S.qg||1,n,S.kmh||0,k);if(e.c<LIMC&&e.s<LIMS)return null;for(let t=0;t<3600;){const dt=t<30?0.25:2;heatStep(T,S.heat,S.qg||1,n,S.kmh||0,dt,k,m);t+=dt;if(T.c>=LIMC||T.s>=LIMS)return t;}return null;}; // seconds until a limit is passed, or null
function drawHeat(c){
  const ctx=c.ctx;ctx.clearRect(0,0,c.w,c.h);const m={l:44,r:14,t:32,b:44},W=c.w-m.l-m.r,H=c.h-m.t-m.b,p=passT(),sec=p===null?900:[30,60,120,300,600,900].find(q=>q>=p*2.2)||900;
  const lo=60,hi=200,X=t=>m.l+t/sec*W,Y=t=>m.t+H*(1-(clamp(t,lo-5,hi+8)-lo)/(hi-lo)),yt=(U.us?[150,200,250,300,350]:[60,80,100,120,140,160,180,200]).map(q=>[U.us?(q-32)/1.8:q,String(q)]),dt=(c.w<460?{30:10,60:20,120:40,300:60,600:120,900:300}:{30:5,60:10,120:20,300:60,600:60,900:180})[sec],xt=[];for(let t=0;t<=sec;t+=dt)xt.push([t,String(sec<=120?t:t/60)]);
  axes(ctx,m,W,H,xt,yt,X,Y,sec<=120?'Seconds from now, if nothing changes':'Minutes from now, if nothing changes',U.us?'Fluid, °F':'Fluid, °C');
  ctx.save();ctx.beginPath();ctx.rect(m.l,m.t,W,H);ctx.clip();ctx.fillStyle=rgba(C.atf,C.dark?0.16:0.09);ctx.fillRect(m.l,m.t,W,Y(LIMC)-m.t);
  const ln=(q,i,col,lw,d)=>{ctx.setLineDash(d||[]);ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.lineJoin='round';ctx.beginPath();for(const a of q)ctx.lineTo(X(a[0]),Y(a[i]));ctx.stroke();ctx.setLineDash([]);};
  ln([[0,LIMC],[sec,LIMC]],1,rgba(C.atf,0.8),1.3,[3,4]);ln([[0,LIMS],[sec,LIMS]],1,C.mute,1.2,[3,4]);
  const a=forecast(K,sec),b=K.n?forecast({...K,n:0},sec):null;if(b){ln(b,1,C.mute,1.7,[6,5]);ln(b,2,C.mute,1.7,[6,5]);}ln(a,2,C.ink,2.4);ln(a,1,rgba(C.atf,1),2.6);ctx.restore();
  // names at the right end, pushed apart so they never overlap
  const z=a[a.length-1],L=[[z[1],`Leaving converter ${z[1]>=300?'300+':uC(z[1])}`,C.atf],[z[2],`Sump ${uC(z[2])}`,C.inkA]];if(b){const y=b[b.length-1];L.push([y[2],`Sump, no air cooler ${uC(y[2])}`,C.steel]);}
  const ys=L.map(q=>({y:clamp(Y(q[0])-(q[0]===z[1]?14:-14),m.t+12,m.t+H-12),q})).sort((q,r)=>q.y-r.y);for(let i=1;i<ys.length;i++)ys[i].y=Math.max(ys[i].y,ys[i-1].y+25);for(let i=ys.length-1;i>=0;i--){ys[i].y=Math.min(ys[i].y,m.t+H-12-(ys.length-1-i)*25);}
  ctx.font=`600 13px ${FONT}`;const lim=(t,name)=>{const w=ctx.measureText(name).width+12,y=Y(t),curves=[[a,1],[a,2]].concat(b?[[b,1],[b,2]]:[]); // slide the limit's name along its line to a spot no curve crosses
    let x=m.l+6;for(let q=0;q<1;q+=0.04){const x0=m.l+6+q*(W-w-12);if(curves.every(([z,i])=>z.every(p=>X(p[0])<x0-4||X(p[0])>x0+w+4||Math.abs(Y(p[i])-y)>15))&&ys.every(l=>Math.abs(l.y-y)>23||m.l+W-6-(ctx.measureText(l.q[1]).width+22)>x0+w+6)){x=x0;break;}}tag(ctx,x,y,name,null,'start',c);};
  lim(LIMC,`Converter limit ${uC(LIMC)}`);lim(LIMS,`Sump limit ${uC(LIMS)}`);
  for(const {y,q} of ys)tag(ctx,m.l+W-6,y,q[1],q[2],'end',c);
  if(c.hx!==null&&c.hx>m.l&&c.hx<m.l+W){const t=(c.hx-m.l)/W*sec,i=Math.min(150,Math.round(t/sec*150));hover(ctx,c.hx,m,H,c,[`in ${clockT(a[i][0])}`,`leaving converter ${uC(a[i][1])}`,`sump ${uC(a[i][2])}`].concat(b?[`no air cooler: ${uC(b[i][1])}, sump ${uC(b[i][2])}`]:[]));}
}
