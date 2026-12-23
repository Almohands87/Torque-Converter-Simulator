/* ---------- 10. The loop unrolled: angles stay true, blade speeds stay equal across rows ---------- */
let ROLL=null;const RP=[];
function rollOut(w,h){
  const seg=[],bl={};let mp=0;
  const wheel=(row,id,a,b,bi,bo,key)=>{const n=26,pts=[],th=[];let pr=null,t0=0;
    for(let i=0;i<=n;i++){const f=lerp(a,b,i/n),t=lerp(row[0],row[1],f),s=shellPt(t),k=corePt(t),x=(s[0]+k[0])/2,r=(s[1]+k[1])/2,tb=Math.tan(lerp(bi,bo,f));
      if(pr){const dm=Math.hypot(x-pr[0],r-pr[1])/((r+pr[1])/2);mp+=dm;t0+=Math.tan(lerp(bi,bo,(f+pr[2])/2))*dm;}pr=[x,r,f];seg.push([mp,id,f,r,tb]);pts.push(mp);th.push(t0);}
    bl[key]={m:pts,th};};
  const gap=(id,r,len)=>{for(let i=1;i<4;i++){mp+=len/4;seg.push([mp,id,i/4,r,0]);}mp+=len/4;};
  const ai=Math.atan(G.tpi),at=Math.atan(G.tti),as=Math.atan(G.tsi);
  wheel(ROW.imp,0,0.56,1,ai,D.ap*DEG,'top');gap(1,RX,0.13);wheel(ROW.tur,2,0,1,at,D.at*DEG,'tur');gap(3,RI,0.2);
  {const n=20,p=[],th=[];let t0=0;for(let i=0;i<=n;i++){const f=i/n;if(i){const dm=2*STX/0.55/n;mp+=dm;t0+=Math.tan(lerp(as,D.as*DEG,f-0.5/n))*dm;}seg.push([mp,4,f,0.55,Math.tan(lerp(as,D.as*DEG,f))]);p.push(mp);th.push(t0);}bl.sta={m:p,th};}
  gap(5,RI,0.2);wheel(ROW.imp,0,0,0.42,ai,D.ap*DEG,'bot');
  const R=h/mp,NY=260,T={R,w,h,NY,row:new Int8Array(NY+1),f:new Float32Array(NY+1),r:new Float32Array(NY+1),tb:new Float32Array(NY+1),bl};let j=0;
  for(let i=0;i<=NY;i++){const m=mp*i/NY;while(j<seg.length-2&&seg[j+1][0]<m)j++;const a=seg[j],b=seg[j+1],q=clamp((m-a[0])/((b[0]-a[0])||1),0,1),k=q<0.5?a:b,same=a[1]===b[1];
    T.row[i]=k[1];T.f[i]=same?lerp(a[2],b[2],q):k[2];T.r[i]=lerp(a[3],b[3],q);T.tb[i]=same?lerp(a[4],b[4],q):k[4];}
  // stator blades as solid aerofoils
  const s=bl.sta,n=s.m.length-1,pitch=TAU/D.Zs,Tk=Math.min(0.11,pitch*0.24),L=[],Q=[];
  for(let i=0;i<=n;i++){const a=Math.max(0,i-1),b=Math.min(n,i+1);let dx=s.th[b]-s.th[a],dy=s.m[b]-s.m[a];const l=Math.hypot(dx,dy);dx/=l;dy/=l;const hh=naca(i/n,Tk)+0.004;L.push([s.th[i]-dy*hh,s.m[i]+dx*hh]);Q.push([s.th[i]+dy*hh,s.m[i]-dx*hh]);}
  T.sta=L.concat(Q.reverse());T.Tk=Tk;return T;
}
function rollMove(dt){ // fluid specks carried through the unrolled rows
  const T=ROLL;if(!T)return;const n=T.w>420?66:44;while(RP.length<n)RP.push({x:Math.random()*T.w,y:Math.random()*T.h});RP.length=n;
  const st=S.k*dt,vk=S.v*RX/G.Rp;
  for(const p of RP){const i=clamp(p.y/T.h*T.NY|0,0,T.NY),o=omAt(T.row[i],T.f[i],T.tb[i],T.r[i]);p.x+=o*st*T.R;p.y+=vk/T.r[i]*st*T.R;
    if(p.y>T.h+4){p.y=-3;p.x=Math.random()*T.w;}else if(p.y<-4){p.y=T.h+3;p.x=Math.random()*T.w;}
    if(p.x>T.w+30)p.x-=T.w+60;else if(p.x<-30)p.x+=T.w+60;}
}
function drawCas(c){
  const ctx=c.ctx,w=c.w,h=c.h,rc=w>520?150:94,W0=w-rc;ctx.clearRect(0,0,w,h);
  if(!ROLL||ROLL.w!==W0||ROLL.h!==h)ROLL=rollOut(W0,h);const T=ROLL,R=T.R,B=T.bl;
  const band=(k,col)=>{const b=B[k];ctx.fillStyle=rgba(col,C.dark?0.13:0.09);ctx.fillRect(0,b.m[0]*R,w,(b.m[b.m.length-1]-b.m[0])*R);};
  band('top',C.imp);band('tur',C.tur);band('sta',C.sta);band('bot',C.imp);
  ctx.save();ctx.beginPath();ctx.rect(0,0,W0,h);ctx.clip();
  const row=(k,Z,ang,col)=>{const b=B[k],p=TAU/Z*R;let x=((ang*R)%p+p)%p-3*p;ctx.strokeStyle=rgba(col,1);ctx.lineWidth=3;ctx.lineCap='butt';ctx.lineJoin='round';
    for(;x<W0+3*p;x+=p){ctx.beginPath();for(let i=0;i<b.m.length;i++)ctx.lineTo(x+b.th[i]*R,b.m[i]*R);ctx.stroke();}};
  // the impeller appears twice, so its lower part continues the same blades
  row('top',D.Zp,S.aI,C.imp);row('bot',D.Zp,S.aI,C.imp);row('tur',D.Zt,S.aT,C.tur);
  {const p=TAU/D.Zs*R;let x=((S.aS*R)%p+p)%p-2*p;ctx.fillStyle=rgba(C.sta,S.held?1:0.55);for(;x<W0+2*p;x+=p){ctx.beginPath();for(const q of T.sta)ctx.lineTo(x+q[0]*R,q[1]*R);ctx.closePath();ctx.fill();}}
  // where the fluid would go with no stator in its way
  if(S.held&&S.v>0.05&&S.ct/S.v<0.15){const t=clamp(S.ct/S.v,-3,3),y0=B.tur.m[B.tur.m.length-1]*R+2,y1=B.bot.m[0]*R-2,x0=W0*(w>520?0.72:0.8),x1=x0+t*(y1-y0);
    ctx.setLineDash([4,5]);ctx.strokeStyle=C.ink;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle=C.ink;const a=Math.atan2(y1-y0,x1-x0);ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x1-Math.cos(a-0.4)*9,y1-Math.sin(a-0.4)*9);ctx.lineTo(x1-Math.cos(a+0.4)*9,y1-Math.sin(a+0.4)*9);ctx.fill();
    T.no=[x1,y1+13];}else T.no=null;
  const st=0.5/7*S.k,vk=S.v*RX/G.Rp,pr=TAU/D.Zs,th=B.sta.th;ctx.lineCap='round';
  const round=(x,i)=>{if(T.row[i]!==4)return x;const f=T.f[i],q=f*(th.length-1),j=Math.min(th.length-2,q|0),t=lerp(th[j],th[j+1],q-j),d=(x/R-S.aS-t)/pr,p=d-Math.round(d),m=Math.min(0.3,(naca(f,T.Tk)+0.018)/pr);return x+(Math.sign(p)*(m+Math.abs(p)*(1-2*m))-p)*pr*R;}; // steer streaks round the solid blades
  for(const p of RP){let x=p.x,y=p.y;for(let j=0;j<7;j++){const i=clamp(y/h*T.NY|0,0,T.NY),o=omAt(T.row[i],T.f[i],T.tb[i],T.r[i]),nx=x-o*st*R,ny=y-vk/T.r[i]*st*R;
      const i2=clamp(ny/h*T.NY|0,0,T.NY);ctx.strokeStyle=rgba(C.atf,0.95*(1-j/7));ctx.lineWidth=2.9-j*0.3;ctx.beginPath();ctx.moveTo(round(x,i),y);ctx.lineTo(round(nx,i2),ny);ctx.stroke();x=nx;y=ny;}}
  ctx.restore();
  const mid=k=>(B[k].m[0]+B[k].m[B[k].m.length-1])/2*R;
  if(T.no)tag(ctx,clamp(T.no[0],60,W0-60),T.no[1],'without a stator',null,'center',c);
  tag(ctx,6,14,`Impeller → ${f0(S.we*RPMK)} rpm`,C.imp,'start',c);
  tag(ctx,6,mid('tur'),S.wt*RPMK<20?'Turbine held still':`Turbine → ${f0(S.wt*RPMK)} rpm`,C.tur,'start',c);
  tag(ctx,6,mid('sta'),S.locked?'Stator spins along':S.held?'Stator locked':`Stator → ${f0(S.ws*RPMK)} rpm`,C.sta,'start',c);
  tag(ctx,6,h-13,'Back into the impeller',C.imp,'start',c);
  // pushes: the two backward arrows together are exactly as long as the forward one
  ctx.strokeStyle=C.line;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(W0+0.5,0);ctx.lineTo(W0+0.5,h);ctx.stroke();
  ctx.fillStyle=C.mute;ctx.font=`600 13px ${FONT}`;ctx.textAlign='left';ctx.textBaseline='middle';const hx=W0+12;if(rc>120)ctx.fillText('Fluid pushes on it',hx,14);else{ctx.fillText('Fluid',hx,12);ctx.fillText('pushes',hx,27);}
  const Tt=S.locked?0:S.Tt,Tp=S.locked?0:S.Tp,Ts=S.held?S.Ts:0,ref=Math.max(1,MET.TR0*tFull(MET.stall)),Lm=(rc-26)*clamp(Math.sqrt(Math.abs(Tt)/ref),0.35,1),x0=hx,qs=Math.abs(Tt)>0.5?Lm*Ts/Tt:0,big=v=>uT(Math.abs(v));
  const put=(y,a,b,t,col)=>{ctx.font=`700 16px ${FONT}`;ctx.fillStyle=C.ink;ctx.textAlign='left';ctx.textBaseline='middle';if(Math.abs(b-a)>6)arrow(ctx,a,y-8,b,6,rgba(col,1));ctx.fillText(t,x0,y+(Math.abs(b-a)>6?14:0));};
  if(Math.abs(Tt)<0.5){for(const k of ['tur','sta'])put(mid(k),0,0,'no push',C.mute);put(mid('bot')-6,0,0,'no push',C.mute);}
  else{put(mid('tur'),Tt>0?x0:x0+Lm,Tt>0?x0+Lm:x0,big(Tt),C.tur);
    put(mid('sta'),x0+qs,x0,Ts>0.5?tS():'no push',C.sta);
    put(mid('bot')-6,Tp>0?x0+Lm:x0+qs,Tp>0?x0+qs:x0+Lm,big(Tp),C.imp);}
}

/* ---------- 11. Riding on one blade of each row ---------- */
const NZ=[0,0,0];
function noseOf(k){
  const v=Math.max(0,S.v),[cc,u,tb,bo]=k===0?[S.cp,S.wt*G.Rp,G.tti,D.at]:k===1?[S.ct,S.ws*G.Rt,G.tsi,D.as]:[S.cs,S.we*G.Rs,G.tpi,D.ap],w=cc-u,inc=w-v*tb;
  return {v,c:cc,u,w,ab:Math.atan(tb),aw:Math.atan2(w,Math.max(v,1e-6)),bo:bo*DEG,inc,flat:Math.abs(inc)<0.06*Math.max(3,S.we*G.Rs)};
}
function drawNose(c,k){
  const ctx=c.ctx,w=c.w,h=c.h;ctx.clearRect(0,0,w,h);const q=noseOf(k),col=[C.tur,C.sta,C.imp][k],wide=w>250,cx=w*(wide?0.33:0.5),y0=h*0.43,H=h*0.66,pitch=clamp(w*0.27,46,84)*(k===1?1.12:1),flow=!S.locked&&S.drive&&q.v>0.05;
  const n=22,cam=camber(q.ab,lerp(q.ab,q.bo,0.8),H,n),bx=y=>{const t=clamp((y-y0)/H*n,0,n),i=Math.min(n-1,t|0);return cx+lerp(cam[i][0],cam[i+1][0],t-i);};
  const blade=(dx,a)=>{ctx.beginPath();if(k===1){const T=0.17*H,L=[],Q=[];for(let i=0;i<=n;i++){const p=cam[Math.max(0,i-1)],r=cam[Math.min(n,i+1)];let ex=r[0]-p[0],ey=r[1]-p[1];const l=Math.hypot(ex,ey);const s=(naca(i/n*0.8,T)+1)/l;L.push([cam[i][0]-ey*s,cam[i][1]+ex*s]);Q.push([cam[i][0]+ey*s,cam[i][1]-ex*s]);}for(const p of L.concat(Q.reverse()))ctx.lineTo(cx+dx+p[0],y0+p[1]);ctx.closePath();ctx.fillStyle=rgba(col,a);ctx.fill();}
    else{for(const p of cam)ctx.lineTo(cx+dx+p[0],y0+p[1]);ctx.strokeStyle=rgba(col,a);ctx.lineWidth=7;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();}};
  for(let i=-5;i<=5;i++)if(i)blade(i*pitch,0.28);
  if(flow){
    const ta=clamp(Math.tan(q.aw),-3.2,3.2),sp=pitch/3,off=k===1?0.085*H+3:7;ctx.lineCap='round';ctx.setLineDash([9,8]);ctx.lineDashOffset=-NZ[k]%17;
    for(let i=-13;i<=12;i++){const xi=cx+(i+0.5)*sp;ctx.beginPath();ctx.moveTo(xi-(y0+12)*ta,-12);let x=xi,y=y0-6;x-=6*ta;ctx.lineTo(x,y);const cell=Math.floor(i/3)+1; // which passage this line belongs to
      while(y<h+8){y+=5;const u=sst((y-y0+6)/(H*0.26)),t=clamp((y-y0)/H,0,1),tb=Math.tan(lerp(q.ab,lerp(q.ab,q.bo,0.8),t));x+=5*lerp(ta,tb,u);if(y>y0+2){const lo=bx(y)+(cell-1)*pitch+off,hi=bx(y)+cell*pitch-off;x=clamp(x,Math.min(lo,hi),Math.max(lo,hi));}ctx.lineTo(x,y);}
      const near=i===0||i===-1;ctx.strokeStyle=rgba(C.atf,near?1:0.5);ctx.lineWidth=near?2.6:1.7;ctx.stroke();}
    ctx.setLineDash([]);
  }
  blade(0,1);
  if(flow&&!q.flat){ // red patch: the side of the nose that takes the hit
    const d=Math.sign(q.inc),r=11+15*clamp(Math.abs(q.inc)/(0.9*Math.max(6,S.we*G.Rs)),0,1),y=y0+H*0.09,x=bx(y)-d*(k===1?0.06*H:4),g=ctx.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,rgba(C.atf,0.85));g.addColorStop(1,rgba(C.atf,0));ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();}
  const net=!flow?0:k===0?S.Tt:k===1?(S.held?-S.Ts:0):-S.Tp;
  if(Math.abs(net)>0.5){const d=Math.sign(net),L=(wide?24:18)+(wide?34:20)*Math.sqrt(clamp(Math.abs(net)/Math.max(1,MET.TR0*tFull(MET.stall)),0,1)),y=y0+H*0.42,x=bx(y)+d*(k===1?0.10*H+3:6);arrow(ctx,x,y,x+d*L,wide?7:6,C.ink);}
  if(flow&&wide){ // velocity triangle: c = u + w
    const xs=[0,q.u,q.c],a=Math.min(...xs),b=Math.max(...xs),s=Math.min(w*0.27/Math.max(b-a,1),h*0.34/Math.max(q.v,1)),X=v=>w-14-w*0.27+(v-a)*s,yt=h-16-q.v*s,yb=h-16;
    ctx.fillStyle=C.bg;ctx.globalAlpha=0.94;ctx.beginPath();ctx.roundRect(w-34-w*0.27,yt-22,w*0.27+30,q.v*s+34,8);ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle=C.line;ctx.lineWidth=1;ctx.stroke();
    const vec=(x0,y0,x1,y1,cl,lw)=>{const l=Math.hypot(x1-x0,y1-y0);if(l<3)return;const ex=(x1-x0)/l,ey=(y1-y0)/l;ctx.strokeStyle=ctx.fillStyle=cl;ctx.lineWidth=lw;ctx.lineCap='butt';ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1-ex*7,y1-ey*7);ctx.stroke();ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x1-ex*9-ey*4.5,y1-ey*9+ex*4.5);ctx.lineTo(x1-ex*9+ey*4.5,y1-ey*9-ex*4.5);ctx.fill();};
    vec(X(0),yt,X(q.u),yt,rgba(col,1),2.4);vec(X(0),yt,X(q.c),yb,C.mute,1.8);vec(X(q.u),yt,X(q.c),yb,rgba(C.atf,1),2.6);
    ctx.font=`700 14px ${FONT}`;ctx.fillStyle=C.ink;ctx.textAlign='center';ctx.textBaseline='middle';
    if(Math.abs(q.u*s)<14)ctx.fillText('c = w',(X(0)+X(q.c))/2+(q.c<0?24:-24),(yt+yb)/2);
    else{const mx=(X(0)+X(q.u)+X(q.c))/3,my=(2*yt+yb)/3,out=(x0,y0,x1,y1,t)=>{const l=Math.hypot(x1-x0,y1-y0)||1;let nx=-(y1-y0)/l,ny=(x1-x0)/l;const cx=(x0+x1)/2,cy=(y0+y1)/2;if((cx-mx)*nx+(cy-my)*ny<0){nx=-nx;ny=-ny;}ctx.fillText(t,cx+nx*10,cy+ny*10);};
      out(X(0),yt,X(q.u),yt,'u');out(X(0),yt,X(q.c),yb,'c');out(X(q.u),yt,X(q.c),yb,'w');}
  }
  if(!flow)tag(ctx,w/2,h*0.2,S.locked?'no flow':S.drive?'almost no flow':'flow reversed',null,'center',c);
}
