// ================= SHOT: Modern day street corner with 3-lamp traffic light, 5.4 s (deterministic: window.__t = seconds) =================
const SHOT_LEN=5.4,TS=1.1,sm1=x=>x<=0?0:x>=1?1:x*x*(3-2*x),ramp=(t,a,b)=>sm1((t-a)/(b-a)),V3=(x,y,z)=>new T.Vector3(x,y,z);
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
const B0=36,F0=60,PIT=-2*Math.PI/180,CAM0=V3(-6.6,1.6,-15.5);
const dirB=b=>V3(Math.sin(b*Math.PI/180),0,-Math.cos(b*Math.PI/180)),rtB=V3(Math.cos(B0*Math.PI/180),0,Math.sin(B0*Math.PI/180));
const AXIS=V3(Math.sin(B0*Math.PI/180)*Math.cos(PIT),-Math.sin(PIT),-Math.cos(B0*Math.PI/180)*Math.cos(PIT));
const tanH0=Math.tan(F0/2*Math.PI/180)*.5625,atF=(xf,d)=>CAM0.clone().addScaledVector(dirB(B0),d).addScaledVector(rtB,(xf-.5)*2*tanH0*d);

const acts=[];
const CST=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(12,8,30,.62)');gr.addColorStop(.5,'rgba(12,8,30,.30)');gr.addColorStop(1,'rgba(12,8,30,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
function actor(o,x,z,t0,keys){
 o.prop='none';const r=buildPerson(o),g=new T.Group(),sh=new T.Mesh(shadowGeo,shadowM);sh.rotation.x=-Math.PI/2;sh.scale.set(2.3,.3,1);
 const cs=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:CST,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));cs.userData.sh=true;cs.rotation.x=-Math.PI/2;{const kk=common(o).k;cs.scale.set(100*kk,42*kk,1)}cs.position.y=.03;
 g.add(sh,cs,r.root);scene.add(g);const y0=gY(x,z);g.position.set(x,y0,z);
 const a={g,r,o,x0:x,z0:z,y0,t0,sh,cs,keys};mkArms(a);sunify(r.root);acts.push(a);return a}

// Modern man in a jacket waiting on the corner in the left foreground, looking up at the light
const MANP=atF(.25,7.6);
actor(Object.assign(spec('man'),{coat:'#3b5266',hat:'none',hair:'short',expr:'calm',turn:2,look:[2,2],h:1.76,type:'coat'}),MANP.x,MANP.z,0,[{t:0,r:ARM.hang,l:ARM.hang}]);

// Modern black metal traffic-light pole with classic 3-lamp traffic light (red, yellow, green) in left-middle
const SIGP=atF(.36,7.2);
const sigG=new T.Group();sigG.position.set(SIGP.x,.04,SIGP.z);sigG.rotation.y=-B0*Math.PI/180;scene.add(sigG);
{const blk=lam({color:0x1b1d20}),hs=lam({color:0x25282c}),mt=lam({color:0x3a3e44});
 const bs=new T.Mesh(new T.CylinderGeometry(.26,.34,.18,28),blk);bs.position.y=.09;bs.castShadow=true;sigG.add(bs);
 for(let i=0;i<6;i++){const a=i*Math.PI/3,bo=new T.Mesh(new T.CylinderGeometry(.025,.025,.05,8),mt);bo.position.set(Math.cos(a)*.27,.2,Math.sin(a)*.27);sigG.add(bo)}
 const pl=new T.Mesh(new T.CylinderGeometry(.075,.09,2.45,24),blk);pl.position.y=1.38;pl.castShadow=true;sigG.add(pl);
 const br=new T.Mesh(new T.CylinderGeometry(.1,.1,.12,20),mt);br.position.y=2.55;sigG.add(br);
 // rounded housing
 const rs=(w,h,r)=>{const S=new T.Shape(),x=-w/2,y=-h/2;S.moveTo(x+r,y);S.lineTo(x+w-r,y);S.quadraticCurveTo(x+w,y,x+w,y+r);S.lineTo(x+w,y+h-r);S.quadraticCurveTo(x+w,y+h,x+w-r,y+h);S.lineTo(x+r,y+h);S.quadraticCurveTo(x,y+h,x,y+h-r);S.lineTo(x,y+r);S.quadraticCurveTo(x,y,x+r,y);return S};
 const hg=new T.ExtrudeGeometry(rs(.5,1.36,.12),{depth:.36,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:4,curveSegments:12});
 const hb=new T.Mesh(hg,hs);hb.position.set(0,3.15,-.2);hb.castShadow=true;sigG.add(hb);
 const ol=new T.LineSegments(new T.EdgesGeometry(hg,30),new T.LineBasicMaterial({color:0x0c0d0e}));ol.position.copy(hb.position);sigG.add(ol);
 // backplate: black with yellow reflective border
 const bp=new T.Mesh(new T.ExtrudeGeometry(rs(.78,1.62,.1),{depth:.02,bevelEnabled:false,curveSegments:10}),new T.MeshBasicMaterial({color:0xf2c230}));bp.position.set(0,3.15,-.25);sigG.add(bp);
 const bp2=new T.Mesh(new T.ExtrudeGeometry(rs(.7,1.54,.08),{depth:.02,bevelEnabled:false,curveSegments:10}),new T.MeshBasicMaterial({color:0x141517}));bp2.position.set(0,3.15,-.235);sigG.add(bp2);
 // visors (hoods) above each lamp
 [3.58,3.15,2.72].forEach(y=>{const v=new T.Mesh(new T.CylinderGeometry(.19,.19,.26,24,1,true,-Math.PI/2,Math.PI),new T.MeshLambertMaterial({color:0x1b1d20,side:T.DoubleSide}));v.rotation.x=Math.PI/2;v.position.set(0,y,.3);sigG.add(v)})}
const lampCols=[[0xff3322,0x3a100c,3.58],[0xffc21a,0x3a2e08,3.15],[0x22ee66,0x0c381a,2.72]];
const lamps=lampCols.map(([on,off,y])=>{
 const ring=new T.Mesh(new T.TorusGeometry(.165,.018,8,28),lam({color:0x0e0f10}));ring.position.set(0,y,.2);sigG.add(ring);
 const m=new T.Mesh(new T.SphereGeometry(.16,24,16,0,Math.PI*2,0,Math.PI/2),new T.MeshBasicMaterial({color:off}));m.rotation.x=Math.PI/2;m.scale.z=.45;m.position.set(0,y,.19);sigG.add(m);
 const hi=new T.Mesh(new T.CircleGeometry(.045,14),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.55}));hi.position.set(-.05,y+.06,.27);sigG.add(hi);
 const sp=new T.Sprite(new T.SpriteMaterial({map:gl,color:on,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.8,fog:false}));
 sp.scale.set(1.05,1.05,1);sp.position.set(0,y,.33);sigG.add(sp);
 return{m,sp,on,off}});

// Modern rounded cars (boxy shapes with cabin & wheels in silver, blue, white)
function modernCar(col){
 // cartoon modern sedan: side silhouette extruded (rounded hood, sloped windscreen, cabin, trunk), dark outline, windows, lights, real wheels
 const G=new T.Group(),W=1.7;
 const sh=new T.Shape();
 sh.moveTo(-2.05,.32);sh.lineTo(-2.08,.62);sh.quadraticCurveTo(-2.05,.86,-1.75,.9);sh.lineTo(-1.15,.92);
 sh.quadraticCurveTo(-.95,1.38,-.55,1.42);sh.lineTo(.45,1.42);sh.quadraticCurveTo(.75,1.4,1.05,.98);
 sh.lineTo(1.85,.9);sh.quadraticCurveTo(2.12,.86,2.12,.6);sh.lineTo(2.1,.32);sh.closePath();
 const body=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:W,bevelEnabled:true,bevelThickness:.08,bevelSize:.06,bevelSegments:3,curveSegments:10}),lam({color:col}));
 body.position.z=-W/2;body.castShadow=true;G.add(body);
 const ol=new T.LineSegments(new T.EdgesGeometry(body.geometry,35),new T.LineBasicMaterial({color:0x1c1511}));ol.position.copy(body.position);G.add(ol);
 // side windows (both sides)
 const wsh=new T.Shape();wsh.moveTo(-1.02,.98);wsh.quadraticCurveTo(-.86,1.33,-.52,1.35);wsh.lineTo(.42,1.35);wsh.quadraticCurveTo(.66,1.33,.92,1.0);wsh.closePath();
 const gm=new T.MeshBasicMaterial({color:0x2d3f52});
 [W/2+.09,-W/2-.09].forEach(z=>{const m=new T.Mesh(new T.ShapeGeometry(wsh),gm);m.position.z=z;if(z<0)m.rotation.y=Math.PI,m.scale.x=-1;G.add(m);
  const p=new T.Mesh(new T.PlaneGeometry(.05,.4),new T.MeshBasicMaterial({color:col}));p.position.set(-.05,1.16,z+(z>0?.002:-.002));G.add(p)});
 // windscreen + rear window
 const ws=new T.Mesh(new T.PlaneGeometry(.55,W-.15),gm);ws.position.set(.86,1.18,0);ws.rotation.set(0,Math.PI/2,0);ws.rotateX(-.9);G.add(ws);
 // lights
 const hl=new T.MeshBasicMaterial({color:0xfff2b8}),tl=new T.MeshBasicMaterial({color:0xd8302a});
 [-.55,.55].forEach(z=>{const h=new T.Mesh(new T.BoxGeometry(.06,.14,.34),hl);h.position.set(2.17,.72,z);G.add(h);const r=new T.Mesh(new T.BoxGeometry(.06,.14,.3),tl);r.position.set(-2.13,.74,z);G.add(r)});
 const gr=new T.Mesh(new T.BoxGeometry(.04,.12,.8),new T.MeshBasicMaterial({color:0x22262a}));gr.position.set(2.17,.5,0);G.add(gr);
 // wheels: tire + rim + arch shadow
 const tire=lam({color:0x1d1d20}),rim=lam({color:0xd8dde2});
 [[-1.3,1],[1.3,1],[-1.3,-1],[1.3,-1]].forEach(([x,s])=>{
  const w=new T.Mesh(new T.CylinderGeometry(.36,.36,.24,24),tire);w.rotation.x=Math.PI/2;w.position.set(x,.36,s*(W/2+.02));G.add(w);
  const r=new T.Mesh(new T.CylinderGeometry(.2,.2,.26,16),rim);r.rotation.x=Math.PI/2;r.position.set(x,.36,s*(W/2+.02));G.add(r)});
 const shd=new T.Mesh(shadowGeo,shadowM);shd.rotation.x=-Math.PI/2;shd.scale.set(4.6,2.0,1);shd.position.y=.02;G.add(shd);
 scene.add(G);return G}
const cSilver=modernCar(0xb9c2cc),cBlue=modernCar(0x2f63a8),cWhite=modernCar(0xf2f2ee);
const CAM1=SIGP.clone().addScaledVector(dirB(B0),-3.9).setY(2.35);

function shotAt(t){
 // Traffic light: 0-2.0 s GREEN, 2.0-4.4 s YELLOW, 4.4-5.4 s RED
 const st=t<2.5?2:1;
 lamps.forEach((l,i)=>{const on=i===st;l.m.material.color.setHex(on?l.on:l.off);l.sp.visible=on});

 // Cars: silver & blue pass through on green; white slows down on yellow and stops at the line by 3.2 s
 cSilver.position.set(-8+t*9.5,.04,-24.2);cSilver.rotation.y=0;
 cBlue.position.set(10-t*8.8,.04,-29.8);cBlue.rotation.y=Math.PI;
 const wt=Math.min(t,3.7),wx=wt<2.5?(window.__WX0||22)-wt*6.0:(window.__WX0||22)-15-6.0*(wt-2.5)+2.5*(wt-2.5)*(wt-2.5);
 cWhite.position.set(wx,.04,-29.8);cWhite.rotation.y=Math.PI;

 for(const a of acts)armPose(a,t);

 const u=sm1(t/SHOT_LEN);
 camera.position.lerpVectors(CAM0,CAM1,u*.55);
 camera.fov=F0-8*u;camera.updateProjectionMatrix();
 camera.projectionMatrix.elements[9]=.22*(1-.7*u);camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 camera.lookAt(camera.position.clone().add(AXIS));camera.updateMatrixWorld();

 for(const a of acts){const g=a.g,gx=g.position.x,gz=g.position.z;g.rotation.y=Math.atan2(camera.position.x-gx,camera.position.z-gz);
  const ps=g.rotation.y,dx=.45,dz=-.89,lx=dx*Math.cos(ps)-dz*Math.sin(ps),lz=dx*Math.sin(ps)+dz*Math.cos(ps);a.sh.rotation.z=Math.atan2(-lz,lx);a.sh.position.set(lx*1.15,.04,lz*1.15)}

 if(window.__cam){camera.position.set(...window.__cam.p);camera.fov=window.__cam.f||50;camera.updateProjectionMatrix();camera.lookAt(...window.__cam.l);camera.updateMatrixWorld()}
 pm.uniforms.cNear.value=.3;pm.uniforms.focus.value=7.2-3.3*u;pm.uniforms.range.value=40}
window.__K={drawHead,driverSpec,spec,buildPerson,buildSide,modelT,carriage,limbMesh,mittenMesh};
