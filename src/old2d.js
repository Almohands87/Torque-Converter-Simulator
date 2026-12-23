/* ---------- 8. Section drawing ---------- */
function drawCut(c){
  const ctx=c.ctx,w=c.w,h=c.h;ctx.clearRect(0,0,w,h);
  const sc=Math.min(w/2.5,h/2.4),ox=w*(w<560?0.5:0.45),oy=h*0.5,X=x=>ox+x*sc,px=lerp(-0.47,-0.526,sst(S.lam));
  const steel=rgba(C.steel,1),hatch=(x0,y0,x1,y1)=>{ctx.save();ctx.beginPath();ctx.rect(x0,y0,x1-x0,y1-y0);ctx.clip();ctx.strokeStyle=rgba(C.steel.map(v=>v*0.6),0.8);ctx.lineWidth=1;for(let x=x0-40;x<x1+40;x+=6){ctx.beginPath();ctx.moveTo(x,y1);ctx.lineTo(x+(y1-y0),y0);ctx.stroke();}ctx.restore();};
  for(const s of [1,-1]){
    const Y=r=>oy-s*r*sc,E=(ax,ar,t)=>[X(ax*Math.cos(t*DEG)),Y(0.70+ar*Math.sin(t*DEG))];
    const rect=(x0,r0,x1,r1)=>{const a=Y(r0),b=Y(r1);return [X(x0),Math.min(a,b),X(x1),Math.max(a,b)];};
    const fillR=(x0,r0,x1,r1,col,a)=>{const q=rect(x0,r0,x1,r1);ctx.fillStyle=rgba(col,a);ctx.fillRect(q[0],q[1],q[2]-q[0],q[3]-q[1]);return q;};
    // fluid inside the housing
    ctx.beginPath();ctx.moveTo(X(-0.55),Y(0.12));ctx.lineTo(X(-0.55),Y(0.92));ctx.quadraticCurveTo(X(-0.55),Y(1.05),X(-0.42),Y(1.05));ctx.lineTo(X(-0.06),Y(1.05));
    for(let t=90;t>=-62;t-=6){const p=E(0.33,0.30,t);ctx.lineTo(p[0],p[1]);}ctx.lineTo(X(0.19),Y(0.35));ctx.lineTo(X(0.2),Y(0.12));ctx.closePath();ctx.fillStyle=rgba(C.atf,0.07);ctx.fill();
    const ann=(t0,t1,col)=>{ctx.beginPath();for(let t=t0;t<=t1;t+=4){const p=E(0.33,0.30,t);t===t0?ctx.moveTo(p[0],p[1]):ctx.lineTo(p[0],p[1]);}for(let t=t1;t>=t0;t-=4){const p=E(0.10,0.10,t);ctx.lineTo(p[0],p[1]);}ctx.closePath();ctx.fillStyle=rgba(col,0.2);ctx.fill();};
    ann(-62,90,C.imp);ann(90,242,C.tur);
    // shafts and supports
    fillR(-0.33,0,1.32,0.085,C.tur,0.55);fillR(-0.33,0.09,-0.21,0.24,C.tur,0.75);
    const sup=fillR(-0.15,0.175,1.32,0.245,C.steel,0.55);hatch(sup[0],sup[1],sup[2],sup[3]);
    fillR(0.2,0.255,1.32,0.29,C.imp,0.8);
    fillR(-0.98,0,-0.71,0.2,C.steel,0.7);fillR(-0.71,0,-0.68,1.12,C.steel,0.9);fillR(-0.68,0.96,-0.55,1.02,C.imp,0.9);
    // stator: blades, hub, rollers
    const sb=rect(-0.13,0.415,0.13,0.595);ctx.fillStyle=rgba(C.sta,0.35);ctx.strokeStyle=rgba(C.sta,1);ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(sb[0],sb[1],sb[2]-sb[0],sb[3]-sb[1],4);ctx.fill();ctx.stroke();
    fillR(-0.15,0.30,0.15,0.415,C.sta,0.8);
    for(const x of [-0.09,0,0.09]){ctx.beginPath();ctx.arc(X(x),Y(0.272),0.022*sc,0,TAU);ctx.fillStyle=S.held?rgba(C.atf,1):C.bg;ctx.fill();ctx.strokeStyle=rgba(C.sta,1);ctx.lineWidth=1.2;ctx.stroke();}
    // shells
    ctx.lineJoin='round';ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(X(0.21),Y(0.29));ctx.lineTo(X(0.19),Y(0.35));for(let t=-62;t<=88;t+=4){const p=E(0.33,0.30,t);ctx.lineTo(p[0],p[1]);}ctx.lineTo(X(-0.06),Y(1.05));ctx.strokeStyle=rgba(C.imp,1);ctx.lineWidth=3.2;ctx.stroke();
    ctx.beginPath();for(let t=93;t<=242;t+=4){const p=E(0.31,0.285,t);t===93?ctx.moveTo(p[0],p[1]):ctx.lineTo(p[0],p[1]);}ctx.lineTo(X(-0.2),Y(0.36));ctx.lineTo(X(-0.23),Y(0.24));ctx.strokeStyle=rgba(C.tur,1);ctx.lineWidth=2.8;ctx.stroke();
    ctx.lineWidth=2;ctx.fillStyle=C.panel;ctx.beginPath();ctx.ellipse(X(0),Y(0.70),0.1*sc,0.1*sc,0,0,TAU);ctx.fill();
    ctx.beginPath();ctx.arc(X(0),Y(0.70),0.1*sc,-HALF,HALF);ctx.strokeStyle=rgba(C.imp,1);ctx.stroke();ctx.beginPath();ctx.arc(X(0),Y(0.70),0.1*sc,HALF,HALF*3);ctx.strokeStyle=rgba(C.tur,1);ctx.stroke();
    // lock-up piston, lining and damper spring
    const pl=fillR(px,0.30,px+0.022,0.95,C.lock,0.85);fillR(px-0.018,0.78,px,0.93,C.lock,S.lam>0.5?1:0.5);
    ctx.strokeStyle=rgba(C.lock,1);ctx.lineWidth=1.4;ctx.beginPath();const zx0=X(px+0.022),zx1=X(-0.315),zy=Y(0.62);ctx.moveTo(zx0,zy);for(let i=1;i<=8;i++)ctx.lineTo(lerp(zx0,zx1,i/8),zy+(i%2?-1:1)*0.025*sc*(i<8?1:0));ctx.stroke();
    ctx.beginPath();ctx.moveTo((pl[0]+pl[2])/2,Y(0.30));ctx.lineTo(X(-0.27),Y(0.24));ctx.stroke();
    // cover (turns with the engine)
    ctx.beginPath();ctx.moveTo(X(-0.06),Y(1.05));ctx.lineTo(X(-0.42),Y(1.05));ctx.quadraticCurveTo(X(-0.55),Y(1.05),X(-0.55),Y(0.92));ctx.lineTo(X(-0.55),Y(0.12));ctx.lineTo(X(-0.63),Y(0.12));ctx.lineTo(X(-0.63),Y(0.005));ctx.strokeStyle=rgba(C.imp,1);ctx.lineWidth=3.6;ctx.stroke();
  }
  // fluid particles (vortex loop), same in both halves
  for(const p of PS){const t=-HALF+TAU*p.s,rho=0.19+p.u*0.055,x=X(rho*1.1*Math.cos(t)),r=0.70+rho*Math.sin(t);
    for(let hh=0;hh<2;hh++){const y=oy-(hh?-1:1)*r*sc,q=p.q,i=hh*2;
      if(q[i]===q[i]){const dx=x-q[i],dy=y-q[i+1];if(dx*dx+dy*dy<900){ctx.strokeStyle=rgba(C.atf,0.45);ctx.lineWidth=2.6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(q[i],q[i+1]);ctx.lineTo(x,y);ctx.stroke();}}
      ctx.fillStyle=rgba(C.atf,0.95);ctx.beginPath();ctx.arc(x,y,2.4,0,TAU);ctx.fill();q[i]=x;q[i+1]=y;}}
  const Y=r=>oy-r*sc;
  const lx=X(-0.72);
  callout(ctx,X(-0.5),Y(1.03),lx,Y(1.04),'Cover',C.imp,'end',c);
  callout(ctx,X(-0.24),Y(0.84),lx,Y(0.78),'Turbine',C.tur,'end',c);
  callout(ctx,X(px+0.011),Y(0.55),lx,Y(0.52),'Lock-up',C.lock,'end',c);
  callout(ctx,X(0.24),Y(0.92),X(0.42),Y(1.1),'Impeller (pump)',C.imp,'start',c);
  callout(ctx,X(0.13),Y(0.5),X(0.5),Y(0.7),S.held?'Stator: locked':'Stator: free',C.sta,'start',c);
  callout(ctx,X(0.09),Y(0.272),X(0.5),Y(0.43),'One-way clutch',C.sta,'start',c);
  callout(ctx,X(1.0),Y(-0.21),X(0.96),Y(-0.44),'Fixed shaft',C.steel,'center',c);
  callout(ctx,X(1.0),Y(0.04),X(1.0),Y(0.15),'To gearbox',C.tur,'end',c);
  ctx.font=`500 13px ${FONT}`;ctx.fillStyle=C.mute;ctx.textAlign='center';ctx.textBaseline='top';ctx.fillText('Engine',X(-0.85),Y(-0.26));
}

/* ---------- 9. One-way roller clutch ---------- */
function drawClu(c){
  const ctx=c.ctx,w=c.w,h=c.h;ctx.clearRect(0,0,w,h);
  const cx=w/2,cy=h/2,R=Math.min(w,h)*0.48,Ri=R*0.5,rr=R*0.1,N=8,A=S.aS,span=TAU/N*0.62;
  const surf=u=>Ri+2*rr*(1.3-0.4*u);
  ctx.beginPath();ctx.arc(cx,cy,R,0,TAU);ctx.closePath();let first=true;
  for(let k=N-1;k>=0;k--){const c0=A+TAU*k/N-span/2;const pts=[];pts.push([c0+span+0.05,Ri+rr*0.25]);for(let i=10;i>=0;i--){const u=i/10;pts.push([c0+u*span,surf(u)]);}pts.push([c0-0.02,Ri+rr*0.25]);
    for(const [a,r] of pts){const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;if(first){ctx.moveTo(x,y);first=false;}else ctx.lineTo(x,y);}}
  ctx.closePath();ctx.fillStyle=rgba(C.sta,0.85);ctx.fill('evenodd');
  ctx.beginPath();ctx.arc(cx,cy,Ri,0,TAU);ctx.fillStyle=rgba(C.steel,1);ctx.fill();
  ctx.save();ctx.clip();ctx.strokeStyle=rgba(C.steel.map(v=>v*0.6),1);ctx.lineWidth=1;for(let i=-10;i<=10;i++){ctx.beginPath();ctx.moveTo(cx+i*6-Ri,cy+Ri);ctx.lineTo(cx+i*6+Ri,cy-Ri);ctx.stroke();}ctx.restore();
  ctx.beginPath();ctx.arc(cx,cy,Ri*0.4,0,TAU);ctx.fillStyle=C.panel;ctx.fill();
  for(let k=0;k<N;k++){const c0=A+TAU*k/N-span/2,a=c0+S.uR*span,x=cx+Math.cos(a)*(Ri+rr),y=cy+Math.sin(a)*(Ri+rr);
    const aEnd=a-rr/(Ri+rr);ctx.strokeStyle=C.mute;ctx.lineWidth=1;ctx.beginPath();
    for(let i=0;i<=8;i++){const an=lerp(c0+0.03,aEnd,i/8),rad=Ri+rr+(i&&i<8?(i%2?1:-1)*rr*0.45:0);i?ctx.lineTo(cx+Math.cos(an)*rad,cy+Math.sin(an)*rad):ctx.moveTo(cx+Math.cos(an)*rad,cy+Math.sin(an)*rad);}ctx.stroke();
    ctx.beginPath();ctx.arc(x,y,rr,0,TAU);ctx.fillStyle=S.held?rgba(C.atf,1):C.bg;ctx.fill();ctx.strokeStyle=C.ink;ctx.lineWidth=1.2;ctx.stroke();
    const sp=-A*(Ri/rr)*0.5;ctx.beginPath();ctx.moveTo(x-Math.cos(sp)*rr*0.7,y-Math.sin(sp)*rr*0.7);ctx.lineTo(x+Math.cos(sp)*rr*0.7,y+Math.sin(sp)*rr*0.7);ctx.stroke();}
}

