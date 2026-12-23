/* ---------- 5. How fast the fluid turns at each station of its loop, seen from outside, rad/s ---------- */
// rows: 0 impeller, 1 gap, 2 turbine, 3 gap, 4 stator, 5 gap; f is the way along the row, tb the blade's tangent, r the radius
const RX=0.915,RI=0.555;
function omAt(row,f,tb,r){
  if(S.locked)return S.we;
  if(S.v<0)return [S.we,(S.we+S.wt)/2,S.wt,(S.wt+S.we)/2,S.ws,S.we][row];
  const vk=S.v*RX/G.Rp,q=1/(r*r),xI=S.cp/G.Rp*RX*RX*q,xT=S.ct/G.Rt*RI*RI*q,xS=S.cs/G.Rs*RI*RI*q;let b;
  if(row===0){b=S.we+vk*tb/r;return f<0.14?lerp(xS,b,sst(f/0.14)):f>0.7?lerp(b,xI,sst((f-0.7)/0.3)):b;}
  if(row===1)return xI;
  if(row===2){b=S.wt+vk*tb/r;return f<0.12?lerp(xI,b,sst(f/0.12)):f>0.85?lerp(b,xT,sst((f-0.85)/0.15)):b;}
  if(row===3)return xT;
  if(row===4){b=S.ws+vk*tb/r;return f<0.15?lerp(xT,b,sst(f/0.15)):b;}
  return xS;
}
