/* ---------- 14. Interface ---------- */
let tour=null,frameN=0,dragI=-1,SAVED=null;const RV={k:'high',n:'High stall',g:null,met:null};
const setP=(id,on)=>$(id).setAttribute('aria-pressed',on?'true':'false');
const paint=el=>el.style.setProperty('--p',((el.value-el.min)/(el.max-el.min)*100)+'%');
const dirty=(...k)=>{for(const i of k.length?k:Object.keys(CV))CV[i].dirty=true;wake=4;};
const same=(a,b)=>['D','Zp','ap','Zt','at','Zs','as'].every(k=>a[k]===b[k]);
const rad=v=>`${v>0?'+':''}${v}°`;
const TOUR=[
  {d:7,set:{brake:true,lockReq:false,load:0,target:750,slow:false},cam:{},t:()=>'Idle in Drive with the brake held. The cover and impeller (amber) turn with the engine and stir the fluid, but gently. The brakes easily hold the turbine (blue).'},
  {d:8,set:{target:9999},cam:{},t:()=>`Stall test: full throttle, brake still on. The engine can only climb to ${f0(MET.stall)} rpm, where the converter absorbs all the torque it makes. All that power goes into heating the fluid.`},
  {d:8,set:{brake:false,target:3200,slow:true},cam:{zoom:1.75,fk:0.9,part:'sta',yaw:0.72,pit:0.2,cut:1},t:()=>'Brake off, in slow motion. Fluid leaves the slow turbine heading backward and hits the front of the stator blades (teal). The one-way clutch locks, its rollers turn red, and the stator turns the fluid forward again.'},
  {d:8,set:{load:0},cam:{zoom:1.75,fk:0.9,part:'sta',yaw:0.72,pit:0.2,cut:1},t:()=>`At about ${f0(MET.srC*100)}% of impeller speed the fluid arrives from behind the stator blades instead. The rollers let go and the stator spins along: torque multiplication is over.`},
  {d:6,set:{slow:false,target:2200},cam:{},t:()=>'Cruising: torque in equals torque out, and a few percent of slip turns into heat.'},
  {d:7,set:{lockReq:true},cam:{e:0,zoom:1.25,yaw:0.5},t:()=>'Lock-up, with the converter closed up. The violet piston clamps against the cover on the left, so turbine and engine turn as one. No slip, no circulation.'},
  {d:8,set:{lockReq:false,target:750},cam:{},t:()=>'Lift off. The car now drives the turbine faster than the engine turns, the flow runs backward, and the converter gives gentle engine braking.'}];
const SCEN={stall:{brake:true,lockReq:false,target:9999,load:0,slow:false},pull:{brake:false,lockReq:false,target:3000,load:2,slow:false,wt:0},cruise:{brake:false,lockReq:false,target:2200,load:0,slow:false},lock:{brake:false,lockReq:true,target:2200,load:0,slow:false},coast:{brake:false,lockReq:false,target:750,load:0,slow:false}};
let goal=null;const CAM=['yaw','pit','zoom','e','fk','cut'];
function camGo(q){if(!V3)return;const h=V3.home;goal={yaw:q.yaw??h.yaw,pit:q.pit??h.pit,zoom:q.zoom??1,e:q.e??h.e,fk:q.fk??0,cut:q.cut??0,part:q.part||null};}
function camTick(dt){if(!goal||!V3)return;const v=V3.view,k=1-Math.exp(-dt*4.5);let off=0;for(const a of CAM){v[a]+=(goal[a]-v[a])*k;off=Math.max(off,Math.abs(goal[a]-v[a]));}if(goal.part)v.fx=OFF[goal.part]*v.e;if(off<0.002){for(const a of CAM)v[a]=goal[a];goal=null;}pullUI();wake=4;}
function pullUI(){if(!V3)return;const p=$('pull');p.value=Math.round(V3.view.e*100);paint(p);const v=V3.view,h=V3.home;$('bView').hidden=view!=='3d'||(Math.abs(v.yaw-h.yaw)+Math.abs(v.pit-h.pit)+Math.abs(v.zoom-1)+v.fk+v.cut<0.02);}
function sync(){
  const r=$('rpm');r.max=E.red;S.target=clamp(S.target,700,E.red);r.value=S.target;paint(r);setP('bBrake',S.brake);setP('bLock',S.lockReq);setP('bSlow',S.slow);
  $('loadN').textContent=LOADS[S.load].n;setP('v3d',view==='3d');setP('vcut',view==='cut');$('pullBox').hidden=view!=='3d';$('cGL').style.visibility=view==='3d'&&V3?'visible':'hidden';$('hint').hidden=view!=='3d'||!V3||!!tour||!!K.pos;gripUI();$('bTour').textContent=tour?'Stop the tour':'Guided tour';$('bPause').textContent=S.paused?'Play':'Pause';pullUI();wake=4;}
function applyStep(){const st=TOUR[tour.i];S.play=null;Object.assign(S,st.set);if(view==='3d')camGo(st.cam);sync();ui();}
function tourNext(){if(!tour)return;tour.i++;tour.t=0;if(tour.i>=TOUR.length)tourEnd();else applyStep();}
function tourEnd(){if(!tour)return;tour=null;S.slow=false;camGo({});sync();ui();}
function user(){if(tour)tourEnd();if(S.play){S.play=null;S.target=clamp(S.we*RPMK,900,E.red);}}
const PH={
  idle:{c:'--mute',t:'Idle, turbine stopped',d:()=>S.brake?'The impeller stirs the fluid gently and the brakes easily hold the turbine. Release the brake and the car would creep.':`Idle puts ${uT(S.Tt)} on the turbine, not enough to move this load. Add throttle.`},
  stall:{c:'--atf',t:'Stall: most torque, no movement',d:()=>`${S.brake?'The brake holds the turbine':'The load is too heavy to move'}, so the stator is locked and output torque is ${f2(S.tr)}× engine torque. ${S.limited?`Full throttle gets no further than ${f0(S.we*RPMK)} rpm: that is the stall speed.`:''}`},
  mult:{c:'--imp',t:'Torque multiplication',d:()=>`The turbine trails the impeller by ${f0(100*(1-S.sr))}%. The stator is locked and its reaction adds ${tS()}, so the gearbox gets ${f2(S.tr)}× engine torque.`},
  coupling:{c:'--sta',t:'Coupling, 1 : 1',d:()=>`The turbine runs at ${f0(100*S.sr)}% of impeller speed. The stator freewheels, torque in equals torque out, and the ${f1(100*(1-S.sr))}% slip becomes heat.`},
  engage:{c:'--lock',t:'Lock-up clutch closing',d:()=>'The piston is pressing against the cover and slip is falling to zero.'},
  lock:{c:'--lock',t:'Lock-up, direct drive',d:()=>'The turbine is clamped to the cover: no slip, no circulation, about 100% efficiency. The fluid just turns with the housing.'},
  coast:{c:'--tur',t:'Coasting, engine braking',d:()=>`The turbine (${f0(S.wt*RPMK)} rpm) is driving the impeller (${f0(S.we*RPMK)} rpm). The flow runs backward and the stator freewheels.`}};
function ui(){
  const ne=S.we*RPMK,nt=S.wt*RPMK,ph=phase(),P=PH[ph];
  $('rpmAct').textContent=f0(ne);$('rpmLim').textContent=S.limited&&!S.play?`Full throttle, can't reach ${f0(S.target)}`:'';
  $('gNe').innerHTML=`${f0(ne)}<i>rpm</i>`;$('gTe').textContent=`${uT(S.Te)} in`;
  $('gNt').innerHTML=`${f0(nt)}<i>rpm</i>`;$('gTt').textContent=`${uT(Math.max(0,S.Tout))} out`;
  $('gSl').textContent=S.drive?`${(100*(1-S.sr)).toFixed(S.sr>0.9?1:0)}%`:'overrun';$('gSr').textContent=S.drive?`speed ratio ${f2(S.sr)}`:'turbine is faster';
  $('gTr').textContent=S.drive?`×${f2(S.tr)}`:'–';$('gTm').textContent=S.locked?'direct drive':!S.drive?'coasting':S.held?'multiplying':'no multiplication';
  $('gSt').textContent=S.locked?'Spinning':S.held?'Locked':'Free';$('gSs').textContent=S.held?`holds ${tS()}`:`${f0(S.ws*RPMK)} rpm`;
  const over=TF.c>=LIMC||TF.s>=LIMS;$('gTp').innerHTML=`${TF.c>=299?'300+':f0(uCn(TF.c))}<i>${U.us?'°F':'°C'}</i>`;$('gTs').textContent=`sump ${uC(TF.s)}`;$('tTemp').classList.toggle('hot',over);coolUI(over);
  const out=S.Pin*S.eff,brk=!S.drive&&!S.locked;
  if(brk){$('pwA').innerHTML=`Engine braking: <b>${uP(Math.max(0,-S.Tt*S.wt/1000))}</b> taken from the car`;$('pwB').textContent='';$('pwO').style.width='0%';$('pwH').style.width='0%';}
  else{$('pwA').innerHTML=`<b>${uP(out)}</b> to the gearbox, ${f0(S.eff*100)}%`;$('pwB').innerHTML=`<b>${uP(S.heat)}</b> lost as heat`;const a=S.Pin>0.05?S.eff*100:0;$('pwO').style.width=a+'%';$('pwH').style.width=(S.Pin>0.05?100-a:0)+'%';}
  const box=$('phase');$('phC').style.setProperty('--c',`var(${S.play?'--ink':P.c})`);
  if(tour){$('phT').textContent=P.t;$('phS').textContent=`Tour, step ${tour.i+1} of ${TOUR.length}`;$('phD').textContent=TOUR[tour.i].t();$('tourBtns').hidden=false;}
  else if(S.play){const q=S.play.q||[0,0,0,0,0,1,1];$('phT').textContent=S.play.done?'Across the line':`Launch, gear ${q[6]}`;$('phS').textContent='';$('phD').textContent=`${f1(q[0])} s, ${U.us?f0(q[4]/FT)+' ft':f0(q[4])+' m'}, ${uV(q[3])}. Slip ${f0(100*(1-S.sr))}%, torque ×${f2(S.tr)}. ${S.held?'Stator locked and multiplying.':'Stator freewheeling.'}`;$('tourBtns').hidden=true;}
  else{$('phT').textContent=P.t;$('phS').textContent='';$('phD').textContent=(over?`The fluid is past its limit${ph==='stall'?': let off now.':'. Ease off, lock up or fit a bigger cooler.'} `:'')+P.d()+(S.lockReq&&!S.locked&&S.lam<0.02?' Lock-up is requested. It closes above about 1,100 turbine rpm, brake off, once slip is small.':'');$('tourBtns').hidden=true;}
  // stator section
  let t,d,cl;
  if(ph==='lock'){t='Lock-up: nothing to redirect';d='With the clutch closed there is no slip, so the fluid stops circulating. The stator just turns with everything else.';cl='--lock';}
  else if(brk){t='Coasting: the flow runs backward';d='The turbine now drives the impeller, so the fluid circulates the other way and the one-way clutch lets the stator freewheel.';cl='--tur';}
  else if(S.held){t=`Stator locked, adding ${tS()}`;d=`Fluid leaves the turbine heading ${S.ct<0?'backward, against the rotation':'only slightly forward'}. The curved stator blades turn it forward before it re-enters the impeller. Turning the fluid forward pushes the stator backward, so its clutch locks it to the gearbox case. The case pushing back is where the extra torque comes from.`;cl='--atf';}
  else{t='Stator freewheeling';d=`The turbine has reached ${f0(100*S.sr)}% of impeller speed, so the fluid leaves it already moving forward. It hits the stator blades from behind, the clutch lets go, and the stator spins at ${f0(S.ws*RPMK)} rpm. With nothing pushing back, there is no extra torque.`;cl='--sta';}
  $('howT').textContent=t;$('howD').textContent=d;$('howC').style.setProperty('--c',`var(${cl})`);
  $('bal').innerHTML=S.locked?'The lock-up clutch carries all the torque. The fluid pushes on nothing.':brk?`The turbine pushes the fluid with <b>${uT(-S.Tt)}</b>, and that turns the engine: engine braking.`:
    `Forward push on the turbine <b>${uT(S.Tt)}</b> = backward push on the impeller <b>${uT(S.Tp)}</b>${S.held?` + backward push on the stator <b>${tS()}</b>`:', and nothing on the stator'}. The push on the impeller is the load the engine feels.`;
  if(CV.cN0.vis||CV.cN1.vis||CV.cN2.vis)noseText(brk);
}
/* cooling */
const boxOf=p=>U.us?`${f1(328/25.4)} × ${f1(2+0.329*p)} × ${f1(43/25.4)} in`:`328 × ${f0((2+0.329*p)*25.4)} × 43 mm`,btuK=p=>`${f0(btuOf(p)/1000)}k`;
function coolUI(over){
  const h=S.hb;if(!h)return;const p=passT(),e=settleT(S.heat,S.qg||1,S.we*RPMK,S.kmh||0),tot=Math.max(0.05,S.heat+(S.qg||0)),out=h.rad+h.air+h.box;
  const fate=p===0?'It is past the limit now.':p===null?`Hold this and it settles at ${uC(e.c)}.`:`Hold this and it is too hot in ${clockT(p)}.`;
  $('ckN').textContent=K.n?`Taking ${uP(Math.max(0,h.air))} out of the fluid. ${fate}`:`Radiator${K.rad?' only':' bypassed too'}. ${fate}`;$('ckN').classList.toggle('bad',p!==null);
  if(!CV.cHeat.vis)return;
  const up=out<tot*0.97,dn=out>tot*1.03;$('coolD').innerHTML=`Right now slip makes <b>${uP(S.heat)}</b> of heat and the gears add ${uP(S.qg||0)}. ${out<0?'The warm radiator is even heating the fluid.':`The coolers and the case take away <b>${uP(out)}</b>`}${out<0?'':up?', less than what goes in, so the fluid keeps heating up.':dn?', more than what goes in, so the fluid is cooling down.':'. That is in balance, so the temperature holds.'}`;
  const parts=[['hA',h.air],['hR',h.rad],['hB',h.box],['hF',tot-Math.max(0,h.air)-Math.max(0,h.rad)-Math.max(0,h.box)]],sum=parts.reduce((a,q)=>a+Math.max(0,q[1]),0)||1;for(const [i,v] of parts){$(i).style.width=Math.max(0,v)/sum*100+'%';$(i+'t').textContent=i==='hR'&&v<-0.05?'warms it':uP(Math.max(0,v));}
  const km=160000*2**(-Math.max(0,(e.s*1.8+32-175))/20);$('heatD').textContent=p===null?`Held like this, the fluid leaves the converter at ${uC(e.c)} and the sump sits at ${uC(e.s)}. ${e.s>OKS?`Above ${uC(OKS)} it ages fast: by the usual rule it would last about ${U.us?f0(km/1609.34/100)*100+' miles':''}${U.us?'':NF.format(km>5000?Math.round(km/1000)*1000:Math.round(km/100)*100)+' km'}.`:'That is inside the normal range.'}`:p===0?`The fluid is already past its limit. ${S.wt*RPMK<20&&S.heat>20?'Lift off the throttle, then let it idle in neutral to cool.':'Cut the slip now: drop a gear, lock up, or ease off the throttle.'}`:S.wt*RPMK<20&&S.heat>20?`In a stall the heat arrives far faster than any cooler can take it away. The fluid passes the limit in about ${clockT(Math.max(p,1))} with or without the air cooler. That is why a stall test is kept to about 5 seconds.`:`Held like this, the fluid passes its limit in about ${clockT(Math.max(p,1))}. Less slip is the best fix: rev higher in a lower gear, lock up, or use a tighter converter.`;
  CV.cHeat.dirty=true;
}
function coolSet(){for(const i of ['ck','cn']){$(i).value=K.n;paint($(i));}$('ock').textContent=K.n?`${K.n} plates`:'none';$('ocn').textContent=K.n?`${K.n} plates`:'none';$('ocs').textContent=K.n?`Rated ${f0(Math.round(btuOf(K.n)/100)*100)} BTU/h (${f1(btuOf(K.n)/3412.14)} kW), about ${boxOf(K.n)}${K.n>28?'. That is more than a single 28-plate core, so think of two coolers':''}`:'The gearbox relies on the radiator tank alone';$('ca').value=K.air;paint($('ca'));$('oca').textContent=uC(K.air);
  for(const [i,on] of [['fOn',K.fan],['fOff',!K.fan],['rOn',K.rad],['rOff',!K.rad]])setP(i,on);needUI();ui();wake=4;}
let HQ=[],hqT=0;const HT={};
function heatJobs(all){ // heat each converter makes in each job, one converter at a time so sliders stay smooth
  const l=[['mine',D]];if(SAVED)l.push(['saved',SAVED]);if(all||!HT.stock)for(const k in CONV)l.push([k,CONV[k]]);else for(const q of HQ)if(CONV[q[0]])l.push(q);HQ=l;clearTimeout(hqT);hqT=setTimeout(nextHeat,220);}
function nextHeat(){const q=HQ.shift();if(!q){needUI();return;}const g=q[0]==='mine'?G:design({...DEF,...q[1]}),m=q[0]==='mine'?MET:metrics(g);HT[q[0]]=JOBS.map(j=>j.f(g,m));if(q[0]==='mine')needUI();hqT=setTimeout(nextHeat,12);}
function needUI(){
  const rows=[['mine','Your design',D.D]];if(SAVED)rows.push(['saved','Saved design',SAVED.D]);for(const k in CONV)rows.push([k,CONV[k].n,CONV[k].D]);if(!HT.mine)return;
  $('need').innerHTML=`<table><thead><tr><th>Converter</th>${JOBS.map(j=>`<th>${j.n}</th>`).join('')}</tr></thead><tbody>${rows.map(([k,n,d])=>`<tr class="${k==='mine'?'me':''}"><th>${n}<small>${f0(d)} mm</small></th>${JOBS.map((j,i)=>{const h=HT[k]&&HT[k][i];if(!h)return '<td>…</td>';const r=sizeOf(h,j.kmh,j.max),ok=r.p>=0&&K.n>=r.p;
    return r.p<0?`<td><span class="cell no"><b>Over 40</b><small>${uP(h.q)}<span class="big-only"> heat</span></small></span></td>`:`<td><button class="cell${ok?' ok':''}" data-n="${r.p}" aria-label="${n}, ${j.n}: ${r.p?r.p+' plates':'no air cooler needed'}${ok?', covered':''}"><b>${r.p||'None'}</b><small>${r.p?btuK(r.p)+' BTU<span class="big-only">/h</span>':'needed'}</small></button></td>`;}).join('')}</tr>`).join('')}</tbody></table>`;
  const lk=sizeOf({q:0,out:37.7,n:2000},50).p,dr=HT.mine[3],d1=sizeOf(dr,5,80).p,d2=K.rad?sizeOf(dr,5,80,{...K,rad:false}).p:-1;$('needC').textContent=`Fewest plates that keep the sump at or below ${uC(OKS)}, the top of its normal range, with ${uC(K.air)} outside, ${K.fan?'the fan on':'no fan'} and lock-up open. For the strip the target is ${uC(80)}, so every pass starts alike. Shaded sizes are covered by the cooler you have fitted. Tap a size to fit it.`;
  $('needN').textContent=`Traffic: stop and go at ${uV(15)}. Highway: a steady ${uV(100)}. Towing uphill: ${uV(50)} with ${uT(180)} at the turbine. Drag strip: a pass every 10 minutes, with 10 seconds on the brake first and the engine idling in between.`;
  $('needL').textContent=lk<0?'':`With lock-up closed the converter makes no heat, and the same climb needs ${lk?`only ${lk} plate${lk>1?'s':''}`:'no air cooler'} with any of these converters.`+(d2>=0&&(d1<0||d2<d1)?` At the strip, bypassing the warm radiator tank cuts your design from ${d1<0?'over 40':d1} to ${d2} plates.`:'');
}
function skipAhead(sec){const n=S.we*RPMK,m=(D.D/265)**3;for(let t=0;t<sec;t+=0.5)heatStep(TF,S.heat,S.qg||1,n,S.kmh||0,0.5,K,m);TF.c=Math.min(TF.c,300);TF.s=Math.min(TF.s,250);ui();wake=4;}

function noseText(brk){
  const off=k=>{const q=noseOf(k);return {q,a:f0(Math.abs(q.aw-q.ab)/DEG)};};
  if(S.locked||brk||S.v<0.05){const m=S.locked?'No slip, so no fluid comes at this blade.':brk?'The flow runs the other way while coasting.':'Hardly any flow.';for(const i of [0,1,2])$('nT'+i).textContent=m;return;}
  let {q,a}=off(0);$('nT0').textContent=q.flat?`The fluid slides in cleanly, then the curve turns it backward. That pushes the turbine forward with ${uT(S.Tt)}.`:q.inc>0?`The fluid hits the back of the nose, ${a}° off, and the curve then turns it backward. Both push the turbine forward, ${uT(S.Tt)} in total.`:`The fluid hits the front of the nose, ${a}° off, which costs a little. The curve still turns it backward, so the turbine is pushed forward with ${uT(S.Tt)}.`;
  ({q,a}=off(1));$('nT1').textContent=!S.held?`The fluid comes from behind and carries the blade along. The clutch is open, so the stator just spins at ${f0(S.ws*RPMK)} rpm.`:q.inc<0&&!q.flat?`The blade stands still. Fluid from the turbine hits the front of the nose, ${a}° off. Turning it forward pushes the blade backward, and the case holds ${tS()}.`:`The blade stands still. Its curve turns the fluid forward, which pushes the blade backward. The clutch locks and the case holds ${tS()}.`;
  ({q,a}=off(2));$('nT2').textContent=q.flat?`The fluid slides in cleanly: the nose is shaped for this speed ratio. Speeding the fluid up loads the engine with ${uT(S.Tp)}.`:q.inc>0?`The stator has turned the fluid forward, so it hits the back of the nose, ${a}° off, and helps a little. Speeding it up again still loads the engine with ${uT(S.Tp)}.`:`The blade runs into slower fluid, front of the nose first, ${a}° off. Speeding that fluid up loads the engine with ${uT(S.Tp)}.`;
}

/* design lab */
function setRival(){const q=RV.k==='saved'&&SAVED?SAVED:CONV[RV.k];if(!q||RV.k==='none'){RV.k='same';}
  const src=RV.k==='same'?D:q;RV.n=RV.k==='saved'?'Saved design':RV.k==='same'?'':CONV[RV.k].n;RV.d=src;RV.g=design({...DEF,...src});RV.met=metrics(RV.g);}
function rivalMenu(){const o=Object.keys(CONV).map(k=>[k,CONV[k].n]);if(SAVED)o.push(['saved','Saved design']);o.push(['none','Nothing']);$('rival').innerHTML=o.map(([k,n])=>`<option value="${k}">${n}</option>`).join('');$('rival').value=RV.k==='same'?'none':RV.k;}
const pkRpm=()=>{let b=0,n=1000;for(let q=800;q<=E.red;q+=50){const t=tFull(q);if(t>b){b=t;n=q;}}return n;};
const pkPow=()=>{let b=0,n=0;for(let q=1000;q<=E.red;q+=50){const p=tFull(q)*q/RPMK/1000;if(p>b){b=p;n=q;}}return [b,n];};
function placeDots(){const c=CV.cStall;if(!c||!c.w)return;const {X,Y}=stallBox(c);document.querySelectorAll('.hdl').forEach((b,i)=>{const n=(i+1)*1000;b.hidden=n>=E.red+1000;b.style.left=X(n)+'px';b.style.top=Y(E.c[i])+'px';b.setAttribute('aria-valuenow',Math.round(uTn(E.c[i])));b.setAttribute('aria-valuetext',uT(E.c[i]));});}
function designUI(){
  for(const k of ['D','Zp','ap','Zt','at','Zs','as']){const el=$(k);el.value=D[k];paint(el);}
  $('oD').textContent=uD(D.D);$('oZp').textContent=D.Zp;$('oZt').textContent=D.Zt;$('oZs').textContent=D.Zs;
  $('oap').textContent=rad(D.ap)+(D.ap>0?' forward':D.ap<0?' back':' radial');$('oat').textContent=rad(D.at);$('oas').textContent=rad(D.as);
  const tp=$('Tpk');tp.max=Math.max(1200,Math.ceil(E.pk));tp.value=E.pk;paint(tp);$('oTpk').textContent=uT(E.pk);$('eng').value=E.k;
  const [pw,pn]=pkPow(),tn=pkRpm();$('engNote').textContent=`${uP(pw)} at ${f0(pn)} rpm. Drag the amber dots on the chart to match your own engine.`;
  $('rSt').textContent=MET.stall>=7990?'8,000+':f0(MET.stall);$('rTr').textContent=`${f2(MET.TR0)} : 1`;$('rK').textContent=uKn(MET.K0);$('rKu').textContent=uKs();$('rCp').textContent=MET.srC>=0.99?'none':f2(MET.srC);$('rPe').textContent=`${f0(MET.peak*100)}%`;
  const lo=tn-700,hi=tn-500,g=MET.stall<lo?`${f0(lo-MET.stall)} rpm below`:MET.stall>hi?`${f0(MET.stall-hi)} rpm above`:'inside';
  $('stallCap').textContent=`The lines cross where the converter absorbs everything the engine makes: ${MET.stall>=7990?'beyond 8,000':f0(MET.stall)} rpm. For a performance build, a common target is 500 to 700 rpm below the torque peak, here ${f0(lo)} to ${f0(hi)} rpm. This one is ${g} that range.`;
  $('curD').textContent=`Held still, the turbine gets ${f2(MET.TR0)}× engine torque. The gain fades as the turbine speeds up and is gone at a speed ratio of ${f2(MET.srC)}, where the stator lets go. Beyond that, efficiency simply equals the speed ratio.`+(RV.k==='same'?'':` Dashed: ${RV.n}, ${f2(RV.met.TR0)}× and stall at ${RV.met.stall>=7990?'over 8,000':f0(RV.met.stall)} rpm.`);
  $('curveNote').innerHTML=`<b>Could the impeller blade be shaped to catch the fluid from behind at every speed?</b> No. Its nose already leans back ${f0(-Math.atan(G.tpi)/DEG)}°, so the fluid slides in cleanly at a speed ratio of about 0.6. The direction the fluid arrives from keeps changing as the turbine speeds up, and one fixed shape can only match one speed ratio.`;
  placeDots();dirty();
}
let lauT=0,engDirty=true;
function rebuild(geo=true){G=design(D);MET=metrics(G);ROLL=null;setRival();if(geo&&V3)V3.build();fitYMsoon();designUI();clearTimeout(lauT);lauT=setTimeout(runLaunch,70);heatJobs(engDirty);engDirty=false;keep();}
function fitYMsoon(){if(dragI<0)fitYM();}
function engChanged(){engFit();engDirty=true;rebuild(false);sync();}

/* launch */
function runLaunch(){
  LB=launch(G,MET);LA=RV.k==='same'?null:launch(RV.g,RV.met);const A=LA,B=LB,me='Your design',cell=(q,i,s)=>q&&q.sp[i]?(s?uV(q.sp[i][1]).replace(/\s.*/,''):f2(q.sp[i][0])):'–',unit=U.us?'mph':'km/h';
  const win=(i)=>{if(!A||!A.sp[i]||!B.sp[i])return [0,0];const d=A.sp[i][0]-B.sp[i][0];return [d<-0.004,d>0.004];};
  const rows=[];MARKS.forEach(([n],i)=>{const [wa,wb]=win(i),et=i===4;rows.push(`<tr class="${et?'et':''}"><td>${n}</td>${A?`<td class="${wa?'win':''}">${cell(A,i)}</td>`:''}<td class="${wb?'win':''}">${cell(B,i)}</td></tr>`);if(i===2||i===4)rows.push(`<tr class="${i===4?'sep0':''}"><td>${unit}</td>${A?`<td>${cell(A,i,1)}</td>`:''}<td>${cell(B,i,1)}</td></tr>`);});
  const ex=(n,f,k)=>`<tr class="${k||''}"><td>${n}</td>${A?`<td>${f(A)}</td>`:''}<td>${f(B)}</td></tr>`;
  rows.push(ex(U.us?'0–60 mph':'0–100 km/h',q=>{const t=U.us?q.mph:q.kmh;return t?f1(t):'–';},'sep'),...(B.lim<0.25||(A&&A.lim<0.25)?[ex('Flash, rpm',q=>q.lim<0.25?f0(q.flash):'–')]:[]),ex('Finish slip',q=>f1(q.slip*100)+'%'),ex('Heat in fluid',q=>f0(q.heat)+' kJ'));
  $('slip').innerHTML=`<table><thead><tr><th>Seconds</th>${A?`<th><b>${RV.n}</b>${f0(RV.d.D)} mm</th>`:''}<th><b>${me}</b>${f0(D.D)} mm</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
  let h='Launch it',s='';
  if(A&&A.sp[4]&&B.sp[4]){const d=A.sp[4][0]-B.sp[4][0],q=A.sp[0][0]-B.sp[0][0];
    h=Math.abs(d)<0.015?`Your design and ${RV.n}: a dead heat`:d>0?`Your design beats ${RV.n} by ${f2(d)} s`:`${RV.n} beats your design by ${f2(-d)} s`;
    s=(Math.abs(q)<0.01?'Level at 60 ft. ':`${q>0?'Your design':RV.n} is ${f2(Math.abs(q))} s quicker to 60 ft. `)+`At the finish yours slips ${f1(B.slip*100)}% and ${RV.n} ${f1(A.slip*100)}%; racers aim for about 5 to 8%.`;}
  else if(B.sp[4])s=`Finish slip ${f1(B.slip*100)}%; racers aim for about 5 to 8%.`;
  const l=B.lim;if(l>0.3)s+=` The tyres are the limit for ${f1(l)} s of the launch, so extra torque there is wasted.${V.tyre==='slick'?'':' Try stickier tyres.'}`;
  $('lauH').textContent=h;$('lauD').textContent=s;$('legR').textContent=RV.k==='same'?'':`${RV.n}, engine and turbine`;$('legR').parentElement.hidden=RV.k==='same';dirty('cLog');
}
function carUI(){
  for(const [id,k] of [['vm','m'],['vf','fd'],['vd','dia'],['vr','rpm']]){$(id).value=V[k];paint($(id));}
  $('ovm').textContent=U.us?`${f0(V.m*2.20462)} lb`:`${f0(V.m)} kg`;$('ovf').textContent=`${f2(V.fd)} : 1`;$('ovd').textContent=`${V.dia} in`;$('ovr').textContent=V.rpm>=MET.stall?`full stall, ${f0(MET.stall)} rpm`:`${f0(V.rpm)} rpm`;$('vb').value=V.box;
  document.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===V.tyre));
}
function carChanged(){carUI();clearTimeout(lauT);lauT=setTimeout(runLaunch,60);heatJobs(true);keep();}
function playTick(dt){const p=S.play,L=p.log;p.t+=dt;const q=p.t/0.02,i=Math.min(L.length-2,q|0),f=clamp(q-i,0,1),a=L[i],b=L[i+1],m=a.map((v,j)=>lerp(v,b[j],f));m[6]=a[6];p.q=m;p.done=q>=L.length-1;
  S.we=m[1]/RPMK;S.wt=Math.min(m[2],m[1]*1.2)/RPMK;S.locked=false;S.lam=0;const r=fluid(G,S.we,S.wt);settle(r,Math.max(r.Tp,0),0,dt);S.limited=false;if(p.t>L[L.length-1][0]+2.5){S.play=null;S.target=2200;S.load=0;S.brake=false;S.lockReq=false;sync();}
  if(CV.cLog.vis&&frameN%2===0)CV.cLog.dirty=true;}

/* what the viewer set is kept in this browser and across new versions of the page */
const KEY='tc-sim-2',snap=()=>({D:{...D},E:{k:E.k,c:[...E.c],red:E.red},V:{...V},us:U.us,rk:RV.k,sv:SAVED,target:S.target,load:S.load,K:{...K}});
let keepT=0;function keep(){clearTimeout(keepT);keepT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(snap()));}catch(e){}},500);}
const LIM={D:[200,310],Zp:[12,40],ap:[-30,30],Zt:[12,40],at:[-75,-35],Zs:[5,25],as:[10,65]};
const okD=q=>q&&Object.keys(LIM).every(k=>Number.isFinite(q[k])&&q[k]>=LIM[k][0]&&q[k]<=LIM[k][1]);
function restore(q){ // take back only what still makes sense
  if(!q||typeof q!=='object')return;const pick=o=>Object.fromEntries(Object.keys(LIM).map(k=>[k,o[k]]));
  if(okD(q.D))Object.assign(D,pick(q.D));if(okD(q.sv))SAVED=pick(q.sv);
  if(q.E&&Array.isArray(q.E.c)&&q.E.c.length===8&&q.E.c.every(v=>Number.isFinite(v)&&v>=0&&v<3000)&&q.E.red>=3000&&q.E.red<=8000){E.c=q.E.c.slice();E.red=q.E.red;E.k=ENGS[q.E.k]?q.E.k:'own';}
  if(q.V){for(const [k,a,b] of [['m',700,2500],['fd',2.5,5.2],['dia',22,33],['rpm',800,8000]])if(q.V[k]>=a&&q.V[k]<=b)V[k]=q.V[k];if(BOX[q.V.box])V.box=q.V.box;if(TYRE[q.V.tyre])V.tyre=q.V.tyre;}
  if(q.K){if(q.K.n>=0&&q.K.n<=NMAX)K.n=Math.round(q.K.n);if(q.K.air>=0&&q.K.air<=55)K.air=q.K.air;if(Array.isArray(q.K.pos)&&q.K.pos.length===2&&q.K.pos.every(v=>Number.isFinite(v)&&Math.abs(v)<=6))K.pos=q.K.pos.slice();K.fan=q.K.fan!==false;K.rad=q.K.rad!==false;}
  U.us=!!q.us;if(CONV[q.rk]||q.rk==='same'||(q.rk==='saved'&&SAVED))RV.k=q.rk;if(LOADS[q.load])S.load=q.load;if(q.target>=700&&q.target<=8000)S.target=q.target;
}

/* events */
function bind(){
  $('rpm').addEventListener('input',e=>{user();S.target=+e.target.value;paint(e.target);wake=4;keep();});
  $('bBrake').onclick=()=>{user();S.brake=!S.brake;sync();};$('bLock').onclick=()=>{user();S.lockReq=!S.lockReq;sync();};$('bSlow').onclick=()=>{S.slow=!S.slow;sync();};
  $('bLoad').onclick=()=>{user();S.load=(S.load+1)%LOADS.length;sync();keep();};
  $('bPause').onclick=()=>{S.paused=!S.paused;sync();};
  $('v3d').onclick=()=>{view='3d';if(!V3)load3D();sync();};$('vcut').onclick=()=>{view='cut';sync();};
  $('pull').addEventListener('input',e=>{if(!V3)return;goal=null;V3.view.e=e.target.value/100;V3.view.fk=V3.view.cut=0;paint(e.target);pullUI();wake=4;});
  $('bView').onclick=()=>camGo({e:V3.view.e});
  $('bTour').onclick=()=>{if(tour){tourEnd();return;}tour={i:0,t:0};view='3d';applyStep();$('stage').scrollIntoView({behavior:'smooth',block:'start'});};$('tNext').onclick=tourNext;$('tStop').onclick=tourEnd;
  document.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{user();Object.assign(S,SCEN[b.dataset.s]);if(b.dataset.s==='coast'&&S.wt*RPMK<1500){S.wt=S.we=2400/RPMK;}sync();});
  for(const k of Object.keys(LIM))$(k).addEventListener('input',e=>{D[k]=+e.target.value;rebuild(k!=='D');});
  document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const q=CONV[b.dataset.p];for(const k in LIM)D[k]=q[k];rebuild();carUI();});
  $('rival').onchange=e=>{RV.k=e.target.value==='none'?'same':e.target.value;rebuild(false);};
  $('bSave').onclick=()=>{SAVED=Object.fromEntries(Object.keys(LIM).map(k=>[k,D[k]]));RV.k='saved';rebuild(false);rivalMenu();flash('bSave','Saved');};
  $('bCopy').onclick=()=>{const [pw,pn]=pkPow(),t=['Torque converter spec (simulated)',`Diameter ${uD(D.D)}`,`Impeller ${D.Zp} blades, exit ${rad(D.ap)}`,`Turbine ${D.Zt} blades, exit ${rad(D.at)}`,`Stator ${D.Zs} blades, exit ${rad(D.as)}`,`Stall torque ratio ${f2(MET.TR0)} : 1`,`K-factor ${f0(MET.K0)} rpm/√N·m = ${f0(MET.K0*1.164397)} rpm/√lb·ft`,`Coupling point ${f2(MET.srC)}`,`Engine ${uT(E.pk)} peak at ${f0(pkRpm())} rpm, ${uP(pw)} at ${f0(pn)} rpm`,`Predicted stall ${f0(MET.stall)} rpm`].join('\n');
    Promise.resolve().then(()=>navigator.clipboard.writeText(t)).then(()=>flash('bCopy','Copied'),()=>flash('bCopy','Copy blocked'));};
  $('bFit').onclick=()=>{const n=pkRpm()-600,K=n/Math.sqrt(tFull(n));D.D=Math.round(clamp(D.D*(MET.K0/K)**0.4,200,310));rebuild();carUI();};
  $('eng').onchange=e=>{const q=ENGS[e.target.value];if(q){E.k=e.target.value;E.c=[...q.c];E.red=q.red;engChanged();carUI();}else E.k='own';};
  $('Tpk').addEventListener('input',e=>{const f=+e.target.value/E.pk;E.c=E.c.map(v=>v*f);engChanged();carUI();});
  $('bDy').onclick=()=>{const p=[];for(const l of $('dy').value.split(/\n/)){const n=(l.replace(/\b(\d{1,3}),(\d{3})\b/g,'$1$2').match(/\d+(\.\d+)?/g)||[]).map(Number);if(n.length>1&&n[0]>=500&&n[0]<=12000&&n[1]>0&&n[1]<3000)p.push([n[0],U.us?n[1]/0.737562:n[1]]);}
    p.sort((a,b)=>a[0]-b[0]);if(p.length<3){$('dyMsg').textContent='Needs at least three lines like "3000 355".';return;}
    const a=p[0],z=p[p.length-1];E.c=E.c.map((_,i)=>{const n=(i+1)*1000;if(n<=a[0])return a[1]*(0.7+0.3*n/a[0]);if(n>=z[0])return Math.max(z[1]*0.4,z[1]*(1-0.14*(n-z[0])/1000));const j=p.findIndex(q=>q[0]>=n),l=p[j-1],r=p[j];return lerp(l[1],r[1],(n-l[0])/(r[0]-l[0]||1));});
    E.red=clamp(Math.round(z[0]/100)*100,3000,8000);E.k='own';engChanged();carUI();$('dyMsg').textContent=`${p.length} points used, up to ${f0(E.red)} rpm.`;};
  for(const [id,k] of [['vm','m'],['vf','fd'],['vd','dia'],['vr','rpm']])$(id).addEventListener('input',e=>{V[k]=+e.target.value;carChanged();});
  $('vb').onchange=e=>{V.box=e.target.value;carChanged();};document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{V.tyre=b.dataset.t;carChanged();});
  $('bPlay').onclick=()=>{if(!LB)return;if(tour)tourEnd();S.brake=false;S.lockReq=false;S.play={log:LB.log,t:0};view='3d';sync();$('stage').scrollIntoView({behavior:'smooth',block:'start'});};
  for(const i of ['ck','cn'])$(i).addEventListener('input',e=>{K.n=+e.target.value;coolSet();keep();});$('ca').addEventListener('input',e=>{K.air=+e.target.value;coolSet();keep();});
  for(const [i,k,v] of [['fOn','fan',true],['fOff','fan',false],['rOn','rad',true],['rOff','rad',false]])$(i).onclick=()=>{K[k]=v;coolSet();keep();};
  $('need').addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(b){K.n=+b.dataset.n;coolSet();keep();}});$('bSkip').onclick=()=>skipAhead(300);$('bCold').onclick=()=>{TF.c=88;TF.s=82;ui();wake=4;};
  const units=us=>{U.us=us;setP('uM',!us);setP('uU',us);$('dyU').textContent=uTs();fitYM();designUI();carUI();runLaunch();coolSet();keep();};$('uM').onclick=()=>units(false);$('uU').onclick=()=>units(true);
  // amber dots: drag, or arrow keys
  const box=$('stallBox');for(let i=0;i<8;i++){const b=document.createElement('button');b.className='hdl';b.type='button';b.setAttribute('role','slider');b.setAttribute('aria-label',`Engine torque at ${f0((i+1)*1000)} rpm`);b.setAttribute('aria-valuemin','0');b.setAttribute('aria-valuemax','2000');box.append(b);
    const set=t=>{E.c[i]=clamp(t,5,2400);E.k='own';engChanged();};
    b.addEventListener('pointerdown',e=>{dragI=i;b.classList.add('on');b.setPointerCapture(e.pointerId);e.preventDefault();b.focus({preventScroll:true});});
    b.addEventListener('pointermove',e=>{if(dragI!==i)return;const c=CV.cStall,g=stallBox(c),y=e.clientY-c.el.getBoundingClientRect().top;set((1-(y-g.m.t)/g.H)*YM);});
    const up=()=>{if(dragI!==i)return;dragI=-1;b.classList.remove('on');fitYM();placeDots();dirty('cStall');carUI();};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);
    b.addEventListener('keydown',e=>{const d={ArrowUp:5,ArrowRight:5,ArrowDown:-5,ArrowLeft:-5,PageUp:25,PageDown:-25}[e.key];if(d){e.preventDefault();set(E.c[i]+d);}});}
  // the cooler: drag it, nudge it with the arrow keys, double-click to put it back
  const gr=$('grip');let gp=null;gr.addEventListener('pointerdown',e=>{if(!V3)return;gp=[e.clientX,e.clientY];gr.setPointerCapture(e.pointerId);gr.classList.add('on');goal=null;e.preventDefault();});
  gr.addEventListener('pointermove',e=>{if(!gp)return;V3.coolDrag(e.clientX-gp[0],e.clientY-gp[1]);gp=[e.clientX,e.clientY];$('hint').style.opacity=0;pullUI();wake=4;});
  const gu=()=>{if(!gp)return;gp=null;gr.classList.remove('on');V3.coolDrop();keep();wake=4;};gr.addEventListener('pointerup',gu);gr.addEventListener('pointercancel',gu);
  gr.ondblclick=$('ckB').onclick=()=>{K.pos=null;V3.coolDrop();gripUI();keep();wake=4;};
  gr.addEventListener('keydown',e=>{const d={ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,-14],ArrowDown:[0,14]}[e.key];if(d&&V3){e.preventDefault();V3.coolDrag(...d);V3.coolDrop();pullUI();keep();wake=4;}});
  // turn, pinch and keys on the 3D view
  const el=$('cHero'),pt=new Map();let pin=0;
  el.addEventListener('pointerdown',e=>{if(view!=='3d'||!V3)return;pt.set(e.pointerId,[e.clientX,e.clientY]);el.setPointerCapture(e.pointerId);goal=null;pin=0;});
  el.addEventListener('pointermove',e=>{const p=pt.get(e.pointerId);if(!p)return;const v=V3.view,dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;
    if(pt.size===1){v.yaw-=dx*0.0085;v.pit=clamp(v.pit+dy*0.007,-1.3,1.3);$('hint').style.opacity=0;}else{const [a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pin)v.zoom=clamp(v.zoom*d/pin,0.7,4);pin=d;}pullUI();wake=4;});
  const end=e=>{pt.delete(e.pointerId);pin=0;};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  el.addEventListener('wheel',e=>{if(!e.ctrlKey||!V3||view!=='3d')return;e.preventDefault();V3.view.zoom=clamp(V3.view.zoom*Math.exp(-e.deltaY*0.01),0.7,4);pullUI();wake=4;},{passive:false});
  el.addEventListener('keydown',e=>{if(!V3||view!=='3d')return;const k={ArrowLeft:[-0.12,0,1],ArrowRight:[0.12,0,1],ArrowUp:[0,0.1,1],ArrowDown:[0,-0.1,1],'+':[0,0,1.12],'=':[0,0,1.12],'-':[0,0,0.89]}[e.key];if(!k)return;e.preventDefault();goal=null;const v=V3.view;v.yaw+=k[0];v.pit=clamp(v.pit+k[1],-1.3,1.3);v.zoom=clamp(v.zoom*k[2],0.7,4);pullUI();wake=4;});
}
/* A finger scrolling the page across a slider must not change it: on touch, a slider answers to a sideways drag or a tap only */
let touch=null;const onSlider=(type,fn)=>addEventListener(type,fn,true),slideTo=(el,v)=>{if(el.value===v)return;el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));};
onSlider('pointerdown',e=>{const el=e.target;touch=e.pointerType!=='mouse'&&el.matches&&el.matches('input[type=range]')?{el,id:e.pointerId,x:e.clientX,y:e.clientY,was:el.value,tapped:null,drag:false}:null;});
onSlider('pointermove',e=>{if(touch&&e.pointerId===touch.id){const dx=Math.abs(e.clientX-touch.x),dy=Math.abs(e.clientY-touch.y);if(dx>6&&dx>dy)touch.drag=true;}});
onSlider('input',e=>{if(!touch||touch.drag||e.target!==touch.el)return;touch.tapped=touch.el.value;touch.el.value=touch.was;e.stopImmediatePropagation();}); // not decided yet: hold the old value
onSlider('pointerup',e=>{if(!touch||e.pointerId!==touch.id)return;const q=touch;touch=null;if(!q.drag&&q.tapped!==null)slideTo(q.el,q.tapped);});
onSlider('pointercancel',e=>{if(!touch||e.pointerId!==touch.id)return;const q=touch;touch=null;slideTo(q.el,q.was);}); // the browser took the finger for scrolling
function flash(id,t){const b=$(id),o=b.dataset.o||(b.dataset.o=b.textContent);b.textContent=t;clearTimeout(b._t);b._t=setTimeout(()=>{b.textContent=o;},1600);}

/* ---------- 15. Start ---------- */
let asked=false;
function load3D(){if(asked)return;asked=true;const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';s.onload=()=>{V3=make3D($('cGL'));if(!V3){no3D();return;}
    if(CV.cHero.w<520){V3.view.e=V3.home.e=0.7;}V3.theme();V3.build();fitCanvas(CV.cHero);sync();};s.onerror=no3D;document.head.append(s);}
function no3D(){view='cut';$('v3d').disabled=true;$('v3d').textContent='3D not available';sync();}
let last=0,lastUI=0,slowF=0;
function draw(){
  frameN++;const run=!S.paused,go=(id,fn,every)=>{const c=CV[id];if((c.vis||!c.once)&&c.w>0&&(c.dirty||(every&&run&&frameN%every===0))){c.dirty=false;c.once=true;fn(c);}};
  go('cHero',drawHero,1);go('cCas',drawCas,1);go('cClu',drawClu,1);for(let i=0;i<3;i++)go('cN'+i,c=>drawNose(c,i),1);go('cStall',drawStall,3);go('cCur',drawCur,3);go('cLog',drawLog,0);go('cHeat',drawHeat,0);
}
function frame(now){
  const raw=(now-last)/1000,dt=Math.min(0.05,Math.max(0,raw));last=now;camTick(dt);
  if(!S.paused){const sd=dt*(S.slow?0.25:1);
    if(S.play)playTick(sd);else{const n=Math.max(1,Math.ceil(sd/0.004));for(let i=0;i<n;i++)step(sd/n);}
    S.k=0.012/(1+Math.max(S.we,S.wt)*0.002);S.aI+=S.we*S.k*sd;S.aT+=S.wt*S.k*sd;S.aS+=S.ws*S.k*sd;S.uR+=((S.held?0.76:0.26)-S.uR)*Math.min(1,sd*8);
    if(V3&&CV.cHero.vis&&view==='3d')V3.move(sd);else flat(sd);if(CV.cCas.vis)rollMove(sd);if(CV.cN0.vis||CV.cN2.vis)for(let i=0;i<3;i++){const q=noseOf(i);NZ[i]+=Math.hypot(q.w,q.v)*S.k*sd*900;}
    if(tour){tour.t+=dt;if(tour.t>=TOUR[tour.i].d)tourNext();}}
  if(!S.paused||wake>0){if(S.paused)dirtyHero();draw();if(wake>0)wake--;}
  if(now-lastUI>110){ui();lastUI=now;}
  if(V3&&CV.cHero.vis&&view==='3d'&&raw<0.5){slowF=slowF*0.95+raw*0.05;if(slowF>0.034&&dprCap>1){dprCap=dprCap>1.5?1.5:1;slowF=0.016;V3.size(CV.cHero.w,CV.cHero.h,dpr());}}
  requestAnimationFrame(frame);
}
const dirtyHero=()=>{for(const k in CV)CV[k].dirty=true;};
const PS=[];for(let i=0;i<64;i++)PS.push({s:(i+Math.random())/64,u:Math.random()*2-1,q:[NaN,NaN,NaN,NaN]});
function flat(dt){const d=S.v/0.30*S.k*dt*0.9;for(const p of PS)p.s=(p.s+d+1)%1;}
let begun=false;
function start(data){
  if(begun)return;begun=true;let q=data&&data.D?data:null;if(!q)try{q=JSON.parse(localStorage.getItem(KEY)||'null');}catch(e){}
  engFit();restore(q);engFit();
  $('eng').innerHTML=Object.keys(ENGS).map(k=>`<option value="${k}">${ENGS[k].n}</option>`).join('')+'<option value="own">My engine</option>';
  $('vb').innerHTML=Object.keys(BOX).map(k=>`<option value="${k}">${BOX[k].n}</option>`).join('');
  bind();pickTheme();for(const k in CV){visObs.observe(CV[k].el);sizeObs.observe(CV[k].el);}
  setP('uM',!U.us);setP('uU',U.us);$('dyU').textContent=uTs();rebuild(false);rivalMenu();
  for(let i=0;i<3000;i++)step(0.004);TF.c=104;TF.s=84;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){S.paused=true;}
  sync();carUI();runLaunch();coolSet();load3D();last=performance.now();requestAnimationFrame(frame);
}
const hot=window.claude&&window.claude.hot;
if(hot&&hot.snapshot)hot.snapshot(()=>snap());
if(hot&&hot.ready){hot.ready(start);setTimeout(()=>start(null),1500);}else start(hot&&hot.data);
