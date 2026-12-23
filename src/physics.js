/* ---------- 1. Converter model: Euler turbine equation per element + incidence and friction losses ---------- */
const DEF={D:265,Zp:28,ap:0,Zt:30,at:-62,Zs:12,as:48};
const CONV={
  stock:{n:'Stock',...DEF},
  tow:{n:'Tight, for towing',D:298,Zp:31,ap:6,Zt:32,at:-58,Zs:15,as:40},
  street:{n:'Street stall',D:254,Zp:28,ap:-10,Zt:30,at:-64,Zs:12,as:52},
  high:{n:'High stall',D:241,Zp:26,ap:-18,Zt:30,at:-66,Zs:11,as:56},
  race:{n:'Race 8 in',D:203,Zp:26,ap:6,Zt:28,at:-60,Zs:13,as:46}
};
const D={...DEF};let G=null,MET=null;
function solve(g,wp,wt,free,noShock){
  const Rp=g.Rp,Rt=g.Rt,Rs=g.Rs,sig=g.sig,tp=g.tp,tt=g.tt,ts=g.ts,k=noShock?0:g.ksh;
  const t0=sig*wp*Rp-wt*Rp,t1=tp-g.tti;let a0,a1,p0,p1,s0,s1;
  if(!free){a0=sig*Rp*Rp*wp*(wp-wt)+Rt*Rt*wt*wt;a1=Rp*tp*(wp-wt)+Rt*tt*wt-Rs*ts*wp;p0=-wp*Rs;p1=ts-g.tpi;s0=wt*Rt;s1=tt-g.tsi;}
  else{a0=(wp-wt)*(sig*Rp*Rp*wp-Rt*Rt*wt);a1=(wp-wt)*(Rp*tp-Rt*tt);p0=wt*Rt-wp*Rs;p1=tt-g.tpi;s0=0;s1=ts-g.tsi;}
  const B2=g.fk+0.5*k*(p1*p1+t1*t1+s1*s1),B1=-a1+k*(p0*p1+t0*t1+s0*s1),B0=-a0+0.5*k*(p0*p0+t0*t0+s0*s0);
  const disc=B1*B1-4*B2*B0;let v=disc>0?(-B1+Math.sqrt(disc))/(2*B2):0;if(!(v>0))v=0;
  const cp=sig*wp*Rp+v*tp,ct=wt*Rt+v*tt,cs=free?ct*Rt/Rs:v*ts,ws=free?(cs-v*ts)/Rs:0,m=g.rho*g.A*v;
  return {v,cp,ct,cs,ws,Tp:m*(Rp*cp-Rs*cs),Tt:m*(Rp*cp-Rt*ct),Ts:m*(Rt*ct-Rs*cs),free:!!free};
}
function design(p){ // every length scales with diameter, so torque capacity goes with D^5
  const q=p.D/265,g={rho:860,A:0.0111*q*q,Rp:0.118*q,Rt:0.072*q,Rs:0.072*q,ksh:0.3,f0:2.4,...p};
  g.sig=1-1.2/g.Zp;g.fk=g.f0*(1+((g.Zp+g.Zt+g.Zs)-70)/160);g.tp=Math.tan(g.ap*DEG);
  g.tt=Math.tan(g.at*DEG);g.ts=Math.tan(g.as*DEG);g.tpi=0;g.tti=Math.tan(40*DEG);g.tsi=Math.tan(-50*DEG);
  for(let i=0;i<4;i++){ // inlet angles matched to the flow at design points; deviation shrinks with blade count
    const d1=solve(g,1,0.62,0,true),d0=solve(g,1,0.25,0,true);
    g.tpi=(d1.cs-g.Rs)/d1.v;g.tti=(d1.cp-0.62*g.Rp)/d1.v;g.tsi=d0.ct/d0.v;
    g.dt=Math.abs(g.at-Math.atan(g.tti)/DEG)/g.Zt;g.ds=Math.abs(g.as-Math.atan(g.tsi)/DEG)/g.Zs;
    g.tt=Math.tan((g.at+g.dt)*DEG);g.ts=Math.tan((g.as-g.ds)*DEG);
  }
  return g;
}
function opF(g,wp,wt){ // drive: stator locked unless the fluid pushes it forward
  if(wp<1e-3||wt>=wp*0.9995)return {v:0,cp:wp*g.Rp,ct:wt*g.Rt,cs:wt*g.Rs,ws:wp,Tp:0,Tt:0,Ts:0,free:true};
  const r=solve(g,wp,Math.max(0,wt),0);
  if(r.Ts>0){const f=solve(g,wp,Math.max(0,wt),1);if(f.ws>=0)return f;}
  return r;
}
function fluid(g,wp,wt){
  if(wt<=wp){const r=opF(g,wp,wt);r.drive=true;return r;}
  const r=opF(g,wt,wp),T=r.Tp/1.6; // overrun: turbine pumps, lower capacity
  return {v:-0.8*r.v,cp:wp*g.Rp,ct:wt*g.Rt,cs:wp*g.Rs,ws:0.8*wp,Tp:-T,Tt:-T,Ts:0,free:true,drive:false};
}

/* ---------- 2. Engine: full-throttle torque at 1,000 rpm steps from 1,000 to 8,000, N·m at the flywheel ---------- */
const ENGS={
  v6:{n:'V6, 3.5 L',red:6500,c:[248,309,328,340,328,296,240,170]},
  turbo:{n:'Turbo four, 2.0 L',red:6500,c:[150,335,370,370,358,308,235,150]},
  v8:{n:'V8, 6.2 L',red:6600,c:[405,480,520,560,570,528,440,300]},
  big:{n:'Big-block, 9.4 L',red:6500,c:[600,760,850,900,880,785,640,430]}
};
const E={k:'v6',c:[...ENGS.v6.c],red:6500,pk:340};let SLP=null;
const peakOf=c=>Math.max(...c);
function engFit(){ // monotone cubic slopes (Fritsch-Carlson), so the curve never overshoots the dots
  const y=E.c,n=y.length,d=[],m=new Array(n);for(let i=0;i<n-1;i++)d.push(y[i+1]-y[i]);
  m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
  SLP=m;E.pk=peakOf(y);
}
function tFull(n){ // N·m at n rpm
  if(n<=1000)return E.c[0]*(0.58+0.42*Math.pow(Math.max(0,n)/1000,1.3));
  const q=Math.min(n,8000)/1000-1,i=Math.min(6,Math.floor(q)),t=q-i,a=E.c[i],b=E.c[i+1],u=t*t,w=u*t;
  return Math.max(0,(2*w-3*u+1)*a+(w-2*u+t)*SLP[i]+(3*u-2*w)*b+(w-u)*SLP[i+1]);
}
const tMin=n=>-E.pk*(0.035+0.015*n/1000);
function stallOf(K0){ // lowest speed at which the converter absorbs all the engine can make
  let n=400;while(n<8000&&tFull(n)>(n/K0)**2)n+=20;
  if(n>=8000)return 8000;let lo=n-20,hi=n;for(let i=0;i<20;i++){const m=(lo+hi)/2;if(tFull(m)>(m/K0)**2)lo=m;else hi=m;}return lo;
}
function metrics(g){
  const w=2000/RPMK,cur=[];let srC=null,peak=0,peakSr=0;
  for(let i=0;i<=100;i++){const sr=Math.min(i/100,0.996),r=opF(g,w,sr*w),tr=r.Tp>0?r.Tt/r.Tp:1;
    cur.push([sr,tr,sr*tr,2000/Math.sqrt(Math.max(1e-6,r.Tp))]);if(srC===null&&r.free)srC=sr;if(!r.free&&sr*tr>peak){peak=sr*tr;peakSr=sr;}}
  const r0=opF(g,w,0),K0=2000/Math.sqrt(r0.Tp);
  return {cur,TR0:r0.Tt/r0.Tp,K0,srC:srC===null?1:srC,peak:Math.max(peak,srC===null?0:srC),peakSr,stall:stallOf(K0)};
}

/* ---------- 3. Drag launch: full throttle from the line, rear-wheel drive, no lock-up ---------- */
const BOX={
  a4:{n:'4L60-E, 4-speed',g:[3.06,1.63,1.00,0.70]},
  th4:{n:'TH400, 3-speed',g:[2.48,1.48,1.00]},
  pg:{n:'Powerglide, 2-speed',g:[1.76,1.00]},
  a6:{n:'6L80, 6-speed',g:[4.03,2.36,1.53,1.15,0.85,0.67]},
  a8:{n:'ZF 8HP, 8-speed',g:[4.71,3.14,2.10,1.67,1.29,1.00,0.84,0.67]}
};
const TYRE={street:{n:'Street',mu:1.1},radial:{n:'Drag radial',mu:1.6},slick:{n:'Slick',mu:2.3}};
const V={m:1600,box:'a4',fd:3.42,dia:26,tyre:'street',rpm:2000};
const FT=0.3048,MARKS=[['60 ft',60],['330 ft',330],['1/8 mile',660],['1,000 ft',1000],['1/4 mile',1320]];
function pull(g,wt,ratio){ // steady full-throttle pull at this turbine speed: engine settles where the converter absorbs its torque
  let lo=Math.max(wt,60),hi=(E.red-40)/RPMK;if(lo>=hi)return 0;
  if(tFull(hi*RPMK)<fluid(g,hi,wt).Tp)for(let i=0;i<14;i++){const m=(lo+hi)/2;if(tFull(m*RPMK)>fluid(g,m,wt).Tp)lo=m;else hi=m;}
  return fluid(g,hi,wt).Tt*ratio;
}
function launch(g,met){
  const gs=BOX[V.box].g.filter(q=>q>0.95),r=V.dia*0.0254/2,mu=TYRE[V.tyre].mu,q=g.D/265,JE=0.17+0.13*q**5,eta=0.90,CdA=0.72,dt=0.002;
  const n0=Math.min(V.rpm,met.stall);
  let we=n0/RPMK,v=0,x=0,t=0,gi=0,ratio=gs[0]*V.fd,shift=0,from=ratio,ax=0,lag=Math.min(1,(n0/met.K0)**2/tFull(n0)),heat=0,since=0,look=0,t0=null,flash=0,knee=false,a0=0,lim=0;
  const log=[],sp=[],kmh={},pts=[];let next=0,mi=0;
  while(x<402.336&&t<40){
    const wt=v*ratio/r,f=fluid(g,we,wt),ne=we*RPMK;
    lag=Math.min(1,lag+dt/0.12);
    const N=V.m*9.81*(0.5+0.22*clamp(ax/9.81,0,2)),Fmax=mu*N,Fd=f.Tt*ratio*eta/r,over=Fd/Fmax;
    let Te=ne>E.red+150?tMin(ne):tMin(ne)+(tFull(ne)-tMin(ne))*lag;
    if(over>0.9){const hold=f.Tp+JE*we*(Math.sqrt(0.985/over)-1)/0.06;if(hold<Te){if(hold<0.97*Te)lim+=dt;Te=Math.max(hold,tMin(ne));}} // the driver only feeds in what the tyres hold
    const F=Math.min(Fd,Fmax),Meq=V.m*1.03+0.06*ratio*ratio/(r*r);
    ax=(F-0.5*1.2*CdA*v*v-(v>0.05?0.014*V.m*9.81:0))/Meq;
    const ae=(Te-f.Tp)/JE;if(t<dt*1.5)a0=Math.max(ae,60);if(ae>a0)a0=ae;
    if(!knee){flash=Math.max(flash,ne);if(t>0.1&&ae<0.15*a0)knee=true;}
    heat+=Math.max(0,f.Tp*we-f.Tt*wt)*dt;
    we=Math.max(500/RPMK,we+ae*dt);v=Math.max(0,v+ax*dt);x+=v*dt;t+=dt;since+=dt;
    if(shift>0){shift-=dt;const u=clamp(1-shift/0.16,0,1);ratio=lerp(from,gs[gi]*V.fd,u*u*(3-2*u));}
    else if(gi<gs.length-1&&since>0.35&&ne>0.62*E.red&&t>=look){look=t+0.04;const next=gs[gi+1]*V.fd; // shift when the next gear pulls harder
      if(pull(g,v*next/r,next)>pull(g,wt,ratio)){pts.push([t,ne]);from=ratio;gi++;shift=0.16;since=0;}}
    if(t0===null&&x>=FT)t0=t; // the clock starts after about 1 ft of rollout, as on a strip
    while(mi<MARKS.length&&x>=MARKS[mi][1]*FT){sp.push([t-t0,v*3.6]);mi++;}
    if(!kmh.a&&v*3.6>=100)kmh.a=t-t0;if(!kmh.b&&v*3.6>=96.56)kmh.b=t-t0;
    if(t>=next){log.push([t,ne,Math.min(wt*RPMK,99999),v*3.6,x,f.drive&&f.Tp>1?f.Tt/f.Tp:1,gi+1]);next+=0.02;}
  }
  const L=log[log.length-1];
  if(n0>0.97*met.stall)flash=n0;
  return {log,sp,t0,flash,n0,kmh:kmh.a,mph:kmh.b,slip:Math.max(0,1-L[2]/L[1]),heat:heat/1000,end:L,lim,gear:gi+1,shifts:pts,top:Math.max(...log.map(q=>q[1]))};
}
