// ================= SHOT: Before the signal — two-sided STOP/GO chaos, Cleveland 1923, 7.6 s (deterministic: window.__t = seconds) =================
const SHOT_LEN=7.6,sm1=x=>x<=0?0:x>=1?1:x*x*(3-2*x),ramp=(t,a,b)=>sm1((t-a)/(b-a)),V3=(x,y,z)=>new T.Vector3(x,y,z);
scene.add(camera);camera.near=.3;camera.updateProjectionMatrix();
// ---- ONE sun for every character & prop: same direction as the building shadows (SUN) ----
const SUNU={value:SUN.clone().normalize()};
function sunify(root){root.traverse(m=>{
 if(!m.isMesh||!m.material||m.material===shadowM||m.userData.sh)return;
 const g=m.geometry.type,round=g==='CircleGeometry'||(g==='PlaneGeometry'&&Math.abs(m.scale.x-m.scale.y)<.01*m.scale.x),mt=m.material.clone(),tx=!!mt.map,body=tx&&!round,sc=g==='CircleGeometry'?'.5':'1.';
 const key='sun'+(round?'R':'C')+(body?'B':'')+(tx?'T':'')+sc;mt.customProgramCacheKey=()=>key;
 mt.onBeforeCompile=sh=>{sh.uniforms.uSun=SUNU;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 uSun;varying vec3 vSL;varying vec2 vLP;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\n vec3 ax_=normalize((modelMatrix*vec4(1.,0.,0.,0.)).xyz),ay_=normalize((modelMatrix*vec4(0.,1.,0.,0.)).xyz),az_=normalize((modelMatrix*vec4(0.,0.,1.,0.)).xyz);vSL=vec3(dot(uSun,ax_),dot(uSun,ay_),dot(uSun,az_));vLP=position.xy;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSL;varying vec2 vLP;')
   .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',`{
  vec2 p=vLP*${sc}*2.;float fr=gl_FrontFacing?1.:-1.;vec3 n;
  ${round?'float r2=min(dot(p,p),.94);n=vec3(p,fr*sqrt(1.-r2));':'float px=clamp(p.x,-.97,.97);n=vec3(px,0.,fr*sqrt(1.-px*px));'}
  vec3 L=normalize(vec3(vSL.x*1.3,vSL.y,vSL.z));float d=dot(n,L);float lit=smoothstep(-.12,.5,d);
  vec3 tint=mix(vec3(.72,.77,.99),vec3(1.07,1.0,.88),lit);
  ${body?'tint*=mix(.88,1.,smoothstep(-1.,.5,p.y));':''}
  outgoingLight*=tint;
  ${tx?`float sg=vSL.x>=0.?1.:-1.,rs=.5+.5*smoothstep(0.,.4,abs(vSL.x));vec2 ts=vec2(1./256.,0.);
  float a5=texture2D(map,vUv+ts*5.*sg).a,a10=texture2D(map,vUv+ts*10.*sg).a;
  outgoingLight+=vec3(1.,.74,.42)*(1.-a10)*a5*diffuseColor.a*(.55*rs);`:''}
  gl_FragColor = vec4( outgoingLight, diffuseColor.a );}`)};
 m.material=mt})}
// ---- arms ----
const ARM={hang:[.09,.13,1,1],up:[1.95,3.05,1,1],wave:[1.45,2.55,1,1],signUp:[2.05,3.15,1.15,1.25],signFlip:[2.15,3.30,1.15,1.25]};
function mkArms(a){
 const o=a.o,{k,X,Y}=common(o),U=Math.max(.3,(o.hem-246)*k)/2,W=(o.kind==='kid'?22:24)*k;
 a.arm=[-1,1].map(s=>({S:[X(128+s*(o.wt/2-8)),Y(248)],rb:limbMesh(a.r.root,'sleeve',o.coat,.05),mt:mittenMesh(a.r.root,o.glove||o.skin,.58*k,.095),U,s,W}));
 a.r.arms.forEach(x=>x.visible=false)}
const mixA=(p,q,u)=>[0,1,2,3].map(i=>{const a=p[i]===undefined?1:p[i],b=q[i]===undefined?1:q[i];return a+(b-a)*u});
function armPose(a,t){const K=a.keys;let i=0;while(i<K.length-1&&t>=K[i+1].t)i++;const A=K[i],B=K[Math.min(i+1,K.length-1)],u=B.t>A.t?sm1((t-A.t)/(B.t-A.t)):0;
 a.arm.forEach(m=>{const side=m.s>0?'r':'l',p=mixA(A[side]||A.r,B[side]||B.r,u),L1=m.U*p[2],L2=m.U*p[3],th1=m.s*p[0],th2=m.s*p[1],
  E=[m.S[0]+L1*Math.sin(th1),m.S[1]-L1*Math.cos(th1)],H=[E[0]+L2*Math.sin(th2),E[1]-L2*Math.cos(th2)];
  m.rb.userData.set(m.S,E,H,m.W*1.02,m.W*.86,m.W*.72,m.W*.3);m.mt.userData.set(H,th2,m.s>0?1:-1)})}
// ---- cast & camera: lowered slightly, closer on corner sidewalk, looking straight up the crossing ----
const P_=window.__P||{},B0=P_.B0||16,F0=P_.F0||66,PIT=(P_.PIT===undefined?-3:P_.PIT)*Math.PI/180,CAM0=V3(P_.cx||-8.2,P_.cy||1.05,P_.cz||-20.0),dirB=b=>V3(Math.sin(b*Math.PI/180),0,-Math.cos(b*Math.PI/180)),rtB=V3(Math.cos(B0*Math.PI/180),0,Math.sin(B0*Math.PI/180));
const AXIS=V3(Math.sin(B0*Math.PI/180)*Math.cos(PIT),-Math.sin(PIT),-Math.cos(B0*Math.PI/180)*Math.cos(PIT));
const tanH0=Math.tan(F0/2*Math.PI/180)*.5625,atF=(xf,d)=>CAM0.clone().addScaledVector(dirB(B0),d).addScaledVector(rtB,(xf-.5)*2*tanH0*d);
const SHIFT0=P_.sh===undefined?.16:P_.sh,POLP=atF(.33,4.6);
const acts=[];
const CST=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(12,8,30,.62)');gr.addColorStop(.5,'rgba(12,8,30,.30)');gr.addColorStop(1,'rgba(12,8,30,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
function actor(o,x,z,o2,t0,keys,opt){opt=opt||{};
 o.prop='none';const r=buildPerson(o),g=new T.Group(),sh=new T.Mesh(shadowGeo,shadowM);sh.rotation.x=-Math.PI/2;sh.scale.set(2.3,.3,1);
 const cs=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:CST,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));cs.userData.sh=true;cs.rotation.x=-Math.PI/2;{const kk=common(o).k;cs.scale.set(100*kk,42*kk,1)}cs.position.y=.03;
 g.add(sh,cs,r.root);scene.add(g);const y0=opt.y0!==undefined?opt.y0:gY(x,z);g.position.set(x,y0,z);
 const a=Object.assign({g,r,o,x0:x,z0:z,y0,t0,hopH:0,dx:0,dz:0,sh,cs,keys},opt);
 if(o2){const {k,Y}=common(o),L=Array.isArray(o2)?o2:[{t:t0+.03,o:o2}];a.h1=r.root.children[1];a.fc=[{t:-9,m:a.h1}].concat(L.map(f=>{const m=part(r.root,drawHead(Object.assign({},o,f.o),false),256*k,256*k,0,Y(128),.031);m.visible=false;return{t:f.t,m}}))}
 mkArms(a);sunify(r.root);acts.push(a);return a}
const actUpd=(a,t)=>{
 const q=(t-a.t0)/.36,hop=q>0&&q<1?Math.sin(Math.PI*q)*a.hopH:0,bk=ramp(t,a.t0,a.t0+.45);
 if(a.fc){let j=0;while(j<a.fc.length-1&&t>=a.fc[j+1].t)j++;a.fc.forEach((f,i)=>f.m.visible=i===j)}
 a.g.position.set(a.x0+a.dx*bk,a.y0+hop,a.z0+a.dz*bk);a.cs.position.y=.03-hop;armPose(a,t);
 if(a.life){a.r.root.scale.y=1+.0075*Math.sin(6.2832*.32*t);a.r.root.rotation.z=.007*Math.sin(6.2832*.21*t+.8);a.r.root.position.x=.006*Math.sin(6.2832*.21*t+.8)}};
const mkO=(kind,ov)=>Object.assign(spec(kind),ov);
const shock=t0=>[{t:0,r:ARM.hang,l:ARM.hang},{t:t0-.02,r:ARM.hang,l:ARM.hang},{t:t0+.22,r:ARM.up,l:ARM.up}];
// move the corner street-name pole out of the view
scene.children.forEach(m=>{if(m.isMesh&&Math.abs(m.position.x+7.35)<.15&&Math.abs(m.position.z+20.4)<.15){m.position.x=-10.5;m.position.z=-21.0}});
// ---- small round platform in the crossing ----
const PLAT_H=.16,PLAT_Y=gY(POLP.x,POLP.z);
{const pg=new T.Group();pg.position.set(POLP.x,PLAT_Y,POLP.z);scene.add(pg);
 const sh=new T.Mesh(shadowGeo,shadowM);sh.rotation.x=-Math.PI/2;sh.scale.set(1.25,.85,1);sh.position.y=.02;pg.add(sh);
 const topC=cv(128,128),tg=topC.getContext('2d');tg.beginPath();tg.arc(64,64,60,0,7);tg.fillStyle='#8c7e6a';tg.fill();tg.lineWidth=6;tg.strokeStyle=INK;tg.stroke();
 for(let i=0;i<8;i++){const a=i*.785;tg.beginPath();tg.moveTo(64+18*Math.cos(a),64+18*Math.sin(a));tg.lineTo(64+54*Math.cos(a),64+54*Math.sin(a));tg.lineWidth=2;tg.strokeStyle='rgba(28,21,17,.25)';tg.stroke()}
 const cyl=new T.Mesh(new T.CylinderGeometry(.56,.60,PLAT_H,24),[new T.MeshLambertMaterial({color:0x4a4640}),new T.MeshBasicMaterial({map:tex(topC)}),new T.MeshLambertMaterial({color:0x2b2620})]);
 cyl.position.y=PLAT_H/2;cyl.castShadow=cyl.receiveShadow=true;pg.add(cyl);
 const rim=new T.Mesh(new T.CylinderGeometry(.58,.58,.025,24,1,true),new T.MeshBasicMaterial({color:0x1c1511,side:T.DoubleSide}));rim.position.y=PLAT_H-.01;pg.add(rim)}
// ---- traffic policeman: blue uniform, tall police helmet, white gloves, big 0.64 m round STOP/GO paddle held high ----
const POL_SPEC=Object.assign(spec('man'),{skin:'#f5dfc4',glove:'#f4f2ec',coat:'#22385e',tie:'#162238',shirt:'#dfe8f2',hc:'#1c2e4f',hairc:'#2a1a12',h:1.80,type:'coat',hat:'none',hair:'short',prop:'none',expr:'calm',glasses:false,stache:true,turn:0});
const pol=actor(POL_SPEC,POLP.x,POLP.z,
 [{t:2.35,o:{expr:'worried',turn:1}},{t:3.85,o:{expr:'shock',turn:1.5}}],3.85,
 [{t:0,r:ARM.signUp,l:ARM.hang},{t:.4,r:ARM.signUp,l:ARM.wave},{t:1.4,r:ARM.signUp,l:ARM.wave},{t:1.95,r:ARM.signUp,l:ARM.hang},
  {t:2.0,r:ARM.signFlip,l:ARM.hang},{t:3.45,r:ARM.signUp,l:ARM.hang},{t:3.8,r:ARM.signUp,l:ARM.hang},{t:4.15,r:ARM.signUp,l:ARM.up}],
 {y0:PLAT_Y+PLAT_H,life:true});
{const {k,Y}=common(POL_SPEC);
 const hc=cv(256,256),g=hc.getContext('2d');g.lineCap=g.lineJoin='round';
 const hg=g.createLinearGradient(76,20,180,90);hg.addColorStop(0,'#2c4878');hg.addColorStop(.6,'#1f3458');hg.addColorStop(1,'#14223a');
 g.beginPath();g.moveTo(64,98);g.quadraticCurveTo(68,14,128,12);g.quadraticCurveTo(188,14,192,98);g.closePath();g.fillStyle=hg;g.fill();g.lineWidth=5;g.strokeStyle=INK;g.stroke();
 g.beginPath();g.ellipse(128,98,86,13,0,0,7);g.fillStyle='#192a48';g.fill();g.lineWidth=4.5;g.strokeStyle=INK;g.stroke();
 g.beginPath();g.ellipse(128,60,15,20,0,0,7);g.fillStyle='#e6c35a';g.fill();g.lineWidth=3;g.strokeStyle=INK;g.stroke();
 g.beginPath();g.arc(128,13,8,0,7);g.fillStyle='#e6c35a';g.fill();g.lineWidth=3;g.strokeStyle=INK;g.stroke();
 const hm=part(pol.r.root,hc,256*k,256*k,0,Y(128),.036);sunify(hm);
 const bc=cv(64,64),bg=bc.getContext('2d');bg.beginPath();bg.arc(32,32,20,0,7);bg.fillStyle='#e6c35a';bg.fill();bg.lineWidth=5;bg.strokeStyle=INK;bg.stroke();
 const bm=part(pol.r.root,bc,50*k,50*k,common(POL_SPEC).X(150),Y(262),.025);sunify(bm)}
const signG=(()=>{const G=new T.Group();G.position.set(.49,1.60,.07);pol.r.root.add(G);
 const poleC=cv(32,192),pg=poleC.getContext('2d');rr(pg,10,4,12,184,4,'#7a5230',4);
 const pole=new T.Mesh(new T.PlaneGeometry(.08,1.12),new T.MeshBasicMaterial({map:tex(poleC),transparent:true,alphaTest:.05,side:T.DoubleSide}));
 pole.position.set(0,.42,0);G.add(pole);
 const mkFace=(txt,col)=>{const c=cv(224,224),g=c.getContext('2d');
  g.beginPath();g.arc(112,112,104,0,7);g.fillStyle=col;g.fill();g.lineWidth=9;g.strokeStyle=INK;g.stroke();
  g.beginPath();g.arc(112,112,90,0,7);g.lineWidth=4.5;g.strokeStyle='#f4ecd8';g.stroke();
  g.fillStyle='#f8f3e4';g.font=(txt==='GO'?'bold 84px':'bold 62px')+' Impact,"Arial Black",sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.lineWidth=7;g.strokeStyle=INK;g.strokeText(txt,112,116);g.fillText(txt,112,116);
  return new T.MeshBasicMaterial({map:tex(c),transparent:true,alphaTest:.05,side:T.FrontSide})};
 const fGO=new T.Mesh(new T.PlaneGeometry(.64,.64),mkFace('GO','#2f6e44'));fGO.position.set(0,.98,.01);
 const fST=new T.Mesh(new T.PlaneGeometry(.64,.64),mkFace('STOP','#b83228'));fST.position.set(0,.98,-.01);fST.rotation.y=Math.PI;
 G.add(fGO,fST);sunify(G);return G})();
// ---- vehicles: horse wagon (+z) trapped in middle to the right of policeman, big red car (-x) stops 0.5 m from wagon's side ----
const CARD=Object.assign(driverSpec(),{expr:'calm',coat:'#3a4a58',hat:'flat'}),WAGD=Object.assign(driverSpec(),{expr:'calm',coat:'#6b3a2e',hat:'bowler',stache:true});
const car=modelT({color:'#9c2824',driver:CARD}),wag=carriage({driver:WAGD}),carB=modelT({color:'#233b5a'});
[car,wag,carB].forEach(v=>{v.g.rotation.order='YXZ';scene.add(v.g)});
car.sdMax=.99;wag.sdMax=.78;[car,wag].forEach(v=>[v.driver,v.fdrv].forEach(d=>sunify(d.root)));
const hdTex=(o,e,side)=>tex(drawHead(Object.assign({},o,{expr:e}),side));
const DRV_F={
 car:{sd:car.driver.hg.children[0],fd:car.fdrv.root.children[1],tx:{sd:['calm','yell','shock'].map(e=>hdTex(CARD,e,true)),fd:['calm','yell','shock'].map(e=>hdTex(CARD,e,false))}},
 wag:{sd:wag.driver.hg.children[0],fd:wag.fdrv.root.children[1],tx:{sd:['calm','worried','shock','yelp'].map(e=>hdTex(WAGD,e,true)),fd:['calm','worried','shock','yelp'].map(e=>hdTex(WAGD,e,false))}}
};
// smooth raised arms for wag.fdrv (FD) during front-left push-in
const fdUp=(()=>{const f=wag.fdrv,o=WAGD,{k,X,Y}=common(o),U=Math.max(.3,(o.hem-246)*k)/2,W=24*k;
 f.arms.forEach(x=>x.visible=false);
 const arm=[-1,1].map(s=>({S:[X(128+s*(o.wt/2-8)),Y(248)],rb:limbMesh(f.root,'sleeve',o.coat,.05),mt:mittenMesh(f.root,o.skin,.58*k,.095),U,s,W}));
 arm.forEach(a=>{sunify(a.rb);sunify(a.mt)});
 return u=>{const p=mixA([.15,.2,1,1],[1.95,3.05,1,1],u);
  arm.forEach(m=>{const L1=m.U*p[2],L2=m.U*p[3],th1=m.s*p[0],th2=m.s*p[1],
   E=[m.S[0]+L1*Math.sin(th1),m.S[1]-L1*Math.cos(th1)],H=[E[0]+L2*Math.sin(th2),E[1]-L2*Math.cos(th2)];
   m.rb.userData.set(m.S,E,H,m.W*1.02,m.W*.86,m.W*.72,m.W*.3);m.mt.userData.set(H,th2,m.s>0?1:-1)})};
})();
const reinM=wag.g.children[0].children.slice(-2);
function sAt(kf,t){if(t<=kf[0][0])return kf[0][1];for(let i=1;i<kf.length;i++)if(t<=kf[i][0]){const[ta,sa]=kf[i-1],[tb,sb,m]=kf[i],u=(t-ta)/(tb-ta||1),e=m==='o'?1-(1-u)*(1-u):m==='i'?u*u:u;return sa+(sb-sa)*e}return kf[kf.length-1][1]}
// wagon moves +z at WAG_X = -5.8, trapped at z_origin = -31.5 (driver at (-5.92, -29.85), horse at (-5.8, -27.5))
const WAG_X=-5.8,WAG_Z0=-37.0,wagKF=[[0,0,'l'],[2.0,3.8,'l'],[2.6,4.4,'o'],[2.9,4.4,'l'],[3.4,5.0,'i'],[3.85,5.5,'o'],[7.6,5.5,'l']];
// red Model T comes from the right (-x at CAR_Z = -29.5), stops 0.5 m from the wagon's side (CAR_STOP = -4.5)
const CAR_Z=-29.5,CAR_STOP=-4.5,carKF=[[0,0,'l'],[2.2,4.4,'l'],[3.0,9.0,'l'],[3.85,12.5,'o'],[7.6,12.5,'l']],carTot=12.5;
const honk=(()=>{const c=cv(256,128),g=c.getContext('2d');g.lineJoin='round';
 g.beginPath();const pts=[[20,76],[58,42],[44,20],[98,34],[128,8],[156,34],[212,18],[198,46],[238,68],[196,88],[212,114],[152,98],[124,120],[96,96],[42,110],[58,84]];
 pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();
 g.fillStyle='#ffe27a';g.fill();g.lineWidth=6;g.strokeStyle=INK;g.stroke();
 g.fillStyle='#c43226';g.font='bold 48px Impact,"Arial Black",sans-serif';g.textAlign='center';g.textBaseline='middle';
 g.lineWidth=5;g.strokeStyle=INK;g.strokeText('HONK!',128,65);g.fillText('HONK!',128,65);
 const m=new T.Mesh(new T.PlaneGeometry(1.15,.58),new T.MeshBasicMaterial({map:tex(c),transparent:true,alphaTest:.05,side:T.DoubleSide}));
 m.position.set(-4.3,1.85,-29.5);scene.add(m);return m})();
// ---- far-sidewalk pedestrians (all safely inside frame on y = 0.28 sidewalk) ----
[[-8.0,-38.0,'woman'],[-8.6,-41.5,'man'],[7.6,-54.0,'man'],[8.4,-56.0,'woman']].forEach(([x,z,k],i)=>{
 const t0=3.7+.08*i;actor(mkO(k,{expr:'worried',turn:0}),x,z,{expr:'shock'},t0,shock(t0),{hopH:.22,dx:0,dz:.35,life:true})});
const walkers=[];
function walkerZ(kind,x,z,v,ph){const o=Object.assign(mkO(kind,{}),{prop:'none'}),w=buildSide(o),g=new T.Group(),sh=new T.Mesh(shadowGeo,shadowM);sh.rotation.x=-Math.PI/2;sh.scale.set(1.8,.3,1);g.add(sh,w.root);scene.add(g);sunify(w.root);
 const y0=gY(x,z);g.rotation.y=v>0?-Math.PI/2:Math.PI/2;const ps=g.rotation.y,dx=.45,dz=-.89,lx=dx*Math.cos(ps)-dz*Math.sin(ps),lz=dx*Math.sin(ps)+dz*Math.cos(ps);sh.rotation.z=Math.atan2(-lz,lx);sh.position.set(lx*1.15,.04,lz*1.15);
 walkers.push({g,w,x0:x,z0:z,y0,v,ph})}
const walkS=(t,v,tS)=>{const tau=Math.min(t,tS),b=tS-.25;return tau<b?v*tau:v*b+v*.125*(1-Math.pow((tS-tau)/.25,2))};
[[-8.2,-44.0,1.1,.1],[7.8,-58.0,1.0,.6]].forEach((w,i)=>walkerZ(i%2?'woman':'man',w[0],w[1],w[2],w[3]));
// ---- camera: straight push-in from front-left (no swing), driver + raised arms + horse head all clear ----
const CAMF=V3(-7.1,1.72,-23.6),LOOKF=V3(-5.75,1.92,-29.2),LOOK0=CAM0.clone().add(AXIS);
const lerp3=(a,b,u)=>V3(a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u,a.z+(b.z-a.z)*u);
// moving camera: slide right -> punch in on the flipping paddle -> swing out & up to reveal the trapped wagon -> push toward it
const DIRC=dirB(B0),LP=V3(POLP.x,1.55,POLP.z),WC=V3(-6.2,1.25,-29.3);
const CK=[[0,CAM0.clone().addScaledVector(rtB,-1.1),LP.clone().lerp(WC,.35),62],
 [1.9,CAM0.clone().addScaledVector(rtB,.5),LP.clone().lerp(WC,.3),60],
 [2.6,LP.clone().addScaledVector(DIRC,-3.1).addScaledVector(rtB,.35).add(V3(0,.45,0)),LP.clone().add(V3(.15,.85,0)),52],
 [3.5,LP.clone().addScaledVector(DIRC,-2.9).addScaledVector(rtB,.6).add(V3(0,.45,0)),LP.clone().add(V3(.2,.8,0)),52],
 [5.0,CAM0.clone().addScaledVector(rtB,3.6).addScaledVector(DIRC,1.0).add(V3(0,.9,0)),WC.clone().lerp(LP,.25),58],
 [7.6,CAM0.clone().addScaledVector(rtB,2.9).addScaledVector(DIRC,3.6).add(V3(0,.7,0)),WC,54]];
function camAt(t){let i=0;while(i<CK.length-2&&t>=CK[i+1][0])i++;const A=CK[i],B=CK[i+1],u=sm1(Math.min(1,Math.max(0,(t-A[0])/(B[0]-A[0]))));
 return{p:lerp3(A[1],B[1],u),l:lerp3(A[2],B[2],u),f:A[3]+(B[3]-A[3])*u}}
function shotAt(t){
 // policeman two-sided sign flip: 0-2 GO, 2-2.45 STOP, 2.45-2.95 STOP, 2.95-3.4 GO
 {const f1=ramp(t,2.0,2.45),f2=ramp(t,2.95,3.40);signG.rotation.y=Math.PI*(f1+f2)}
 // early crossing car (carB) on far lane clears smoothly on GO
 {const sB=4.2*t;carB.g.position.set(-3.0+sB,.04,-31.5);carB.g.rotation.y=0;carB.g.visible=t<2.2;carB.upd(sB,t,1,0)}
 // trapped horse wagon (+z)
 const ws=sAt(wagKF,t),wv=(sAt(wagKF,t+.05)-ws)/.05;
 const wLean=-.32*ramp(t,3.45,3.75)*(1-ramp(t,4.05,4.55));
 const rear=0;
 wag.g.position.set(-13.0+ws,.04,-29.3);wag.g.rotation.y=0;wag.upd(ws,t,Math.min(1,wv/.6),wLean,rear>0?rear:0);
 // big red Model T coming from the right (-x), honking & braking hard 0.5 m from wagon's side
 const cs=sAt(carKF,t),cv2=(sAt(carKF,t+.05)-cs)/.05;
 const cLean=.82*ramp(t,3.3,3.8)*(1-ramp(t,4.15,4.85)*.65);
 const honkPop=(ramp(t,3.35,3.5)*(1-ramp(t,3.7,3.85))+ramp(t,3.9,4.05)*(1-ramp(t,4.25,4.4)));
 car.g.position.set(-.3,.04+.035*honkPop,-44.4+cs);car.g.rotation.y=-Math.PI/2;car.upd(cs,t,Math.min(1,cv2/.6),cLean);
 honk.visible=honkPop>.05;
 if(honk.visible){honk.position.set(.4,2.3+.25*honkPop,-31.6);honk.scale.setScalar(.9+.25*honkPop);honk.rotation.y=Math.atan2(camera.position.x-.4,camera.position.z+31.6)}
 // wagon driver throws arms up cleanly & drops reins onto dash so nothing crosses his face
 {const uh=0,wh=wag.driver.hand;wh[0]=2.22+(1.80-2.22)*uh;wh[1]=1.67+(2.32-1.67)*uh;
  wag.upd(ws,t,Math.min(1,wv/.6),wLean,rear>0?rear:0);fdUp(uh);
  if(uh>.01){for(const rm of reinM){const a=rm.geometry.attributes.position.array;for(let i=0;i<=8;i++){const w=uh*(1-i/8);a[i*6]=a[i*6]*(1-w)+2.45*w;a[i*6+1]=a[i*6+1]*(1-w)+(1.48-.08*Math.sin(Math.PI*i/8))*w;a[i*6+3]=a[i*6+3]*(1-w)+2.45*w;a[i*6+4]=a[i*6+4]*(1-w)+(1.48-.08*Math.sin(Math.PI*i/8))*w}rm.geometry.attributes.position.needsUpdate=true}}}
 {const uhc=ramp(t,3.35,3.7)*(1-ramp(t,4.4,5.0)),ch=car.driver.hand;ch[0]=.5+(.22-.5)*uhc;ch[1]=1.2+(1.58-1.2)*uhc;car.upd(cs,t,Math.min(1,cv2/.6),cLean)}
 {const wi=t<2.2?0:t<3.55?1:(t<4.8&&Math.floor(t*6)%2)?3:2;
  DRV_F.wag.sd.material.map=DRV_F.wag.tx.sd[wi];DRV_F.wag.fd.material.map=DRV_F.wag.tx.fd[wi];
  const ci=t<3.2?0:t<4.4?1:2;
  DRV_F.car.sd.material.map=DRV_F.car.tx.sd[ci];DRV_F.car.fd.material.map=DRV_F.car.tx.fd[ci]}
 // people
 for(const a of acts)actUpd(a,t);
 for(const wk of walkers){const d=walkS(t,wk.v,3.7);wk.g.position.set(wk.x0,gY(wk.x0,wk.z0+d),wk.z0+d);wk.w.pose(Math.abs(d)/wk.w.stride+wk.ph)}
 // camera
 const c=camAt(t);camera.position.copy(c.p);camera.fov=c.f;camera.updateProjectionMatrix();camera.projectionMatrix.elements[9]=0;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.lookAt(c.l);camera.updateMatrixWorld();
 // billboards & shadows
 for(const a of acts){const g=a.g,gx=g.position.x,gz=g.position.z;g.rotation.y=Math.atan2(camera.position.x-gx,camera.position.z-gz);
  const ps=g.rotation.y,dx=.45,dz=-.89,lx=dx*Math.cos(ps)-dz*Math.sin(ps),lz=dx*Math.sin(ps)+dz*Math.cos(ps);a.sh.rotation.z=Math.atan2(-lz,lx);a.sh.position.set(lx*1.15,.04-(g.position.y-a.y0),lz*1.15)}
 [car,wag,carB].forEach(v=>v.view(camera));
 if(rear>.02)wag.horse.g.traverse(o=>{if(o.userData.k==='F')o.visible=false});
 if(window.__cam){camera.position.set(...window.__cam.p);camera.fov=window.__cam.f||50;camera.updateProjectionMatrix();camera.lookAt(...window.__cam.l);camera.updateMatrixWorld();[car,wag,carB].forEach(v=>v.view(camera));if(rear>.02)wag.horse.g.traverse(o=>{if(o.userData.k==='F')o.visible=false})}
 pm.uniforms.cNear.value=.3;pm.uniforms.focus.value=window.__cam?30:(t<6.0?9.0:9.0-3.5*ramp(t,6.0,7.6));pm.uniforms.range.value=60}
{const c=cv(128,128),g=c.getContext('2d');g.fillStyle='#7a5230';g.fillRect(0,0,128,128);g.fillStyle='#a8743c';for(let y=0;y<128;y+=32)g.fillRect(0,y+3,128,22);g.strokeStyle='#2a1a12';g.lineWidth=5;g.strokeRect(2,2,124,124);
 const m=new T.Mesh(new T.BoxGeometry(.24,.2,.2),new T.MeshBasicMaterial({map:tex(c)}));m.position.set(.29,-.41,-.7);m.rotation.set(.35,.5,.12);}
window.__K={drawHead,driverSpec,spec,buildPerson,buildSide,modelT,carriage,limbMesh,mittenMesh};
