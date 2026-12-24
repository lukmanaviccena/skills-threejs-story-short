// ================= SHOT: n1j, 4.9 s (deterministic: window.__t = seconds) =================
const SHOT_LEN=4.9,TS=1.1,sm1=x=>x<=0?0:x>=1?1:x*x*(3-2*x),ramp=(t,a,b)=>sm1((t-a)/(b-a)),V3=(x,y,z)=>new T.Vector3(x,y,z);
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
const HERO=Object.assign(spec('man'),{skin:'#6b4026',coat:'#3a4a68',tie:'#b8342a',shirt:'#f6efdc',hc:'#26242a',hairc:'#17110d',lip:'#7e342b',look:[0,1],h:1.78,type:'suit',hat:'bowler',hair:'short',prop:'none',expr:'worried',glasses:false,stache:true,turn:0});
const hero=actor(HERO,-8.2,-18.5,3.0,[{t:0,r:ARM.hang,l:ARM.hang},{t:2.9,r:ARM.hang,l:ARM.hang},{t:3.6,r:chinPose(HERO),l:ARM.hang}]);

// Red Model T + horse carriage for the high wide near-miss
const d1=Object.assign(driverSpec(),{expr:'shock',coat:'#3a4a58'}),dw=Object.assign(driverSpec(),{expr:'shock',coat:'#6b3a2e'});
const car=modelT({color:'#9e2824',driver:d1}),wag=carriage({driver:dw});
[car,wag].forEach(v=>{v.g.rotation.order='YXZ';scene.add(v.g)});
[car,wag].forEach(v=>[v.driver,v.fdrv].forEach(d=>sunify(d.root)));

const CARZ=window.__CZ||-31.6,TSTOP=2.1,runS=(t,v,tb)=>{if(t<tb)return v*t;const d=Math.min(t-tb,TSTOP-tb),a=v/(TSTOP-tb);return v*tb+v*d-.5*a*d*d};
const CAM0_W=V3(-5.0,1.25,-22.4),CAM1_W=V3(.1,1.3,-23.3),LOOK_W=V3(1.25,1.45,-28.4),LOOK0_W=V3(-4.8,1.35,-28.0);
const CAM0_C=V3(-7.0,1.3,-15.4),CAM1_C=V3(-7.5,1.42,-16.6),LOOK_C=V3(-8.2,1.38,-18.5);

function shotAt(t){
 if(t<2.35){
  hero.g.visible=false;car.g.visible=wag.g.visible=true;
  // LOW side camera: wagon drives left->right in PROFILE (the horse is a side drawing), brakes hard and rears;
  // the car comes from the far cross street toward us and stops just behind the wagon lane, right next to the horse's head (near miss, no contact)
  const tb=1.0,ts=1.6,v=7.0,wd=t<tb?v*t:v*tb+v*(Math.min(t,ts)-tb)-.5*(v/(ts-tb))*Math.pow(Math.min(t,ts)-tb,2);
  const wv=t<tb?1:Math.max(0,1-(t-tb)/(ts-tb)), rear=0;
  wag.g.position.set(-14.1+wd,.04,-27.0);wag.g.rotation.y=0;
  wag.upd(wd,t,wv,0,rear);
  const cb=1.05,cs2=1.65,cv=11,cd=t<cb?cv*t:cv*cb+cv*(Math.min(t,cs2)-cb)-.5*(cv/(cs2-cb))*Math.pow(Math.min(t,cs2)-cb,2);
  const shake=t>cs2&&t<cs2+.3?Math.sin((t-cs2)*55)*.04*(1-(t-cs2)/.3):0;
  car.g.position.set(2.0,.04,-44.85+cd+shake);car.g.rotation.y=-Math.PI/2;car.upd(cd,t,t<cs2?1:0,ramp(t,1.1,1.6)*.6);
  const u=sm1(Math.min(1,t/1.9));
  camera.position.lerpVectors(CAM0_W,CAM1_W,u);{const pu=sm1(ramp(t,1.55,2.35)),dv=LOOK_W.clone().sub(CAM1_W).normalize();camera.position.addScaledVector(dv,2.6*pu);camera.position.y+=.12*pu;
   const sk=t>1.62&&t<1.95?(1-(t-1.62)/.33):0;camera.position.x+=.05*sk*Math.sin(t*70);camera.position.y+=.04*sk*Math.cos(t*63)}
  camera.fov=56-8*sm1(ramp(t,1.55,2.35));camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[9]=0;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.lookAt(LOOK0_W.clone().lerp(LOOK_W,u));camera.updateMatrixWorld();
  [car,wag].forEach(v=>v.view(camera));
  pm.uniforms.cNear.value=.3;pm.uniforms.focus.value=10.5;pm.uniforms.range.value=45;
 }else{
  hero.g.visible=true;car.g.visible=wag.g.visible=false;
  armPose(hero,t);
  hero.r.root.scale.y=1+.0075*Math.sin(6.2832*.32*t);
  const u=sm1((t-2.35)/2.55);
  camera.position.lerpVectors(CAM0_C,CAM1_C,u);camera.position.x+=.9*(1-u)-.2;camera.position.z+=.5*(1-u);camera.fov=58-7*u;camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[9]=0;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.lookAt(LOOK_C);camera.updateMatrixWorld();
  const g=hero.g;g.rotation.y=Math.atan2(camera.position.x-g.position.x,camera.position.z-g.position.z);
  const ps=g.rotation.y,dx=.45,dz=-.89,lx=dx*Math.cos(ps)-dz*Math.sin(ps),lz=dx*Math.sin(ps)+dz*Math.cos(ps);hero.sh.rotation.z=Math.atan2(-lz,lx);hero.sh.position.set(lx*1.15,.04,lz*1.15);
  pm.uniforms.cNear.value=.3;pm.uniforms.focus.value=2.3;pm.uniforms.range.value=25;
 }
 if(window.__cam){camera.position.set(...window.__cam.p);camera.fov=window.__cam.f||50;camera.updateProjectionMatrix();camera.lookAt(...window.__cam.l);camera.updateMatrixWorld()}
}
window.__K={drawHead,driverSpec,spec,buildPerson,buildSide,modelT,carriage,limbMesh,mittenMesh};
