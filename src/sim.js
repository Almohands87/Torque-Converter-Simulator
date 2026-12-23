/* ---------- 4. Live simulation: engine governor, turbine and road load, stator clutch, lock-up clutch, fluid heat ---------- */
const JT=2.6,TAUG=0.35;
const LOADS=[{n:'Flat road',c:25},{n:'Uphill',c:140},{n:'Towing',c:260}];
const S={we:2200/RPMK,wt:1200/RPMK,ws:0,target:2200,brake:false,lockReq:false,load:2,slow:false,paused:false,lam:0,locked:false,
  Te:0,Tp:0,Tt:0,Tc:0,Ts:0,Tout:0,sr:0,tr:1,eff:0,heat:0,thr:0,held:true,free:false,drive:true,limited:false,v:0,cp:0,ct:0,cs:0,k:0.01,
  aI:0,aT:0,aS:0,dash:0,uR:0.76};
const TF={c:95,s:84},carKmh=nt=>nt/V.fd*Math.PI*V.dia*0.0254*60/1000; // fluid leaving the converter and in the sump, °C; road speed in a 1:1 gear
function step(dt){
  const L=LOADS[S.load],wT=S.target/RPMK,ne=S.we*RPMK,nt=S.wt*RPMK,srN=S.we>1?S.wt/S.we:0,JE=0.17+0.13*(D.D/265)**5,cut=E.red-100;
  if(S.locked&&(!S.lockReq||S.brake||ne<1000||S.target<ne-300))S.locked=false;
  const allow=S.lockReq&&!S.brake&&nt>1100&&ne>1050&&srN>0.8&&S.target>=ne-300;
  S.lam=S.locked?1:allow?Math.min(1,S.lam+dt/0.6):Math.max(0,S.lam-dt/0.15);
  const loadT=w=>L.c+7*(w*RPMK/1000)**2;let Te,TL,Tc=0,f;
  if(S.locked){
    TL=loadT(S.wt);const J=JE+JT;Te=clamp(TL+J*(wT-S.we)/TAUG,tMin(ne),tFull(ne));if(ne>cut)Te=Math.min(Te,0);
    S.we=S.wt=Math.max(0,S.we+(Te-TL)/J*dt);Tc=Te-JE*(Te-TL)/J;
    f={v:0,cp:S.wt*G.Rp,ct:S.wt*G.Rt,cs:S.wt*G.Rs,ws:S.we,Tp:0,Tt:0,Ts:0,free:true,drive:true};
  }else{
    f=fluid(G,S.we,S.wt);const cap=2*E.pk*S.lam;Tc=cap>0?cap*Math.tanh((S.we-S.wt)/4):0;
    Te=clamp(f.Tp+Tc+JE*(wT-S.we)/TAUG,tMin(ne),tFull(ne));if(ne>cut)Te=Math.min(Te,0);
    S.we=Math.max(500/RPMK,S.we+(Te-f.Tp-Tc)/JE*dt);
    TL=loadT(S.wt);const drv=f.Tt+Tc;let wt=S.wt;
    if(S.brake)wt=wt>0?Math.max(0,wt+(drv-TL-4000)/JT*dt):0;
    else wt=(wt<=0&&drv<=TL)?0:Math.max(0,wt+(drv-TL)/JT*dt);
    S.wt=wt;
    if(S.lam>=1&&Math.abs(S.we-S.wt)<2.5){const w=(JE*S.we+JT*S.wt)/(JE+JT);S.we=S.wt=w;S.locked=true;}
  }
  settle(f,Te,Tc,dt);
}
function settle(f,Te,Tc,dt){ // everything the drawings and gauges read, from one operating point
  const held=!S.locked&&f.drive&&!f.free;
  if(held)S.ws=Math.max(0,S.ws-(S.ws*10+40)*dt);else S.ws+=((S.locked?S.we:f.ws)-S.ws)*Math.min(1,dt/0.35);
  S.Te=Te;S.Tp=f.Tp;S.Tt=f.Tt;S.Tc=Tc;S.drive=f.drive;S.free=f.free;S.held=held&&S.ws<1;
  S.sr=S.we>1?S.wt/S.we:0;S.v=f.v;S.cp=f.cp;S.ct=f.ct;S.cs=f.cs;
  S.tr=S.locked?1:(f.drive&&f.Tp>0.5?f.Tt/f.Tp:1);S.Ts=held?f.Tt-f.Tp:0;S.Tout=S.locked?Tc:f.Tt+Tc;
  const Pin=(f.Tp+Tc)*S.we;S.Pin=Math.max(0,Pin)/1000;
  S.heat=S.locked?0:Math.max(0,f.Tp*S.we-f.Tt*S.wt+Tc*(S.we-S.wt))/1000;
  S.eff=S.locked?1:(f.drive&&Pin>200?clamp((f.Tt+Tc)*S.wt/Pin,0,1):0);
  const n=S.we*RPMK;S.thr=clamp((Te-tMin(n))/(tFull(n)-tMin(n)),0,1);
  S.limited=S.target-n>80&&S.thr>0.985;
  S.qg=gearLoss(Math.max(0,S.Tout*S.wt/1000),n);S.kmh=S.play&&S.play.q?S.play.q[3]:carKmh(S.wt*RPMK);
  S.hb=heatStep(TF,S.heat,S.qg,n,S.kmh,dt,K,(D.D/265)**3);TF.c=Math.min(TF.c,300);TF.s=Math.min(TF.s,250);
}
function phase(){
  const ne=S.we*RPMK,nt=S.wt*RPMK;
  if(S.locked)return 'lock';if(S.lam>0.02)return 'engage';
  if(!S.drive&&nt-ne>20)return 'coast';
  if(nt<20)return ne>1150?'stall':'idle';
  return S.free?'coupling':'mult';
}
