// ================= SHOT: n3j, 10.1 s (deterministic: window.__t = seconds) =================
const SHOT_LEN=10.1,TS=1.1,sm1=x=>x<=0?0:x>=1?1:x*x*(3-2*x),ramp=(t,a,b)=>sm1((t-a)/(b-a)),V3=(x,y,z)=>new T.Vector3(x,y,z);
scene.add(camera);camera.near=.3;camera.updateProjectionMatrix();
// ---- ONE sun for every character: same direction as the building shadows (SUN). Lit side warm, shadow side cool violet (~22% darker), thin warm rim on the sun side ----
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
// ---- arms: shoulder -> elbow -> hand, coat sleeves + skin hands, posed by two angles (upper arm, forearm) ----
const ARM={hang:[.09,.13,1,1],hold:[.45,-2.35,1,1],throw:[2.7,3.0,1,1],up:[1.95,3.05,1,1],chin:[.2,-2.5,.8,1.34]};
// thinking pose from the real proportions: elbow down and slightly outward (upper arm foreshortened, the elbow is in front), forearm up in front of the body, hand just under the chin
function chinPose(o){const U=(o.hem-246)/2,sx=o.wt/2-8,a1=.2,s1=.8,L1=U*s1,ex=L1*Math.sin(a1),ey=-L1*Math.cos(a1),T=[(128+30)-(128+sx),248-236];   // T = where the mitten should sit (just under the chin), px from the shoulder
 const solve=(hx,hy)=>{const fx=hx-ex,fy=hy-ey;return{fx,fy,d:Math.hypot(fx,fy)}};let q=solve(T[0],T[1]);const h=[T[0]-22*q.fx/q.d,T[1]-22*q.fy/q.d];q=solve(h[0],h[1]);return[a1,Math.atan2(q.fx,-q.fy),s1,q.d/U]}
function mkArms(a){   // smooth painted sleeve ribbon (bends round the elbow, no joint discs) + mitten hand with a thumb
 const o=a.o,{k,X,Y}=common(o),U=Math.max(.3,(o.hem-246)*k)/2,W=(o.kind==='kid'?22:24)*k;
 a.arm=[-1,1].map(s=>({S:[X(128+s*(o.wt/2-8)),Y(248)],rb:limbMesh(a.r.root,'sleeve',o.coat,.05),mt:mittenMesh(a.r.root,o.skin,.58*k,.095),U,s,W}));
 a.r.arms.forEach(x=>x.visible=false)}
const mixA=(p,q,u)=>[0,1,2,3].map(i=>{const a=p[i]===undefined?1:p[i],b=q[i]===undefined?1:q[i];return a+(b-a)*u});
function armPose(a,t){const K=a.keys;let i=0;while(i<K.length-1&&t>=K[i+1].t)i++;const A=K[i],B=K[Math.min(i+1,K.length-1)],u=B.t>A.t?sm1((t-A.t)/(B.t-A.t)):0;
 a.arm.forEach(m=>{const side=m.s>0?'r':'l',p=mixA(A[side]||A.r,B[side]||B.r,u),L1=m.U*p[2],L2=m.U*p[3],th1=m.s*p[0],th2=m.s*p[1],
  E=[m.S[0]+L1*Math.sin(th1),m.S[1]-L1*Math.cos(th1)],H=[E[0]+L2*Math.sin(th2),E[1]-L2*Math.cos(th2)];
  m.rb.userData.set(m.S,E,H,m.W*1.02,m.W*.86,m.W*.72,m.W*.3);m.mt.userData.set(H,th2,m.s>0?1:-1)})}
const acts=[];
const CST=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(12,8,30,.62)');gr.addColorStop(.5,'rgba(12,8,30,.30)');gr.addColorStop(1,'rgba(12,8,30,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
function actor(o,x,z,t0,keys){
 o.prop='none';const r=buildPerson(o),g=new T.Group(),sh=new T.Mesh(shadowGeo,shadowM);sh.rotation.x=-Math.PI/2;sh.scale.set(2.3,.3,1);
 const cs=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:CST,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));cs.userData.sh=true;cs.rotation.x=-Math.PI/2;{const kk=common(o).k;cs.scale.set(100*kk,42*kk,1)}cs.position.y=.03;
 g.add(sh,cs,r.root);scene.add(g);const y0=gY(x,z);g.position.set(x,y0,z);
 const a={g,r,o,x0:x,z0:z,y0,t0,sh,cs,keys};mkArms(a);sunify(r.root);acts.push(a);return a}

// Garrett Morgan on the sidewalk (visible in part 2: 3.0-4.9 s)
ARM.door=[.55,.25,1,1];

// Part A: Garrett Morgan + his own dark green Model T parked at the curb
const HERO=Object.assign(spec('man'),{skin:'#6b4026',coat:'#3a4a68',tie:'#b8342a',shirt:'#f6efdc',hc:'#26242a',hairc:'#17110d',lip:'#7e342b',look:[4,0],h:1.78,type:'suit',hat:'bowler',hair:'short',prop:'none',expr:'glad',glasses:false,stache:true,turn:1});
const hero=actor(HERO,-3.55,-18.3,0,[{t:0,r:ARM.hang,l:ARM.hang},{t:2.2,r:ARM.hang,l:ARM.hang},{t:2.7,r:ARM.hang,l:ARM.door},{t:4.6,r:ARM.hang,l:ARM.door}]);
const carOwn=modelT({color:'#234732',driver:driverSpec()});carOwn.g.rotation.order='YXZ';scene.add(carOwn.g);
carOwn.g.position.set(-1.6,.04,-19.9);carOwn.g.rotation.y=0;
carOwn.driver.root.visible=carOwn.fdrv.root.visible=false;

// Part B: Wooden T-signal in the middle of the crossing on a small round island
const sigG=new T.Group();sigG.position.set(0,.04,-27);scene.add(sigG);
{// stone traffic island with curb
 const curb=new T.Mesh(new T.CylinderGeometry(1.15,1.22,.18,40),lam({color:0x8a8478}));curb.position.y=.09;curb.receiveShadow=curb.castShadow=true;sigG.add(curb);
 const top=new T.Mesh(new T.CylinderGeometry(1.0,1.0,.02,40),lam({color:0x9d968a}));top.position.y=.19;top.receiveShadow=true;sigG.add(top);
 const ring=new T.Mesh(new T.TorusGeometry(1.15,.025,6,48),new T.MeshBasicMaterial({color:0x2a2420}));ring.rotation.x=Math.PI/2;ring.position.y=.18;sigG.add(ring);
 // cast-iron base, painted pole with bands, ornate head box
 const iron=lam({color:0x23352c}),brass=lam({color:0xc9a24a}),paint=lam({color:0x2f4a3a});
 const b1=new T.Mesh(new T.CylinderGeometry(.34,.44,.32,24),iron);b1.position.y=.36;b1.castShadow=true;sigG.add(b1);
 const b2=new T.Mesh(new T.CylinderGeometry(.24,.32,.22,24),iron);b2.position.y=.63;sigG.add(b2);
 const b3=new T.Mesh(new T.TorusGeometry(.26,.035,8,24),brass);b3.rotation.x=Math.PI/2;b3.position.y=.74;sigG.add(b3);
 const pl=new T.Mesh(new T.CylinderGeometry(.085,.11,2.9,20),paint);pl.position.y=2.2;pl.castShadow=true;sigG.add(pl);
 [1.2,2.4,3.45].forEach(y=>{const r=new T.Mesh(new T.TorusGeometry(.1,.025,8,20),brass);r.rotation.x=Math.PI/2;r.position.y=y;sigG.add(r)});
 const hb=new T.Mesh(new T.BoxGeometry(.34,.42,.34),iron);hb.position.y=3.72;hb.castShadow=true;sigG.add(hb);
 const hc=new T.Mesh(new T.ConeGeometry(.28,.22,4),iron);hc.rotation.y=Math.PI/4;hc.position.y=4.04;sigG.add(hc);
 const kn=new T.Mesh(new T.SphereGeometry(.06,12,10),brass);kn.position.y=4.18;sigG.add(kn);
 const bell=new T.Mesh(new T.SphereGeometry(.09,14,10,0,Math.PI*2,0,Math.PI/2),brass);bell.rotation.x=Math.PI;bell.position.set(0,3.42,.2);sigG.add(bell)}
const sigArm=(txt,bg,fg)=>{const c=cv(512,180),g=c.getContext('2d');
 rr(g,6,6,500,168,22,'#1d1a17',0);rr(g,14,14,484,152,16,bg,0);rr(g,26,26,460,128,10,null,5,'#f4ecd8');
 g.fillStyle=fg;g.font='bold 104px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=10;g.strokeStyle='#1d1a17';g.strokeText(txt,256,96);g.fillText(txt,256,96);
 const face=new T.MeshBasicMaterial({map:tex(c)}),edge=lam({color:0x1d1a17});
 const m=new T.Mesh(new T.BoxGeometry(1.3,.46,.06),[edge,edge,edge,edge,face,face]);m.position.x=.78;m.castShadow=true;
 const arm=new T.Mesh(new T.CylinderGeometry(.03,.03,.2,10),lam({color:0x23352c}));arm.rotation.z=Math.PI/2;arm.position.x=-.08;m.add(arm);
 return m};
const stopA=sigArm('STOP','#b8322a','#f7f1e0'),stopB=sigArm('STOP','#b8322a','#f7f1e0');
const pivA=new T.Group(),pivB=new T.Group();pivA.position.set(0,3.62,0);pivB.position.set(0,3.62,0);pivB.rotation.y=Math.PI/2;
pivA.add(stopA);pivB.add(stopB);sigG.add(pivA,pivB);
const topPiv=new T.Group();topPiv.position.set(0,4.0,0);sigG.add(topPiv);
const topStop=sigArm('STOP','#b8322a','#f7f1e0');topStop.position.set(.62,0,0);topPiv.add(topStop);


// Four vehicles waiting on all four sides of the crossing
const dA=driverSpec(),dB=driverSpec(),dC=driverSpec(),dD=driverSpec();
const vW=modelT({color:'#9e2824',driver:dA}),vE=modelT({color:'#27384d',driver:dB}),vS=modelT({color:'#2e5a3c',driver:dC}),vN=modelT({color:'#6b4a2e',driver:dD});
[vW,vE,vS,vN].forEach(v=>{v.g.rotation.order='YXZ';scene.add(v.g);[v.driver,v.fdrv].forEach(d=>sunify(d.root))});
vW.g.position.set(-1.2,.04,-33.0);vW.g.rotation.y=-Math.PI/2;
vE.g.position.set(1.3,.04,-21.3);vE.g.rotation.y=Math.PI/2;
vS.g.position.set(4.9,.04,-27.9);vS.g.rotation.y=Math.PI;
vN.g.position.set(-4.9,.04,-26.1);vN.g.rotation.y=0;

const CAM0_A=V3(-3.3,1.0,-15.0),CAM1_A=V3(-2.7,1.0,-15.0),LOOK_A=V3(-2.45,1.05,-19.5);
const CAM_LOW=V3(-1.8,.6,-24.8),LOOK_LOW=V3(0,3.3,-27.0);
const CAM_HIGH=V3(-3.3,3.3,-15.2),LOOK_HIGH=V3(.4,.9,-27.0);

function shotAt(t){
 if(t<4.6){
  hero.g.visible=carOwn.g.visible=true;
  sigG.visible=vW.g.visible=vE.g.visible=vS.g.visible=vN.g.visible=false;
  armPose(hero,t);hero.r.root.scale.y=1+.0075*Math.sin(6.2832*.32*t);
  carOwn.upd(0,t,0,0);
  // energetic camera: tight on his proud face -> fast swing out that reveals HIS car -> slow slide along the car
  const P1=V3(-3.1,1.55,-15.6),L1=V3(-3.5,1.45,-18.3),P2=V3(-.1,1.15,-15.0),L2=V3(-3.0,1.05,-19.0),P3=V3(-1.1,1.05,-15.2),L3=V3(-3.2,1.1,-19.0);
  const a1=sm1(ramp(t,1.1,2.3)),a2=sm1(ramp(t,2.3,4.6));
  const push=sm1(ramp(t,0,1.1))*.25;
  const pA=P1.clone().addScaledVector(V3(.3,-.05,-1).normalize(),push).lerp(P2,a1).lerp(P3,a2),lA=L1.clone().lerp(L2,a1).lerp(L3,a2);
  pA.y+=.25*Math.sin(Math.PI*a1);
  camera.position.copy(pA);camera.fov=56-6*(1-a1);camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[9]=0;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.lookAt(lA);camera.updateMatrixWorld();
  const g=hero.g;g.rotation.y=Math.atan2(camera.position.x-g.position.x,camera.position.z-g.position.z);
  const ps=g.rotation.y,dx=.45,dz=-.89,lx=dx*Math.cos(ps)-dz*Math.sin(ps),lz=dx*Math.sin(ps)+dz*Math.cos(ps);hero.sh.rotation.z=Math.atan2(-lz,lx);hero.sh.position.set(lx*1.15,.04,lz*1.15);
  carOwn.view(camera);carOwn.g.traverse(o=>{});carOwn.driver.root.visible=false;carOwn.fdrv.root.visible=false;
  pm.uniforms.cNear.value=.3;pm.uniforms.focus.value=4.5;pm.uniforms.range.value=30;
 }else{
  hero.g.visible=carOwn.g.visible=false;
  sigG.visible=vW.g.visible=vE.g.visible=vS.g.visible=vN.g.visible=true;
  topPiv.rotation.z=ramp(t,6.0,6.6)*Math.PI/2;
  vW.upd(0,t,0,0);vE.upd(0,t,0,0);vS.upd(0,t,0,0);vN.upd(0,t,0,0);
  const u=ramp(t,7.0,10.1);
  camera.position.lerpVectors(CAM_LOW,CAM_HIGH,u);camera.fov=56;camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[9]=0;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.lookAt(LOOK_LOW.clone().lerp(LOOK_HIGH,u));camera.updateMatrixWorld();
  [vW,vE,vS,vN].forEach(v=>v.view(camera));
  pm.uniforms.cNear.value=.3;pm.uniforms.focus.value=3.5+6.5*u;pm.uniforms.range.value=45;
 }
 if(window.__cam){camera.position.set(...window.__cam.p);camera.fov=window.__cam.f||50;camera.updateProjectionMatrix();camera.lookAt(...window.__cam.l);camera.updateMatrixWorld()}
}
window.__K={drawHead,driverSpec,spec,buildPerson,buildSide,modelT,carriage,limbMesh,mittenMesh};
