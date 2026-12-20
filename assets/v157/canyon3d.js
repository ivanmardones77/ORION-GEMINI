/* ===== V157 · MISIÓN 03B · CAÑÓN DE NEO ALBA (vóxeles 3D, cámara que cambia y gira) =====
   Tramo de prueba: avenida con cámara trasera y curvas (la cámara gira con la ruta) y paso a vista cenital
   sobre la zona industrial. Three.js se carga al entrar (assets/v157/three.min.js) y se dibuja a baja
   resolución ampliada en píxel. Todo va en coordenadas de raíl: s (avance), ox (lateral), oy (altura). */
(function(){
const BASE=(window.ORION_V157_BASE||'assets/v157/');
const F={on:false,root:null,cv:null,ren:null,sc:null,cam:null,k:3,raf:0,last:0,keys:{},drag:null,dodgeQ:0,misHeld:false,misPid:null,hs:0,paused:false,bot:false,cb:null,hud:{},hudT:0};
let T=null,S=null,W=null;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),smooth=t=>t*t*(3-2*t);
const ALT0=11,OXR=12,OYMIN=-6,OYMAX=8,SPD=46;
/* ---------- ruta: tramos rectos y curvas ---------- */
const ROUTE=[['go',230],['turn',90],['go',200],['turn',-90],['go',170],['turn',-90],['go',380],['turn',90],['go',260],['turn',-90],['go',300],['turn',90],['go',200],['go',2800]];
const TUN0=1410,TUN1=2060,BOSS0=2160;
const MODES=[{s:0,m:'chase'},{s:640,m:'chase'},{s:700,m:'top'},{s:1290,m:'top'},{s:1340,m:'chase'},{s:1352,m:'chase'},{s:1398,m:'cock'},{s:2066,m:'cock'},{s:2120,m:'chase'}];
const inTun=s=>s>TUN0-4&&s<TUN1+4;
function buildPath(){const P=[];let x=0,z=0,h=0;const Rc=38;
 for(const [k,v] of ROUTE){if(k==='go'){for(let i=0;i<v;i++){P.push([x,z,h]);x+=Math.sin(h);z+=Math.cos(h);}}
  else{const a=v*Math.PI/180,n=Math.round(Math.abs(a)*Rc);for(let i=0;i<n;i++){P.push([x,z,h]);h+=a/n;x+=Math.sin(h);z+=Math.cos(h);}}}
 P.push([x,z,h]);return P;}
function fr(s){const P=W.path,i=clamp(Math.floor(s),0,P.length-2),t=clamp(s-i,0,1),a=P[i],b=P[i+1];
 let dh=b[2]-a[2];return{x:lerp(a[0],b[0],t),z:lerp(a[1],b[1],t),h:a[2]+dh*t};}
function toWorld(s,ox,y){const f=fr(s),sh=Math.sin(f.h),ch=Math.cos(f.h);return [f.x-ch*ox,y,f.z+sh*ox,f.h];}
/* ---------- texturas pixel ---------- */
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);
 const t=new T.CanvasTexture(c);t.magFilter=T.NearestFilter;t.minFilter=T.NearestMipmapLinearFilter;t.generateMipmaps=true;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;}return t;}
function facadeTex(){return canvasTex(64,64,(g,w,h)=>{g.fillStyle='#55506e';g.fillRect(0,0,w,h);g.fillStyle='#47425e';for(let y=0;y<h;y+=16)g.fillRect(0,y,w,2);
 for(let x=0;x<w;x+=16)g.fillRect(x,0,1,h);
 const L=['#ffd27a','#ffb35c','#8fe8ff','#ff7ac0','#fff1c8'];for(let y=5;y<h;y+=16)for(let x=3;x<w;x+=8){const lit=Math.random()<.38;g.fillStyle=lit?L[Math.floor(Math.random()*L.length)]:'#272439';g.fillRect(x,y,4,6);if(lit){g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x,y,4,1);}}},true);}
function streetTex(){return canvasTex(32,32,(g,w,h)=>{g.fillStyle='#2b2836';g.fillRect(0,0,w,h);g.fillStyle='#34303f';for(let i=0;i<40;i++)g.fillRect(Math.random()*w|0,Math.random()*h|0,1,1);
 g.fillStyle='#f0c84a';g.fillRect(15,0,2,14);g.fillStyle='#4b4558';g.fillRect(0,0,1,h);g.fillRect(31,0,1,h);},true);}
/* ---------- geometría fusionada ---------- */
function Merge(){this.p=[];this.c=[];this.u=[];}
Merge.prototype.quad=function(a,b,c,d,col,uv){const cs=Array.isArray(col[0])?col:[col,col,col,col];for(const [v,k] of [[a,0],[b,1],[c,2],[a,0],[c,2],[d,3]]){this.p.push(v[0],v[1],v[2]);const q=cs[k];this.c.push(q[0],q[1],q[2]);if(uv){const t=uv[k];this.u.push(t[0],t[1]);}}};
Merge.prototype.mesh=function(mat){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
 if(this.u.length)g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.computeBoundingSphere();return new T.Mesh(g,mat);};
function hex(c,k=1){const x=new T.Color(c);return [x.r*k,x.g*k,x.b*k];}
/* caja orientada (centro cx,cz, ancho w a lo largo del rumbo h, fondo d, alto y0..y1) */
function obox(fac,roof,cx,cz,h,w,d,y0,y1,tint,roofCol,texScale){
 const sh=Math.sin(h),ch=Math.cos(h),fx=[sh,ch],rx=[-ch,sh];
 const P=(a,b,y)=>[cx+fx[0]*a+rx[0]*b,y,cz+fx[1]*a+rx[1]*b];
 const hw=w/2,hd=d/2,ts=texScale||.045;
 const sides=[[[ hw,-hd],[ hw, hd],.86],[[-hw, hd],[-hw,-hd],.78],[[-hw,-hd],[ hw,-hd],.92],[[ hw, hd],[-hw, hd],.7]];
 for(const [A,B,k] of sides){const len=Math.hypot(B[0]-A[0],B[1]-A[1]);const col=[tint[0]*k,tint[1]*k,tint[2]*k];
  fac.quad(P(A[0],A[1],y0),P(B[0],B[1],y0),P(B[0],B[1],y1),P(A[0],A[1],y1),col,[[0,y0*ts],[len*ts,y0*ts],[len*ts,y1*ts],[0,y1*ts]]);}
 roof.quad(P(-hw,-hd,y1),P(hw,-hd,y1),P(hw,hd,y1),P(-hw,hd,y1),roofCol);
 return [P(-hw,-hd,y1),P(hw,hd,y1)];}
function sbox(roof,cx,y0,cz,h,w,d,hgt,col){ /* caja sólida de color (detalles, chimeneas) */
 const sh=Math.sin(h),ch=Math.cos(h),fx=[sh,ch],rx=[-ch,sh];const P=(a,b,y)=>[cx+fx[0]*a+rx[0]*b,y,cz+fx[1]*a+rx[1]*b];const hw=w/2,hd=d/2,y1=y0+hgt;
 const S=[[[ hw,-hd],[ hw, hd],.86],[[-hw, hd],[-hw,-hd],.78],[[-hw,-hd],[ hw,-hd],.92],[[ hw, hd],[-hw, hd],.7]];
 for(const [A,B,k] of S)roof.quad(P(A[0],A[1],y0),P(B[0],B[1],y0),P(B[0],B[1],y1),P(A[0],A[1],y1),[col[0]*k,col[1]*k,col[2]*k]);
 roof.quad(P(-hw,-hd,y1),P(hw,-hd,y1),P(hw,hd,y1),P(-hw,hd,y1),col);}
/* ---------- V157b · gráficos: brillos, luces, cielo, lluvia, humo ---------- */
let GT=null,STX=null,SHT=null;
function linTex(t){t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;t.generateMipmaps=false;return t;}
function radTex(k){return linTex(canvasTex(32,32,(g,w,h)=>{const r=g.createRadialGradient(16,16,0,16,16,16);
 const st=k==='glow'?[[0,1],[.16,.9],[.42,.25],[1,0]]:k==='smoke'?[[0,.9],[.55,.45],[1,0]]:[[0,1],[.5,.55],[1,0]];
 for(const [o,a] of st)r.addColorStop(o,'rgba(255,255,255,'+a+')');g.fillStyle=r;g.fillRect(0,0,w,h);}));}
function pointMat(add,far){return new T.ShaderMaterial({uniforms:{map:{value:add?GT:STX},sc:{value:240},far:{value:far}},
 vertexShader:'attribute float gs;attribute vec4 gc;varying vec4 vC;uniform float sc;uniform float far;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float d=max(.5,-mv.z);gl_PointSize=min(180.,gs*sc/d);vC=gc;vC.a*=clamp((far-d)/(far*.5),0.,1.);}',
 fragmentShader:'uniform sampler2D map;varying vec4 vC;void main(){float a=texture2D(map,gl_PointCoord).a*vC.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb,a);}',
 transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending});}
function Pool(n,add,far){const g=new T.BufferGeometry(),p=new Float32Array(n*3),c=new Float32Array(n*4),s=new Float32Array(n);
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('gc',new T.BufferAttribute(c,4));g.setAttribute('gs',new T.BufferAttribute(s,1));
 for(const k of ['position','gc','gs'])g.attributes[k].setUsage(T.DynamicDrawUsage);
 const m=new T.Points(g,pointMat(add,far||360));m.frustumCulled=false;m.renderOrder=add?6:5;F.sc.add(m);
 return{n,i:0,m,mat:m.material,add(x,y,z,col,a,sz){if(this.i>=n)return;const i=this.i++;p[i*3]=x;p[i*3+1]=y;p[i*3+2]=z;c[i*4]=col[0];c[i*4+1]=col[1];c[i*4+2]=col[2];c[i*4+3]=a;s[i]=sz;},
  flush(){g.setDrawRange(0,this.i);for(const k of ['position','gc','gs'])g.attributes[k].needsUpdate=true;}};}
/* posiciones locales de los vóxeles luminosos, con el mismo centrado que OVox.mesh */
function glowLocal(v,sc){let mnx=1e9,mny=1e9,mnz=1e9,mxx=-1e9,mxz=-1e9;for(const q of v.m.values()){mnx=Math.min(mnx,q.x);mxx=Math.max(mxx,q.x);mny=Math.min(mny,q.y);mnz=Math.min(mnz,q.z);mxz=Math.max(mxz,q.z);}
 const cx=(mnx+mxx)/2,cz=(mnz+mxz)/2,o=[];for(const q of v.m.values())if(q.g)o.push({p:new T.Vector3((q.x+.5-cx)*sc,(q.y+.5-mny)*sc,(q.z+.5-cz)*sc),c:hex(q.c),z:q.z});return o;}
/* texturas de ciudad */
function facadeTex2(kind){const sz=kind==='res'?64:128;const t=canvasTex(sz,sz,(g,w,h)=>{
 if(kind==='glass'){
  g.fillStyle='#2b385c';g.fillRect(0,0,w,h);
  const grd=g.createLinearGradient(0,0,w,h);grd.addColorStop(0,'rgba(120,200,255,.16)');grd.addColorStop(.5,'rgba(255,140,210,.08)');grd.addColorStop(1,'rgba(40,60,110,.2)');g.fillStyle=grd;g.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=12){g.fillStyle='#1b2238';g.fillRect(0,y,w,3);const fl=Math.random();
   for(let x=0;x<w;x+=16){const r=Math.random()*(fl<.2?.4:1);
    g.fillStyle=r>.68?'#8fe8ff':r>.52?'#ffd9a0':r>.44?'#ff7ac0':'#36466d';g.fillRect(x+2,y+4,12,6);
    if(r>.52){g.fillStyle='rgba(255,255,255,.45)';g.fillRect(x+2,y+4,12,1);if(Math.random()<.35){g.fillStyle='rgba(18,24,42,.45)';g.fillRect(x+2,y+7,12,3);}}
    else{g.fillStyle='rgba(140,200,255,.14)';g.fillRect(x+3,y+5,4,4);}}}
  g.fillStyle='#182034';for(let x=0;x<w;x+=16)g.fillRect(x,0,2,h);return;}
 if(kind==='ind'){
  g.fillStyle='#4e4344';g.fillRect(0,0,w,h);
  for(let x=0;x<w;x+=4){g.fillStyle=x%8?'#443a3c':'#5e5152';g.fillRect(x,0,2,h);}
  g.fillStyle='#2a2224';g.fillRect(0,0,w,5);g.fillRect(0,62,w,4);
  for(let y=12;y<h-16;y+=32)for(let x=6;x<w;x+=30){const on=Math.random()<.55;
   g.fillStyle='#241c1e';g.fillRect(x-2,y-2,22,12);
   g.fillStyle=on?'#ffaa3b':'#2d2528';g.fillRect(x,y,18,8);
   if(on){g.fillStyle='#ffe8a8';g.fillRect(x,y,18,2);}}
  for(let x=0;x<w;x+=16){g.fillStyle='#e8b836';g.fillRect(x,w-8,8,8);g.fillStyle='#201a1c';g.fillRect(x+8,w-8,8,8);}return;}
 g.fillStyle='#4f4a68';g.fillRect(0,0,w,h);g.fillStyle='#433e5a';for(let y=0;y<h;y+=16)g.fillRect(0,y,w,3);g.fillStyle='#5d5878';for(let y=3;y<h;y+=16)g.fillRect(0,y,w,1);
 const L=['#ffd27a','#ffb35c','#8fe8ff','#ff7ac0','#fff1c8','#ffcf8a'];for(let y=5;y<h;y+=16){const fl=Math.random();for(let x=2;x<w;x+=8){const lit=Math.random()<(fl<.25?.08:.45);
  g.fillStyle='#3a3654';g.fillRect(x-1,y-1,6,9);g.fillStyle=lit?L[Math.floor(Math.random()*L.length)]:'#1f1c30';g.fillRect(x,y,4,7);
  if(lit){g.fillStyle='rgba(255,255,255,.4)';g.fillRect(x,y,4,1);if(Math.random()<.3){g.fillStyle='rgba(30,20,40,.55)';g.fillRect(x,y+3,4,4);}}else if(Math.random()<.3){g.fillStyle='#2d3a5a';g.fillRect(x,y,2,7);}}}
 },true);
 if(kind==='glass'||kind==='ind'){t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;}
 if(!kind||kind==='res'){const img=new Image();img.onload=()=>{const c=t.image;c.width=256;c.height=256;const g=c.getContext('2d');g.imageSmoothingEnabled=true;
  const sw=Math.round(img.width*.88),sx=Math.round(img.width*.06);g.drawImage(img,sx,0,sw,img.height,0,0,256,256);
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;if('sRGBEncoding' in T)t.encoding=T.sRGBEncoding;t.needsUpdate=true;};
  img.src=BASE+'tex-facade-city.jpg';}
 return t;}
function roofTex(){return canvasTex(32,32,(g,w,h)=>{g.fillStyle='#bdb6cc';g.fillRect(0,0,w,h);for(let i=0;i<120;i++){g.fillStyle=Math.random()<.5?'#a49cb6':'#cfc8dc';g.fillRect(Math.random()*w|0,Math.random()*h|0,1,1);}
 g.fillStyle='#9890aa';g.fillRect(0,15,w,1);g.fillRect(15,0,1,h);},true);}
function streetTex2(ind){const t=canvasTex(128,128,(g,w,h)=>{g.fillStyle=ind?'#433a40':'#1d1a26';g.fillRect(0,0,w,h);
 for(let i=0;i<240;i++){g.fillStyle=ind?(Math.random()<.5?'#362f35':'#50464d'):(Math.random()<.5?'#262233':'#16141f');g.fillRect(Math.random()*w|0,Math.random()*h|0,2,2);}
 if(ind){for(let y=0;y<h;y+=32){g.fillStyle='#e8b838';g.fillRect(0,y,8,16);g.fillRect(w-8,y,8,16);g.fillStyle='#19161a';g.fillRect(0,y+16,8,16);g.fillRect(w-8,y+16,8,16);}g.fillStyle='#d8d0c8';g.fillRect(w/2-3,8,6,40);}
 else{
  // Wet neon asphalt streaks reflecting city lights
  for(const [cx,col] of [[18,'rgba(63,246,255,.16)'],[104,'rgba(255,63,176,.16)'],[54,'rgba(120,160,255,.08)'],[74,'rgba(255,180,90,.08)']]){
   const gr=g.createLinearGradient(cx-12,0,cx+12,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.5,col);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(cx-12,0,24,h);}
  g.fillStyle='#3a354d';g.fillRect(0,0,7,h);g.fillRect(w-7,0,7,h);
  g.fillStyle='#f0c84a';g.fillRect(58,0,3,52);g.fillRect(67,0,3,52);
  g.fillStyle='rgba(232,228,245,.75)';g.fillRect(28,16,3,36);g.fillRect(97,16,3,36);
  g.fillStyle='rgba(255,255,255,.06)';for(let y=8;y<h;y+=32)g.fillRect(10,y,108,2);}},true);
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;return t;}
function groundTex(){return canvasTex(32,32,(g,w,h)=>{g.fillStyle='#17141f';g.fillRect(0,0,w,h);g.fillStyle='#211d2c';g.fillRect(0,0,w,2);g.fillRect(0,0,2,h);
 for(let i=0;i<30;i++){g.fillStyle='#1c1926';g.fillRect(Math.random()*w|0,Math.random()*h|0,2,1);}},true);}
function neonAtlas(){return canvasTex(64,32,(g,w,h)=>{g.clearRect(0,0,w,h);for(let k=0;k<8;k++){const x0=k*8;g.fillStyle='#fff';g.fillRect(x0,0,8,1);g.fillRect(x0,31,8,1);g.fillRect(x0,0,1,32);g.fillRect(x0+7,0,1,32);
 for(let y=3;y<29;y+=6){const p=Math.floor(Math.random()*6);g.globalAlpha=.85;if(p===0){g.fillRect(x0+2,y,4,1);g.fillRect(x0+3,y,1,4);g.fillRect(x0+2,y+3,4,1);}
  else if(p===1){g.fillRect(x0+2,y,1,4);g.fillRect(x0+5,y,1,4);g.fillRect(x0+2,y+1,4,1);}else if(p===2){g.fillRect(x0+2,y,4,4);g.clearRect(x0+3,y+1,2,2);}
  else if(p===3){g.fillRect(x0+4,y,1,4);g.fillRect(x0+2,y+2,4,1);}else if(p===4){g.fillRect(x0+2,y,4,1);g.fillRect(x0+5,y,1,4);g.fillRect(x0+2,y+3,3,1);}else{g.fillRect(x0+2,y+1,1,3);g.fillRect(x0+3,y,2,1);g.fillRect(x0+5,y+1,1,3);}g.globalAlpha=1;}}});}
function screenTex(i){const t=canvasTex(128,32,(g,w,h)=>{g.fillStyle=i?'#1a0d22':'#0d1a2a';g.fillRect(0,0,w,h);g.font='bold 15px monospace';g.textBaseline='middle';
 g.fillStyle=i?'#ff5ab8':'#8fe8ff';g.fillText(i?'EL CORO TE ESCUCHA ·':'NEO ALBA · ORION ·',4,17);g.fillStyle='rgba(0,0,0,.35)';for(let y=0;y<h;y+=2)g.fillRect(0,y,w,1);},true);t.repeat.set(.5,1);return t;}
function moonTex(){return linTex(canvasTex(128,128,(g,w,h)=>{const r=g.createRadialGradient(64,64,14,64,64,64);
 r.addColorStop(0,'rgba(255,220,235,.78)');r.addColorStop(.38,'rgba(255,140,200,.34)');r.addColorStop(.72,'rgba(90,180,255,.12)');r.addColorStop(1,'rgba(255,120,180,0)');
 g.fillStyle=r;g.fillRect(0,0,w,h);
 g.fillStyle='#fff0f5';g.beginPath();g.arc(64,64,26,0,7);g.fill();
 g.fillStyle='#e2b6cd';for(const [x,y,rr] of [[54,56,6],[74,70,4.5],[68,48,3.2],[52,74,4],[64,66,3]]){g.beginPath();g.arc(x,y,rr,0,7);g.fill();}
 g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=2;g.beginPath();g.arc(64,64,26,-.8,1.9);g.stroke();}));}
/* cilindro en un Merge (tanques industriales) */
function cyl(M,x,z,r,y0,y1,col,seg){seg=seg||10;for(let i=0;i<seg;i++){const a=i/seg*Math.PI*2,b=(i+1)/seg*Math.PI*2,k=.62+.38*Math.max(0,Math.cos(a-.8));
 const A=[x+Math.cos(a)*r,0,z+Math.sin(a)*r],B=[x+Math.cos(b)*r,0,z+Math.sin(b)*r];const lo=[col[0]*k*.6,col[1]*k*.6,col[2]*k*.6],hi=[col[0]*k,col[1]*k,col[2]*k];
 M.quad([A[0],y0,A[2]],[B[0],y0,B[2]],[B[0],y1,B[2]],[A[0],y1,A[2]],[lo,lo,hi,hi]);M.quad([x,y1,z],[A[0],y1,A[2]],[B[0],y1,B[2]],[B[0],y1,B[2]],col);}}
/* lámpara con charco de luz y reflejo en el asfalto mojado */
function lamp(G,s,side,col){const f=fr(s),[px,,pz]=toWorld(s,side*16.5,0),[ax,,az]=toWorld(s,side*13.8,0);
 sbox(G.roof,px,0,pz,f.h,.5,.5,9.4,hex('#3a3848'));sbox(G.roof,(px+ax)/2,9,(pz+az)/2,f.h,.35,2.9,.4,hex('#3a3848'));sbox(G.roof,ax,8.7,az,f.h,.8,.9,.4,hex('#fff4dc'));
 G.st.push([ax,8.5,az,col,.9,3.2]);
 const [lx,,lz]=toWorld(s,side*11.5,0);G.dec.push([lx,lz,f.h,6.5,6.5,col,.55]);const [rx,,rz]=toWorld(s-9,side*12.5,0);G.dec.push([rx,rz,f.h,2.2,14,col,.35]);}
function decalMesh(list,tex){const M=new Merge();for(const [x,z,h,w,l,col,a] of list){const sh=Math.sin(h),ch=Math.cos(h),f=[sh,ch],r=[-ch,sh],y=.05;const c=[col[0]*a,col[1]*a,col[2]*a];
 const P=(u,v)=>[x+f[0]*v+r[0]*u,y,z+f[1]*v+r[1]*u];M.quad(P(-w/2,-l/2),P(w/2,-l/2),P(w/2,l/2),P(-w/2,l/2),c,[[0,0],[1,0],[1,1],[0,1]]);}
 const m=M.mesh(new T.MeshBasicMaterial({map:tex,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));m.renderOrder=2;return m;}
/* ---------- mundo ---------- */
function buildWorld(){W={path:buildPath(),obs:[],turrets:[],beacons:[],chims:[],furn:[],scr:[]};const sc=F.sc;
 GT=radTex('glow');STX=radTex('smoke');SHT=radTex('soft');
 const texF=[facadeTex2('res'),facadeTex2('glass')],texI=facadeTex2('ind');
 const MF=[new Merge(),new Merge()],MI=new Merge(),roof=new Merge(),RT=new Merge(),st=new Merge(),st2=new Merge(),sign=new Merge();
 const G={roof,st:[],dec:[]};
 const P=W.path,N=P.length;
 const isInd=s=>s>=660&&s<1320;
 /* calle: tiras a lo largo de la ruta (asfalto mojado en la avenida, hormigón con franjas en la zona industrial) */
 for(let i=0;i<N-1;i+=2){const a=P[i],b=P[Math.min(N-1,i+2)];const wa=16,ra=[-Math.cos(a[2]),Math.sin(a[2])],rb=[-Math.cos(b[2]),Math.sin(b[2])];
  (isInd(i)?st2:st).quad([a[0]-ra[0]*wa,0,a[1]-ra[1]*wa],[a[0]+ra[0]*wa,0,a[1]+ra[1]*wa],[b[0]+rb[0]*wa,0,b[1]+rb[1]*wa],[b[0]-rb[0]*wa,0,b[1]-rb[1]*wa],[1,1,1],[[0,i/16],[1,i/16],[1,(i+2)/16],[0,(i+2)/16]]);}
 /* aceras */
 for(let i=0;i<N-1;i+=2){const a=P[i],b=P[Math.min(N-1,i+2)];for(const side of [-1,1]){const ra=[-Math.cos(a[2])*side,Math.sin(a[2])*side],rb=[-Math.cos(b[2])*side,Math.sin(b[2])*side];
  const c=isInd(i)?hex('#3c3436'):hex('#34304a'),c2=isInd(i)?hex('#5e5254'):hex('#6a6488');
  roof.quad([a[0]+ra[0]*16,.35,a[1]+ra[1]*16],[a[0]+ra[0]*21,.35,a[1]+ra[1]*21],[b[0]+rb[0]*21,.35,b[1]+rb[1]*21],[b[0]+rb[0]*16,.35,b[1]+rb[1]*16],c);
  roof.quad([a[0]+ra[0]*16,0,a[1]+ra[1]*16],[a[0]+ra[0]*16,.35,a[1]+ra[1]*16],[b[0]+rb[0]*16,.35,b[1]+rb[1]*16],[b[0]+rb[0]*16,0,b[1]+rb[1]*16],c2);}}
 const NEON=['#ff3fb0','#3ff6ff','#ffb347','#b46bff','#4dff9a','#ff5a5a'];
 const sideAt=(s,side,gap)=>{const f=fr(s),sh=Math.sin(f.h),ch=Math.cos(f.h);return [f.x-ch*side*gap,f.z+sh*side*gap,f.h];};
 const occupied=(x,z,r)=>{for(let i=0;i<N;i+=4){const p=P[i];if(Math.hypot(p[0]-x,p[1]-z)<r)return true;}return false;};
 const nearObs=s=>[150,300,395,470,560,600].some(o=>Math.abs(o-s)<7);
 /* caja con fachada texturizada, base en sombra y azotea con textura */
 const ob=(M,cx,cz,h,w,d,hgt,tint,roofCol)=>{const sh=Math.sin(h),ch=Math.cos(h),fx=[sh,ch],rx=[-ch,sh];const Pp=(a,b,y)=>[cx+fx[0]*a+rx[0]*b,y,cz+fx[1]*a+rx[1]*b];const hw=w/2,hd=d/2,ts=.045;
  for(const [A,B,k] of [[[ hw,-hd],[ hw, hd],.9],[[-hw, hd],[-hw,-hd],.82],[[-hw,-hd],[ hw,-hd],.96],[[ hw, hd],[-hw, hd],.74]]){const len=Math.hypot(B[0]-A[0],B[1]-A[1]);
   const hi=[tint[0]*k,tint[1]*k,tint[2]*k],lo=[tint[0]*k*.42,tint[1]*k*.4,tint[2]*k*.55];
   M.quad(Pp(A[0],A[1],0),Pp(B[0],B[1],0),Pp(B[0],B[1],hgt),Pp(A[0],A[1],hgt),[lo,lo,hi,hi],[[0,0],[len*ts,0],[len*ts,hgt*ts],[0,hgt*ts]]);}
  const q=[Pp(-hw,-hd,hgt),Pp(hw,-hd,hgt),Pp(hw,hd,hgt),Pp(-hw,hd,hgt)];RT.quad(q[0],q[1],q[2],q[3],roofCol,q.map(v=>[v[0]*.09,v[2]*.09]));
  /* pretil */
  for(const [A,B] of [[[-hw,-hd],[hw,-hd]],[[hw,-hd],[hw,hd]],[[hw,hd],[-hw,hd]],[[-hw,hd],[-hw,-hd]]]){roof.quad(Pp(A[0],A[1],hgt),Pp(B[0],B[1],hgt),Pp(B[0],B[1],hgt+.7),Pp(A[0],A[1],hgt+.7),[roofCol[0]*.8,roofCol[1]*.8,roofCol[2]*.8]);}};
 const tints=[hex('#ffffff'),hex('#e2e8ff'),hex('#f2e2ff'),hex('#e8e8f0'),hex('#dce6f2'),hex('#ffe8e0')];
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 for(let s=6;s<N-10;s+=rnd(15,20)){const ind=isInd(s);
  for(const side of [-1,1]){const d=rnd(14,24),w=rnd(11,17),gap=17+d/2+rnd(1,3);const [cx,cz,h]=sideAt(s,side,gap);if(occupied(cx,cz,15+Math.min(d,w)/2))continue;
   const near=gap-d/2;
   if(ind){const hgt=rnd(8,16);ob(MI,cx,cz,h,w,d,hgt,tints[0],hex('#8a7c78'));
    /* horno: ranura naranja hacia la calle */
    if(Math.random()<.6){const [fx2,,fz2]=toWorld(s,side*(near-.1),0);sbox(roof,fx2,2.2,fz2,h,w*.7,.3,1.4,hex('#ffb347',1.25));W.furn.push([fx2,2.9,fz2,w*.7,h]);}
    for(let i=0;i<3;i++)sbox(roof,cx+rnd(-w/3,w/3),hgt,cz+rnd(-d/3,d/3),h,rnd(1.5,3),rnd(1.5,3),rnd(1,2.2),hex(pick(['#6c6470','#7a7078','#5a5460'])));
    if(Math.random()<.5){const [tx,,tz]=toWorld(s+rnd(-4,4),side*rnd(26,34),0);if(!occupied(tx,tz,20)){const r=rnd(3,5),hh=rnd(6,12);cyl(roof,tx,tz,r,0,hh,hex(pick(['#b8aca8','#8a9aa8','#c8b49a'])));cyl(roof,tx,tz,r+.15,hh*.45,hh*.45+.8,hex('#d23c3c'));}}}
   else{const glass=Math.random()<.35,hgt=rnd(22,64)*(Math.random()<.2?1.4:1);ob(MF[glass?1:0],cx,cz,h,w,d,hgt,pick(tints),hex('#8a84a0'));
    if(Math.random()<.6)sbox(roof,cx+rnd(-2,2),hgt,cz+rnd(-2,2),h,rnd(3,5),rnd(3,5),rnd(2,4),hex('#7c7890'));
    if(hgt>40){sbox(roof,cx,hgt,cz,h,.6,.6,6,hex('#b8b8c8'));W.beacons.push([cx,hgt+6.4,cz]);}
    /* corona de neón */
    if(Math.random()<.35){const nc=hex(pick(NEON),1.3);sbox(roof,cx,hgt-1.6,cz,h,w+.25,d+.25,.45,nc);const [kx,,kz]=toWorld(s,side*near,0);G.st.push([kx,hgt-1.4,kz,nc,.35,6]);}
    /* rótulos verticales en bandera, de cara a la cámara */
    if(Math.random()<.7&&!nearObs(s)){const nc=hex(pick(NEON),1.2),y0=rnd(10,Math.min(26,hgt-10)),sl=Math.floor(Math.random()*8),off=rnd(-w/3,w/3);
     const A=toWorld(s+off,side*(near-.2),0),B=toWorld(s+off,side*(near-3.2),0);
     sbox(roof,(A[0]+B[0])/2,y0-.3,(A[2]+B[2])/2,h,.25,3.4,8.6,hex('#16121e'));
     for(const dz of [-.16,.16]){const fx=Math.sin(h)*dz,fz=Math.cos(h)*dz;sign.quad([A[0]+fx,y0,A[2]+fz],[B[0]+fx,y0,B[2]+fz],[B[0]+fx,y0+8,B[2]+fz],[A[0]+fx,y0+8,A[2]+fz],nc,[[sl/8,0],[(sl+1)/8,0],[(sl+1)/8,1],[sl/8,1]]);}
     const mx=(A[0]+B[0])/2,mz=(A[2]+B[2])/2;for(const yy of [y0+1.5,y0+4,y0+6.5])G.st.push([mx,yy,mz,nc,.28,5.5]);
     const [rx,,rz]=toWorld(s+off-8,side*12.5,0);G.dec.push([rx,rz,h,2.4,15,nc,.3]);}
    /* pantalla gigante en la azotea */
    if(W.scr.length<5&&Math.random()<.12&&hgt<50){const f=fr(s),[bx,,bz]=toWorld(s,side*(near+4),0);W.scr.push({x:bx,y:hgt+1,z:bz,h:f.h,i:W.scr.length%2});sbox(roof,bx,hgt,bz,f.h,.6,.6,1.2,hex('#2a2634'));}}
   const [bx,bz]=sideAt(s,side,gap+d/2+14);if(!occupied(bx,bz,22)){const hh=ind?rnd(10,22):rnd(40,90);ob(ind?MI:MF[Math.random()<.4?1:0],bx,bz,h,rnd(12,18),rnd(14,22),hh,pick(tints).map(v=>v*.82),hex('#6e6886'));if(!ind&&hh>55)W.beacons.push([bx,hh+.8,bz]);}}}
 /* farolas */
 for(let s=10;s<N-10;s+=24){if(nearObs(s)||(s>TUN0-30&&s<TUN1+30))continue;for(const side of [-1,1])lamp(G,s+(side>0?12:0),side,hex(isInd(s)?'#ffb04a':pick(['#bfe6ff','#ffd6f0','#fff0c8'])));}
 /* obstáculos de la avenida */
 const sky=(s,y0,y1)=>{const f=fr(s);sbox(roof,f.x,y0,f.z,f.h,3,34,y1-y0,hex('#5f6a8c'));sbox(roof,f.x,y0-.3,f.z,f.h,3.2,34,.3,hex('#3ff6ff',1.2));
   const [lx,,lz]=toWorld(s-1.7,0,0);sbox(roof,lx,y1-.2,lz,f.h,.2,33,.4,hex('#ff3fb0',1.2));
   for(const o of [-15,15]){const [x,,z]=toWorld(s,o,0);sbox(roof,x,0,z,f.h,2,2,y0,hex('#46506c'));}
   for(let o=-12;o<=12;o+=6){const w=toWorld(s-1.6,o,y0-.3);G.st.push([w[0],w[1],w[2],hex('#3ff6ff'),.35,2.5]);}
   W.obs.push({s0:s-1.6,s1:s+1.6,ox0:-OXR-1,ox1:OXR+1,y0,y1,kind:'sky'});W.beacons.push([...toWorld(s,-14,y1+.4).slice(0,3)],[...toWorld(s,14,y1+.4).slice(0,3)]);};
 const wall=(s,ox0,ox1)=>{const f=fr(s),m=(ox0+ox1)/2,[x,,z]=toWorld(s,m,0);sbox(roof,x,0,z,f.h,1.4,ox1-ox0,30,hex('#5a2a42'));
   for(let y=4;y<28;y+=5){const [bx,,bz]=toWorld(s-.8,m,0);sbox(roof,bx,y,bz,f.h,.3,ox1-ox0-1,1.2,hex('#ff5aa8',1.25));for(let o=ox0+2;o<ox1-1;o+=4){const w=toWorld(s-1,o,y+.6);G.st.push([w[0],w[1],w[2],hex('#ff3fb0'),.3,3.2]);}}
   const [rx,,rz]=toWorld(s-9,m,0);G.dec.push([rx,rz,f.h,ox1-ox0,14,hex('#ff3fb0'),.4]);
   W.obs.push({s0:s-1.2,s1:s+1.2,ox0,ox1,y0:0,y1:30,kind:'wall'});};
 sky(150,ALT0-1,ALT0+4);wall(300,-OXR-2,1);sky(395,ALT0+3,ALT0+7);wall(470,-1,OXR+2);sky(560,ALT0-2,ALT0+3);wall(600,-OXR-2,-2);
 /* zona industrial: tuberías a los lados, chimeneas y torretas */
 for(let i=662;i<1318;i+=3){const f=fr(i);for(const side of [-1,1]){const [x,,z]=toWorld(i,side*17.2,0);sbox(roof,x,1.6,z,f.h,3.2,.9,.9,hex(side>0?'#8a9aa8':'#b07a50'));if(i%30<3)sbox(roof,x,0,z,f.h,.5,.5,1.6,hex('#4a4446'));}}
 for(let s=730;s<1290;s+=rnd(26,40)){const n=Math.random()<.5?1:2;for(let i=0;i<n;i++){const ox=rnd(-OXR+2,OXR-2);const [x,,z]=toWorld(s,ox,0);const f=fr(s),top=ALT0+OYMAX+10;
   cyl(roof,x,z,1.8,0,top,hex('#9a8a84'),8);for(let y=6;y<top-2;y+=7)cyl(roof,x,z,1.95,y,y+1,hex('#d8d0c8'),8);cyl(roof,x,z,2,top-4,top-2.6,hex('#d23c3c'),8);
   W.chims.push({s,ox,y:top,pt:rnd(0,1)});G.dec.push([x,z,f.h,9,9,hex('#ff8a3a'),.25]);
   W.obs.push({s0:s-1.9,s1:s+1.9,ox0:ox-1.9,ox1:ox+1.9,y0:0,y1:60,kind:'chim'});}
  if(Math.random()<.55){const ox=rnd(-OXR+1,OXR-1),[x,,z]=toWorld(s+14,ox,0),f=fr(s+14);sbox(roof,x,0,z,f.h,6,6,5,hex('#5a5260'));sbox(roof,x,4.6,z,f.h,6.2,6.2,.4,hex('#e8c040'));W.turrets.push({s:s+14,ox,oy:5-ALT0+1,hp:3,fire:rnd(1,2.5),dead:false});}}
 /* mallas fusionadas */
 const fm=(t,ds)=>new T.MeshBasicMaterial({map:t,vertexColors:true,side:ds?T.DoubleSide:T.FrontSide});
 const stA=streetTex2(false),stB=streetTex2(true),rT=roofTex();
 /* túnel del metro: paredes, techo, raíles, luces, bocas y obstáculos */
 {const TM=new Merge(),y1=ALT0+OYMAX+2.5,step=3;
  for(let s=TUN0;s<TUN1;s+=step){const s2=Math.min(TUN1,s+step);const L0=toWorld(s,-15,0),L1=toWorld(s2,-15,0),R0=toWorld(s,15,0),R1=toWorld(s2,15,0);const u0=s*.06,u1=s2*.06;
   TM.quad([L0[0],0,L0[2]],[L1[0],0,L1[2]],[L1[0],y1,L1[2]],[L0[0],y1,L0[2]],[[.55,.5,.7],[.55,.5,.7],[1,1,1],[1,1,1]],[[u0,0],[u1,0],[u1,1],[u0,1]]);
   TM.quad([R1[0],0,R1[2]],[R0[0],0,R0[2]],[R0[0],y1,R0[2]],[R1[0],y1,R1[2]],[[.55,.5,.7],[.55,.5,.7],[1,1,1],[1,1,1]],[[u1,0],[u0,0],[u0,1],[u1,1]]);
   TM.quad([L0[0],y1,L0[2]],[L1[0],y1,L1[2]],[R1[0],y1,R1[2]],[R0[0],y1,R0[2]],[[.6,.6,.7],[.6,.6,.7],[.6,.6,.7],[.6,.6,.7]],[[u0,.05],[u1,.05],[u1,.15],[u0,.15]]);
   for(const ox of [-7.5,-4.5,4.5,7.5]){const a=toWorld(s,ox-.2,0),b=toWorld(s2,ox-.2,0),c=toWorld(s2,ox+.2,0),d=toWorld(s,ox+.2,0);roof.quad([a[0],.12,a[2]],[d[0],.12,d[2]],[c[0],.12,c[2]],[b[0],.12,b[2]],hex('#9aa4bc'));}
   if(Math.round(s)%12<3){for(const sd of [-1,1]){const w=toWorld(s,sd*14.6,ALT0+6);G.st.push([w[0],w[1],w[2],hex(Math.round(s)%24<3?'#ffb347':'#57d9ff'),.45,3.2]);}
    const c=toWorld(s,0,y1-.4);G.st.push([c[0],c[1],c[2],hex('#dff6ff'),.35,4]);}}
  const tt=canvasTex(64,64,(g,w,h)=>{g.fillStyle='#3a3650';g.fillRect(0,0,w,h);g.fillStyle='#2c2840';for(let x=0;x<w;x+=16)g.fillRect(x,0,2,h);g.fillRect(0,40,w,2);
   g.fillStyle='#57d9ff';g.fillRect(0,22,w,2);g.fillStyle='#8cf0ff';for(let x=4;x<w;x+=16)g.fillRect(x,22,6,1);for(let x=0;x<w;x+=8){g.fillStyle=x%16?'#e8c040':'#1d1a22';g.fillRect(x,58,8,6);}
   for(let i=0;i<30;i++){g.fillStyle='#46425e';g.fillRect(Math.random()*w|0,Math.random()*40|0,2,1);}},true);
  sc.add(TM.mesh(new T.MeshBasicMaterial({map:tt,vertexColors:true,side:T.DoubleSide})));
  /* bocas del túnel: un edificio que cruza la avenida */
  for(const [s0,k] of [[TUN0,1],[TUN1,-1]]){const f=fr(s0+k*6);for(const sd of [-1,1]){const c=toWorld(s0+k*6,sd*33,0);ob(MF[0],c[0],c[2],f.h,12,36,64,tints[1],hex('#8a84a0'));}
   const c=toWorld(s0+k*6,0,0);sbox(roof,c[0],y1,c[2],f.h,12,31,42,hex('#3a3450'));sbox(roof,c[0],y1+1,c[2],f.h,12.4,22,2.2,hex('#ff3fb0',1.3));
   for(let ox=-10;ox<=10;ox+=4){const w=toWorld(s0+k*.2,ox,y1+2.1);G.st.push([w[0],w[1],w[2],hex('#ff3fb0'),.4,5]);}}
  /* obstáculos: columnas, barreras y puertas */
  const pillar=(s0,ox)=>{const f=fr(s0),c=toWorld(s0,ox,0);for(let y=0;y<y1;y+=2.4)sbox(roof,c[0],y,c[2],f.h,3.6,3.6,2.4,hex(Math.round(y/2.4)%2?'#e8c040':'#2a2630'));
   W.obs.push({s0:s0-2,s1:s0+2,ox0:ox-2,ox1:ox+2,y0:0,y1:y1,kind:'pillar'});const w=toWorld(s0-1.9,ox,ALT0+4);G.st.push([w[0],w[1],w[2],hex('#ff5a5a'),.4,3]);};
  const bar=(s0,low)=>{const f=fr(s0),c=toWorld(s0,0,0),y0=low?0:ALT0+1.5,ya=low?ALT0-1.5:y1;sbox(roof,c[0],y0,c[2],f.h,1.6,30,ya-y0,hex('#4a4460'));
   const ye=low?ya-.5:y0;sbox(roof,c[0],ye,c[2],f.h,1.8,30,.5,hex('#ff3048',1.3));for(let ox=-12;ox<=12;ox+=4){const w=toWorld(s0-1,ox,ye+.25);G.st.push([w[0],w[1],w[2],hex('#ff3048'),.4,2.6]);}
   W.obs.push({s0:s0-.9,s1:s0+.9,ox0:-16,ox1:16,y0,y1:ya,kind:'bar',low});};
  const door=(s0,gx)=>{const f=fr(s0);for(const [a,b] of [[-15,gx-4],[gx+4,15]]){if(b-a<.5)continue;const c=toWorld(s0,(a+b)/2,0);sbox(roof,c[0],0,c[2],f.h,1.4,b-a,y1,hex('#6a6480'));
    W.obs.push({s0:s0-.8,s1:s0+.8,ox0:a,ox1:b,y0:0,y1:y1,kind:'door',gx});}
   for(const e of [gx-4,gx+4]){const c=toWorld(s0-.8,e,0);sbox(roof,c[0],0,c[2],f.h,.4,.4,y1,hex('#57d9ff',1.4));for(let y=2;y<y1;y+=4){const w=toWorld(s0-1,e,y);G.st.push([w[0],w[1],w[2],hex('#57d9ff'),.35,2.4]);}}};
  pillar(1452,0);bar(1505,true);door(1585,-6);bar(1705,false);pillar(1765,-7.5);pillar(1765,7.5);door(1805,5);bar(1865,true);door(1985,0);bar(2025,false);}
 sc.add(st.mesh(fm(stA)),st2.mesh(fm(stB)),MF[0].mesh(fm(texF[0])),MF[1].mesh(fm(texF[1])),MI.mesh(fm(texI)),roof.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})),RT.mesh(fm(rT,1)));
 const na=neonAtlas();const sm=sign.mesh(new T.MeshBasicMaterial({map:na,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));sm.renderOrder=3;sc.add(sm);
 for(const f of W.furn){G.st.push([f[0],f[1],f[2],hex('#ff9a40'),.5,f[3]*.8]);}
 sc.add(decalMesh(G.dec,SHT));
 /* pantallas gigantes animadas */
 W.scrT=[screenTex(0),screenTex(1)];for(const q of W.scr){const m=new T.Mesh(new T.PlaneGeometry(16,6),new T.MeshBasicMaterial({map:W.scrT[q.i],side:T.DoubleSide}));m.position.set(q.x,q.y+3.5,q.z);m.rotation.y=q.h+Math.PI;sc.add(m);
  G.st.push([q.x,q.y+3.5,q.z,hex(q.i?'#ff5ab8':'#8fe8ff'),.35,14]);}
 /* suelo base */
 const gt=groundTex();gt.repeat.set(300,300);const g=new T.Mesh(new T.PlaneGeometry(7200,7200),new T.MeshBasicMaterial({map:gt}));g.rotation.x=-Math.PI/2;g.position.y=-.05;sc.add(g);
 /* cielo: degradado, estrellas, luna y skyline lejano (sigue a la cámara) */
 const sky2=new T.Mesh(new T.SphereGeometry(900,24,16),new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false}));sky2.renderOrder=-2;
 {const pos=sky2.geometry.attributes.position,cols=[];const K=[[-1,'#2c1230'],[0,'#5a2440'],[.06,'#c2506a'],[.14,'#5a2a5c'],[.32,'#1e1238'],[1,'#0a0818']].map(([y,c])=>[y,hex(c)]);
  for(let i=0;i<pos.count;i++){const y=pos.getY(i)/900;let j=0;while(j<K.length-2&&y>K[j+1][0])j++;const t=clamp((y-K[j][0])/(K[j+1][0]-K[j][0]),0,1);cols.push(lerp(K[j][1][0],K[j+1][1][0],t),lerp(K[j][1][1],K[j+1][1][1],t),lerp(K[j][1][2],K[j+1][1][2],t));}
  sky2.geometry.setAttribute('color',new T.Float32BufferAttribute(cols,3));}
 sc.add(sky2);W.sky=sky2;
 {const sp=[];for(let i=0;i<320;i++){const a=Math.random()*Math.PI*2,y=rnd(.2,1);const r=Math.sqrt(1-y*y);sp.push(Math.cos(a)*r*850,y*850,Math.sin(a)*r*850);}
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(sp,3));const stars=new T.Points(sg,new T.PointsMaterial({color:'#ffe8ff',size:1,sizeAttenuation:false,fog:false,depthWrite:false}));stars.renderOrder=-1;sky2.add(stars);}
 {const mo=new T.Mesh(new T.PlaneGeometry(260,260),new T.MeshBasicMaterial({map:moonTex(),transparent:true,fog:false,depthWrite:false}));const d=new T.Vector3(.5,.42,.75).normalize().multiplyScalar(780);mo.position.copy(d);mo.lookAt(0,0,0);mo.renderOrder=-1;sky2.add(mo);}
 {const M=new Merge();for(let a=0;a<Math.PI*2;a+=rnd(.035,.07)){const r=rnd(640,760),w=rnd(25,60),hh=rnd(110,240),x=Math.cos(a)*r,z=Math.sin(a)*r,h=Math.atan2(x,z);
   const c=hex(pick(['#2a1838','#301a3c','#26163a']));const lit=hex('#5a3a6a');const sh=Math.sin(h),ch=Math.cos(h);const P1=[x-ch*w/2,0,z+sh*w/2],P2=[x+ch*w/2,0,z-sh*w/2];
   M.quad([P1[0],-150,P1[2]],[P2[0],-150,P2[2]],[P2[0],hh-150,P2[2]],[P1[0],hh-150,P1[2]],[c,c,lit,lit],[[0,0],[w*.04,0],[w*.04,hh*.04],[0,hh*.04]]);}
  const sk=M.mesh(new T.MeshBasicMaterial({map:texF[0],vertexColors:true,fog:false,depthWrite:false,side:T.DoubleSide,transparent:true,opacity:.92}));sk.renderOrder=-1;sky2.add(sk);}
 /* focos que barren el cielo */
 W.beams=[];{const cg=new T.ConeGeometry(9,260,12,1,true);cg.rotateX(Math.PI);cg.translate(0,130,0);const pos=cg.attributes.position,c=[];for(let i=0;i<pos.count;i++){const t=pos.getY(i)/260;c.push(.75,.85,1,.22*(1-t)*(1-t));}
  cg.setAttribute('color',new T.Float32BufferAttribute(c,4));const bm=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false});
  for(const s of [60,260,420,560,820,1050,1250]){for(const side of [-1,1]){if(Math.random()<.45)continue;const [x,,z]=toWorld(s,side*rnd(40,70),0);const m=new T.Mesh(cg,bm);m.position.set(x,0,z);m.renderOrder=4;sc.add(m);W.beams.push({m,ph:rnd(0,6),sp:rnd(.3,.6)});}}}
 /* balizas */
 const bg=new T.BoxGeometry(.9,.9,.9);W.beac=new T.InstancedMesh(bg,new T.MeshBasicMaterial({color:'#ff3048'}),W.beacons.length);const m=new T.Matrix4();
 W.beacons.forEach((b,i)=>{m.makeTranslation(b[0],b[1],b[2]);W.beac.setMatrixAt(i,m);});sc.add(W.beac);
 /* brillos fijos (farolas, neones, hornos) y brillos de balizas (parpadean juntos) */
 W.gStat=Pool(G.st.length+4,true,330);for(const q of G.st)W.gStat.add(q[0],q[1],q[2],q[3],q[4],q[5]);W.gStat.flush();
 W.gBeac=Pool(W.beacons.length+2,true,420);for(const b of W.beacons)W.gBeac.add(b[0],b[1],b[2],hex('#ff3048'),.8,5);W.gBeac.flush();
 /* torretas reactivas: base fija + cabezal giratorio que apunta y retrocede */
 const tbv=new OVox();tbv.box(-3,0,-3,3,2,3,'#583644');tbv.box(-2,2,-2,2,2,2,'#3a2e42');tbv.set(-3,2,-3,'#e8c040');tbv.set(3,2,-3,'#e8c040');tbv.set(-3,2,3,'#e8c040');tbv.set(3,2,3,'#e8c040');
 const thv=new OVox();thv.box(-2,0,-2,2,2,2,'#b83a4a');thv.box(-1,2,-1,1,2,1,'#7a2e40');thv.box(-1,1,2,1,1,6,'#3a3a4c');thv.box(-2,1,0,-2,1,2,'#6c6480');thv.box(2,1,0,2,1,2,'#6c6480');thv.set(0,1,7,'#ff9a50',true);thv.set(0,2,1,'#ff4058',true);
 W.turretBaseGeo=tbv.mesh(T,.42);W.turretHeadGeo=thv.mesh(T,.42);W.turretGlow=glowLocal(thv,.42);
 const tMat=new T.MeshBasicMaterial({vertexColors:true});
 for(const t of W.turrets){const grp=new T.Group();grp.add(new T.Mesh(W.turretBaseGeo,tMat));const hd=new T.Mesh(W.turretHeadGeo,tMat);hd.position.y=1.15;grp.add(hd);t.mesh=grp;t.head=hd;t.recoil=0;t.charge=0;t.yaw=Math.PI;sc.add(grp);}
 /* lluvia */
 {const n=260,pos=new Float32Array(n*6);W.rain={n,d:[],g:new T.BufferGeometry()};for(let i=0;i<n;i++)W.rain.d.push([rnd(-40,40),rnd(-10,40),rnd(-40,40)]);
  W.rain.g.setAttribute('position',new T.BufferAttribute(pos,3));W.rain.g.attributes.position.setUsage(T.DynamicDrawUsage);
  W.rain.m=new T.LineSegments(W.rain.g,new T.LineBasicMaterial({color:'#a8b8ff',transparent:true,opacity:.3,depthWrite:false,fog:false}));W.rain.m.frustumCulled=false;sc.add(W.rain.m);}
 /* brillos y humo dinámicos (mayor capacidad para Itano Circus) */
 W.gDyn=Pool(1600,true,380);W.gSmk=Pool(950,false,320);
}
function gpart(L,s,ox,oy,o){if(L.length>650)return;L.push(Object.assign({s,ox,oy,vs:0,vx:0,vy:0,t:0,d:.5,s0:2,s1:4,c:[1,1,1],a:1,w:0},o));}
const FIRE=['#fff2b0','#ffd070','#ff9a3a','#ff5a2a'].map(c=>null);
function lockTex(){return linTex(canvasTex(64,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#ff3c66';g.lineWidth=4;const m=6,L=16;
 for(const [x,y,dx,dy] of [[m,m,1,1],[w-m,m,-1,1],[m,h-m,1,-1],[w-m,h-m,-1,-1]]){g.beginPath();g.moveTo(x+dx*L,y);g.lineTo(x,y);g.lineTo(x,y+dy*L);g.stroke();}
 g.strokeStyle='rgba(255,230,130,.9)';g.lineWidth=2;g.beginPath();g.moveTo(w/2,10);g.lineTo(w-10,h/2);g.lineTo(w/2,h-10);g.lineTo(10,h/2);g.closePath();g.stroke();}));}
function starTex(){return linTex(canvasTex(64,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.translate(w/2,h/2);
 const drawPoly=(n,rOut,rIn,col)=>{g.fillStyle=col;g.beginPath();for(let i=0;i<n*2;i++){const a=i*Math.PI/n,r=i%2?rIn:rOut;if(i===0)g.moveTo(Math.cos(a)*r,Math.sin(a)*r);else g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();g.fill();};
 drawPoly(8,31,11,'rgba(255,106,38,.95)');drawPoly(8,25,10,'rgba(255,212,72,.98)');drawPoly(4,28,7,'rgba(255,255,230,1)');}));}
function hexShieldMat(col){return new T.ShaderMaterial({uniforms:{uT:{value:0},uCol:{value:new T.Color(col||'#3ff6ff')},uHit:{value:0},uA:{value:.48}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
 vertexShader:'varying vec3 vN,vV,vP;void main(){vP=position;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
 fragmentShader:'uniform float uT,uHit,uA;uniform vec3 uCol;varying vec3 vN,vV,vP;float hexP(vec2 p){p=abs(p);return max(dot(p,normalize(vec2(1.,1.732))),p.x);}void main(){float f=pow(max(1.-abs(dot(vN,vV)),1e-4),1.7);vec2 uv=vec2(atan(vP.x,vP.z)*2.4,vP.y*2.4+uT*.6);vec2 g=fract(uv)-.5;float h=smoothstep(.36,.44,hexP(g));float pulse=.75+.25*sin(uT*6.+vP.y*3.);vec3 c=mix(uCol,vec3(1.,.95,.85),uHit*.8);gl_FragColor=vec4(c*(f*1.3+h*.85+uHit*.9)*pulse,clamp((f*.85+h*.55+uHit*.5)*uA,0.,1.));}'});}
function gfxInit(){const pal=['#fff6d0','#ffd65a','#ff8a2a','#ff3a4a'];for(let i=0;i<4;i++)FIRE[i]=hex(pal[i]);
 const ov=OVoxOrion();const gl=glowLocal(ov,.26);const mz=Math.min(...gl.map(g=>g.z));S.noz=gl.filter(g=>g.z<=mz+1);
 const sg=new T.PlaneGeometry(1,1);sg.rotateX(-Math.PI/2);const shm=new T.MeshBasicMaterial({map:SHT,color:'#05020a',transparent:true,opacity:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
 S.shadow=new T.Mesh(sg,shm);S.shadow.renderOrder=1;F.sc.add(S.shadow);S.dsh=new T.InstancedMesh(sg,shm,40);S.dsh.count=0;S.dsh.renderOrder=1;F.sc.add(S.dsh);
 /* pool de retículas de fijación 3D */
 W._lockPool=[];const lt=lockTex(),lGeo=new T.PlaneGeometry(1,1);
 for(let i=0;i<6;i++){const lm=new T.Mesh(lGeo,new T.MeshBasicMaterial({map:lt,transparent:true,opacity:.95,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));lm.visible=false;lm.renderOrder=9;F.sc.add(lm);W._lockPool.push(lm);}
 /* pool de destellos starburst estilo anime 80s */
 W._starPool=[];const stx=starTex(),sGeo=new T.PlaneGeometry(1,1);
 for(let i=0;i<16;i++){const sm=new T.Mesh(sGeo,new T.MeshBasicMaterial({map:stx,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));sm.visible=false;sm.renderOrder=8;F.sc.add(sm);W._starPool.push(sm);}
 S.trail=[];S.wtL=[];S.wtR=[];S.gl=[];S.sm=[];S.stars=[];W.pools=[W.gStat,W.gBeac,W.gDyn,W.gSmk];size();}
function starBurst(s,ox,oy,sz,d,col){if(!S||!S.stars)return;if(S.stars.length>=16)S.stars.shift();S.stars.push({s,ox,oy,t:0,d:d||.26,sz:sz||12,rot:rnd(0,Math.PI),col:col||'#fff2b0'});}
function gfxBoom(s,ox,oy,big){starBurst(s,ox,oy,big?24:11,big?.34:.22,big?'#fff4d0':'#ffd87a');
 gpart(S.gl,s,ox,oy,{d:.18,s0:big?34:18,s1:big?46:24,c:hex('#fff6d8'),a:1});
 for(let i=0;i<(big?20:10);i++)gpart(S.gl,s,ox,oy,{vs:rnd(-12,12),vx:rnd(-12,12),vy:rnd(-4,12),d:rnd(.26,.62),s0:rnd(4.5,9),s1:1.2,c:FIRE[Math.floor(Math.random()*4)],a:.98});
 for(let i=0;i<(big?12:7);i++)gpart(S.sm,s,ox,oy,{vs:rnd(-3.5,3.5),vx:rnd(-3.5,3.5),vy:rnd(1.5,5),d:rnd(.9,1.8),s0:3.2,s1:rnd(9,15),c:hex(pick2(['#3a2844','#52364c','#261c30'])),a:.78});}
function pick2(a){return a[Math.floor(Math.random()*a.length)];}
function gfxUpdate(dt,ss){
 for(const L of [S.gl,S.sm]){for(const p of L){p.t+=dt;p.s+=p.vs*dt+(p.w?0:S.v*dt*.6);p.ox+=p.vx*dt;p.oy+=p.vy*dt;if(!p.w)p.vy-=(L===S.gl?6:-1)*dt;}}
 S.gl=S.gl.filter(p=>p.t<p.d);S.sm=S.sm.filter(p=>p.t<p.d);
 for(const st of S.stars)st.t+=dt;S.stars=S.stars.filter(st=>st.t<st.d);
 for(const c of W.chims){if(c.s<ss-15||c.s>ss+170)continue;c.pt-=dt;if(c.pt<=0){c.pt=.16;gpart(S.sm,c.s,c.ox,c.y-ALT0+.5,{w:1,vs:rnd(1,4),vx:rnd(1,3),vy:rnd(3,5),d:rnd(2,3),s0:3,s1:rnd(10,14),c:hex(pick2(['#4a3e4a','#5a4a52','#3a3040'])),a:.42});}}
 /* estelas densas de humo blanco rizado (Itano Circus) */
 for(const m of S.mis){const curl=Math.sin(m.t*26+m.seed)*.9;gpart(S.sm,m.s-.8,m.ox+curl,m.oy+Math.cos(m.t*22+m.seed)*.6,{d:.82,s0:1.7,s1:5.6,c:hex('#f2eef8'),a:.72});gpart(S.gl,m.s,m.ox,m.oy,{d:.12,s0:3.2,s1:.8,c:hex('#ffaa40'),a:.85});}
 /* lluvia de chispas en el túnel del metro */
 if(inTun(ss)&&Math.random()<dt*22){const fx=rnd(-12,12),fs=ss+rnd(18,75);gpart(S.gl,fs,fx,OYMAX+.8,{w:1,vs:rnd(-4,4),vx:rnd(-6,6),vy:rnd(-16,-8),d:rnd(.35,.6),s0:2.2,s1:.6,c:hex(pick2(['#ffd87a','#fff6d0','#3ff6ff'])),a:.95});}
 /* chispas de catenaria y ruedas en trenes */
 for(const tr of S.trains){if(tr.s<ss-20||tr.s>ss+180)continue;if(Math.random()<dt*16)gpart(S.gl,tr.s-tr.len/4,tr.side*7+rnd(-2,2),15.2-ALT0,{w:1,vs:rnd(-18,-6),vx:rnd(-5,5),vy:rnd(-2,5),d:rnd(.16,.32),s0:2.8,s1:.8,c:hex('#57f2ff'),a:1});}
 /* humo y chispas de piezas destruidas del jefe */
 if(S.boss&&!S.boss.gone&&!S.boss.dead){for(const p of S.boss.parts)if(p.gone&&Math.random()<dt*10){gpart(S.sm,p.s,p.ox+rnd(-1.5,1.5),p.oy+rnd(-1,1),{d:.85,s0:2.5,s1:8,c:hex('#2f2438'),a:.65});if(Math.random()<.4)gpart(S.gl,p.s,p.ox+rnd(-1.5,1.5),p.oy,{d:.16,s0:4.5,s1:1,c:hex('#ffaa40'),a:1});}}}
let tmpV=null;
function gfxRender(dt,ss,sx,sy,sz,h){if(!tmpV)tmpV=new T.Vector3();const D=W.gDyn,M=W.gSmk;D.i=0;M.i=0;const t=S.t,top=S.top;
 W.gBeac.m.visible=W.beac.visible;
 /* sombras */
 S.shadow.position.set(sx,.06,sz);S.shadow.rotation.y=h;const hs=1+(sy-5)*.025;S.shadow.scale.set(5.5*hs,1,7*hs);S.shadow.material.opacity=.55;
 let n=0;for(const d of S.D){if(!d.mesh||n>=40)continue;const w=toWorld(d.s,d.ox,0);tmpM.makeScale(d.kind==='shield'?6.5:5,1,d.kind==='shield'?6.5:5);tmpM.setPosition(w[0],.06,w[2]);S.dsh.setMatrixAt(n++,tmpM);}
 S.dsh.count=n;S.dsh.instanceMatrix.needsUpdate=true;
 /* motor, estela y contrails en puntas de ala */
 S.shipMesh.updateMatrixWorld(true);const fl=.85+Math.random()*.3,cur=[];
 for(const z of S.noz){tmpV.copy(z.p);S.shipMesh.localToWorld(tmpV);cur.push([tmpV.x,tmpV.y,tmpV.z]);}
 S.trail.unshift(cur);if(S.trail.length>15)S.trail.pop();
 tmpV.set(4.55,-.35,-3.3);S.shipMesh.localToWorld(tmpV);S.wtL.unshift([tmpV.x,tmpV.y,tmpV.z]);if(S.wtL.length>18)S.wtL.pop();
 tmpV.set(-4.55,-.35,-3.3);S.shipMesh.localToWorld(tmpV);S.wtR.unshift([tmpV.x,tmpV.y,tmpV.z]);if(S.wtR.length>18)S.wtR.pop();
 if(S.shipMesh.visible){
  for(let k=S.trail.length-1;k>=0;k--){const f=1-k/15;const tc=S.odT>0?[.35,.9,1]:(k<2?[1,.92,.78]:[1,.48+.32*f,.22]);for(const p of S.trail[k])D.add(p[0],p[1],p[2],tc,.48*f*f+.06,(k<1?1.65*fl:1.15*f+.32));}
  for(const p of cur)D.add(p[0],p[1],p[2],S.odT>0?[.45,.95,1]:[1,.7,.32],.55,1.85*fl);
  const wBoost=S.odT>0||S.roll>0||S.boostT>0||Math.abs(S.vox)>8;
  for(const WT of [S.wtL,S.wtR])for(let k=0;k<WT.length;k++){const f=1-k/18,p=WT[k];D.add(p[0],p[1],p[2],S.odT>0?[.5,1,1]:[.95,.96,1],f*(wBoost?.42:.18),f*(wBoost?1.45:.8));}
 }
 /* proyectiles */
 for(const b of S.bolts){const w=toWorld(b.s,b.ox,b.y);D.add(w[0],w[1],w[2],[.65,.98,1],.8,2.6);if(b.life<.05)D.add(w[0],w[1],w[2],[.92,1,1],.95,5.5);}
 for(const m of S.mis){const w=toWorld(m.s,m.ox,ALT0+m.oy);D.add(w[0],w[1],w[2],[1,.72,.28],1,5.2);D.add(w[0],w[1],w[2],[1,.98,.82],1,2.4);}
 for(const b of S.kb){const w=toWorld(b.s,b.ox,top>.5?ALT0+S.oy:ALT0+b.oy);D.add(w[0],w[1],w[2],b.rival?[1,.22,.95]:[1,.25,.75],.92,5.8);D.add(w[0],w[1],w[2],[1,.9,.98],.95,2);}
 /* ojos de drones, rival, torretas, transporte guía */
 for(const d of S.D){if(!d.mesh)continue;d.mesh.updateMatrixWorld(false);const gL=d.kind==='fast'?S.fastGlow:d.kind==='shield'?S.shieldGlow:S.droneGlow;for(const g of gL){tmpV.copy(g.p);d.mesh.localToWorld(tmpV);D.add(tmpV.x,tmpV.y,tmpV.z,d.kind==='shield'?[.35,.95,1]:[1,.25,.32],.75+.25*Math.sin(t*12+d.ph),d.kind==='fast'?2.8:2.4);}}
 if(S.rival&&S.rival.mesh){S.rival.mesh.updateMatrixWorld(false);for(const g of S.rivalGlow){tmpV.copy(g.p);S.rival.mesh.localToWorld(tmpV);D.add(tmpV.x,tmpV.y,tmpV.z,[1,.22,.85],.95,3.4);}}
 for(const q of W.turrets){if(q.dead||Math.abs(q.s-ss)>160)continue;q.head.updateMatrixWorld(false);const g=W.turretGlow[0];if(g){tmpV.copy(g.p);q.head.localToWorld(tmpV);const ch=q.charge>0?1.6:1;D.add(tmpV.x,tmpV.y,tmpV.z,q.charge>0?[1,.92,.5]:[1,.55,.28],(.6+.4*Math.sin(t*8+q.s))*ch,3*ch);}}
 if(S.guide.visible&&!S.boss){S.guide.updateMatrixWorld(false);let i=0;for(const g of S.guideGlow){tmpV.copy(g.p);S.guide.localToWorld(tmpV);const ph=Math.sin(t*9-i*.7)*.5+.5;D.add(tmpV.x,tmpV.y,tmpV.z,g.c,.35+.5*ph,g.z<-11?4:2.4);i++;}}
 /* fuego en las chimeneas */
 for(const c of W.chims){if(c.s<ss-15||c.s>ss+200)continue;const w=toWorld(c.s,c.ox,c.y+.6);D.add(w[0],w[1],w[2],[1,.55,.2],.75+.25*Math.sin(t*17+c.s),6);D.add(w[0],w[1]+1,w[2],[1,.85,.5],.8,2.5);}
 /* partículas de explosión y humo */
 for(const p of S.gl){const w=toWorld(p.s,p.ox,ALT0+p.oy),k=p.t/p.d;D.add(w[0],w[1],w[2],p.c,p.a*(1-k),lerp(p.s0,p.s1,k));}
 for(const p of S.sm){const w=toWorld(p.s,p.ox,ALT0+p.oy),k=p.t/p.d;M.add(w[0],w[1],w[2],p.c,p.a*(1-k)*Math.min(1,k*6)*(top>.5?.75:1),lerp(p.s0,p.s1,k));}
 extraGlow(D);cityRender(D);D.flush();M.flush();
 /* starbursts anime */
 if(W._starPool)for(let i=0;i<W._starPool.length;i++){const m=W._starPool[i],st=S.stars&&S.stars[i];if(!st){m.visible=false;continue;}
  const k=st.t/st.d,w=toWorld(st.s,st.ox,ALT0+st.oy);m.visible=true;m.position.set(w[0],w[1],w[2]);m.quaternion.copy(F.cam.quaternion);m.rotateZ(st.rot+k*1.2);
  m.scale.setScalar(st.sz*(k<.25?lerp(.3,1.25,k/.25):lerp(1.25,.85,(k-.25)/.75)));m.material.color.set(st.col);m.material.opacity=(1-k*k)*.95;}
 /* retículas 3D de misiles fijados */
 if(W._lockPool)for(let i=0;i<W._lockPool.length;i++){const m=W._lockPool[i],q=S.locks[i];if(!q||q.gone||(!q.isPart&&(q.dead||(q.hp!==undefined&&q.hp<=0)))){m.visible=false;continue;}
  const oy=q.isPart?q.oy:(q.oy!==undefined?q.oy:5-ALT0);const w=toWorld(q.s,q.ox,ALT0+oy);m.visible=true;m.position.set(w[0],w[1],w[2]);m.quaternion.copy(F.cam.quaternion);m.rotateZ(t*4+i*.8);
  const pulse=q.isPart?7.6:5.2;m.scale.setScalar(pulse*(1+.14*Math.sin(t*18+i)));}
 /* focos, pantallas */
 for(const b of W.beams){b.m.rotation.z=Math.sin(t*b.sp+b.ph)*.5;b.m.rotation.x=Math.cos(t*b.sp*.8+b.ph)*.32;}
 for(let i=0;i<W.scrT.length;i++)W.scrT[i].offset.x=(t*.07+i*.3)%1;
 /* lluvia */
 const R=W.rain,cp=F.cam.position,a=R.g.attributes.position.array,fall=75*dt,yl=-Math.min(cp.y,70),B=45;
 for(let i=0;i<R.n;i++){const d=R.d[i];d[1]-=fall;let rx=d[0]-cp.x,ry=d[1]-cp.y,rz=d[2]-cp.z;
  if(rx<-B)d[0]+=2*B;else if(rx>B)d[0]-=2*B;if(rz<-B)d[2]+=2*B;else if(rz>B)d[2]-=2*B;if(ry<yl){d[1]=cp.y+rnd(0,12);}else if(ry>14)d[1]=cp.y+yl+rnd(0,8);
  a[i*6]=d[0];a[i*6+1]=d[1];a[i*6+2]=d[2];a[i*6+3]=d[0]+.25;a[i*6+4]=d[1]+2.6;a[i*6+5]=d[2]+.1;}
 R.g.attributes.position.needsUpdate=true;R.m.material.opacity=top>.5?.16:.28;}
/* ---------- nave, enemigos, misiles y proyectiles ---------- */
function buildFastGeo(){const v=new OVox(),R='#d82a42',D='#262034',G='#8890a8',CY='#ff3870';
 for(let z=-6;z<=8;z++){const hw=z>4?Math.max(0,Math.round((8-z)*.6)):2;for(let x=0;x<=hw;x++)v.set(x,0,z,z>4?R:(x===0?D:'#4a3656'));}
 for(let x=2;x<=7;x++)for(let z=-5;z<=2;z++)if(z<=2-(x-2)*.7&&z>=-5+(x-2)*.3)v.set(x,0,z,x>5?R:D);
 v.box(1,1,-5,1,3,-3,R);v.set(0,1,3,'#3ff6ff',true);v.set(1,0,-6,CY,true);v.mirrorX();return{geo:v.mesh(T,.38),glow:glowLocal(v,.38).slice(0,3)};}
function buildShieldGeo(){const v=new OVox(),I='#343a68',G='#e8be4a',D='#1c1e34',CY='#3ff6ff';
 for(let x=-4;x<=4;x++)for(let z=-3;z<=3;z++)if(x*x+z*z<=22){v.box(x,-2,z,x,2,z,(Math.abs(x)>=3||Math.abs(z)>=2)?I:D);}
 for(const x of [-4,4]){v.box(x,-1,-2,x,1,2,G);}v.box(-2,3,-1,2,3,1,G);v.box(-1,0,3,1,1,4,CY,true);return{geo:v.mesh(T,.36),glow:glowLocal(v,.36).slice(0,2)};}
function buildRivalGeo(){const v=new OVox(),D='#1e1630',M='#d82a98',P='#4e2870',W='#e6e0f5',CY='#ff4ad8';
 for(let z=-11;z<=12;z++){const hw=z>6?Math.max(0,Math.round((12-z)*.45)):2;for(let x=0;x<=hw;x++)v.set(x,0,z,z>8?M:(x===0?P:D));}
 for(let x=2;x<=11;x++)for(let z=-9;z<=3;z++)if(z<=2-(x-2)*.55&&z>=-9+(x-2)*.85)v.set(x,0,z,x>8?M:P);
 v.box(0,1,4,1,2,7,'#ff2868',true);v.box(3,1,-9,3,5,-5,M);v.box(2,0,-12,3,1,-12,CY,true);v.box(0,1,-2,0,1,2,W);v.mirrorX();return{geo:v.mesh(T,.35),glow:glowLocal(v,.35).slice(0,4)};}
function buildMissileGeo(){const v=new OVox();v.box(0,0,-3,0,0,2,'#f2eef8');v.set(0,0,3,'#ff2f48');v.set(1,0,-3,'#322e42');v.set(-1,0,-3,'#322e42');v.set(0,1,-3,'#322e42');v.set(0,-1,-3,'#322e42');v.set(0,0,-4,'#ffae38',true);return v.mesh(T,.32);}
function buildActors(){const plainM=new T.MeshBasicMaterial({vertexColors:true});
 const flashM=new T.MeshBasicMaterial({color:'#ffffff'});S.flashM=flashM;
 S.ship=new T.Group();const sm=new T.Mesh(OVoxOrion().mesh(T,.26),plainM);sm.position.y=-.7;S.ship.add(sm);S.shipMesh=sm;
 /* alerones/elevons articulados */
 const flapGeo=new T.BoxGeometry(1.65,.12,.58);const flapM=new T.MeshBasicMaterial({color:'#de343c'});S.flaps=[];
 for(const fx of [-2.45,2.45]){const fl=new T.Mesh(flapGeo,flapM);fl.position.set(fx,.26,-3.85);sm.add(fl);S.flaps.push(fl);}
 /* fogonazos gemelos de cañón */
 const muzGeo=new T.OctahedronGeometry(.52,0);const muzM=new T.MeshBasicMaterial({color:'#aaffff',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false});S.muzzles=[];
 for(const mx of [-1.45,1.45]){const mz=new T.Mesh(muzGeo,muzM.clone());mz.scale.set(1,.7,2.4);mz.position.set(mx,.1,2.6);sm.add(mz);S.muzzles.push(mz);}
 /* postcombustores dobles con núcleo interno brillante */
 const fGeo=new T.ConeGeometry(.44,3.8,8,1,true);fGeo.rotateX(-Math.PI/2);
 const fInGeo=new T.ConeGeometry(.22,2.4,6,1,true);fInGeo.rotateX(-Math.PI/2);
 const fMat=new T.MeshBasicMaterial({color:'#ffaa44',transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
 const fInMat=new T.MeshBasicMaterial({color:'#fff8d8',transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
 S.flames=[];S.flamesIn=[];for(const fx of [-.78,.78]){const fl=new T.Mesh(fGeo,fMat.clone());fl.position.set(fx,.32,-6.8);sm.add(fl);S.flames.push(fl);const fi=new T.Mesh(fInGeo,fInMat.clone());fi.position.set(fx,.32,-6.2);sm.add(fi);S.flamesIn.push(fi);}
 const auraM=new T.ShaderMaterial({uniforms:{uT:{value:0},uCol:{value:new T.Color('#3ff6ff')},uA:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.FrontSide,
  vertexShader:'varying vec3 vN,vV;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform float uT,uA;uniform vec3 uCol;varying vec3 vN,vV;void main(){float f=pow(max(1.-abs(dot(vN,vV)),1e-4),2.4);gl_FragColor=vec4(uCol*f*(1.3+.4*sin(uT*14.)),f*uA);}'});
 S.aura=new T.Mesh(new T.SphereGeometry(5.6,16,12).scale(1.12,.45,1.15),auraM);S.aura.visible=false;S.aura.renderOrder=6;sm.add(S.aura);
 F.sc.add(S.ship);
 /* enemigos: dron clásico, interceptor rápido en V, dron blindado y Valkyrie rival */
 const dv=new OVox();for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++)if(x*x+z*z<=10)dv.box(x,1,z,x,2,z,'#2e2838');dv.box(-1,3,-1,1,3,1,'#4a3e5c');
 for(const [x,z] of [[-5,-5],[5,-5],[-5,5],[5,5]]){dv.box(x-1,2,z-1,x+1,2,z+1,'#55506a');dv.set(Math.sign(x)*3,2,Math.sign(z)*3,'#55506a');dv.set(Math.sign(x)*4,2,Math.sign(z)*4,'#55506a');}
 dv.box(-1,1,3,1,2,4,'#ff2a5c',true);S.droneGeo=dv.mesh(T,.34);S.droneGlow=glowLocal(dv,.34).slice(0,2);
 const FG=buildFastGeo();S.fastGeo=FG.geo;S.fastGlow=FG.glow;
 const SG=buildShieldGeo();S.shieldGeo=SG.geo;S.shieldGlow=SG.glow;S.shieldMat=hexShieldMat('#3ff6ff');
 const RG=buildRivalGeo();S.rivalGeo=RG.geo;S.rivalGlow=RG.glow;
 /* láseres de plasma alargados + malla de misil dedicada + disparos enemigos + escombros */
 S.boltMesh=new T.InstancedMesh(new T.BoxGeometry(.22,.22,5.6),new T.MeshBasicMaterial({color:'#a6fbff'}),180);S.boltMesh.count=0;F.sc.add(S.boltMesh);
 S.misMesh=new T.InstancedMesh(buildMissileGeo(),plainM,36);S.misMesh.count=0;F.sc.add(S.misMesh);
 S.kbMesh=new T.InstancedMesh(new T.OctahedronGeometry(.82,0),new T.MeshBasicMaterial({color:'#ff3fb0'}),160);S.kbMesh.count=0;F.sc.add(S.kbMesh);
 S.fxMesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({vertexColors:false,color:'#ffffff'}),360);S.fxMesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(1080),3);S.fxMesh.count=0;F.sc.add(S.fxMesh);
 S.plainM=plainM;
 /* transporte guía (avenida/túnel) */
 const tv=new OVox();for(let z=-12;z<=12;z++){const hw=z>8?Math.max(1,12-z):5;for(let x=-hw;x<=hw;x++)for(let y=0;y<=3;y++)tv.set(x,y,z,y===3?'#5c4e78':'#3a3050');}
 for(let x=-12;x<=12;x++)for(let z=-6;z<=2;z++)if(Math.abs(x)>5&&z<=2-Math.floor((Math.abs(x)-5)*.4))tv.set(x,1,z,'#433860');
 for(let z=-10;z<=8;z+=3){tv.set(-5,2,z,'#ff3fb0',true);tv.set(5,2,z,'#ff3fb0',true);}tv.box(-2,4,-4,2,6,2,'#6e5e94');tv.box(-1,5,2,1,5,2,'#ff7ad0',true);
 for(const x of [-3,0,3]){tv.box(x-1,1,-13,x+1,2,-13,'#ffb347',true);}
 S.guide=new T.Mesh(tv.mesh(T,.5),plainM);F.sc.add(S.guide);S.guideGlow=glowLocal(tv,.5);}
/* ---------- estado ---------- */
function fresh(){return{t:0,s:2,v:SPD,ox:0,oy:0,tox:0,toy:0,ds:0,vox:0,hull:100,inv:1.5,roll:0,rollCd:0,rollDir:1,fireT:0,misCd:0,locks:[],lockT:0,od:0,odT:0,slow:0,trauma:0,
 combo:0,comboT:0,maxCombo:0,grazes:0,boostT:0,fov:58,fovKick:0,muzzleT:0,alert:0,waveT:5,rivalT:18,rival:null,
 boosters:[{s:215,ox:-5,oy:1},{s:350,ox:6,oy:3},{s:515,ox:-4,oy:1},{s:820,ox:5,oy:0},{s:1060,ox:-6,oy:0},{s:1240,ox:0,oy:0},{s:1555,ox:7,oy:1},{s:1855,ox:-5,oy:2},{s:2005,ox:0,oy:-2}],
 D:[],bolts:[],kb:[],mis:[],parts:[],sw:[],stars:[],kills:0,dodges:0,hits:0,retries:2,done:false,endT:0,fail:false,score:0,modeK:0,mode:'chase',banner:'',bannerSub:'',bannerT:0,talk:null,talkT:0,queue:[],said:{},spawnT:2,trains:[],rings:[],boss:null,bossMesh:null,cock:0};}
function say(w,t,d=3.6){S.queue.push([w,t,d]);}
function banner(t,sub,d=2.2){S.banner=t;S.bannerSub=sub||'';S.bannerT=d;}
function kick(tr){S.trauma=Math.min(1,S.trauma+tr);if(tr>.4)try{(!window.ORIONFX||window.ORIONFX.vibOn())&&navigator.vibrate&&navigator.vibrate(30);}catch(e){}}
function shockwave(s,ox,oy,sz,col,d){if(!S||!S.sw)return;if(S.sw.length>14)S.sw.shift();S.sw.push({s,ox,oy,t:0,d:d||.38,sz:sz||10,col:col||'#ffd070'});}
const _cPal={};function pCol(h){return _cPal[h]||(_cPal[h]=new T.Color(h));}
function burst(s,ox,oy,n,col,sp){for(let i=0;i<n&&S.parts.length<360;i++)S.parts.push({s,ox,oy,vs:rnd(-sp,sp),vx:rnd(-sp,sp),vy:rnd(-sp*.6,sp),t:0,d:rnd(.35,.8),c:pCol(col[Math.floor(Math.random()*col.length)]),z:rnd(.5,1.4)});}
function boom(s,ox,oy,big){gfxBoom(s,ox,oy,big);shockwave(s,ox,oy,big?18:9,big?'#ffb347':'#ffe0a0',big?.45:.32);burst(s,ox,oy,big?40:16,['#fff2b0','#ffb347','#ff6a3a','#5a4a5a'],big?14:8);sfx(big?'explodeBig':'explode',big?.9:.6);kick(big?.5:.2);if(big)F.hs=Math.max(F.hs,.045);}
/* ---------- audio ---------- */
let AC=null;const BUF={},REQ={},lastS={};
function acInit(){try{if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state!=='running')AC.resume();}catch(e){AC=null;}
 if(AC)for(const n of ['gun','hit','explode','explodeBig','missile','lock','dash','parry','radio','power','klaxon','bossWarn'])if(!REQ[n]){REQ[n]=1;fetch('assets/sfx/'+n+'.mp3').then(r=>r.ok?r.arrayBuffer():null).then(x=>{if(x)AC.decodeAudioData(x,b=>{BUF[n]=b;},()=>{});}).catch(()=>{});}}
function sfx(n,v=.6,gap=45){const now=performance.now();if(now-(lastS[n]||0)<gap)return;lastS[n]=now;if(!AC||!BUF[n])return;try{const s=AC.createBufferSource(),g=AC.createGain();s.buffer=BUF[n];if(n!=='radio'&&n!=='bossWarn')s.playbackRate.value=1+rnd(-.08,.08);g.gain.value=v;s.connect(g);g.connect(AC.destination);s.start();}catch(e){}}
let MUS=null;function music(k){try{if(MUS){MUS.pause();MUS=null;}if(!k)return;MUS=new Audio('assets/music/'+k+'.mp3');MUS.loop=true;MUS.volume=.45;MUS.play().catch(()=>{});}catch(e){}}
/* ---------- entrada ---------- */
function onKey(e,d){if(!F.on)return;const c=e.code;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(c))e.preventDefault();F.keys[c]=d;
 if(d&&(c==='Space'||c==='ShiftLeft'))F.dodgeQ=.2;if(c==='KeyX'||c==='KeyK')F.misHeld=d;if(d&&(c==='KeyP'||c==='Escape'))F.paused=!F.paused;}
addEventListener('keydown',e=>onKey(e,true));addEventListener('keyup',e=>onKey(e,false));
/* ---------- DOM ---------- */
const CSS=`#v157 .q7-btns button{border-radius:50%!important;clip-path:none!important}#v157 .q7-btns .q7-big{background:radial-gradient(circle at 40% 35%,#ff8a4c,#a9281b)!important;box-shadow:0 0 0 3px #ffe0a8!important}#v157 .q7-post{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 58%,rgba(12,4,22,.5) 100%),repeating-linear-gradient(0deg,rgba(0,0,0,.07) 0 1px,transparent 1px 3px)}#v157{position:fixed;inset:0;z-index:9500;background:#0b0912;touch-action:none;user-select:none;-webkit-user-select:none;font-family:OrionUI,Arial,sans-serif}#v157[hidden]{display:none}
#v157 canvas{position:absolute;inset:0;width:100%!important;height:100%!important;image-rendering:auto;display:block}
#v157 .q7-hud{position:absolute;left:max(10px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));background:rgba(6,10,24,.72);padding:6px 10px;font:700 11px OrionUI,Arial;color:#8dffb0;min-width:190px;pointer-events:none}
#v157 .q7-bar{height:7px;background:#2b3550;margin:3px 0 5px}#v157 .q7-bar i{display:block;height:100%;background:#8dffb0}#v157 .q7-bar.q7-o i{background:#57d9ff}
#v157 .q7-prog{position:absolute;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);width:min(40vw,360px);background:rgba(6,10,24,.72);padding:5px 10px;text-align:center;font:italic 900 12px OrionDisplay,Impact;color:#ffd76a;pointer-events:none}
#v157 .q7-prog .q7-bar i{background:#ffd76a}
#v157 .q7-top{position:absolute;top:max(8px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));display:flex;gap:8px}
#v157 button{font:800 13px OrionUI,Arial,sans-serif;color:#f6efe0;background:linear-gradient(166deg,#33456a,#0f182b);border:0;min-width:44px;min-height:44px;padding:8px 12px;touch-action:none;clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}
#v157 .q7-btns{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));display:flex;gap:12px;align-items:flex-end}
#v157 .q7-btns .q7-big{min-width:96px;min-height:96px;border-radius:50%;clip-path:none;background:radial-gradient(circle at 40% 35%,#ff8a4c,#a9281b);font:italic 900 15px OrionDisplay,Impact,sans-serif;box-shadow:0 0 0 3px #ffe0a8}
#v157 .q7-btns [data-a=mis]{min-width:68px;min-height:68px;border-radius:50%;clip-path:none;opacity:.88}
body:not(.v73-touch) #v157 .q7-btns{display:none}
#v157 .q7-radio{position:absolute;left:max(10px,env(safe-area-inset-left));bottom:max(10px,env(safe-area-inset-bottom));width:min(38vw,360px);display:flex;gap:7px;background:rgba(8,12,26,.8);border-left:3px solid #ffb45e;padding:4px 7px;color:#fff;font:500 12px/1.25 OrionUI,Arial;pointer-events:none}
#v157 .q7-radio[hidden]{display:none}#v157 .q7-radio img{width:34px;height:34px;object-fit:cover}#v157 .q7-radio b{display:block;color:#ffd76a;font-size:12px}
#v157 .q7-ban{position:absolute;left:0;right:0;top:30%;text-align:center;pointer-events:none;color:#fff3dc;font:italic 900 clamp(26px,6vw,46px)/1.05 OrionDisplay,Impact,sans-serif;text-shadow:0 3px 0 #0a0612,0 0 12px rgba(0,0,0,.6)}
#v157 .q7-ban small{display:block;font:700 clamp(12px,2.4vw,17px) OrionUI,Arial;color:#8dffd8;margin-top:6px}
#v157 .q7-hint{position:absolute;right:12px;bottom:8px;color:rgba(220,235,255,.7);font:600 11px OrionUI,Arial;pointer-events:none}body.v73-touch #v157 .q7-hint{display:none}
#v157 .q7-pausa{position:absolute;inset:0;background:rgba(4,6,14,.72);display:grid;place-content:center;gap:12px;text-align:center}#v157 .q7-pausa[hidden]{display:none}#v157 .q7-pausa b{font:italic 900 44px OrionDisplay,Impact;color:#fff3dc}
#v157 .q7-ld{position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:8px;background:#0b0912;color:#f6efe0}#v157 .q7-ld[hidden]{display:none}#v157 .q7-ld b{font:italic 900 30px OrionDisplay,Impact;color:#ffd76a}
#v157 .q7-flash{position:absolute;inset:0;pointer-events:none;background:#ff4060;opacity:0}
#v157 .cock{pointer-events:none;opacity:0}#v157 .q7-spd{position:absolute;inset:0;width:100%!important;height:100%!important;pointer-events:none;opacity:0}
#v157 .q7-combo{position:absolute;left:max(10px,env(safe-area-inset-left));top:calc(max(8px,env(safe-area-inset-top)) + 64px);background:rgba(16,8,28,.76);border-left:3px solid #3ff6ff;padding:4px 9px;font:italic 900 13px OrionDisplay,Impact;color:#fff2a8;pointer-events:none;min-width:120px}
#v157 .q7-combo[hidden]{display:none}#v157 .q7-combo .q7-bar{margin:2px 0 0;height:4px}#v157 .q7-combo .q7-bar i{background:#3ff6ff}
#v157 .q7-lck{margin-top:4px;font:700 10px OrionUI,Arial;color:#9ff6ff;letter-spacing:.5px}
#v157 .q7-boss{position:absolute;left:50%;top:calc(max(8px,env(safe-area-inset-top)) + 44px);transform:translateX(-50%);width:min(52vw,420px);background:rgba(20,6,18,.74);padding:4px 10px;text-align:center;font:italic 900 11px OrionDisplay,Impact;color:#ff7ab8;pointer-events:none}#v157 .q7-boss[hidden]{display:none}#v157 .q7-boss .q7-bar i{background:#ff4a8a}`;
function dom(){if(F.root)return;const r=document.createElement('section');r.id='v157';r.hidden=true;
 r.innerHTML='<canvas class="q7-spd"></canvas><canvas class="cock"></canvas><div class="q7-post"></div><div class="q7-hud"><span>CASCO</span><div class="q7-bar"><i data-h="hull"></i></div><span data-h="odl">SOBRECARGA</span><div class="q7-bar q7-o"><i data-h="od"></i></div><div class="q7-lck" data-h="lck">MISIL · LISTO</div></div>'
 +'<div class="q7-combo" hidden><span data-h="ctxt">COMBO ×1</span><div class="q7-bar"><i data-h="cbar"></i></div></div>'
 +'<div class="q7-prog"><span data-h="ptxt">AVENIDA</span><div class="q7-bar"><i data-h="prog"></i></div></div>'
 +'<div class="q7-top"><button type="button" data-a="pause" aria-label="Pausa">❚❚</button><button type="button" data-a="exit" aria-label="Salir">✕</button></div>'
 +'<div class="q7-btns"><button type="button" data-a="mis">MISIL</button><button type="button" data-a="dodge" class="q7-big">ESQUIVA</button></div>'
 +'<div class="q7-radio" hidden><img alt=""><div><b></b><span></span></div></div><div class="q7-ban" hidden></div><div class="q7-flash"></div><div class="q7-boss" hidden><b data-h="bname">TRANSMISOR DEL CORO</b><div class="q7-bar"><i data-h="bhp"></i></div></div>'
 +'<div class="q7-hint">Mover WASD o flechas · ESQUIVA espacio · MISIL mantén X · P pausa</div>'
 +'<div class="q7-pausa" hidden><b>PAUSA</b><button type="button" data-a="resume">Continuar</button><button type="button" data-a="quit">Abandonar</button></div>'
 +'<div class="q7-ld"><small>MISIÓN 03B</small><b>CAÑÓN DE NEO ALBA</b><span>Levantando la ciudad…</span></div>';
 document.body.appendChild(r);F.root=r;const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
 for(const e of r.querySelectorAll('[data-h]'))F.hud[e.dataset.h]=e;F.hud.radio=r.querySelector('.q7-radio');F.hud.ban=r.querySelector('.q7-ban');F.hud.flash=r.querySelector('.q7-flash');F.hud.boss=r.querySelector('.q7-boss');F.hud.combo=r.querySelector('.q7-combo');F.cockC=r.querySelector('.cock');F.spdC=r.querySelector('.q7-spd');
 /* arrastre relativo: la nave sigue al dedo, sin inercia */
 r.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(b){e.preventDefault();const a=b.dataset.a;
   if(a==='dodge')F.dodgeQ=.2;else if(a==='mis'){F.misHeld=true;F.misPid=e.pointerId;}else if(a==='pause'||a==='resume')F.paused=!F.paused;else if(a==='exit'||a==='quit')end(false);return;}
  if(!S)return;F.drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:S.tox,oy:S.toy};try{r.setPointerCapture(e.pointerId);}catch(_){}});
 r.addEventListener('pointermove',e=>{const d=F.drag;if(!d||d.id!==e.pointerId||!S)return;const k=(2*OXR)/(Math.min(innerWidth,innerHeight*1.6)*.55);
  S.tox=clamp(d.ox+(e.clientX-d.x)*k,-OXR,OXR);S.toy=clamp(d.oy-(e.clientY-d.y)*k,OYMIN,OYMAX);});
 const up=e=>{if(F.drag&&F.drag.id===e.pointerId)F.drag=null;if(F.misPid===e.pointerId){F.misPid=null;F.misHeld=false;}};
 r.addEventListener('pointerup',up);r.addEventListener('pointercancel',up);addEventListener('resize',size);}
function drawCock(){const c=F.cockC;if(!c)return;const w=Math.max(180,Math.round(innerWidth/4)),h=Math.max(100,Math.round(innerHeight/4));if(c.width!==w||c.height!==h){c.width=w;c.height=h;}const g=c.getContext('2d');g.clearRect(0,0,w,h);
 const low=S&&S.hull<35,od=S&&S.odT>0,trim=low?'#ff4a5a':(od?'#3ff6ff':'#4a4466');
 const poly=(pts,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(pts[0][0]*w,pts[0][1]*h);for(const p of pts.slice(1))g.lineTo(p[0]*w,p[1]*h);g.closePath();g.fill();};
 poly([[0,0],[1,0],[1,.06],[.7,.1],[.3,.1],[0,.06]],'#1c1828');poly([[0,.06],[.3,.1],[.7,.1],[1,.06],[1,.075],[.7,.115],[.3,.115],[0,.075]],low?'#7a2232':'#3a3450');
 for(const sd of [0,1]){const X=x=>sd?1-x:x;poly([[X(0),.06],[X(.06),.06],[X(.24),1],[X(0),1]],'#1c1828');poly([[X(.06),.06],[X(.075),.06],[X(.255),1],[X(.24),1]],low?'#7a2232':'#3a3450');}
 poly([[0,1],[1,1],[1,.855],[.72,.795],[.28,.795],[0,.855]],'#15121f');poly([[.28,.795],[.72,.795],[.72,.812],[.28,.812]],trim);
 g.fillStyle='#0c2428';g.fillRect(w*.325,h*.835,w*.105,h*.11);g.fillRect(w*.57,h*.835,w*.105,h*.11);
 /* indicador de velocidad / energía izquierda */
 const bars=5,fill=S?Math.round((od?1:S.od/100)*bars):3;
 for(let i=0;i<bars;i++){g.fillStyle=i<fill?(od?'#3ff6ff':'#39f2d4'):'#1a3a40';g.fillRect(w*.338+i*w*.018,h*.9-i*h*.008,w*.011,h*.03+i*h*.008);}
 /* 6 indicadores de misiles fijados (Itano Circus) */
 const lk=S?S.locks.length:0,cd=S&&S.misCd>0;
 for(let i=0;i<6;i++){g.fillStyle=cd?'#4a2838':(i<lk?'#ff5a3a':'#284654');g.fillRect(w*.448+i*w*.018,h*.855,w*.012,h*.028);if(i<lk){g.fillStyle='#fff4b0';g.fillRect(w*.45+i*w*.018,h*.859,w*.008,h*.01);}}
 /* radar diegético derecha con alertas de tren */
 const rcx=w*.622,rcy=h*.89,rr=h*.044;g.strokeStyle='#57d9ff';g.lineWidth=1;g.beginPath();g.arc(rcx,rcy,rr,0,7);g.stroke();
 g.beginPath();g.moveTo(rcx,rcy-rr);g.lineTo(rcx,rcy+rr);g.strokeStyle='rgba(87,217,255,.35)';g.stroke();
 if(S){const ss=S.s+S.ds;
  for(const d of S.D){const ds=(d.s-ss)/110;if(ds<0||ds>1)continue;g.fillStyle=d.kind==='shield'?'#3ff6ff':'#ff4a5a';g.fillRect(rcx+(d.ox/OXR)*rr*.8-1,rcy-ds*rr*.9-1,2,2);}
  for(const tr of S.trains){const ds=tr.s-ss;if(ds>-20&&ds<280){const blink=Math.sin(S.t*24)>0;g.fillStyle=blink?'#ff2848':'#ffd84a';g.fillRect(tr.side>0?rcx+2:rcx-rr*.85,rcy-rr*.8,rr*.78,rr*1.6);}}}
 /* mira central */
 g.strokeStyle=lk>0?'rgba(255,110,130,.95)':'rgba(141,255,216,.85)';g.lineWidth=1.2;g.beginPath();g.moveTo(w*.5-7,h*.5);g.lineTo(w*.5-2,h*.5);g.moveTo(w*.5+2,h*.5);g.lineTo(w*.5+7,h*.5);g.moveTo(w*.5,h*.5-7);g.lineTo(w*.5,h*.5-2);g.moveTo(w*.5,h*.5+2);g.lineTo(w*.5,h*.5+7);g.stroke();}
function drawSpeedLines(op){const c=F.spdC;if(!c)return;if(op<.04){if(c.style.opacity!=='0')c.style.opacity='0';return;}
 const w=Math.max(240,Math.round(innerWidth/2)),h=Math.max(135,Math.round(innerHeight/2));if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
 const g=c.getContext('2d');g.clearRect(0,0,w,h);const cx=w/2,cy=h/2,R=Math.hypot(cx,cy),seed=Math.floor(S.t*24);
 g.strokeStyle=(S.odT>0||S.boostT>0)?'rgba(140,248,255,.72)':'rgba(255,244,230,.58)';
 for(let i=0;i<26;i++){const a=((i*2.399+seed*.73)%6.283),r0=R*(.48+((i*37+seed*13)%100)/320),r1=R*1.05;
  g.lineWidth=(i%4===0?2.6:1.2);g.beginPath();g.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);g.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);g.stroke();}
 c.style.opacity=String(Math.round(clamp(op,0,.85)*100)/100);}
function size(){if(!F.ren)return;drawCock();const w=innerWidth,h=innerHeight;F.k=Math.max(1,h/(F.tgtH||460));F.ren.setPixelRatio(1);F.ren.setSize(Math.ceil(w/F.k),Math.ceil(h/F.k),false);postSize(Math.ceil(w/F.k),Math.ceil(h/F.k));F.cam.aspect=w/h;F.cam.updateProjectionMatrix();F.psc=(Math.ceil(h/F.k)/2)/Math.tan(29*Math.PI/180);if(W&&W.pools)for(const q of W.pools)q.mat.uniforms.sc.value=F.psc;}
function glOK(){try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'));}catch(e){return false;}}
function ldBack(txt){const ld=F.root.querySelector('.q7-ld');ld.hidden=false;let b=ld.querySelector('[data-back]');if(!b){b=document.createElement('button');b.type='button';b.dataset.back='1';b.style.cssText='margin:14px auto 0;padding:12px 22px;font:700 15px OrionUI,Arial,sans-serif;background:#e0572f;color:#fff;border:0;border-radius:10px;cursor:pointer;pointer-events:auto';b.addEventListener('pointerdown',ev=>ev.stopPropagation());b.onclick=()=>end(false,true);ld.appendChild(b);}b.textContent=txt;}
function failGL(e){if(!F.on)return;try{console.warn('ORION 3D',e);}catch(_){}F.err=true;cancelAnimationFrame(F.raf);const sp=F.root.querySelector('.q7-ld').querySelector('span');if(sp)sp.textContent='Este navegador no ha podido arrancar los gráficos 3D (WebGL). Activa la aceleración por hardware o prueba otro navegador.';ldBack('Volver al menú');}
addEventListener('keydown',e=>{if(e.code==='Escape'&&F.on&&F.root&&!F.root.querySelector('.q7-ld').hidden){e.preventDefault();end(false,true);}});
function needThree(cb){F.err=false;{const ld=F.root.querySelector('.q7-ld'),b=ld.querySelector('[data-back]');if(b)b.remove();}clearTimeout(F.ldT);F.ldT=setTimeout(()=>{if(F.on&&!F.err&&!F.root.querySelector('.q7-ld').hidden)ldBack('Tarda demasiado · volver al menú');},15000);
 const run=()=>{if(!F.on)return;if(!glOK()){failGL('sin WebGL');return;}try{cb();}catch(e){failGL(e);}};if(window.THREE){T=window.THREE;run();return;}const s=document.createElement('script');s.src=BASE+'three.min.js';s.onload=()=>{T=window.THREE;run();};s.onerror=()=>failGL('three.min.js');document.head.appendChild(s);}
/* ---------- ciclo ---------- */
function launch(opt,cb){dom();F.cb=cb||null;F.on=true;F.paused=false;F.keys={};F.drag=null;F.misHeld=false;F.misPid=null;F.hs=0;F.root.hidden=false;F.root.querySelector('.q7-ld').hidden=false;acInit();
 needThree(()=>{if(!F.on)return;
  if(!F.ren){F.ren=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});F.cv=F.ren.domElement;F.root.insertBefore(F.cv,F.root.firstChild);postInit();
   try{const gl=F.ren.getContext(),ex=gl&&gl.getExtension('WEBGL_debug_renderer_info'),rn=ex?String(gl.getParameter(ex.UNMASKED_RENDERER_WEBGL)||''):'';if(/SwiftShader|llvmpipe|softpipe/i.test(rn)){F.tgtH=340;F.maxH=420;}}catch(e){}}
  F.sc=new T.Scene();F.sc.fog=new T.Fog('#4e2140',60,310);F.cam=new T.PerspectiveCamera(58,innerWidth/innerHeight,.3,1200);size();
  S=fresh();buildWorld();buildActors();gfxInit();cityInit();
  F.root.querySelector('.q7-ld').hidden=true;music('city');banner('MISIÓN 03B','CAÑÓN DE NEO ALBA',2.6);
  say('mara','El transmisor del Coro huye por la avenida. Síguelo, Orion.');
  say('nilo','Arrastra el dedo y la ORION lo sigue. Pasarelas: pasa por debajo o por encima. Vallas rosas: cambia de lado.',4.6);
  F.last=0;cancelAnimationFrame(F.raf);F.raf=requestAnimationFrame(loop);});return true;}
function loop(t){if(!F.on)return;F.raf=requestAnimationFrame(loop);let dt=F.last?Math.min(.05,(t-F.last)/1000):1/60;F.last=t;
 if(document.body.classList.contains('v154Need'))F.paused=true;F.root.querySelector('.q7-pausa').hidden=!F.paused;
 if(!F.paused){if(F.hs>0){F.hs=Math.max(0,F.hs-dt);}else{const sl=S.slow>0?.35:1;S.slow=Math.max(0,S.slow-dt);update(dt*sl,dt);}}
 render(dt);hud(dt);
 /* resolución adaptativa con histéresis más amplia para evitar saltos */
 F.ft=F.ft?lerp(F.ft,dt,.05):dt;F.qT=(F.qT||0)+dt;const maxH=F.maxH||520;
 if(F.qT>2.2){if(F.ft>.026&&(F.tgtH||460)>300){F.tgtH=(F.tgtH||460)-40;F.qT=0;size();}else if(F.ft<.017&&(F.tgtH||460)<maxH&&F.qT>5){F.tgtH=(F.tgtH||460)+30;F.qT=0;size();}}}
function modeAt(s){let a=MODES[0],b=MODES[MODES.length-1];for(let i=0;i<MODES.length-1;i++)if(s>=MODES[i].s&&s<MODES[i+1].s){a=MODES[i];b=MODES[i+1];break;}
 if(a.m===b.m)return[a.m,a.m,0];return[a.m,b.m,smooth(clamp((s-a.s)/(b.s-a.s),0,1))];}
function sfxPitch(n,v,pitch,gap=40){const now=performance.now();if(now-(lastS[n]||0)<gap)return;lastS[n]=now;if(!AC||!BUF[n])return;try{const s=AC.createBufferSource(),g=AC.createGain();s.buffer=BUF[n];s.playbackRate.value=pitch;g.gain.value=v;s.connect(g);g.connect(AC.destination);s.start();}catch(e){}}
function graze(s,ox,oy){S.grazes++;S.combo=Math.min(24,S.combo+1);S.comboT=4;S.maxCombo=Math.max(S.maxCombo,S.combo);const mult=Math.min(8,1+Math.floor(S.combo/3));S.score+=40*mult;S.od=Math.min(100,S.od+6);
 for(let i=0;i<5;i++)gpart(S.gl,s,ox,oy,{vs:rnd(-6,6),vx:rnd(-8,8),vy:rnd(-4,8),d:.22,s0:3.2,s1:.6,c:hex('#3ff6ff'),a:1});sfxPitch('parry',.24,1.35+Math.min(.6,S.combo*.03),75);}
function spawnWave(ss,top){const kind=top>.5?(Math.random()<.45?'shield':'fast'):(Math.random()<.55?'vform':'mix');
 if(kind==='vform'){const cx=rnd(-5,5),cy=top>.5?0:rnd(-2,4);for(const [dx,ds,dy] of [[0,0,0],[-5,8,1.2],[5,8,1.2]])S.D.push({kind:'fast',s:ss+105+ds,ox:clamp(cx+dx,-OXR+2,OXR-2),oy:clamp(cy+dy,OYMIN+1,OYMAX-1),hp:2,ph:rnd(0,6),fire:rnd(.7,1.4),hit:0,vs:S.v*.38,baseOx:clamp(cx+dx,-OXR+2,OXR-2)});}
 else if(kind==='shield'){S.D.push({kind:'shield',s:ss+(top>.5?65:95),ox:rnd(-OXR+3,OXR-3),oy:top>.5?0:rnd(-2,4),hp:6,shield:true,ph:rnd(0,6),fire:rnd(1.1,1.8),hit:0,vs:S.v*.5});}
 else{for(let i=0;i<2;i++)S.D.push({kind:i?'fast':'drone',s:ss+(top>.5?60:95)+i*8,ox:rnd(-OXR+2,OXR-2),oy:top>.5?0:rnd(OYMIN+2,OYMAX-1),hp:i?2:3,ph:rnd(0,6),fire:rnd(1,1.8),hit:0,vs:S.v*rnd(.45,.58)});}}
function update(dt,raw){S.t+=dt;S.bannerT-=raw;S.talkT-=raw;S.trauma=Math.max(0,S.trauma-raw*1.8);S.inv=Math.max(0,S.inv-dt);S.roll=Math.max(0,S.roll-dt);S.rollCd=Math.max(0,S.rollCd-dt);S.misCd=Math.max(0,S.misCd-dt);S.odT=Math.max(0,S.odT-dt);S.boostT=Math.max(0,S.boostT-dt);S.muzzleT=Math.max(0,S.muzzleT-raw);S.fovKick=lerp(S.fovKick,0,Math.min(1,raw*4.5));F.dodgeQ=Math.max(0,F.dodgeQ-raw);
 if(S.comboT>0){S.comboT-=raw;if(S.comboT<=0)S.combo=0;}
 if(S.talkT<=0&&S.queue.length){const q=S.queue.shift();S.talk={who:q[0],text:q[1]};S.talkT=q[2];sfx('radio',.3,300);}
 if(F.bot)bot();
 const [m0,m1,mk]=modeAt(S.s);const top=(m0==='top'?1-mk:0)+(m1==='top'?mk:0);S.top=top;
 if(m1==='top'&&!S.said.top&&mk>0){S.said.top=1;banner('ZONA INDUSTRIAL','vista cenital',2.2);say('mara','Chimeneas en tu ruta y torretas en los tejados. Desde arriba se ve todo: esquiva y dispara.');}
 if(S.s>1330&&!S.said.tun0){S.said.tun0=1;say('mara','El transmisor se mete en el túnel del metro. Entra tras él: desde la cabina verás mejor.',4);}
 if(S.s>TUN0&&!S.said.tun){S.said.tun=1;banner('TÚNEL DEL METRO','vista de cabina',2.2);say('nilo','Columnas, barreras y puertas: busca el hueco. Si suena la bocina, cambia de carril.',4.6);}
 /* 3 trenes escalonados dentro del túnel con aviso de carril rojo */
 for(const [ts,side] of [[1560,1],[1765,-1],[1970,1]])if(S.s>ts-295&&!S.said['tr'+ts]){S.said['tr'+ts]=1;S.trains.push({s:ts+40,side,len:40,grazed:false});sfx('klaxon',.5,200);banner('¡TREN!','cambia de carril',1.35);}
 if(S.s>BOSS0&&!S.said.boss){S.said.boss=1;spawnBoss();}
 S.cock=(m0==='cock'?1-mk:0)+(m1==='cock'?mk:0);
 /* teclado */
 const k=F.keys;let kx=0,ky=0;if(k.ArrowLeft||k.KeyA)kx-=1;if(k.ArrowRight||k.KeyD)kx+=1;if(k.ArrowUp||k.KeyW)ky+=1;if(k.ArrowDown||k.KeyS)ky-=1;
 if(kx||ky){S.tox=clamp(S.tox+kx*28*raw,-OXR,OXR);S.toy=clamp(S.toy+ky*20*raw,OYMIN,OYMAX);}
 /* trenes en sentido contrario + graze */
 const ss0=S.s+S.ds;
 for(const tr of S.trains){tr.s-=58*dt;const d=tr.s-ss0;
  if(Math.abs(d)<tr.len/2+1.5&&S.ox*tr.side>-2.5&&ALT0+S.oy<15&&S.inv<=0){hurt(25,'¡TREN!');S.inv=1.2;}
  else if(!tr.grazed&&Math.abs(d)<tr.len/2&&S.ox*tr.side>-5.2&&ALT0+S.oy<16){tr.grazed=true;graze(ss0,S.ox,S.oy);}
  if(d<-60){tr.dead=true;if(tr.mesh){F.sc.remove(tr.mesh);tr.mesh=null;}}}
 S.trains=S.trains.filter(t=>!t.dead);
 /* avance y posición: en cenital, «arriba» adelanta en vez de subir */
 const vMul=(S.odT>0?1.2:1)*(S.boostT>0?1.28:1);S.v=lerp(S.v,SPD*vMul,dt*2.4);S.s+=S.v*dt;
 const px=S.ox;S.ox=lerp(S.ox,S.tox,Math.min(1,dt*14));
 const wantOy=lerp(S.toy,0,top),wantDs=lerp(0,S.toy*1.6,top);S.oy=lerp(S.oy,wantOy,Math.min(1,dt*14));S.ds=lerp(S.ds,wantDs,Math.min(1,dt*10));
 S.vox=(S.ox-px)/Math.max(.001,dt);
 if(F.dodgeQ>0&&S.roll<=0&&S.rollCd<=0)dodge();
 const ss=S.s+S.ds,sy=ALT0+S.oy;
 /* anillos potenciadores cian (recargan misiles y aceleran) */
 for(const b of S.boosters){if(b.used||Math.abs(b.s-ss)>4)continue;const dy=top>.5?0:Math.abs(b.oy-S.oy);
  if(Math.abs(b.ox-S.ox)<4.2&&dy<4.4){b.used=true;S.boostT=1.4;S.misCd=0;S.fovKick=Math.max(S.fovKick,11);S.od=Math.min(100,S.od+12);S.score+=200;shockwave(ss,b.ox,b.oy,16,'#3ff6ff',.38);sfxPitch('power',.55,1.25,100);banner('IMPULSO','misiles listos',.95);}}
 /* choques y roce con obstáculos */
 if(S.roll<=0&&S.inv<=0)for(const o of W.obs){
  if(ss>o.s0-1&&ss<o.s1+1&&S.ox>o.ox0-1.2&&S.ox<o.ox1+1.2&&sy>o.y0-.8&&sy<o.y1+.8){hurt(20,{sky:'¡PASARELA!',wall:'¡VALLA!',chim:'¡CHIMENEA!',pillar:'¡COLUMNA!',bar:'¡BARRERA!',door:'¡PUERTA!'}[o.kind]||'¡CHOQUE!');S.inv=1.1;break;}
  else if(!o.grazed&&ss>o.s0-1.6&&ss<o.s1+1.6&&S.ox>o.ox0-3.2&&S.ox<o.ox1+3.2&&sy>o.y0-2.6&&sy<o.y1+2.6){o.grazed=true;graze(ss,S.ox,S.oy);}}
 /* disparo automático + fogonazos */
 S.fireT-=dt;if(S.fireT<=0&&S.roll<=0){S.fireT=S.odT>0?.068:.115;S.muzzleT=.05;for(const o of [-1.45,1.45])S.bolts.push({s:ss+3,ox:S.ox+o,oy:S.oy,y:sy,life:0});sfx('gun',.12,70);}
 for(const b of S.bolts){b.life+=dt;b.s+=205*dt;if(b.life>1.4)b.dead=true;
  for(const d of S.D)if(!b.dead&&d.hp>0&&Math.abs(b.s-d.s)<2.6&&Math.abs(b.ox-d.ox)<(d.kind==='shield'?3.2:2.6)&&(top>.5||Math.abs(b.y-(ALT0+d.oy))<2.8)){b.dead=true;
   if(d.shield){d.hp-=.5;d.shHit=1;gpart(S.gl,b.s,b.ox,b.y-ALT0,{d:.12,s0:6.5,s1:1,c:[.4,.95,1.2],a:1});sfxPitch('hit',.22,1.5,50);}
   else{d.hp--;d.hit=.08;gpart(S.gl,b.s,b.ox,b.y-ALT0,{d:.12,s0:6.5,s1:1,c:[1,1,.85],a:1});}
   if(d.hp<=0)kill(d);}
  for(const q of W.turrets)if(!b.dead&&!q.dead&&top>.5&&Math.abs(b.s-q.s)<2.8&&Math.abs(b.ox-q.ox)<3.2){b.dead=true;q.hp--;q.hit=.08;if(q.hp<=0){q.dead=true;q.mesh.visible=false;kill(q,true);}}
  for(const o of W.obs)if(!b.dead&&b.s>o.s0&&b.s<o.s1&&b.ox>o.ox0&&b.ox<o.ox1&&b.y>o.y0&&b.y<o.y1){b.dead=true;}
  const B=S.boss;if(B&&!B.dead&&!b.dead){for(const p of B.parts){if(p.gone)continue;if(Math.abs(b.s-p.s)<3.5&&Math.abs(b.ox-p.ox)<p.r&&Math.abs(b.y-(ALT0+p.oy))<p.r){b.dead=true;partHit(p,1);break;}}
   if(!b.dead&&Math.abs(b.s-B.s)<20&&Math.abs(b.ox-B.ox)<15&&Math.abs(b.y-(ALT0+B.oy+3.4))<4.5){b.dead=true;gpart(S.gl,b.s,b.ox,b.y-ALT0,{d:.1,s0:4.5,s1:1,c:[1.3,1.1,1.6],a:.8});}}}
 S.bolts=S.bolts.filter(b=>!b.dead);
 /* misiles Itano Circus: hasta 6 fijaciones (apilables) con arco parabólico */
 if(F.misHeld&&S.misCd<=0){S.lockT-=dt;if(S.lockT<=0&&S.locks.length<6){S.lockT=.14;
  const cand=[...S.D.filter(d=>d.hp>0),...W.turrets.filter(q=>!q.dead&&q.s>ss&&q.s<ss+110),...(S.boss&&!S.boss.dead?S.boss.parts.filter(p=>!p.gone&&!p.shield):[])];
  if(cand.length){cand.sort((a,b)=>(S.locks.filter(x=>x===a).length-S.locks.filter(x=>x===b).length)||Math.abs(a.s-ss)-Math.abs(b.s-ss));
   const c=cand[0];S.locks.push(c);sfxPitch('lock',.44,1+S.locks.length*.11,55);}}}
 if(!F.misHeld&&S.locks.length){const n=S.locks.length;
  S.locks.forEach((q,i)=>{const side=(i%2?1:-1)*(1+(i>>1)*.55);S.mis.push({s:ss,ox:S.ox,oy:S.oy,q,t:0,vs:S.v+18,vox:side*28,voy:((i%3)-1)*14+10,seed:Math.random()*6.28});});
  S.locks=[];S.misCd=n>=5?2.2:1.65;S.fovKick=Math.max(S.fovKick,4.2);kick(.22);sfx('missile',.68);}
 for(const m of S.mis){m.t+=dt;const q=m.q;
  const ts=q.s,tox=q.ox,toy=q.isPart?q.oy:(q.oy!==undefined?q.oy:5-ALT0);
  if(m.t<.16){m.s+=m.vs*dt;m.ox+=m.vox*dt;m.oy+=m.voy*dt;}
  else{const ds=ts-m.s,dx=tox-m.ox,dy=toy-m.oy,dist=Math.max(1,Math.hypot(ds,dx,dy)),spd=135;
   m.vs=lerp(m.vs,ds/dist*spd+S.v*.55,Math.min(1,dt*10));m.vox=lerp(m.vox,dx/dist*spd,Math.min(1,dt*10));m.voy=lerp(m.voy,dy/dist*spd,Math.min(1,dt*10));
   m.s+=m.vs*dt;m.ox+=m.vox*dt;m.oy+=m.voy*dt;}
  if(Math.hypot(m.s-ts,m.ox-tox,m.oy-toy)<4.2||m.t>1.85){m.dead=true;
   if(q.isPart){partHit(q,6);}else if(q.hp>0){if(q.shield){q.shield=false;shockwave(q.s,q.ox,q.oy,12,'#3ff6ff',.32);}q.hp=0;if(W.turrets.includes(q)){q.dead=true;q.mesh.visible=false;kill(q,true);}else kill(q);}}}
 S.mis=S.mis.filter(m=>!m.dead);
 /* enemigos: oleadas variadas + rival Valkyrie */
 S.spawnT-=dt;if(S.spawnT<=0&&!S.done&&!S.boss){S.spawnT=top>.5?rnd(2,3):rnd(1.5,2.4);spawnWave(ss,top);}
 if(!S.done&&!S.boss&&S.top<.5&&S.cock<.3){S.rivalT-=dt;if(S.rivalT<=0&&!S.rival){S.rivalT=rnd(22,30);const sd=Math.random()<.5?1:-1;S.rival={s:ss-10,ox:sd*16,oy:4,side:sd,t:0,shot:0,bank:0};banner('VALKYRIE RIVAL','',1.3);sfxPitch('dash',.55,.85,150);}}
 if(S.rival){const rv=S.rival;rv.t+=dt;rv.s=ss+lerp(-8,72,clamp(rv.t/1.8,0,1))+(rv.t>2.6?(rv.t-2.6)*90:0);rv.ox=lerp(rv.side*16,-rv.side*10,smooth(clamp(rv.t/2.2,0,1)));rv.oy=4+Math.sin(rv.t*3)*3;rv.bank=-rv.side*.9;
  if(rv.t>1.2&&rv.t<2.3&&rv.shot<3&&rv.t>1.2+rv.shot*.32){rv.shot++;const dist=Math.max(12,rv.s-ss),tt=dist/(S.v*.2+48);for(const sp of [-3,0,3])S.kb.push({s:rv.s,ox:rv.ox,oy:rv.oy,vs:-48+S.v,vox:(S.ox-rv.ox+sp)/tt,voy:(S.oy-rv.oy)/tt,t:0,rival:1});sfx('gun',.26,70);}
  if(rv.t>3.8){if(rv.mesh)F.sc.remove(rv.mesh);S.rival=null;}}
 for(const d of S.D){d.ph+=dt;d.s+=d.vs*dt;d.hit=Math.max(0,d.hit-dt);d.shHit=Math.max(0,(d.shHit||0)-dt*5);
  if(d.kind==='fast'){d.ox=clamp(d.ox+Math.sin(d.ph*2.6)*12*dt,-OXR,OXR);d.bank=clamp(-Math.cos(d.ph*2.6)*.75,-.75,.75);}
  else if(d.kind==='shield'){d.ox=clamp(d.ox+Math.sin(d.ph*.9)*4*dt,-OXR,OXR);d.bank=0;}
  else{d.ox=clamp(d.ox+Math.sin(d.ph*1.5)*7*dt,-OXR,OXR);d.bank=clamp(-Math.cos(d.ph*1.5)*.35,-.35,.35);}
  d.fire-=dt;if(d.fire<=0&&d.s>ss+16){d.fire=d.kind==='fast'?rnd(1.1,1.7):rnd(1.6,2.4);const dist=d.s-ss,sp=d.kind==='fast'?52:40,tt=dist/(S.v*.2+sp);S.kb.push({s:d.s,ox:d.ox,oy:d.oy,vs:-sp+S.v,vox:(S.ox-d.ox)/tt,voy:(S.oy-d.oy)/tt,t:0});sfx('gun',.2,80);}
  if(!d.mesh){const g=d.kind==='fast'?S.fastGeo:d.kind==='shield'?S.shieldGeo:S.droneGeo;const grp=new T.Mesh(g,S.plainM);
   if(d.kind==='shield'){if(!S.shieldGeoDome)S.shieldGeoDome=new T.IcosahedronGeometry(2.6,1);const sh=new T.Mesh(S.shieldGeoDome,S.shieldMat.clone());grp.add(sh);d.shMesh=sh;}d.mesh=grp;F.sc.add(grp);}}
 for(const d of S.D)if(d.hp<=0||d.s<ss-12){if(d.shMesh&&d.shMesh.material){d.shMesh.material.dispose();d.shMesh=null;}if(d.mesh){F.sc.remove(d.mesh);d.mesh=null;}d.gone=true;}S.D=S.D.filter(d=>!d.gone);
 /* torretas reactivas: apuntan al jugador, cargan y retroceden */
 for(const q of W.turrets){if(q.dead)continue;q.recoil=Math.max(0,(q.recoil||0)-dt*5);q.hit=Math.max(0,(q.hit||0)-dt);if(top<.5)continue;
  const ds=q.s-ss,dx=S.ox-q.ox;if(Math.abs(ds)<120){const targetYaw=Math.atan2(-dx,-ds);let dyaw=targetYaw-(q.yaw||Math.PI);while(dyaw>Math.PI)dyaw-=Math.PI*2;while(dyaw<-Math.PI)dyaw+=Math.PI*2;q.yaw=(q.yaw||Math.PI)+dyaw*Math.min(1,dt*8);}
  if(q.charge>0){q.charge-=dt;if(q.charge<=0){q.recoil=1;const tt=Math.max(.35,Math.abs(ds)/42);S.kb.push({s:q.s,ox:q.ox,oy:S.oy,vs:-42+S.v,vox:dx/tt,voy:0,t:0});sfx('gun',.22,90);}}
  else{q.fire-=dt;if(q.fire<=0&&ds>14&&ds<82){q.fire=rnd(1.7,2.6);q.charge=.32;}}}
 /* balas enemigas + graze */
 for(const b of S.kb){b.t+=dt;b.s+=b.vs*dt;b.ox+=b.vox*dt;b.oy+=b.voy*dt;if(b.t>4||b.s<ss-8)b.dead=true;
  const ds=Math.abs(b.s-ss),dx=Math.abs(b.ox-S.ox),dy=top>.5?0:Math.abs(b.oy-S.oy);
  if(!b.dead&&S.roll<=0&&S.inv<=0&&ds<1.6&&dx<1.5&&dy<1.5){b.dead=true;hurt(9);}
  else if(!b.dead&&!b.grazed&&ds<3.2&&dx<3.2&&dy<3.0){b.grazed=true;graze(ss,S.ox,S.oy);}}
 S.kb=S.kb.filter(b=>!b.dead);
 for(const p of S.parts){p.t+=dt;p.s+=p.vs*dt+S.v*dt*.6;p.ox+=p.vx*dt;p.oy+=p.vy*dt;p.vy-=12*dt;}S.parts=S.parts.filter(p=>p.t<p.d);
 for(const w of S.sw)w.t+=raw;S.sw=S.sw.filter(w=>w.t<w.d);
 gfxUpdate(dt,ss);updateBoss(dt,ss);cityUpdate(dt);
 if(S.od>=100&&S.odT<=0){S.od=0;S.odT=6;S.fovKick=Math.max(S.fovKick,8);shockwave(ss,S.ox,S.oy,18,'#57d9ff',.48);banner('OVERDRIVE','cadencia doble',1.3);sfx('power',.6);}
 if(S.done){S.endT-=raw;if(S.endT<=0)end(!S.fail);}}
function kill(e,ground){S.kills++;S.combo=Math.min(24,S.combo+1);S.comboT=4.2;S.maxCombo=Math.max(S.maxCombo,S.combo);const mult=Math.min(8,1+Math.floor(S.combo/3));
 S.score+=(ground?150:(e.kind==='shield'?240:e.kind==='fast'?160:120))*mult;boom(e.s,e.ox,ground?(5-ALT0):e.oy,e.kind==='shield');S.od=Math.min(100,S.od+(e.kind==='shield'?14:8));}
function dodge(){S.roll=.45;S.rollCd=.65;S.rollDir=S.vox>=0?1:-1;sfx('dash',.5,80);const ss=S.s+S.ds;let p=false;for(const b of S.kb)if(Math.abs(b.s-ss)<8&&Math.abs(b.ox-S.ox)<4.5)p=true;for(const r of S.rings)if(r.s-ss<11&&r.s-ss>-1)p=true;
 if(p){S.dodges++;S.combo=Math.min(24,S.combo+2);S.comboT=4.4;S.slow=.55;F.hs=Math.max(F.hs,.035);shockwave(ss,S.ox,S.oy,14,'#57d9ff',.38);S.od=Math.min(100,S.od+25);banner('¡ESQUIVA PERFECTA!','',1);sfx('parry',.7);}}
function hurt(n,label){if(S.inv>0)return;S.hull-=n;S.hits++;S.combo=0;S.comboT=0;S.inv=.9;S.fovKick=-5;F.hs=Math.max(F.hs,.06);shockwave(S.s+S.ds,S.ox,S.oy,15,'#ff4060',.36);kick(.72);sfx('hit',.8);if(label)banner(label,'',.9);F.hud.flash.style.opacity=.45;setTimeout(()=>{if(F.hud.flash)F.hud.flash.style.opacity=0;},90);
 if(S.hull<=0){S.hull=0;if(S.retries>0){S.retries--;S.hull=100;S.inv=2.5;S.kb=[];banner('CASCO CRÍTICO','reintento · quedan '+S.retries,2);}else{S.fail=true;S.done=true;S.endT=1.5;}}}
function bot(){const ss=S.s+S.ds;let tx=0,ty=0;
 const B=S.boss;if(B&&!B.dead&&!B.gone){const p=B.parts.find(q=>q.kind==='dish'&&!q.gone)||(!B.core.shield?B.core:null);if(p){tx=p.ox;ty=p.oy;}}
 for(const o of W.obs){if(o.s0>ss-2&&o.s0<ss+28){if(o.kind==='sky'){ty=o.y0>ALT0+1?-4:6;}else if(o.kind==='bar'){ty=o.low?5:-4;}else if(o.kind==='door'){tx=o.gx;}
  else{const l=o.ox0+OXR+1,r=OXR+1-o.ox1;tx=l>r?(o.ox0-OXR)/2-1:(o.ox1+OXR)/2+1;if(o.kind==='chim')tx=S.ox<(o.ox0+o.ox1)/2?clamp(o.ox0-4,-OXR,OXR):clamp(o.ox1+4,-OXR,OXR);}}}
 for(const tr of S.trains){const d=tr.s-ss;if(d<tr.len/2+110&&d>-tr.len/2-2)tx=-tr.side*8;}
 for(const r of S.rings){const d=r.s-ss;if(d<50&&d>0){tx=r.cx;ty=r.cy;if(d<6&&Math.hypot(S.ox-r.cx,S.oy-r.cy)>3.4&&S.rollCd<=0)F.dodgeQ=.2;}}
 S.tox=lerp(S.tox,clamp(tx,-OXR,OXR),.25);S.toy=lerp(S.toy,clamp(ty,OYMIN,OYMAX),.25);for(const b of S.kb)if(Math.abs(b.s-ss)<6&&Math.abs(b.ox-S.ox)<3)F.dodgeQ=.2;F.misHeld=(S.t%3)<.95;}
/* ---------- jefe independiente: acorazado TRANSMISOR DEL CORO ---------- */
function dishVox(){const v=new OVox();for(let x=-4;x<=4;x++)for(let y=-4;y<=4;y++){const r=x*x+y*y;if(r<=17){v.set(x,y,0,r>12?'#dad2f0':'#7e74a2');if(r<=9&&r>4)v.set(x,y,1,'#584c7c');}}
 v.box(-1,-1,1,1,1,2,'#3a3254');v.box(0,0,3,0,0,4,'#5a5078');v.set(0,0,5,'#ff2f58',true);v.box(-1,-7,-1,1,-5,0,'#2c2640');return v;}
function buildBossMesh(){const g=new T.Group(),v=new OVox(),D='#241c38',P='#48386e',L='#74629c',M='#ff3fb0',C='#3ff6ff',G='#e8be4a',O='#ffae38';
 for(let z=-11;z<=11;z++){const hw=z>6?Math.max(2,12-z):z<-7?4:7;for(let x=0;x<=hw;x++)for(let y=0;y<=4;y++){if(y===4&&x>4)continue;v.set(x,y,z,y===4?L:(y===0?D:(x===hw?P:'#362a56')));}}
 for(let x=6;x<=14;x++)for(let z=-7;z<=3;z++)if(z<=3-(x-6)*.8&&z>=-7+(x-6)*.3)for(let y=1;y<=2;y++)v.set(x,y,z,x>12?G:(y===2?L:P));
 for(let z=-9;z<=8;z+=2)v.set(0,5,z,z%4===0?M:G,z%4===0);
 for(const x of [-4,0,4]){v.box(x-1,1,-12,x+1,3,-12,O,true);v.set(x,2,-13,'#fff4c0',true);}
 v.box(7,2,-8,9,2,-8,C,true);v.box(2,5,-3,4,6,1,D);v.set(3,5,2,M,true);v.mirrorX();
 g.add(new T.Mesh(v.mesh(T,1.05),S.plainM));return g;}
function spawnBoss(){const B={s:S.s+165,dist:165,ox:0,oy:2,t:0,phase:1,ringT:3,swT:6,spT:0,spA:0,dead:0,gone:false,parts:[],turbines:[]};S.boss=B;S.guide.visible=false;
 const g=buildBossMesh();F.sc.add(g);S.bossMesh=g;
 /* dos anillos turbina contrarrotativos */
 for(const [tx,dir] of [[-12.5,1],[12.5,-1]]){const tg=new T.Group(),rv=new T.Mesh(new T.TorusGeometry(4.2,.55,6,16),new T.MeshBasicMaterial({color:'#ff3fb0'}));tg.add(rv);
  const rv2=new T.Mesh(new T.TorusGeometry(2.8,.3,6,12),new T.MeshBasicMaterial({color:'#3ff6ff'}));tg.add(rv2);tg.position.set(tx,2.2,-1.5);g.add(tg);B.turbines.push({tg,dir});}
 /* 3 antenas con pétalos que se abren al cargar + línea telégrafo */
 const dg=dishVox().mesh(T,.68),petGeo=new T.BoxGeometry(.9,2.8,.4),petMat=new T.MeshBasicMaterial({color:'#ff4ab8'});
 for(const [x,y,z] of [[-15.5,7.2,-4.5],[15.5,7.2,-4.5],[0,14,-1.5]]){const holder=new T.Group();holder.position.set(x,y,z);holder.rotation.y=Math.PI;
  const m=new T.Mesh(dg,S.plainM);holder.add(m);const petals=[];for(let i=0;i<4;i++){const a=i*Math.PI/2,pm=new T.Mesh(petGeo,petMat);pm.position.set(Math.cos(a)*2.6,Math.sin(a)*2.6,-.4);pm.rotation.z=a+Math.PI/2;holder.add(pm);petals.push({pm,a});}
  g.add(holder);
  const bm=new T.Mesh(new T.CylinderGeometry(.32,1.1,72,8,1,true),new T.MeshBasicMaterial({color:'#ff4ab8',transparent:true,opacity:.55,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));bm.position.set(x,y+37,z);g.add(bm);
  const tel=new T.Mesh(new T.CylinderGeometry(.15,.22,60,6,1,true),new T.MeshBasicMaterial({color:'#fff2b0',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));tel.rotation.x=Math.PI/2;tel.position.set(x,y,z-32);g.add(tel);
  B.parts.push({kind:'dish',mesh:holder,beam:bm,tel,petals,lx:x,ly:y,lz:z,r:5.5,hp:14,max:14,isPart:1,fire:rnd(1,2),charge:0,hit:0,s:0,ox:0,oy:0});}
 /* núcleo con escudo hexagonal Fresnel */
 const core=new T.Mesh(new T.OctahedronGeometry(2.6,1),new T.MeshBasicMaterial({color:'#ff6ad0'}));core.position.set(0,3.8,-13.5);g.add(core);
 const sh=new T.Mesh(new T.IcosahedronGeometry(4.6,1),hexShieldMat('#3ff6ff'));sh.position.copy(core.position);g.add(sh);
 B.core={kind:'core',mesh:core,sh,lx:0,ly:3.8,lz:-13.5,r:5.5,hp:52,max:52,isPart:1,shield:true,hit:0,shHit:0,s:0,ox:0,oy:0};B.parts.push(B.core);
 for(const p of B.parts)partPos(B,p);
 banner('EL TRANSMISOR','despliega sus antenas',2.6);sfx('bossWarn',.7,300);music('boss');say('mara','Ha desplegado sus antenas. Tumba las tres y su núcleo quedará al descubierto.',4.6);}
function partPos(B,p){p.s=B.s+p.lz;p.ox=B.ox-p.lx;p.oy=B.oy+p.ly;}
function partHit(p,n){const B=S.boss;if(!B||p.gone||B.dead)return;if(p.shield){p.shHit=1;gpart(S.gl,p.s,p.ox,p.oy,{d:.15,s0:6.5,s1:1,c:[.4,1,1.3],a:.95});sfxPitch('hit',.22,1.6,60);return;}
 p.hp-=n;p.hit=.08;gpart(S.gl,p.s,p.ox,p.oy,{d:.12,s0:7,s1:1,c:[1.3,1,.8],a:1});
 if(p.hp<=0){p.gone=true;p.mesh.visible=false;if(p.beam)p.beam.visible=false;if(p.tel)p.tel.visible=false;boom(p.s,p.ox,p.oy,true);shockwave(p.s,p.ox,p.oy,28,'#ff4ab8',.55);F.hs=Math.max(F.hs,.075);S.kills++;S.score+=500;
  if(p.kind==='dish'){if(B.parts.every(q=>q.kind==='core'||q.gone)){B.core.shield=false;B.core.sh.visible=false;B.phase=2;S.fovKick=9;shockwave(B.core.s,B.core.ox,B.core.oy,34,'#3ff6ff',.65);banner('¡NÚCLEO EXPUESTO!','ALERTA ROJA',2);say('sora','Sin antenas no puede transmitir. ¡Al núcleo, Orion!',3.4);sfx('bossWarn',.65,200);sfx('power',.6);}}
  else{B.dead=3.2;F.hs=Math.max(F.hs,.11);shockwave(p.s,p.ox,p.oy,44,'#fff0c8',.75);starBurst(p.s,p.ox,p.oy,36,.6,'#fff8d0');banner('TRANSMISOR DERRIBADO','',2.4);S.score+=2500;sfx('explodeBig',1);kick(1);S.rings.forEach(r=>{if(r.mesh)F.sc.remove(r.mesh);});S.rings=[];S.kb=[];}}}
function updateBoss(dt,ss){for(const r of S.rings){r.s+=r.vs*dt;const d=r.s-ss;if(!r.done&&d<0){r.done=true;if(Math.hypot(S.ox-r.cx,S.oy-r.cy)>4.3&&S.roll<=0&&S.inv<=0)hurt(14,'¡ONDA!');}
  if(d<-25){r.dead=true;if(r.mesh)F.sc.remove(r.mesh);}}S.rings=S.rings.filter(r=>!r.dead);
 const B=S.boss;if(!B||B.gone)return;B.t+=dt;for(const p of B.parts){p.hit=Math.max(0,p.hit-dt);p.shHit=Math.max(0,(p.shHit||0)-dt*5);}
 B.dist=lerp(B.dist,B.phase===2?54:66,Math.min(1,dt*.8));B.s=S.s+B.dist;B.ox=Math.sin(B.t*.42)*4.5;B.oy=-1.5+Math.sin(B.t*.65)*1.6;for(const p of B.parts)partPos(B,p);
 if(B.phase===2)S.alert=lerp(S.alert,1,Math.min(1,dt*1.8));
 if(B.dead){B.dead-=dt;if(Math.random()<dt*11){const p=B.parts[Math.floor(Math.random()*B.parts.length)];boom(p.s+rnd(-10,10),p.ox+rnd(-10,10),p.oy+rnd(-3,5),Math.random()<.45);}
  if(B.dead<=0){B.gone=true;if(S.bossMesh)S.bossMesh.visible=false;S.guide.visible=false;S.alert=0;boom(B.s,B.ox,B.oy+2,true);banner('MISIÓN 03B COMPLETADA','el Coro se queda sin voz',4);say('mara','Transmisor abatido sobre Neo Alba. El Coro se queda sin voz en la ciudad.',4);music('victory');S.done=true;S.endT=4.5;}return;}
 for(const p of B.parts)if(p.kind==='dish'&&!p.gone){
  if(p.charge>0){p.charge-=dt;if(p.charge<=0){const dist=Math.max(10,p.s-ss),tt=Math.max(.45,dist/(S.v*.2+44));S.kb.push({s:p.s,ox:p.ox,oy:p.oy,vs:-44+S.v,vox:(S.ox-p.ox)/tt,voy:(S.oy-p.oy)/tt,t:0});sfx('gun',.22,80);}}
  else{p.fire-=dt;if(p.fire<=0){p.fire=rnd(1.7,2.4);p.charge=.5;}}}
 B.ringT-=dt;if(B.ringT<=0){B.ringT=B.phase===2?2.35:3.4;S.rings.push({s:B.s-14,cx:clamp(B.ox+rnd(-5,5),-OXR+3,OXR-3),cy:clamp(B.oy+rnd(-3,3),OYMIN+2,OYMAX-2),vs:-32});sfx('charged',.4,200);
  if(!S.said.ring){S.said.ring=1;say('nilo','Ondas de choque: métete en el hueco del centro o haz un tonel al cruzarla.',4.2);}}
 B.swT-=dt;if(B.swT<=0){B.swT=8.5;for(let i=0;i<3;i++)S.D.push({kind:i===1?'fast':'drone',s:B.s-12,ox:clamp(B.ox+rnd(-9,9),-OXR,OXR),oy:clamp(B.oy+rnd(-3,3),OYMIN,OYMAX),hp:i===1?2:3,ph:rnd(0,6),fire:rnd(1,1.8),hit:0,vs:S.v*.52});}
 if(B.phase===2){B.spT-=dt;if(B.spT<=0){B.spT=.26;B.spA+=.58;const c=B.core;S.kb.push({s:c.s,ox:c.ox,oy:c.oy,vs:-58+S.v,vox:Math.cos(B.spA)*9,voy:Math.sin(B.spA)*6.5,t:0});}}
 if(S.s>4850&&!S.done){banner('EL TRANSMISOR ESCAPA','',2.4);S.fail=true;S.done=true;S.endT=2.5;}}
/* brillos extra: trenes, anillos potenciadores, antenas y núcleo */
function extraGlow(D){const t=S.t;for(const tr of S.trains){for(const dx of [-3,3]){const w=toWorld(tr.s-tr.len/2-.3,tr.side*7+dx,4);D.add(w[0],w[1],w[2],[1,.95,.8],1,8);}
  const r=toWorld(tr.s-tr.len/2-.3,tr.side*7,12.5);D.add(r[0],r[1],r[2],[1,.2,.2],.5+.5*Math.sin(t*14),4.8);}
 const B=S.boss;if(B&&!B.gone){for(const p of B.parts){if(p.gone)continue;const w=toWorld(p.s,p.ox,ALT0+p.oy);if(p.kind==='dish')D.add(w[0],w[1],w[2],p.charge>0?[1,.92,.5]:[1,.25,.32],p.charge>0?1:.6+.3*Math.sin(t*9+p.lx),p.charge>0?7.5:4.5);
   else D.add(w[0],w[1],w[2],p.shield?[.4,.92,1]:[1,.38,.82],.85,p.shield?9:7.5+Math.sin(t*14)*1.2);}}}
/* ---------- V161 · resplandor de neón (bloom a baja resolución) ---------- */
const FSV='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
function postInit(){const P={};F.P=P;P.cam=new T.OrthographicCamera(-1,1,1,-1,0,1);P.sc=new T.Scene();P.q=new T.Mesh(new T.PlaneGeometry(2,2));P.sc.add(P.q);
 P.bright=new T.ShaderMaterial({uniforms:{t:{value:null},th:{value:.7}},vertexShader:FSV,fragmentShader:'uniform sampler2D t;uniform float th;varying vec2 vUv;vec3 san(vec3 c){return clamp(mix(c,vec3(0.),vec3(lessThan(c,vec3(0.))+greaterThan(c,vec3(1e4)))),0.,8.);}void main(){vec3 c=san(texture2D(t,vUv).rgb);float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th+.32,l),1.);}'});
 P.blur=new T.ShaderMaterial({uniforms:{t:{value:null},d:{value:new T.Vector2()}},vertexShader:FSV,fragmentShader:'uniform sampler2D t;uniform vec2 d;varying vec2 vUv;vec3 san(vec3 c){return clamp(mix(c,vec3(0.),vec3(lessThan(c,vec3(0.))+greaterThan(c,vec3(1e4)))),0.,8.);}void main(){vec3 c=san(texture2D(t,vUv).rgb)*.227;c+=(san(texture2D(t,vUv+d*1.385).rgb)+san(texture2D(t,vUv-d*1.385).rgb))*.316;c+=(san(texture2D(t,vUv+d*3.231).rgb)+san(texture2D(t,vUv-d*3.231).rgb))*.07;gl_FragColor=vec4(c,1.);}'});
 P.comp=new T.ShaderMaterial({uniforms:{t:{value:null},b1:{value:null},b2:{value:null},k:{value:1},flash:{value:0},sat:{value:1.18}},vertexShader:FSV,
  fragmentShader:`uniform sampler2D t,b1,b2;uniform float k,flash,sat;varying vec2 vUv;
vec3 san(vec3 c){return clamp(mix(c,vec3(0.),vec3(lessThan(c,vec3(0.))+greaterThan(c,vec3(1e4)))),0.,8.);}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=san(texture2D(t,vUv).rgb);vec3 b=san(texture2D(b1,vUv).rgb)*.65+san(texture2D(b2,vUv).rgb)*.9;c+=b*k;c+=vec3(.78,.86,1.)*flash;
 c=aces(c*1.08);float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);
 c=mix(c*vec3(.96,.95,1.06),c*vec3(1.04,.99,1.01),smoothstep(.15,.72,l));
 vec2 o=vUv-.5;c*=1.-dot(o,o)*.34;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`});
 P.rt=[];}
function postSize(w,h){const P=F.P;if(!P)return;for(const r of P.rt)r.dispose();P.main=new T.WebGLRenderTarget(w,h,{depthBuffer:true});P.main.texture.magFilter=P.main.texture.minFilter=T.LinearFilter;
 const hw=Math.max(8,w>>1),hh=Math.max(8,h>>1),qw=Math.max(8,w>>2),qh=Math.max(8,h>>2);P.a=new T.WebGLRenderTarget(hw,hh);P.b=new T.WebGLRenderTarget(hw,hh);P.c=new T.WebGLRenderTarget(qw,qh);P.d=new T.WebGLRenderTarget(qw,qh);P.rt=[P.main,P.a,P.b,P.c,P.d];}
function pass(m,dst){const P=F.P;P.q.material=m;F.ren.setRenderTarget(dst);F.ren.render(P.sc,P.cam);}
function postRender(){const P=F.P,R=F.ren;if(!P||!P.main){R.setRenderTarget(null);R.render(F.sc,F.cam);return;}R.setRenderTarget(P.main);R.render(F.sc,F.cam);
 P.bright.uniforms.t.value=P.main.texture;pass(P.bright,P.a);P.blur.uniforms.t.value=P.a.texture;P.blur.uniforms.d.value.set(1/P.a.width,0);pass(P.blur,P.b);P.blur.uniforms.t.value=P.b.texture;P.blur.uniforms.d.value.set(0,1/P.a.height);pass(P.blur,P.a);
 P.blur.uniforms.t.value=P.a.texture;P.blur.uniforms.d.value.set(1/P.c.width,0);pass(P.blur,P.c);P.blur.uniforms.t.value=P.c.texture;P.blur.uniforms.d.value.set(0,1/P.c.height);pass(P.blur,P.d);
 const c=P.comp.uniforms;c.t.value=P.main.texture;c.b1.value=P.a.texture;c.b2.value=P.d.texture;c.flash.value=S?S.lflash||0:0;c.k.value=S&&S.cock>.5?.5:(.62+(S&&S.alert?S.alert*.14:0));pass(P.comp,null);}
/* ---------- V161 · vida en la ciudad: tráfico aéreo, vapor, rayos ---------- */
const trafficOK=s=>!(s>640&&s<1330)&&!inTun(s);
function cityInit(){
 const g=new T.BoxGeometry(2,.85,4.2),cg=new T.BoxGeometry(1.45,.55,2);cg.translate(0,.62,-.25);
 const ap=g.attributes.position.array,an=g.attributes.normal.array,ai=g.index.array,bp=cg.attributes.position.array,bn=cg.attributes.normal.array,bi=cg.index.array;
 const P=new Float32Array(ap.length+bp.length),N=new Float32Array(an.length+bn.length),I=new Uint16Array(ai.length+bi.length),off=ap.length/3;
 P.set(ap,0);P.set(bp,ap.length);N.set(an,0);N.set(bn,an.length);I.set(ai,0);for(let i=0;i<bi.length;i++)I[ai.length+i]=bi[i]+off;
 const mg=new T.BufferGeometry();mg.setAttribute('position',new T.BufferAttribute(P,3));mg.setAttribute('normal',new T.BufferAttribute(N,3));mg.setIndex(new T.BufferAttribute(I,1));g.dispose();cg.dispose();
 S.carM=new T.InstancedMesh(mg,new T.MeshBasicMaterial({vertexColors:false,color:'#ffffff'}),70);S.carM.instanceColor=new T.InstancedBufferAttribute(new Float32Array(210),3);S.carM.count=0;S.carM.frustumCulled=false;F.sc.add(S.carM);
 W._swPool=[];const rg=new T.RingGeometry(.68,1,28);for(let i=0;i<14;i++){const m=new T.Mesh(rg,new T.MeshBasicMaterial({color:'#ffd070',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));m.visible=false;m.renderOrder=7;F.sc.add(m);W._swPool.push(m);}
 S.cars=[];S.vents=[];for(let s=40;s<4800;s+=rnd(30,55)){if(!trafficOK(s)||(s>600&&s<1400))continue;S.vents.push({s,ox:rnd(-13,13),pt:rnd(0,1)});}
 S.boltT=rnd(5,9);S.lflash=0;S.lbolt=null;}
function carSpawn(){const dir=Math.random()<.5?1:-1;const lane=pick2([[-11,30],[-6,36],[6,33],[11,40],[-9,46],[9,44]]);return{s:S.s+(dir>0?rnd(-40,0):rnd(220,420)),ox:lane[0]+rnd(-1.5,1.5),y:lane[1]+rnd(-2,2),v:dir*rnd(25,55),c:new T.Color(pick2(['#d8d4e8','#ff5aa8','#57d9ff','#ffd27a','#9a90b0'])),dir};}
function cityUpdate(dt){if(!S.cars)return;const ok=trafficOK(S.s);
 if(ok&&S.cars.length<22&&Math.random()<dt*6)S.cars.push(carSpawn());
 for(const c of S.cars){c.s+=c.v*dt;if(c.s<S.s-60||c.s>S.s+520||!trafficOK(c.s))c.dead=true;}S.cars=S.cars.filter(c=>!c.dead);
 for(const v of S.vents){if(v.s<S.s-10||v.s>S.s+180)continue;v.pt-=dt;if(v.pt<=0){v.pt=.22;gpart(S.sm,v.s,v.ox,-ALT0+.6,{w:1,vs:rnd(-.5,.5),vx:rnd(-.6,.6),vy:rnd(2.5,4.5),d:rnd(1.6,2.6),s0:2,s1:rnd(6,9),c:hex(pick2(['#9a8aac','#b8a8c8','#8a7a9a'])),a:.28});}}
 S.lflash=Math.max(0,S.lflash-dt*2.2);if(S.lbolt){S.lbolt.t+=dt;if(S.lbolt.t>.35)S.lbolt=null;}
 if(ok&&S.top<.5&&S.cock<.3){S.boltT-=dt;if(S.boltT<=0){S.boltT=rnd(7,13);const side=Math.random()<.5?-1:1;S.lbolt={s:S.s+rnd(150,320),ox:side*rnd(40,120),t:0,seed:Math.random()*99};S.lflash=.32;setTimeout(()=>{if(F.on&&S)sfx('explodeBig',.25,500);},rnd(300,900));}}}
function cityRender(D){if(!S.cars)return;let n=0;const m=tmpM;for(const c of S.cars){if(n>=70)break;const w=toWorld(c.s,c.ox,c.y);m.makeRotationY(w[3]+(c.dir<0?Math.PI:0));m.setPosition(w[0],w[1],w[2]);S.carM.setMatrixAt(n,m);S.carM.setColorAt(n++,c.c);
  const f=toWorld(c.s+c.dir*2.3,c.ox,c.y),b=toWorld(c.s-c.dir*2.3,c.ox,c.y);D.add(f[0],f[1],f[2],[1,.95,.8],.8,2.2);D.add(b[0],b[1],b[2],[1,.15,.2],.75,1.8);}
 S.carM.count=n;S.carM.instanceMatrix.needsUpdate=true;if(S.carM.instanceColor)S.carM.instanceColor.needsUpdate=true;
 const L=S.lbolt;if(L){let x=L.ox,prev=toWorld(L.s,x,160);let k=L.seed;for(let y=150;y>20;y-=10){k=(k*9301+49297)%233280;x+=(k/233280-.5)*14;const cur=toWorld(L.s,x,y);for(let i=0;i<4;i++){const q=i/4;D.add(lerp(prev[0],cur[0],q),lerp(prev[1],cur[1],q),lerp(prev[2],cur[2],q),[.85,.85,1],1-L.t*2.4,3.2);}prev=cur;}}}
/* ---------- dibujo ---------- */
let tmpM=null,tmpC=null,tmpP=null,tmpQ=null,tmpS=null,tmpE=null;
function render(dt){if(!tmpM){tmpM=new T.Matrix4();tmpC=new T.Color();tmpP=new T.Vector3();tmpQ=new T.Quaternion();tmpS=new T.Vector3();tmpE=new T.Euler();}if(!tmpV)tmpV=new T.Vector3();
 const ss=S.s+S.ds,[sx,sy,sz,h]=toWorld(ss,S.ox,ALT0+S.oy);
 /* alerta roja de fase 2 en la niebla */
 if(F.sc&&F.sc.fog){F.sc.fog.color.set('#4e2140').lerp(tmpC.set('#7a162c'),S.alert||0);}
 /* FOV dinámico */
 const wantFov=58+(S.odT>0?8:0)+(S.boostT>0?10:0)+(inTun(S.s)?3:0)+(S.slow>0?-5:0)+S.fovKick;
 S.fov=lerp(S.fov||58,wantFov,Math.min(1,dt*7));if(Math.abs(F.cam.fov-S.fov)>.05){F.cam.fov=S.fov;F.cam.updateProjectionMatrix();}
 /* nave: rumbo, alabeo, tonel, alerones, fogonazos, postcombustores */
 S.ship.position.set(sx,sy,sz);S.ship.rotation.set(0,h,0);let bank=clamp(-S.vox*.036,-.72,.72);if(S.roll>0)bank=(1-S.roll/.45)*Math.PI*2*S.rollDir;
 const pitch=clamp(-(S.oy-S.toy)*.055,-.32,.32)*(1-S.top);
 S.shipMesh.rotation.z=bank;S.shipMesh.rotation.x=pitch;S.shipMesh.visible=S.cock<.5&&!(S.inv>0&&S.roll<=0&&Math.floor(S.t*18)%2);
 if(S.flaps&&S.flaps.length===2){S.flaps[0].rotation.x=clamp(pitch*1.4-bank*.45,-.55,.55);S.flaps[1].rotation.x=clamp(pitch*1.4+bank*.45,-.55,.55);}
 if(S.muzzles)for(const mz of S.muzzles){const op=S.muzzleT>0&&S.shipMesh.visible?clamp(S.muzzleT/.05,0,1):0;mz.material.opacity=op;mz.scale.set(1+op*.5,.7,2.4+op);}
 const fMul=S.odT>0?1.75:S.boostT>0?1.65:1.08;
 if(S.flames)for(let i=0;i<S.flames.length;i++){const fl=S.flames[i],p=.9+.2*Math.sin(S.t*38+i*1.7);fl.scale.set(1,1,fMul*p);fl.material.color.set(S.odT>0||S.boostT>0?'#57d9ff':'#ffae42');if(S.flamesIn&&S.flamesIn[i])S.flamesIn[i].scale.set(1,1,fMul*p);}
 if(S.aura){const a=S.odT>0?.65:S.boostT>0?.62:S.roll>0?.82:(S.inv>0&&S.inv<1.6?.4:0);S.aura.visible=a>.02&&S.shipMesh.visible;S.aura.material.uniforms.uT.value=S.t;S.aura.material.uniforms.uA.value=a;S.aura.material.uniforms.uCol.value.set(S.odT>0||S.boostT>0?'#3ff6ff':S.roll>0?'#8dffff':'#ff7ad0');}
 /* cámara: mezcla de modos + alabeo sutil de persecución */
 const [m0,m1,mk]=modeAt(S.s);const cpos=m=>{const b=toWorld(S.s,0,0),f=fr(S.s),fx=Math.sin(f.h),fz=Math.cos(f.h);
  if(m==='cock'){const fq=fr(ss),cx=Math.sin(fq.h),cz=Math.cos(fq.h);return{p:[sx+cx*1.6,sy+.85,sz+cz*1.6],l:[sx+cx*40,sy+.3,sz+cz*40],u:[0,1,0]};}
  if(m==='top'||m==='end')return{p:[b[0]-fx*10+(sx-b[0])*.35,ALT0+78,b[2]-fz*10+(sz-b[2])*.35],l:[b[0]+fx*14+(sx-b[0])*.35,0,b[2]+fz*14+(sz-b[2])*.35],u:[fx,0,fz]};
  return{p:[sx-fx*20-(sx-b[0])*.45,sy+6.5,sz-fz*20-(sz-b[2])*.45],l:[sx+fx*24-(sx-b[0])*.2,sy+1.2,sz+fz*24-(sz-b[2])*.2],u:[0,1,0]};};
 const A=cpos(m0),B=cpos(m1),L3=(a,b)=>[lerp(a[0],b[0],mk),lerp(a[1],b[1],mk),lerp(a[2],b[2],mk)];
 const p=L3(A.p,B.p),l=L3(A.l,B.l),u=L3(A.u,B.u);const tr=S.trauma*S.trauma*1.25;
 F.cam.position.set(p[0]+Math.sin(S.t*47)*tr,p[1]+Math.sin(S.t*53)*tr,p[2]);F.cam.up.set(u[0],u[1],u[2]).normalize();F.cam.lookAt(l[0],l[1],l[2]);
 if(S.cock>0)F.cam.rotateZ(S.cock*clamp(-S.vox*.012,-.35,.35)+(S.roll>0?S.cock*(1-S.roll/.45)*Math.PI*2*S.rollDir:0));
 else if(S.top<.5)F.cam.rotateZ(clamp(-S.vox*.004,-.12,.12));
 W.sky.position.copy(F.cam.position);
 /* enemigos: hit-flash blanco real, banco en giro y escudo hexagonal */
 for(const d of S.D){if(!d.mesh)continue;const w=toWorld(d.s,d.ox,ALT0+d.oy);d.mesh.position.set(w[0],w[1]+Math.sin(d.ph*3)*.32,w[2]);
  d.mesh.rotation.set(0,w[3]+Math.PI+(d.kind==='fast'?0:Math.sin(d.ph)*.25),d.bank||0);
  d.mesh.material=d.hit>0?S.flashM:S.plainM;d.mesh.scale.setScalar(d.hit>0?1.15:1);
  if(d.shMesh){d.shMesh.visible=!!d.shield;if(d.shield){d.shMesh.material.uniforms.uT.value=S.t;d.shMesh.material.uniforms.uHit.value=d.shHit||0;}}}
 /* rival Valkyrie */
 if(S.rival){const rv=S.rival;if(!rv.mesh){rv.mesh=new T.Mesh(S.rivalGeo,S.plainM);F.sc.add(rv.mesh);}const rw=toWorld(rv.s,rv.ox,ALT0+rv.oy);rv.mesh.position.set(rw[0],rw[1],rw[2]);rv.mesh.rotation.set(0,rw[3]+(rv.t<2.4?Math.PI:0),rv.bank);}
 /* torretas reactivas */
 for(const q of W.turrets){if(q.dead)continue;const w=toWorld(q.s,q.ox,5);q.mesh.position.set(w[0],w[1],w[2]);q.mesh.rotation.y=w[3];
  q.head.rotation.y=q.yaw;const rc=-(q.recoil||0)*1.3;q.head.position.set(Math.sin(q.yaw)*rc,1.15,Math.cos(q.yaw)*rc);}
 /* láseres de plasma, misiles dedicados, balas enemigas y escombros */
 let n=0;for(const b of S.bolts){if(n>=180)break;const w=toWorld(b.s,b.ox,b.y);tmpM.makeRotationY(w[3]);tmpM.setPosition(w[0],w[1],w[2]);S.boltMesh.setMatrixAt(n++,tmpM);}
 S.boltMesh.count=n;S.boltMesh.instanceMatrix.needsUpdate=true;
 n=0;for(const m of S.mis){if(n>=36)break;const w=toWorld(m.s,m.ox,ALT0+m.oy),fx=Math.sin(w[3]),fz=Math.cos(w[3]),rx=-fz,rz=fx;
  tmpP.set(w[0],w[1],w[2]);tmpV.set(fx*m.vs+rx*m.vox,m.voy,fz*m.vs+rz*m.vox);if(tmpV.lengthSq()>.1)tmpV.normalize();else tmpV.set(fx,0,fz);
  tmpQ.setFromUnitVectors(tmpS.set(0,0,1),tmpV);tmpM.compose(tmpP,tmpQ,tmpS.set(1.25,1.25,1.25));S.misMesh.setMatrixAt(n++,tmpM);}
 S.misMesh.count=n;S.misMesh.instanceMatrix.needsUpdate=true;
 n=0;for(const b of S.kb){if(n>=160)break;const w=toWorld(b.s,b.ox,S.top>.5?ALT0+S.oy:ALT0+b.oy);const sc2=(b.rival?1.25:1)+Math.sin(S.t*30+b.t*10)*.22;tmpP.set(w[0],w[1],w[2]);tmpE.set(S.t*6+b.t*5,S.t*8+b.ox,0);tmpQ.setFromEuler(tmpE);tmpS.set(sc2,sc2,sc2);tmpM.compose(tmpP,tmpQ,tmpS);S.kbMesh.setMatrixAt(n++,tmpM);}
 S.kbMesh.count=n;S.kbMesh.instanceMatrix.needsUpdate=true;
 n=0;for(const q of S.parts){if(n>=360)break;const w=toWorld(q.s,q.ox,ALT0+q.oy);const k=(1-q.t/q.d)*q.z;tmpP.set(w[0],w[1],w[2]);tmpE.set(q.t*9+q.ox,q.t*7+q.s,0);tmpQ.setFromEuler(tmpE);tmpS.set(k,k,k);tmpM.compose(tmpP,tmpQ,tmpS);S.fxMesh.setMatrixAt(n,tmpM);S.fxMesh.setColorAt(n++,q.c);}
 S.fxMesh.count=n;S.fxMesh.instanceMatrix.needsUpdate=true;if(S.fxMesh.instanceColor)S.fxMesh.instanceColor.needsUpdate=true;
 if(W._swPool){for(let i=0;i<W._swPool.length;i++){const m=W._swPool[i],sw=S.sw&&S.sw[i];if(!sw){m.visible=false;continue;}
  const k=sw.t/sw.d,w=toWorld(sw.s,sw.ox,ALT0+sw.oy);m.visible=true;m.position.set(w[0],w[1],w[2]);m.quaternion.copy(F.cam.quaternion);
  m.scale.setScalar(.6+k*sw.sz);m.material.color.set(sw.col);m.material.opacity=(1-k)*(1-k)*.85;}}
 W.beac.visible=Math.sin(S.t*6)>-.2;
 /* anillos potenciadores cian */
 for(const b of S.boosters){if(!b.mesh){const g=new T.Group();g.add(new T.Mesh(new T.TorusGeometry(3.4,.32,6,20),new T.MeshBasicMaterial({color:'#3ff6ff'})));
   g.add(new T.Mesh(new T.TorusGeometry(2.5,.15,6,16),new T.MeshBasicMaterial({color:'#fff6c8',transparent:true,opacity:.75,blending:T.AdditiveBlending,depthWrite:false})));
   g.userData.boost=1;b.mesh=g;F.sc.add(g);}
  b.mesh.visible=!b.used&&Math.abs(b.s-ss)<240;if(b.mesh.visible){const bw=toWorld(b.s,b.ox,ALT0+(S.top>.5?0:b.oy));b.mesh.position.set(bw[0],bw[1],bw[2]);b.mesh.rotation.set(0,bw[3],S.t*3);}}
 /* trenes + franja roja pulsante de aviso en la vía */
 for(const tr of S.trains){if(!tr.mesh){const g=new T.Group();const mb=c=>new T.MeshBasicMaterial({color:c});
   const b=new T.Mesh(new T.BoxGeometry(11,11.2,tr.len),mb('#8a90a8'));b.position.y=7.2;g.add(b);
   const roof=new T.Mesh(new T.BoxGeometry(9.6,1.2,tr.len-2),mb('#626882'));roof.position.y=13.2;g.add(roof);
   const bog=new T.Mesh(new T.BoxGeometry(9.2,1.8,tr.len-2),mb('#2b2938'));bog.position.y=1.1;g.add(bog);
   for(let bz=-tr.len/2+5;bz<=tr.len/2-5;bz+=10){const wl=new T.Mesh(new T.BoxGeometry(10.2,1.2,3.4),mb('#191722'));wl.position.set(0,1,bz);g.add(wl);}
   const st=new T.Mesh(new T.BoxGeometry(11.2,1.2,tr.len+.4),mb('#d23040'));st.position.y=4.4;g.add(st);
   const wi=new T.Mesh(new T.BoxGeometry(11.3,2.2,tr.len-5),mb('#ffe6a0'));wi.position.y=9;g.add(wi);
   const cab=new T.Mesh(new T.BoxGeometry(10.4,8.6,5),mb('#4c526e'));cab.position.set(0,6.2,-tr.len/2-2.2);cab.rotation.x=.22;g.add(cab);
   const fr2=new T.Mesh(new T.BoxGeometry(9.2,3.4,.5),mb('#3ff6ff'));fr2.position.set(0,8.2,-tr.len/2-4.6);fr2.rotation.x=.22;g.add(fr2);
   const hl=new T.Mesh(new T.BoxGeometry(9,1,.6),mb('#fff6cf'));hl.position.set(0,3.8,-tr.len/2-4.5);g.add(hl);
   const pant=new T.Mesh(new T.BoxGeometry(5,.5,3.2),mb('#2b2938'));pant.position.set(0,14.3,-tr.len/4);g.add(pant);
   const pBar=new T.Mesh(new T.BoxGeometry(6,.35,.35),mb('#ff5aa8'));pBar.position.set(0,15.2,-tr.len/4);g.add(pBar);
   const pStr=new T.Mesh(new T.BoxGeometry(.35,1.2,2.4),mb('#c8c4dc'));pStr.position.set(-2,14.7,-tr.len/4);g.add(pStr);
   const pStr2=pStr.clone();pStr2.position.x=2;g.add(pStr2);
   const lane=new T.Mesh(new T.PlaneGeometry(11.5,140),new T.MeshBasicMaterial({color:'#ff2848',transparent:true,opacity:.35,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));
   lane.rotation.x=-Math.PI/2;lane.position.set(0,.28,-tr.len/2-70);g.add(lane);g.userData.lane=lane;
   g.userData.train=1;tr.mesh=g;F.sc.add(g);}
  if(tr.mesh.userData.lane)tr.mesh.userData.lane.material.opacity=.2+.28*Math.max(0,Math.sin(S.t*20));
  const w=toWorld(tr.s,tr.side*7,0);tr.mesh.position.set(w[0],0,w[2]);tr.mesh.rotation.set(0,w[3],0);}
 for(const r of S.rings){if(!r.mesh){if(!W._ringGeoOuter){W._ringGeoOuter=new T.RingGeometry(4.4,26,40);W._ringMatOuter=new T.MeshBasicMaterial({color:'#ff3fb0',transparent:true,opacity:.24,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false});W._ringGeoInner=new T.RingGeometry(4,4.4,40);W._ringMatInner=new T.MeshBasicMaterial({color:'#8dffff',side:T.DoubleSide});}
  const g=new T.Group();g.add(new T.Mesh(W._ringGeoOuter,W._ringMatOuter));g.add(new T.Mesh(W._ringGeoInner,W._ringMatInner));r.mesh=g;F.sc.add(g);}
  const w=toWorld(r.s,r.cx,ALT0+r.cy);r.mesh.position.set(w[0],w[1],w[2]);r.mesh.rotation.set(0,w[3],S.t*2);}
 /* líneas de velocidad anime */
 const spdOp=(S.odT>0?.52:0)+(S.boostT>0?.65:0)+(S.slow>0?.48:0)+(inTun(S.s)?.28:0);drawSpeedLines(spdOp);
 /* cabina reactiva */
 if(F.cockC){const o=String(Math.round(S.cock*100)/100);if(F.cockC.style.opacity!==o)F.cockC.style.opacity=o;if(S.cock>.05){F.cockT=(F.cockT||0)-dt;if(F.cockT<=0){F.cockT=.08;drawCock();}}}
 /* jefe independiente */
 if(S.boss&&!S.boss.gone&&S.bossMesh){const B=S.boss,w=toWorld(B.s,B.ox,ALT0+B.oy);S.bossMesh.position.set(w[0],w[1],w[2]);S.bossMesh.rotation.set(0,w[3],Math.sin(B.t*.8)*.06);
  for(const tb of B.turbines)tb.tg.rotation.z+=dt*tb.dir*(B.phase===2?4.6:1.8);
  for(const p of B.parts){if(p.gone)continue;
   if(p.kind==='dish'){if(p.mesh)p.mesh.scale.setScalar(p.hit>0?1.12:1);const open=p.charge>0?.65:.12;
    if(p.petals)for(const pt of p.petals)pt.pm.position.set(Math.cos(pt.a)*(2.6+open),Math.sin(pt.a)*(2.6+open),-.4-open*.4);
    if(p.beam){p.beam.material.opacity=(p.charge>0?.75:.32)+.22*Math.sin(S.t*14+p.lx);p.beam.scale.x=p.beam.scale.z=1+.25*Math.sin(S.t*20+p.lx);}
    if(p.tel)p.tel.material.opacity=p.charge>0?.55+.35*Math.sin(S.t*40):0;}
   else{p.mesh.rotation.y=S.t*2;p.mesh.rotation.x=S.t*1.2;p.mesh.scale.setScalar(p.hit>0?1.2:1);
    if(p.sh&&p.shield){p.sh.material.uniforms.uT.value=S.t;p.sh.material.uniforms.uHit.value=p.shHit||0;}}}}
 else if(!S.boss){const gs=S.s+70+Math.sin(S.t*.7)*8,gw=toWorld(gs,Math.sin(S.t*.5)*6,ALT0+(inTun(gs)?3:10)+Math.sin(S.t*1.3)*1.5);S.guide.position.set(gw[0],gw[1],gw[2]);S.guide.rotation.set(0,gw[3],Math.sin(S.t*.9)*.15);S.guide.visible=S.top<.5||S.s>0;}
 gfxRender(dt,ss,sx,sy,sz,h);
 postRender();}
function hud(dt){F.hudT-=dt;const H=F.hud;
 if(F.hudT<=0){F.hudT=.08;H.hull.style.width=Math.max(0,S.hull)+'%';H.hull.style.background=S.hull>30?'#8dffb0':'#ff5a5a';H.od.style.width=(S.odT>0?S.odT/6*100:S.od)+'%';H.odl.textContent=S.odT>0?'OVERDRIVE':'SOBRECARGA';
  H.lck.textContent=S.misCd>0?'MISIL · RECARGANDO':'MISIL · '+(S.locks.length?'FIJADOS '+S.locks.length+'/6':'LISTO (X)');H.lck.style.color=S.locks.length?'#ff8aa8':S.misCd>0?'#8c7f9c':'#9ff6ff';
  const mult=Math.min(8,1+Math.floor(S.combo/3));if(S.combo>1){H.combo.hidden=false;H.ctxt.textContent='COMBO ×'+mult+' · '+S.combo;H.cbar.style.width=clamp(S.comboT/4.4*100,0,100)+'%';}else if(!H.combo.hidden)H.combo.hidden=true;
  const pr=S.boss&&S.boss.gone?1:Math.min(.96,S.s/BOSS0*.96);H.prog.style.width=(pr*100)+'%';H.ptxt.textContent=(S.boss?'TRANSMISOR':S.s>TUN0-10&&S.s<TUN1+40?'TÚNEL DEL METRO':S.top>.5?'ZONA INDUSTRIAL':'AVENIDA')+' · '+Math.round(pr*100)+' %';
  const B=S.boss;if(B&&!B.gone){H.boss.hidden=false;let hp=0,mx=0;for(const p of B.parts){hp+=p.gone?0:Math.max(0,p.hp);mx+=p.max;}H.bhp.style.width=(hp/mx*100)+'%';H.bname.textContent=B.phase===2?'TRANSMISOR DEL CORO · ALERTA ROJA':'TRANSMISOR DEL CORO · ANTENAS '+B.parts.filter(p=>p.kind==='dish'&&!p.gone).length;}else if(!H.boss.hidden)H.boss.hidden=true;}
 if(S.talkT>0&&S.talk){if(H.radio.hidden||H.radio.dataset.t!==S.talk.text){H.radio.dataset.t=S.talk.text;H.radio.hidden=false;const P={mara:'assets/v91_assets/mara.webp',nilo:'assets/v91_assets/nilo.webp',sora:'assets/v91_assets/sora.webp'};
  H.radio.querySelector('img').src=P[S.talk.who]||'';H.radio.querySelector('b').textContent={mara:'Mara Venn',nilo:'Nilo',sora:'Sora'}[S.talk.who]||'';H.radio.querySelector('span').textContent=S.talk.text;}}else if(!H.radio.hidden)H.radio.hidden=true;
 if(S.bannerT>0){if(H.ban.hidden||H.ban.dataset.t!==S.banner+S.bannerSub){H.ban.dataset.t=S.banner+S.bannerSub;H.ban.hidden=false;H.ban.textContent=S.banner;if(S.bannerSub){const s=document.createElement('small');s.textContent=S.bannerSub.toUpperCase();H.ban.appendChild(s);}}H.ban.style.opacity=Math.min(1,S.bannerT*2.5);}else if(!H.ban.hidden)H.ban.hidden=true;}
/* ---------- fin ---------- */
function end(win,ab){clearTimeout(F.ldT);if(!F.on)return;F.on=false;F.misHeld=false;F.misPid=null;F.hs=0;cancelAnimationFrame(F.raf);music(null);F.root.hidden=true;
 const st={aborted:!!ab,win:!ab&&!!win&&S&&!S.fail,time:Math.round(S?S.t:0),kills:S?S.kills:0,dodges:S?S.dodges:0,hits:S?S.hits:0,score:S?S.score:0,hull:S?Math.max(0,Math.round(S.hull)):0,maxCombo:S?S.maxCombo:0,grazes:S?S.grazes:0};
 if(W){for(const k of ['_ringGeoOuter','_ringGeoInner','_ringMatOuter','_ringMatInner'])if(W[k]){try{W[k].dispose();}catch(e){}W[k]=null;}W._swPool=null;W._lockPool=null;W._starPool=null;}
 if(S&&S.shieldGeoDome){try{S.shieldGeoDome.dispose();}catch(e){}S.shieldGeoDome=null;}
 try{if(F.sc){F.sc.traverse(o=>{if(o.geometry)o.geometry.dispose();});}}catch(e){}
 const cb=F.cb;F.cb=null;try{cb&&cb(st);}catch(e){console.warn('V157',e);}}
window.V157={launch,state:()=>S,get on(){return F.on;},set bot(v){F.bot=!!v;},pause(){if(F.on)F.paused=true;},end,jump(s){if(S)S.s=s;}};
})();
