/* ---------- 7. Theme and canvases ---------- */
const PAL={
  light:{dark:false,bg:'#ffffff',panel:'#f4f5f7',ink:'#16181c',mute:'#5c6370',line:'#dfe2e7',grid:'#e7e9ed',imp:[196,120,0],tur:[31,87,214],sta:[11,143,127],lock:[122,75,209],atf:[212,24,60],steel:[132,139,150],inkA:[22,24,28]},
  dark:{dark:true,bg:'#121417',panel:'#1b1e23',ink:'#eceef2',mute:'#a2a9b5',line:'#2c3037',grid:'#262a30',imp:[207,132,24],tur:[91,140,255],sta:[23,168,147],lock:[149,118,236],atf:[255,90,114],steel:[140,148,160],inkA:[236,238,242]}};
let C=PAL.light,V3=null,view='3d',wake=4;
const CV={};
function pickTheme(){const t=document.documentElement.getAttribute('data-theme'),dk=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);C=dk?PAL.dark:PAL.light;if(V3)V3.theme();for(const k in CV)CV[k].dirty=true;wake=4;}
const themeObs=new MutationObserver(pickTheme);themeObs.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',pickTheme);
let dprCap=2;const dpr=()=>Math.min(dprCap,window.devicePixelRatio||1);
const visObs=new IntersectionObserver(es=>{for(const e of es){const c=CV[e.target.id];if(c){c.vis=e.isIntersecting;c.dirty=true;}}wake=4;},{rootMargin:'60px'});
function fitCanvas(c){const r=c.el.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);c.w=r.width;c.h=r.height;c.el.width=Math.max(1,Math.round(r.width*d));c.el.height=Math.max(1,Math.round(r.height*d));c.ctx.setTransform(d,0,0,d,0,0);c.dirty=true;
  if(c.el.id==='cHero'&&V3&&c.w>0)V3.size(c.w,c.h,dpr());if(c.el.id==='cStall')placeDots();wake=4;}
const sizeObs=new ResizeObserver(es=>{for(const e of es){const c=CV[e.target.id];if(c)fitCanvas(c);}});
for(const id of ['cHero','cCas','cClu','cStall','cCur','cLog','cHeat','cN0','cN1','cN2']){const el=$(id);CV[id]={el,ctx:el.getContext('2d'),w:0,h:0,vis:true,hx:null,dirty:true};}
for(const id of ['cStall','cCur','cLog','cHeat']){const c=CV[id],set=e=>{c.hx=e.clientX-c.el.getBoundingClientRect().left;c.dirty=true;wake=4;};
  c.el.addEventListener('pointermove',set);c.el.addEventListener('pointerdown',set);c.el.addEventListener('pointerleave',()=>{c.hx=null;c.dirty=true;wake=4;});}
function tag(ctx,x,y,text,col,align,c){ // label pill, kept inside the canvas
  ctx.font=`600 13px ${FONT}`;const pw=ctx.measureText(text).width+(col?22:12),ph=22;
  let x0=align==='end'?x-pw:align==='center'?x-pw/2:x;x0=clamp(x0,3,Math.max(3,c.w-pw-3));y=clamp(y,ph/2+3,c.h-ph/2-3);const y0=y-ph/2;
  ctx.fillStyle=C.bg;ctx.globalAlpha=0.93;ctx.beginPath();ctx.roundRect(x0,y0,pw,ph,6);ctx.fill();ctx.globalAlpha=1;
  ctx.strokeStyle=C.line;ctx.lineWidth=1;ctx.stroke();
  if(col){ctx.fillStyle=rgba(col,1);ctx.beginPath();ctx.arc(x0+11,y,4.5,0,TAU);ctx.fill();}
  ctx.fillStyle=C.ink;ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillText(text,x0+(col?20:6),y+0.5);
}
function callout(ctx,ax,ay,lx,ly,text,col,align,c){ly=clamp(ly,14,c.h-14);
  ctx.strokeStyle=C.mute;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(lx,ly);ctx.stroke();
  ctx.fillStyle=C.ink;ctx.beginPath();ctx.arc(ax,ay,2.2,0,TAU);ctx.fill();tag(ctx,lx,ly,text,col,align,c);
}
function arrow(ctx,x0,y,x1,lw,col){const d=Math.sign(x1-x0)||1,hd=Math.min(lw*2.6,Math.abs(x1-x0));ctx.fillStyle=ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.lineCap='butt';
  ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x1-d*hd*0.8,y);ctx.stroke();ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(x1-d*hd,y-lw*1.55);ctx.lineTo(x1-d*hd,y+lw*1.55);ctx.closePath();ctx.fill();}

/* labels over the 3D view: spread along one line, each joined to its part */
function labelRow(ctx,c,items,y,lo=4){
  items=items.filter(q=>q.x>-8&&q.x<c.w+8&&q.y>-8&&q.y<c.h+8);
  ctx.font=`600 13px ${FONT}`;for(const q of items)q.w=ctx.measureText(q.t).width+(q.c?22:12);
  items.sort((a,b)=>a.x-b.x);let x=lo;for(const q of items){q.l=Math.max(x,q.x-q.w/2);x=q.l+q.w+6;}
  let r=c.w-4;for(let i=items.length-1;i>=0;i--){const q=items[i];q.l=Math.min(q.l,r-q.w);r=q.l-6;}
  for(const q of items){const lx=clamp(q.x,q.l+8,q.l+q.w-8);ctx.strokeStyle=C.mute;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(lx,y);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.fillStyle=C.ink;ctx.beginPath();ctx.arc(q.x,q.y,2.3,0,TAU);ctx.fill();}
  for(const q of items)tag(ctx,q.l,y,q.t,q.c,'start',c);
}
function labels3D(c){
  const ctx=c.ctx,e=V3.view.e,ph=V3.phi(),big=c.w>520,open=e>0.3,O=k=>OFF[k]*e,hA=lerp(58,64,e)*DEG,up=ph-hA-(open?0.12:0),dn=ph+hA+(open?0.12:0);
  const it=(t,col,x,r,a)=>{const p=V3.prj(x,r,a);return {t,c:col,x:p[0],y:p[1]};};
  const top=[it(`Turbine ${f0(S.wt*RPMK)}${big?' rpm':''}`,C.tur,O('tur')-(open?0.0:0.16),open?1.0:0.93,up),it(`Impeller ${f0(S.we*RPMK)}${big?' rpm':''}`,C.imp,O('imp')+(open?0.12:0.2),open?1.0:0.95,up)];
  let heat=null,low=false;if(K.n&&S.hb){const m=V3.coolAt(0,0.5),s=V3.coolSide()*0.8,p=V3.coolAt(s,(low=m[1]>c.h*0.6)?0:1);heat={t:`${big?'Air cooler':'Cooler'} ${f0(uCn(S.hb.hot))} → ${uC(S.hb.back)}`,c:C.steel,x:p[0],y:p[1]};if(!low)top.push(heat);}
  if(big||(!open&&!K.n))top.push(it(S.locked?'Lock-up clutch: locked':S.lam>0.02?'Lock-up clutch: closing':big?'Lock-up clutch: open':'Lock-up: open',C.lock,O('piston')-0.45,open?0.94:0.86,up));
  if(big)top.push(it('Cover',C.imp,O('cover')-0.36,1.05,up));
  labelRow(ctx,c,top,16);
  const bot=[it(S.held?'Stator: locked':`Stator: free, ${f0(S.ws*RPMK)} rpm`,C.sta,O('sta'),0.6,open?ph+0.5:ph)];
  if(big)bot.push(it('To gearbox',C.tur,0.86+O('imp')+0.36,0.06,ph),it('Shaft fixed to the case',C.steel,0.86+O('imp')+0.02,0.3,Math.PI-0.2));
  if(low)bot.push(heat);labelRow(ctx,c,bot,c.h-17,big&&!$('hint').hidden&&$('hint').style.opacity!=='0'?178:4);if(heat)heatBadge(ctx,c,big);
}
function heatBadge(ctx,c,big){ // the heat the cooler is throwing off, written on the cooler itself
  const p=V3.coolAt(0,1),v=Math.max(0,S.hb.air),t=big?`${uP(v)} out`:uP(v);if(p[0]<0||p[0]>c.w||p[1]<20||p[1]>c.h)return;ctx.font=`700 ${big?15:13.5}px ${FONT}`;const w=ctx.measureText(t).width+(big?20:16),h=big?25:22;
  const x=clamp(p[0]-w/2,3,c.w-w-3),y=p[1]-h+7;ctx.fillStyle=v>0.04?rgba(C.atf,1):C.mute;ctx.strokeStyle=C.bg;ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(x,y,w,h,h/2);ctx.fill();ctx.stroke();ctx.fillStyle=C.dark?'#121417':'#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,x+w/2,y+h/2+0.5);
}
function gripUI(){ // a handle laid over the cooler, so a finger or the mouse can grab it anywhere
  const g=$('grip'),on=!!(view==='3d'&&V3&&K.n>0);$('ckB').hidden=!(on&&K.pos);g.hidden=!on;if(!on)return;const b=V3.coolBox(),w=Math.max(44,b[2]-b[0]+10),h=Math.max(44,b[3]-b[1]+10);g.style.width=w+'px';g.style.height=h+'px';g.style.transform=`translate(${(b[0]+b[2]-w)/2}px,${(b[1]+b[3]-h)/2}px)`;}
function drawHero(c){
  if(view==='3d'&&V3){V3.render();c.ctx.clearRect(0,0,c.w,c.h);labels3D(c);gripUI();if(V3.busy())wake=3;}
  else{drawCut(c);if(view==='3d')tag(c.ctx,c.w/2,c.h-17,'Loading the 3D model',null,'center',c);}
}
