/* ---------- 6. 3D converter in its real layout: cover, lock-up clutch, turbine, stator, impeller ---------- */
// lengths are in units of the converter's radius; x runs from engine to gearbox, positive turning is clockwise seen from the engine
const TOR={rc:0.72,a:0.30,b:0.28,kc:0.745,ka:0.10,kb:0.085};
const shellPt=t=>[TOR.a*Math.cos(t),TOR.rc+TOR.b*Math.sin(t)],corePt=t=>[TOR.ka*Math.cos(t),TOR.kc+TOR.kb*Math.sin(t)];
const ROW={imp:[-60*DEG,86*DEG],tur:[94*DEG,240*DEG]},STX=0.14,STR=[0.445,0.655];
const OFF={cover:-1.12,piston:-0.74,tur:-0.38,sta:0.16,imp:0.80};
function camber(a,b,H,n){const pts=[[0,0]];let x=0,y=0;for(let i=1;i<=n;i++){const ph=a+(b-a)*(i-0.5)/n;x+=Math.sin(ph);y+=Math.cos(ph);pts.push([x,y]);}const k=H/y;return pts.map(p=>[p[0]*k,p[1]*k]);}
const naca=(t,T)=>5*T*(0.2969*Math.sqrt(t)-0.126*t-0.3516*t*t+0.2843*t*t*t-0.1015*t*t*t*t);
function make3D(canvas){
  const T=window.THREE;if(!T)return null;
  let R;try{R=new T.WebGLRenderer({canvas,antialias:true,alpha:true});}catch(e){return null;}
  R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.12;R.localClippingEnabled=true;R.setClearColor(0,0);
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1.6,0.1,60);
  // soft boxes for the metal to reflect
  const room=new T.Scene();room.background=new T.Color(0.36,0.38,0.42);
  for(const [w,h,x,y,z,i] of [[8,4,0,6,2,8],[2.5,7,-7,1,3,5],[2.5,7,7,2,2,5],[9,1.4,0,-5,4,1.6],[2.5,2.5,3,3,8,4]]){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(i,i,i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);room.add(m);}
  const pm=new T.PMREMGenerator(R);scene.environment=pm.fromScene(room,0.03).texture;
  const sun=new T.DirectionalLight(0xffffff,1.5);sun.position.set(2,5,4);sun.layers.enable(1);scene.add(sun);
  // two wedge-shaped windows that always face the viewer: A stays open, B closes as the parts are pulled out
  const WA=[new T.Plane(),new T.Plane()],WB=[new T.Plane(),new T.Plane()],WC=[new T.Plane(),new T.Plane()],WI=[new T.Plane(),new T.Plane()]; // WI opens the impeller blades for close-ups of the stator
  const setW=(W,c,h)=>{const u=c+h+HALF,l=c-h-HALF;W[0].normal.set(0,Math.cos(u),Math.sin(u));W[1].normal.set(0,Math.cos(l),Math.sin(l));};
  const mats=[];
  const mat=(key,f,o,W)=>{const m=new T.MeshStandardMaterial({metalness:0.55,roughness:0.36,side:T.DoubleSide,...o});if(W){m.clippingPlanes=W;m.clipIntersection=true;}mats.push([m,key,f]);return m;};
  const M={
    impS:mat('imp',0.92,{},WA),imp:mat('imp',1.06,{roughness:0.42},WI),impC:mat('imp',1.35,{metalness:0.15,roughness:0.6}),
    turS:mat('tur',0.92,{},WB),tur:mat('tur',1.06,{roughness:0.42},WB),turC:mat('tur',1.35,{metalness:0.15,roughness:0.6}),
    sta:mat('sta',1.05,{roughness:0.4}),lock:mat('lock',0.95,{},WB),lockC:mat('lock',1.35,{metalness:0.15,roughness:0.6}),lin:mat('lock',0.55,{metalness:0,roughness:0.85},WB),
    steel:mat('steel',1.1,{metalness:0.75,roughness:0.3}),shaft:mat('tur',0.8,{metalness:0.75,roughness:0.28}),roll:mat('steel',1.3,{metalness:0.6,roughness:0.25}),dark:mat('steel',0.45,{metalness:0.6,roughness:0.5}),steelA:mat('steel',1.1,{metalness:0.75,roughness:0.3},WA),darkA:mat('steel',0.45,{metalness:0.6,roughness:0.5},WA),steelB:mat('steel',1.15,{metalness:0.75,roughness:0.3},WB),
    staS:mat('sta',0.95,{},WC),staC:mat('sta',1.4,{metalness:0.15,roughness:0.6}),steelC:mat('steel',1.55,{metalness:0.15,roughness:0.6})
  };
  const P={},part=(k,W)=>{const g=new T.Group(),spin=new T.Group(),c1=new T.Group(),c2=new T.Group();g.add(spin,c1,c2);scene.add(g);return P[k]={g,spin,c1,c2,W};};
  const thick=(pts,t)=>{const o=[],n=[];pts.forEach((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;o.push([p[0]-dy/l*t/2,p[1]+dx/l*t/2]);n.push([p[0]+dy/l*t/2,p[1]-dx/l*t/2]);});return o.concat(n.reverse());};
  const ccw=q=>{let A=0;q.forEach((a,i)=>{const b=q[(i+1)%q.length];A+=a[0]*b[1]-b[0]*a[1];});return A<0?q.slice().reverse():q;};
  const revolve=(q,N)=>{ // closed outline (x, radius) spun about the x axis, with sharp edges kept sharp
    q=ccw(q);const n=q.length,sg=q.map((a,i)=>{const b=q[(i+1)%n],dx=b[0]-a[0],dr=b[1]-a[1],l=Math.hypot(dx,dr)||1;return [dr/l,-dx/l];}),pos=[],nor=[],idx=[];
    const mix=(p,o)=>{if(p[0]*o[0]+p[1]*o[1]<0.75)return p;const x=p[0]+o[0],y=p[1]+o[1],l=Math.hypot(x,y);return [x/l,y/l];};
    for(let i=0;i<n;i++){const a=q[i],b=q[(i+1)%n],na=mix(sg[i],sg[(i+n-1)%n]),nb=mix(sg[i],sg[(i+1)%n]),o=pos.length/3;
      for(let j=0;j<=N;j++){const f=TAU*j/N,c=Math.cos(f),s=Math.sin(f);pos.push(a[0],a[1]*c,a[1]*s,b[0],b[1]*c,b[1]*s);nor.push(na[0],na[1]*c,na[1]*s,nb[0],nb[1]*c,nb[1]*s);}
      for(let j=0;j<N;j++){const k=o+j*2;idx.push(k,k+1,k+3,k,k+3,k+2);}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(idx);return g;};
  const solid=(p,q,m,cap,N=84)=>{const me=new T.Mesh(revolve(q,N),m);p.spin.add(me);if(cap){const g=new T.ShapeGeometry(new T.Shape(ccw(q).map(v=>new T.Vector2(v[0],v[1]))));p.c1.add(new T.Mesh(g,cap));p.c2.add(new T.Mesh(g,cap));}return me;};
  const rect=(x0,x1,r0,r1)=>[[x1,r1],[x0,r1],[x0,r0],[x1,r0]];
  const ring=(p,geo,m,n,place)=>{const im=new T.InstancedMesh(geo,m,n),o=new T.Object3D();for(let i=0;i<n;i++){o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.set(1,1,1);place(o,TAU*i/n,i);o.updateMatrix();im.setMatrixAt(i,o.matrix);}im.frustumCulled=false;p.spin.add(im);return im;};
  const at=(o,x,r,a)=>{o.position.set(x,r*Math.cos(a),r*Math.sin(a));o.rotation.x=a;};
  const arc=(f,t0,t1,n,k)=>{const q=[];for(let i=0;i<=n;i++){const t=lerp(t0,t1,i/n),p=f(t);q.push(k?[p[0]*k,p[1]]:p);}return q;};
  const cyl=(r,l,n=20)=>{const g=new T.CylinderGeometry(r,r,l,n);g.rotateZ(HALF);return g;};
  // cover: bolted to the engine's flexplate, welded to the impeller
  const cov=part('cover',WA);
  solid(cov,thick([[-0.02,1.045],[-0.36,1.045],[-0.46,1.035],[-0.53,1.0],[-0.572,0.945],[-0.585,0.87],[-0.585,0.64],[-0.55,0.52],[-0.55,0.3],[-0.59,0.17],[-0.60,0.001]],0.036),M.impS,M.impC);
  solid(cov,rect(-0.74,-0.60,0.001,0.09),M.steelA,M.steelC,40);
  ring(cov,cyl(0.05,0.09),M.steelA,6,(o,a)=>at(o,-0.64,0.76,a));ring(cov,cyl(0.026,0.1,6),M.darkA,6,(o,a)=>at(o,-0.642,0.76,a));
  // lock-up piston with friction lining and damper springs
  const pis=part('piston',WB);
  solid(pis,thick([[-0.40,0.17],[-0.40,0.27],[-0.43,0.36],[-0.43,0.70],[-0.452,0.76],[-0.452,0.95],[-0.41,0.955]],0.022),M.lock,M.lockC);
  solid(pis,rect(-0.484,-0.463,0.77,0.93),M.lin,M.lockC);solid(pis,rect(-0.42,-0.33,0.135,0.18),M.lock,M.lockC);
  class Coil extends T.Curve{getPoint(u){const a=(u-0.5)*0.72,q=u*TAU*8,r=0.55+0.043*Math.cos(q);return new T.Vector3(-0.355+0.043*Math.sin(q),r*Math.cos(a),r*Math.sin(a));}}
  ring(pis,new T.TubeGeometry(new Coil(),72,0.011,5),M.steelB,6,(o,a)=>{o.rotation.x=a;});
  // turbine: splined to the gearbox input shaft
  const tur=part('tur',WB),inT=q=>q.map(p=>[p[0]*0.955,0.72+(p[1]-0.72)*0.965]);
  solid(tur,thick(inT(arc(shellPt,ROW.tur[0]-0.02,ROW.tur[1],22)).concat([[-0.185,0.42],[-0.205,0.33],[-0.205,0.17]]),0.02),M.turS,M.turC);
  solid(tur,thick(arc(corePt,92*DEG,250*DEG,12),0.012),M.turS,M.turC);
  solid(tur,rect(-0.29,-0.14,0.105,0.175),M.turS,M.turC,48);ring(tur,cyl(0.014,0.03,8),M.steel,12,(o,a)=>at(o,-0.222,0.25,a));
  // impeller: welded to the cover, its hub drives the gearbox oil pump
  const imp=part('imp',WA);
  solid(imp,thick([[-0.03,1.02],[0.0,1.02]].concat(arc(t=>{const p=shellPt(t);return [p[0]*1.05,0.72+(p[1]-0.72)*1.045];},84*DEG,ROW.imp[0],22),[[0.21,0.425],[0.245,0.345],[0.262,0.262]]),0.03),M.impS,M.impC);
  solid(imp,rect(-0.045,0.0,1.03,1.062),M.impS,M.impC);
  solid(imp,thick(arc(corePt,88*DEG,-70*DEG,12),0.012),M.impS,M.impC);
  solid(imp,rect(0.25,0.78,0.232,0.268),M.impS,M.impC,64);ring(imp,new T.BoxGeometry(0.1,0.045,0.09),M.darkA,2,(o,a)=>at(o,0.755,0.25,a));
  // stator hub, one-way clutch and the fixed shaft it stands on
  const sta=part('sta',WC);
  solid(sta,rect(-STX-0.005,STX+0.005,0.655,0.672),M.staS,M.staC);
  {const N=10,sp=TAU/N*0.62,ri=0.232,rr=0.0265,sh=new T.Shape();sh.absarc(0,0,STR[0],0,TAU,false);
    const h=[];for(let k=0;k<N;k++){const c0=TAU*k/N-sp/2;h.push([c0-0.03,ri+0.012]);for(let i=0;i<=8;i++)h.push([c0+i/8*sp,ri+2*rr*(1.3-0.4*i/8)]);h.push([c0+sp+0.03,ri+0.012]);}
    sh.holes.push(new T.Path(h.map(([a,r])=>new T.Vector2(r*Math.cos(a),r*Math.sin(a)))));
    const g=new T.ExtrudeGeometry(sh,{depth:2*STX,bevelEnabled:false,curveSegments:72});g.translate(0,0,-STX);g.applyMatrix4(new T.Matrix4().set(0,0,1,0,1,0,0,0,0,1,0,0,0,0,0,1));
    sta.spin.add(new T.Mesh(g,M.sta));ring(sta,cyl(0.022,2*STX+0.012,14),M.dark,10,(o,a)=>at(o,0,0.372,a+0.31));
    sta.roll=ring(sta,cyl(rr,2*STX-0.02,18),M.roll,N,(o,a)=>at(o,0,ri+rr,a-sp/2));sta.sp=sp;}
  const fix=part('fix');const tube=solid(fix,rect(0,1,0.135,0.185),M.steel,null,56),race=solid(fix,rect(-STX+0.01,STX-0.01,0.18,0.232),M.steel,null,64);
  const fl=new T.Group();fix.spin.add(fl);{const q={spin:fl};solid(q,rect(0,0.118,0.135,0.335),M.steel,null,72);ring(q,cyl(0.026,0.035,6),M.dark,6,(o,a)=>at(o,0.128,0.265,a));}
  const sh=part('shaft'),rod=solid(sh,rect(0,1,0.001,0.098),M.shaft,null,48),spl=new T.Group();sh.spin.add(spl);ring({spin:spl},new T.BoxGeometry(0.34,0.02,0.02),M.shaft,14,(o,a)=>at(o,0,0.098,a));
  // blades, rebuilt whenever the design changes
  const sheet=(grid,nu,nv,th)=>{ // thin sheet with two faces and a rim; grid(i,j) gives [x, r, angle]
    const pos=[],idx=[],v=(p,s)=>{const a=p[2]+s*th/2/p[1];pos.push(p[0],p[1]*Math.cos(a),p[1]*Math.sin(a));};
    for(const s of [-1,1]){const o=pos.length/3;for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)v(grid(i,j),s);
      for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=o+i*(nv+1)+j,b=a+nv+1;if(s>0)idx.push(a,b,b+1,a,b+1,a+1);else idx.push(a,b+1,b,a,a+1,b+1);}}
    const rim=[];for(let i=0;i<=nu;i++)rim.push([i,0]);for(let j=1;j<=nv;j++)rim.push([nu,j]);for(let i=nu-1;i>=0;i--)rim.push([i,nv]);for(let j=nv-1;j>=0;j--)rim.push([0,j]);
    for(let q=0;q<rim.length-1;q++){const o=pos.length/3,a=grid(...rim[q]),b=grid(...rim[q+1]);v(a,-1);v(a,1);v(b,-1);v(b,1);idx.push(o,o+1,o+3,o,o+3,o+2);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;};
  // air cooler, at half its true scale: stacked plates coloured by temperature, a fan and two hoses.
  // It stands beside the converter in the viewer's plane and faces the viewer, so it stays clear whichever way the model is turned.
  const CS=0.5/132.5,CL=328*CS,CT=43*CS,TURN=0.40,ck=new T.Group(),ckB=new T.Group(),hz=new T.Group();ck.add(ckB);ck.rotation.order='YXZ';scene.add(ck,hz);let ckKey='',hzKey='',plates=null,fins=null,fan=null,tick=0;
  const strip=(w,fn,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=2;fn(c.getContext('2d'));const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.encoding=T.sRGBEncoding;t.repeat.set(rep,1);return t;};
  const bands=()=>strip(64,x=>{const g=x.createLinearGradient(0,0,64,0);g.addColorStop(0,'#fff');g.addColorStop(0.5,'#fff');g.addColorStop(0.62,'#9a9a9a');g.addColorStop(0.9,'#9a9a9a');g.addColorStop(1,'#fff');x.fillStyle=g;x.fillRect(0,0,64,2);},4);
  const MC={fin:new T.MeshStandardMaterial({map:strip(16,x=>{x.fillStyle='#f4f5f6';x.fillRect(0,0,16,2);x.fillStyle='#6a6f78';x.fillRect(0,0,7,2);},6),metalness:0.45,roughness:0.5}),plate:new T.MeshStandardMaterial({metalness:0.4,roughness:0.42}),hot:new T.MeshStandardMaterial({map:bands(),roughness:0.5}),cold:new T.MeshStandardMaterial({map:bands(),roughness:0.5}),frame:mat('steel',0.5,{metalness:0.5,roughness:0.42}),blade:mat('steel',0.62,{metalness:0.2,roughness:0.5})};
  const tcol=t=>{const s=[[40,[84,122,176]],[75,[132,140,152]],[98,[220,134,88]],[122,[224,64,52]],[155,[170,12,38]]];let i=0;while(i<s.length-2&&t>s[i+1][0])i++;const q=clamp((t-s[i][0])/(s[i+1][0]-s[i][0]),0,1);return s[i][1].map((v,j)=>lerp(v,s[i+1][1][j],q)/255);};
  const cH=()=>(2+0.329*K.n)*25.4*CS;
  function coolBuild(){
    const H=cH(),key=K.n+'|'+K.fan;if(key===ckKey)return;ckKey=key;for(const o of [...ckB.children]){ckB.remove(o);o.traverse(q=>q.geometry&&q.geometry.dispose());}
    const box=(w,h,d,m,x,y,z)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);ckB.add(q);},w=(CL-0.08)/8,o=new T.Object3D();
    fins=new T.InstancedMesh(new T.BoxGeometry(w,H-0.02,CT*0.84),MC.fin,8);for(let j=0;j<8;j++){o.position.set(-CL/2+0.04+w*(j+0.5),H/2,0);o.updateMatrix();fins.setMatrixAt(j,o.matrix);fins.setColorAt(j,new T.Color(1,1,1));}
    fins.frustumCulled=false;ckB.add(fins);box(CL,0.024,CT*1.04,MC.frame,0,0.012,0);box(CL,0.024,CT*1.04,MC.frame,0,H-0.012,0);
    for(const s of [-1,1]){box(0.07,H,CT*1.1,MC.frame,s*(CL/2-0.01),H/2,0);const c=new T.Mesh(new T.CylinderGeometry(0.043,0.043,0.08,14),M.steel);c.position.set(s*(CL/2-0.01),-0.035,0);ckB.add(c);}
    plates=new T.InstancedMesh(new T.BoxGeometry(w,Math.min(0.014,(H-0.06)/K.n*0.5),CT),MC.plate,K.n*8);
    for(let i=0;i<K.n;i++)for(let j=0;j<8;j++){o.position.set(-CL/2+0.04+w*(j+0.5),0.04+(H-0.08)*(K.n>1?i/(K.n-1):0.5),0);o.updateMatrix();plates.setMatrixAt(i*8+j,o.matrix);plates.setColorAt(i*8+j,new T.Color(1,1,1));}
    plates.frustumCulled=false;ckB.add(plates);fan=null;tick=0;
    if(K.fan){const r=clamp(H*0.46,0.10,0.42),f=new T.Group();f.position.set(0,H/2,CT/2+0.05);ckB.add(f);f.add(new T.Mesh(new T.TorusGeometry(r,0.015,8,44),MC.frame));fan=new T.Group();f.add(fan);const hb=new T.Mesh(new T.CylinderGeometry(r*0.24,r*0.24,0.05,20),MC.frame);hb.rotation.x=HALF;fan.add(hb);
      for(let i=0;i<7;i++){const a=new T.Group(),b=new T.Mesh(new T.BoxGeometry(r*0.27,r*0.70,0.008),MC.blade);b.position.y=r*0.60;b.rotation.y=0.55;a.rotation.z=TAU*i/7;a.add(b);fan.add(a);}}
    ckB.traverse(q=>q.layers.set(1));
  }
  // where it stands: [right, up] of its bottom centre in the plane through the model's origin that faces the viewer
  const DISCS=[['cover',-0.6,0.97],['cover',-0.36,1.07],['cover',0,1.07],['tur',0,1.0],['imp',0,1.08],['imp',0.14,1.02],['imp',0.3,0.8]];
  let PU=[2,0.4],tgt=1,swing=1,was=0,hs=-1,held=false,ease=1,fit=null,upx=0.01,cen=[0,0],half=[2,1.5];const HW=CL/2*Math.cos(TURN)+CT/2*Math.sin(TURN);
  function dock(s,flat,xe){ // just past the converter's outline, on side s, with room for the hoses above the gearbox flange
    const f=flat(xe+0.05,0,0),v0=clamp(f[1]+0.37*f[2]+0.34,-0.2,0.95),h=cH();let u=s*f[0]-0.45;
    for(const [k,x,r] of DISCS)for(let i=0;i<28;i++){const a=TAU*i/28,p=flat(x+OFF[k]*view.e,r*Math.cos(a),r*Math.sin(a));if(p[1]>v0-0.14&&p[1]<v0+h+0.06)u=Math.max(u,s*p[0]);}
    return [s*(u+0.42+0.32*Math.max(0,Math.abs(view.pit)-0.4)+HW),v0];}
  function coolPlace(xe,rx,uy){
    ck.visible=hz.visible=K.n>0;if(!K.n)return;coolBuild();
    const P0=new T.Vector3().addScaledVector(rx,PU[0]).addScaledVector(uy,PU[1]),cp=cam.position,D0=dir.dot(cp)-dir.dot(P0),F=new T.Vector3(xe+0.05,0,0),wf=dir.dot(F),onto=(Q,w)=>Q.clone().sub(cp).multiplyScalar((dir.dot(cp)-w)/(dir.dot(cp)-dir.dot(Q))).add(cp); // same spot on the screen, at depth w
    // keep it as deep as the flange so the hoses run beside the converter; pull it to the near (or far) side when it is moved across
    const uF=rx.dot(onto(F,0)),gap=PU[0]-uF,cy=Math.cos(view.yaw),o=sst((-Math.sign(cy)*gap-0.1)/0.7)*sst(Math.abs(cy)*3),wx=wf<0?-1.6:1.6,lim=0.55*dir.dot(cp),wc=Math.min(lim,lerp(wf,wx,o)),k=(D0-wc)/D0;
    ck.position.copy(onto(P0,wc));ck.scale.setScalar(k);const lean=clamp(K.pos?PU[0]/0.6:swing,-1,1);ck.rotation.set(clamp(view.pit,-0.28,0.34)-view.pit,view.yaw+TURN*lean,0);ck.updateMatrixWorld();if(Math.abs(gap)>0.12)hs=gap>0?-1:1;
    const hk=[xe,...ck.position.toArray(),ck.rotation.x,ck.rotation.y,k,hs].map(v=>v.toFixed(3)).join();if(hk!==hzKey){hzKey=hk;for(const m of [...hz.children]){hz.remove(m);m.geometry.dispose();}
      const a0=Math.PI*sst(0.5-(PU[1]+cH()/2-uy.dot(onto(F,0)))/0.9)*(dir.z<0?-1:1),g=clamp(gap/0.6,-1,1)*Math.sin(view.yaw)*Math.cos(a0),pt=(q,y)=>new T.Vector3(q*(CL/2-0.01),y,0).applyMatrix4(ck.matrixWorld),rim=(x,a,r)=>new T.Vector3(xe+x,r*Math.cos(a),r*Math.sin(a));
      const hose=(q,m)=>{if(o>0.01){const A=q[1],B=q[q.length-2],n=[];for(const t of [0.3,0.65]){const Q=A.clone().lerp(B,t);n.push(onto(Q,Math.min(lim,lerp(dir.dot(Q),wx,o))));}q.splice(2,q.length-4,...n);}hz.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(q,false,'centripetal'),72,0.036*k,10),m));};
      hose([rim(0.026,a0+0.35*g,0.31),rim(0.026,a0+0.35*g,0.47),pt(hs,-0.27),pt(hs,-0.07)],MC.hot);
      hose([pt(-hs,-0.07),pt(-hs,-0.30),pt(hs*0.55,-0.40),rim(0.092,a0-1.15*g,0.52),rim(0.092,a0-1.15*g,0.31)],MC.cold);}
    if(tick++%8===0){const a=S.hb?S.hb.hot:95,b=S.hb?S.hb.back:85,q=new T.Color();for(let j=0;j<8;j++){const f=(j+0.5)/8;q.setRGB(...tcol(lerp(a,b,hs<0?f:1-f))).convertSRGBToLinear();fins.setColorAt(j,q);q.multiplyScalar(0.62);for(let i=0;i<K.n;i++)plates.setColorAt(i*8+j,q);}plates.instanceColor.needsUpdate=fins.instanceColor.needsUpdate=true;MC.hot.color.setRGB(...tcol(a)).convertSRGBToLinear();MC.cold.color.setRGB(...tcol(b)).convertSRGBToLinear();}
  }
  // heat leaving the cooler: a glow over the core with wavy arrows that come off it and rise, more and stronger as it rejects more heat
  const glow=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},q:{value:0},y:{value:0.5},c0:{value:new T.Vector3()},c1:{value:new T.Vector3()}},vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'varying vec2 p;uniform float t,q,y;uniform vec3 c0,c1;void main(){float x=p.x*2.0-1.0,h=max(0.0,(p.y-y)/(1.0-y)),s=0.62+0.38*sin(x*5.0+1.7*sin(p.y*7.0-t*1.6)+t*0.4)+0.22*sin(x*11.0-p.y*9.0+t*2.4),w=1.0-smoothstep(0.40,0.98,abs(x)+0.12*h*sin(p.y*8.0-t*2.0));float a=q*w*s*(p.y<y?smoothstep(0.0,0.6*y,p.y):pow(1.0-h,1.6));gl_FragColor=vec4(mix(c0,c1,clamp(0.2+1.5*h,0.0,1.0)),clamp(a,0.0,0.8));}'}));
  glow.layers.set(1);glow.renderOrder=5;ck.add(glow);
  const COLS=7,NA=COLS*3,NK=15,RANK=[3,1,5,0,6,2,4],air=[],ag=new T.BufferGeometry(),ap=new Float32Array(NA*NK*12),ac=new Float32Array(NA*NK*16),ai=[];
  for(let i=0;i<NA;i++){const c=i%COLS,r=(i/COLS)|0;air.push({x:(c+0.5)/COLS-0.5,y:0.22+0.28*((c*2+r)%3),u:(r/3+c*0.381)%1,f:c*2.1,k:RANK[c]/COLS});}
  for(let h=0;h<2;h++)for(let i=0;i<NA;i++)for(let j=0;j<NK-1;j++){const o=((h*NA+i)*NK+j)*2;ai.push(o,o+1,o+3,o,o+3,o+2);} // light outlines first, colour on top
  ag.setAttribute('position',new T.BufferAttribute(ap,3).setUsage(T.DynamicDrawUsage));ag.setAttribute('col',new T.BufferAttribute(ac,4).setUsage(T.DynamicDrawUsage));ag.setIndex(ai);
  const airM=new T.Mesh(ag,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'attribute vec4 col;varying vec4 v;void main(){v=col;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec4 v;void main(){gl_FragColor=v;}'}));airM.frustumCulled=false;airM.renderOrder=6;airM.layers.set(1);scene.add(airM);
  function airDraw(){
    const q=S.hb?S.hb.air:0;airM.visible=glow.visible=K.n>0&&q>0.04;if(!airM.visible)return;
    const H=cH(),k=ck.scale.x,blow=windOf(S.kmh||0,K.fan),show=clamp(0.30+q/4.2,0.30,1),str=clamp(0.72+q/9,0.72,1),big=clamp(0.85+q/9,0.85,1.3),reach=0.66+0.30*clamp(q/5,0,1),e=ck.matrixWorld.elements,gy=H+reach+0.12;
    glow.scale.set(CL*1.36,gy,1);glow.position.set(0,gy/2,CT*0.55+0.09);const gu=glow.material.uniforms;gu.y.value=H/gy;gu.q.value=clamp(0.10+q/11,0.10,0.55)*(C.dark?1:0.9);gu.c0.value.set(1,0.60,0.20);gu.c1.value.set(C.atf[0]/255,C.atf[1]/255,C.atf[2]/255);
    const at=(p,s,o)=>{const h=Math.max(0,s),x=p.x*(CL-0.16)*(1+0.16*h)+0.044*Math.sin(11*s+p.f)*Math.min(1,0.2+h*2.4),y=0.05+p.y*(H-0.10)+reach*(0.14*h+0.86*h*h),z=CT*0.55+0.10+(0.12+0.30*blow)*(1-Math.exp(-2.4*h));o[0]=e[0]*x+e[4]*y+e[8]*z+e[12];o[1]=e[1]*x+e[5]*y+e[9]*z+e[13];o[2]=e[2]*x+e[6]*y+e[10]*z+e[14];};
    const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z,c0=[250,126,30],c1=C.atf,cb=C.dark?[18,20,23]:[255,255,255],X=[],a=[0,0,0],TL=0.46,N1=NA*NK*6,N2=NA*NK*8;let o=0,c=0;
    for(const p of air){const on=p.k<show?1:0,hd=p.u*1.25;
      for(let j=0;j<NK;j++){const s=hd-(j===0?0:j<3?0.085:0.085+(TL-0.085)*(j-2)/(NK-3));at(p,s,a);X[j]=[a[0],a[1],a[2],s];}
      for(let j=0;j<NK;j++){const A=X[Math.max(0,j<3?0:j-1)],B=X[Math.min(NK-1,j<3?3:j+1)],Q=X[j],tx=A[0]-B[0],ty=A[1]-B[1],tz=A[2]-B[2],ex=cx-Q[0],ey=cy-Q[1],ez=cz-Q[2],nx=ty*ez-tz*ey,ny=tz*ex-tx*ez,nz=tx*ey-ty*ex;
        const s=Q[3],l=Math.hypot(nx,ny,nz)||1,w=k*big*(j===0?0:j===1?0.052:0.0195)/l,v=w+k*(j===0?0.012:j===1?0.026:0.014)/l,g=clamp(s/0.7,0,1),al=s<=0?0:on*str*(j<3?1:1-(j-2)/(NK-3))*clamp(s/0.10,0,1)*clamp((1.22-hd)/0.34,0,1);
        for(let m=0;m<2;m++){const q=m?-1:1;for(const [z,f] of [[N1,w],[0,v]]){ap[z+o]=Q[0]+q*nx*f;ap[z+o+1]=Q[1]+q*ny*f;ap[z+o+2]=Q[2]+q*nz*f;}o+=3;
          for(let r=0;r<3;r++){ac[N2+c+r]=lerp(c0[r],c1[r],g)/255;ac[c+r]=cb[r]/255;}ac[N2+c+3]=al;ac[c+3]=al*0.7;c+=4;}}}
    ag.attributes.position.needsUpdate=ag.attributes.col.needsUpdate=true;
  }
  function airMove(dt){const v=(0.20+0.30*windOf(S.kmh||0,K.fan))*dt;for(const p of air){p.u+=v;if(p.u>1)p.u-=1;}glow.material.uniforms.t.value+=dt*(0.8+1.2*windOf(S.kmh||0,K.fan));}
  // moving it by hand: the camera holds still while it is dragged, then eases to fit everything again
  function coolDrag(dx,dy){held=true;const h=cH()/2,p=K.pos||PU;K.pos=[clamp(p[0]+dx*upx,cen[0]-half[0]+0.25,cen[0]+half[0]-0.25),clamp(p[1]-dy*upx,cen[1]-half[1]+0.2-h,cen[1]+half[1]-0.2-h)].map(v=>clamp(v,-6,6));}
  const coolDrop=()=>{held=false;ease=0;};
  const ckFlat=(x,y,z)=>{q0.set(x,y,z).applyMatrix4(ck.matrixWorld);return flatPt();};
  function coolBox(){const h=cH(),b=[1e9,1e9,-1e9,-1e9];for(const x of [-1,1])for(const y of [0,h])for(const z of [-1,1]){const p=ckFlat(x*CL/2,y,z*CT/2);b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1]);}return b;}
  function coolMove(dt){if(!K.n)return;if(fan)fan.rotation.z-=dt*8;const v=(S.hb?S.hb.gpm:1)*dt*0.55;MC.hot.map.offset.x-=v;MC.cold.map.offset.x-=v;airMove(dt);}
  let live=[];
  const spun=(p,geo,m,Z)=>{const im=ring(p,geo,m,Z,(o,a)=>{o.rotation.x=a;});live.push([p,im]);return im;};
  function build(){
    for(const [p,im] of live){p.spin.remove(im);im.geometry.dispose();im.dispose&&im.dispose();}live=[];
    const wheel=(p,row,b0,b1,m,sx,sr)=>{const nu=20,nv=3,c=[0],pt=i=>{const t=lerp(row[0],row[1],i/nu),s=shellPt(t),k=corePt(t);return [s,k,[(s[0]+k[0])/2,(s[1]+k[1])/2]];};
      let a=0;for(let i=1;i<=nu;i++){const q0=pt(i-1)[2],q1=pt(i)[2],l=Math.hypot(q1[0]-q0[0],q1[1]-q0[1]);a+=Math.tan(lerp(b0,b1,(i-0.5)/nu))/((q0[1]+q1[1])/2)*l;c.push(a);}
      const g=sheet((i,j)=>{const [s,k]=pt(i),f=j/nv;return [lerp(k[0],s[0]*sx,f),lerp(k[1],0.72+(s[1]-0.72)*sr,f),c[i]];},nu,nv,0.011);spun(p,g,m,Math.round(p===imp?D.Zp:D.Zt));return a;};
    wheel(imp,ROW.imp,Math.atan(G.tpi),D.ap*DEG,M.imp,1.0,1.0);wheel(tur,ROW.tur,Math.atan(G.tti),D.at*DEG,M.tur,0.95,0.96);
    const n=14,cm=camber(Math.atan(G.tsi),D.as*DEG,2*STX,n),rm=0.55,Tk=Math.min(0.2,0.34*(TAU*rm/D.Zs)/(2*STX))*2*STX,pos=[],idx=[],prof=[];
    for(let i=0;i<=n;i++)prof.push([i,1]);for(let i=n-1;i>0;i--)prof.push([i,-1]);
    const rs=[STR[0]-0.004,rm,STR[1]+0.004],L=prof.length;
    for(const r of rs)for(const [i,s] of prof){const a=cm[Math.max(0,i-1)],b=cm[Math.min(n,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),h=naca(i/n,Tk)+0.0035,y=cm[i][0]+s*dy/l*h,x=cm[i][1]-s*dx/l*h-STX,q=y/rm;pos.push(x,r*Math.cos(q),r*Math.sin(q));}
    for(let j=0;j<rs.length-1;j++)for(let i=0;i<L;i++){const a=j*L+i,b=j*L+(i+1)%L;idx.push(a,b,b+L,a,b+L,a+L);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();spun(sta,g,M.sta,D.Zs);
    // stamped tabs that hold the blades in the shells
    const tab=new T.BoxGeometry(0.052,0.012,0.022);
    for(const t of [28*DEG,-14*DEG]){const q=shellPt(t),g1=tab.clone();spun(imp,g1,M.impS,D.Zp);const im=live[live.length-1][1],o=new T.Object3D();for(let i=0;i<D.Zp;i++){const a=TAU*i/D.Zp;o.rotation.set(0,0,0);o.position.set(q[0]*1.10,(0.72+(q[1]-0.72)*1.09)*Math.cos(a),(0.72+(q[1]-0.72)*1.09)*Math.sin(a));o.rotation.set(a,0,-HALF+t,'XYZ');o.updateMatrix();im.setMatrixAt(i,o.matrix);}}
    flowDirty=true;
  }
  // fluid: each streak follows the blade passages, computed from the same flow solution as the gauges
  const NP=matchMedia('(max-width:899px)').matches?240:340,NT=12,pts=[];let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
  for(let i=0;i<NP;i++)pts.push({s:rnd(),u:0.14+0.72*rnd(),a:rnd()*TAU});
  const fg=new T.BufferGeometry(),fp=new Float32Array(NP*NT*6),fa=new Float32Array(NP*NT*2),fi=[];
  for(let i=0;i<NP;i++)for(let j=0;j<NT;j++){const o=(i*NT+j)*2,q=1-j/(NT-1);fa[o]=fa[o+1]=j?q**1.4:0;if(j<NT-1)fi.push(o,o+1,o+3,o,o+3,o+2);}
  fg.setAttribute('position',new T.BufferAttribute(fp,3).setUsage(T.DynamicDrawUsage));fg.setAttribute('al',new T.BufferAttribute(fa,1));fg.setIndex(fi);
  const fm=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{c:{value:new T.Vector3(1,0,0)}},vertexShader:'attribute float al;varying float v;void main(){v=al;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'uniform vec3 c;varying float v;void main(){gl_FragColor=vec4(c,0.88*v);}'});
  const fmesh=new T.Mesh(fg,fm);fmesh.frustumCulled=false;fmesh.renderOrder=5;scene.add(fmesh);
  const NS=200,FL={x0:new Float32Array(NS+1),r0:new Float32Array(NS+1),x1:new Float32Array(NS+1),r1:new Float32Array(NS+1),rm:new Float32Array(NS+1),tb:new Float32Array(NS+1),row:new Int8Array(NS+1),f:new Float32Array(NS+1),om:new Float32Array(NS+1),W:new Float32Array(NS+1),L:1};
  let flowDirty=true,lastE=-1;
  function flowPath(e){ // one loop round the torus, resampled evenly along its length
    const q=[],add=(s,k,row,f,tb)=>q.push([k[0],k[1],s[0],s[1],row,f,tb]),n=28,oi=OFF.imp*e,ot=OFF.tur*e,os=OFF.sta*e;
    for(let i=0;i<=n;i++){const f=i/n,t=lerp(ROW.imp[0],ROW.imp[1],f),s=shellPt(t),k=corePt(t);add([s[0]+oi,s[1]],[k[0]+oi,k[1]],0,f,Math.tan(lerp(Math.atan(G.tpi),D.ap*DEG,f)));}
    for(let i=1;i<6;i++)q.push([0,0,0,0,1,i/6,0]);const g1=n+1;
    for(let i=0;i<=n;i++){const f=i/n,t=lerp(ROW.tur[0],ROW.tur[1],f),s=shellPt(t),k=corePt(t);add([s[0]*0.95+ot,s[1]],[k[0]+ot,k[1]],2,f,Math.tan(lerp(Math.atan(G.tti),D.at*DEG,f)));}
    const g2=q.length;for(let i=1;i<6;i++)q.push([0,0,0,0,3,i/6,0]);
    for(let i=0;i<=12;i++){const f=i/12,x=lerp(-STX,STX,f)+os;add([x,STR[0]+0.01],[x,STR[1]-0.01],4,f,Math.tan(lerp(Math.atan(G.tsi),D.as*DEG,f)));}
    const g3=q.length;for(let i=1;i<6;i++)q.push([0,0,0,0,5,i/6,0]);q.push([...q[0]]);q[q.length-1][4]=5;q[q.length-1][5]=1;
    for(const g of [g1,g2,g3]){const a=q[g-1],b=q[g+5];for(let i=0;i<5;i++)for(let c=0;c<4;c++)q[g+i][c]=lerp(a[c],b[c],(i+1)/6);}
    const len=[0];for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i];len.push(len[i-1]+Math.hypot((b[0]+b[2]-a[0]-a[2])/2,(b[1]+b[3]-a[1]-a[3])/2));}
    FL.L=len[len.length-1];let j=0;
    for(let i=0;i<=NS;i++){const l=FL.L*i/NS;while(j<len.length-2&&len[j+1]<l)j++;const w=clamp((l-len[j])/((len[j+1]-len[j])||1),0,1),a=q[j],b=q[j+1];
      FL.x0[i]=lerp(a[0],b[0],w);FL.r0[i]=lerp(a[1],b[1],w);FL.x1[i]=lerp(a[2],b[2],w);FL.r1[i]=lerp(a[3],b[3],w);FL.rm[i]=(FL.r0[i]+FL.r1[i])/2;const n1=a[4]===b[4]||w<0.5?a:b;FL.row[i]=n1[4];FL.f[i]=a[4]===b[4]?lerp(a[5],b[5],w):n1[5];FL.tb[i]=a[4]===b[4]?lerp(a[6],b[6],w):n1[6];}
    lastE=e;flowDirty=false;
  }
  function flowField(){
    let W=0;for(let i=0;i<=NS;i++){const o=omAt(FL.row[i],FL.f[i],FL.tb[i],FL.rm[i]);FL.om[i]=o;if(i)W+=(FL.om[i-1]+o)/2/NS;FL.W[i]=W;}
  }
  const look=(A,s)=>{const q=s*NS,i=Math.min(NS-1,q|0);return A[i]+(A[i+1]-A[i])*(q-i);};
  function flowMove(dt){const ds=S.v/(G.Rp/0.915)*S.k*dt/FL.L;for(const p of pts){p.a+=look(FL.om,p.s)*S.k*dt;p.s+=ds;p.s-=Math.floor(p.s);}}
  const dir=new T.Vector3(),dir2=new T.Vector3(),q0=new T.Vector3();
  function flowDraw(){
    const vs=S.v/(G.Rp/0.915)*S.k/FL.L,W1=FL.W[NS],TL=0.5,cx=cam.position.x,cy=cam.position.y,cz=cam.position.z;let o=0;
    const X=new Float32Array(NT),Y=new Float32Array(NT),Z=new Float32Array(NT);
    for(const p of pts){const Wh=look(FL.W,p.s);
      for(let j=0;j<NT;j++){const t=TL*j/(NT-1);let s=p.s-vs*t,wr=0;while(s<0){s+=1;wr--;}while(s>=1){s-=1;wr++;}
        const d=vs*t,av=Math.abs(d)<1e-5?look(FL.om,p.s):(Wh-(look(FL.W,s)+wr*W1))/d,a=p.a-av*S.k*t,r=lerp(look(FL.r0,s),look(FL.r1,s),p.u);
        X[j]=lerp(look(FL.x0,s),look(FL.x1,s),p.u);Y[j]=r*Math.cos(a);Z[j]=r*Math.sin(a);}
      for(let j=0;j<NT;j++){const a=Math.max(0,j-1),b=Math.min(NT-1,j+1),tx=X[a]-X[b],ty=Y[a]-Y[b],tz=Z[a]-Z[b],ex=cx-X[j],ey=cy-Y[j],ez=cz-Z[j];
        let nx=ty*ez-tz*ey,ny=tz*ex-tx*ez,nz=tx*ey-ty*ex;const l=Math.hypot(nx,ny,nz)||1,w=0.0092*(j?1-0.75*(j-1)/(NT-2):0.25)/l;nx*=w;ny*=w;nz*=w;
        fp[o++]=X[j]+nx;fp[o++]=Y[j]+ny;fp[o++]=Z[j]+nz;fp[o++]=X[j]-nx;fp[o++]=Y[j]-ny;fp[o++]=Z[j]-nz;}}
    fg.attributes.position.needsUpdate=true;
  }
  const view={yaw:0.62,pit:0.27,zoom:1,e:0.85,fx:0,fk:0,cut:0},home={...view};let W=0,H=0,phc=1.2;
  const sample=[];for(const [k,x,r] of [['cover',-0.62,0.95],['cover',-0.3,1.06],['cover',-0.74,0.1],['tur',0,1],['imp',0.0,1.06],['imp',0.3,0.8]])for(let i=0;i<12;i++)sample.push([k,x,r*Math.cos(TAU*i/12),r*Math.sin(TAU*i/12)]);
  function place(){
    const e=view.e;for(const k in OFF)P[k].g.position.x=OFF[k]*e;
    P.piston.g.position.x-=0.092*sst(S.lam)*(1-0);
    const xs=OFF.sta*e,xe=0.86+OFF.imp*e;P.fix.g.position.x=0;tube.position.x=xs-STX+0.01;tube.scale.x=xe-tube.position.x;race.position.x=xs;fl.position.x=xe;
    const xt=OFF.tur*e-0.30;rod.position.x=xt;rod.scale.x=xe+0.42-xt;spl.position.x=xe+0.24;
    dir.set(Math.sin(view.yaw)*Math.cos(view.pit),Math.sin(view.pit),Math.cos(view.yaw)*Math.cos(view.pit));
    if(Math.hypot(dir.y,dir.z)>0.12)phc=Math.atan2(dir.z,dir.y);
    const hA=lerp(58,64,e)*DEG,hB=58*DEG*(1-sst(e*1.6));const hC=70*DEG;setW(WA,phc,hA);setW(WB,phc,hB);setW(WC,phc,hC);setW(WI,phc,Math.max(hB,hA*view.cut));
    for(const k in P){const p=P[k],h=p.W===WA?hA:p.W===WC?hC:hB,on=p.W&&h>0.03;p.c1.visible=p.c2.visible=!!on;p.c1.rotation.x=phc+h;p.c2.rotation.x=phc-h;}
    P.cover.spin.rotation.x=P.imp.spin.rotation.x=S.aI;P.tur.spin.rotation.x=P.piston.spin.rotation.x=P.shaft.spin.rotation.x=S.aT;P.sta.spin.rotation.x=S.aS;P.sta.roll.rotation.x=S.uR*P.sta.sp;
    // fit the whole model in the frame
    const rx=new T.Vector3(Math.cos(view.yaw),0,-Math.sin(view.yaw)),uy=new T.Vector3().crossVectors(dir,rx),tn=Math.tan(cam.fov*DEG/2),ty=tn*0.90,tx=ty*cam.aspect,all=sample.map(([k,x,y,z])=>[x+OFF[k]*e,y,z]);all.push([xe+0.42,0,0],[xe+0.05,0.4,0],[xe+0.05,-0.4,0]);
    const cy=Math.cos(view.yaw);if(cy>0.12)tgt=1;else if(cy<-0.12)tgt=-1;const now=performance.now(),ft=clamp((now-was)/1000,0,0.1);was=now;swing+=clamp(tgt-swing,-3.4*ft,3.4*ft);
    let c=fit?[fit[0],fit[1]]:[0,0],d=fit?fit[2]:6.5;const flat=(x,y,z)=>{const u=x*rx.x+y*rx.y+z*rx.z,v=x*uy.x+y*uy.y+z*uy.z,w=x*dir.x+y*dir.y+z*dir.z,s=d/(d-w);return [c[0]+(u-c[0])*s,c[1]+(v-c[1])*s,s];};
    for(let it=0;it<4;it++){const q=all.map(p=>flat(...p));
      if(K.n){if(K.pos)PU=[...K.pos];else if(swing===1||swing===-1)PU=dock(swing,flat,xe);else{const a=dock(1,flat,xe),b=dock(-1,flat,xe),t=(1-swing)/2;PU=[lerp(a[0],b[0],sst(t)),lerp(a[1],b[1],t)];}q.push([PU[0]-HW,PU[1]-(K.pos?0.55:0.30)],[PU[0]+HW,PU[1]+cH()+0.52]);}
      const a=[1e9,1e9],b=[-1e9,-1e9];for(const p of q)for(let i=0;i<2;i++){a[i]=Math.min(a[i],p[i]);b[i]=Math.max(b[i],p[i]);}
      c=[(a[0]+b[0])/2,(a[1]+b[1])/2];d=Math.max((b[0]-a[0])/2/tx,(b[1]-a[1])/2/ty)+0.35;}
    if(!K.pos)PU[1]+=Math.sin(Math.PI*(1-swing)/2)*1.1; // crossing to the other side, it swings over the top
    if(held&&fit){c=[fit[0],fit[1]];d=fit[2];}else{if(ease<1&&fit){ease=Math.min(1,ease+2.8*ft);const k=sst(ease);c=[lerp(fit[0],c[0],k),lerp(fit[1],c[1],k)];d=lerp(fit[2],d,k);}if(ease>=1)fit=[c[0],c[1],d];}
    d/=view.zoom;q0.set(0,0,0).addScaledVector(rx,c[0]).addScaledVector(uy,c[1]);if(view.fk>0){dir2.set(view.fx,0,0);q0.lerp(dir2,view.fk);}cam.position.copy(q0).addScaledVector(dir,d);cam.up.set(0,1,0);cam.lookAt(q0);cam.updateMatrixWorld();
    const D0=dir.dot(cam.position);upx=2*D0*tn/H;cen=[rx.dot(cam.position),uy.dot(cam.position)];half=[D0*tn*cam.aspect,D0*tn];coolPlace(xe,rx,uy);
  }
  function theme(){for(const [m,k,f] of mats)m.color.setRGB(Math.min(1,C[k][0]/255*f),Math.min(1,C[k][1]/255*f),Math.min(1,C[k][2]/255*f)).convertSRGBToLinear();fm.uniforms.c.value.set(C.atf[0]/255,C.atf[1]/255,C.atf[2]/255);R.toneMappingExposure=C.dark?1.0:1.18;}
  function render(){
    if(flowDirty||Math.abs(view.e-lastE)>1e-4)flowPath(view.e);
    place();flowField();
    const hot=S.held?0.55:0;M.roll.color.setRGB(...(S.held?C.atf:C.steel).map(v=>v/255)).convertSRGBToLinear();M.roll.emissive.setRGB(hot*0.6,0,hot*0.06);
    M.lin.emissive.setRGB(...C.lock.map(v=>v/255*0.5*S.lam));flowDraw();airDraw();R.render(scene,cam);
    if(K.n){R.autoClear=false;R.clearDepth();cam.layers.set(1);R.render(scene,cam);cam.layers.set(0);R.autoClear=true;} // the cooler and its heat are never hidden by the converter
  }
  const prj=(x,r,a)=>{q0.set(x,r*Math.cos(a),r*Math.sin(a));return flatPt();},flatPt=()=>{q0.project(cam);return [(q0.x+1)/2*W,(1-q0.y)/2*H];};
  return {coolDrag,coolDrop,coolBox,busy:()=>ease<1||swing!==tgt,size(w,h,d){W=w;H=h;R.setPixelRatio(d);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();},build,theme,render,coolAt:(x,y)=>ckFlat(x*CL/2,y*cH(),0),coolSide:()=>-hs,move(dt){if(flowDirty)flowPath(view.e);flowField();flowMove(dt);coolMove(dt);},view,home,prj,phi:()=>phc,info:()=>R.info.render};
}
