/* ---------- 4b. Fluid heat: converter -> radiator tank -> air cooler -> sump, and back to the converter ---------- */
// temperatures in °C, heat in kW, conductances in kW/K
const K={n:14,fan:true,rad:true,air:45,pos:null}; // plates in the air cooler, its fan, radiator tank in use, outside air, where the viewer put it (null: beside the converter)
const LIMC=149,LIMS=121,OKS=93,NMAX=40,COOL=92;    // to-cooler limit, sump limit, top of the normal sump range, coolant
const gpmOf=n=>clamp(0.6+0.65*n/1000,0.8,3);       // oil flow through the cooler, US gal/min
const uaAir=(p,gpm,wind)=>p?0.0098*p**0.62*gpm**0.40*wind:0; // fitted to Hayden's 7 to 28 plate ratings, 1 to 5 gal/min
const windOf=(kmh,fan)=>Math.max(fan?0.65:0.10,Math.min(1,(0.35*kmh/3.6/12.7)**0.6)); // share of the rated airflow effect
const btuOf=p=>{const w=0.106*5;return w*(1-Math.exp(-uaAir(p,5,1)/w))*55.56*3412.14;}; // rating as Hayden states it: 5 gal/min, oil 100 °F over air
function loopOf(n,kmh,k=K){const gpm=gpmOf(n),w=0.106*gpm,er=k.rad?1-Math.exp(-0.105*gpm**0.5/w):0,ea=1-Math.exp(-uaAir(k.n,gpm,windOf(kmh,k.fan))/w);return {w,er,ea,uc:0.012+0.0002*kmh};}
const gearLoss=(out,n)=>0.6+0.03*out+0.15*(n/3000)**2; // pump, clutch drag and gears
function settleT(q,qg,n,kmh,k=K){ // where the temperatures end up if nothing changes
  const L=loopOf(n,kmh,k),b=(1-L.ea)*(1-L.er),g=(1-L.ea)*L.er*COOL+L.ea*k.air,s=(b*q+L.w*g+qg+L.uc*k.air)/(L.w*(1-b)+L.uc);return {s,c:s+q/L.w};
}
function heatStep(T,q,qg,n,kmh,dt,k=K,mc=1){ // T: {c converter out, s sump}; returns the heat each part takes
  const L=loopOf(n,kmh,k),t1=T.c-L.er*(T.c-COOL),t2=t1-L.ea*(t1-k.air),o={rad:L.w*(T.c-t1),air:L.w*(t1-t2),box:L.uc*(T.s-k.air),hot:t1,back:t2,gpm:L.w/0.106};
  T.c+=(q+L.w*(T.s-T.c))/(12.6*mc)*dt;T.s+=(L.w*(t2-T.s)+qg-o.box)/22*dt;o.fluid=q+qg-o.rad-o.air-o.box;return o;
}
// jobs used for sizing: what the turbine must deliver, and the road speed
function engAt(g,wt,tl){let lo=Math.max(wt*1.0005,20),hi=900;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(fluid(g,m,wt).Tt>tl)hi=m;else lo=m;}return hi;}
function slipHeat(g,nt,tl){const wt=nt/RPMK,we=engAt(g,wt,tl),f=fluid(g,we,wt);return {q:(f.Tp*we-f.Tt*wt)/1000,out:f.Tt*wt/1000,n:we*RPMK};}
const JOBS=[
  {k:'town',n:'Traffic',kmh:15,f:(g)=>{const a=750/RPMK,i=fluid(g,a,0),m=slipHeat(g,900,80);return {q:0.45*i.Tp*a/1000+0.55*m.q,out:0.55*m.out,n:900};}},
  {k:'road',n:'Highway',kmh:100,f:g=>slipHeat(g,2750,60)},
  {k:'tow',n:'Towing uphill',kmh:50,f:g=>slipHeat(g,2000,180)},
  {k:'drag',n:'Drag strip',kmh:5,max:80,f:(g,m)=>{const n=Math.min(V.rpm,m.stall),w=n/RPMK,stage=10*(n/m.K0)**2*w/1000,r=launch(g,m);return {q:(stage+r.heat)/600,out:2,n:900,kj:stage+r.heat};}}
];
function sizeOf(h,kmh,max=OKS,k=K){ // fewest plates that keep the sump at or below max
  const qg=gearLoss(h.out,h.n),at=p=>settleT(h.q,qg,h.n,kmh,{...k,n:p});
  for(let p=0;p<=NMAX;p++){const t=at(p);if(t.s<=max&&t.c<=LIMC)return {p,h,t};}
  return {p:-1,h,t:at(NMAX)};
}
