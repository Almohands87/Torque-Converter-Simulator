const DEG=Math.PI/180,TAU=Math.PI*2,HALF=Math.PI/2,RPMK=60/TAU;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sst=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const $=id=>document.getElementById(id);
const NF=new Intl.NumberFormat('en-US',{maximumFractionDigits:0});
const f0=v=>NF.format(Math.round(v)),f1=v=>v.toFixed(1),f2=v=>v.toFixed(2);
const rgba=(c,a)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
const FONT='"Barlow Semi Condensed",Barlow,system-ui,sans-serif';
