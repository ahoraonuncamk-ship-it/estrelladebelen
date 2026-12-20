import * as T from '/three/three.module.js'
import {actor,king,herald,tableau,nativityField} from './kings.js'
import {arena} from './arena.js'
const stage=document.querySelector('main')
const scene=new T.Scene(),camera=new T.PerspectiveCamera(2*Math.atan(.25)*180/Math.PI,2,.1,90)
camera.position.z=20
const renderer=new T.WebGLRenderer({antialias:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
stage.append(renderer.domElement)
function resize(){
 const w=Math.max(2,Math.min(stage.clientWidth-12,stage.clientHeight*2-4))
 renderer.setSize(w,w/2)
}
new ResizeObserver(resize).observe(stage)
resize()
const key=new T.DirectionalLight(0xffead1,2.55),rim=new T.DirectionalLight(0xffdc81,4.1)
key.position.set(4,6,4);rim.position.set(-4,4,-5)
scene.add(key,rim,new T.HemisphereLight(0xfffaff,0xffced9,1.24))

const loader=new T.TextureLoader()
function texture(name,half){
 let map=loader.load('/art/'+name+'.png')
 map.colorSpace=T.SRGBColorSpace
 if(half!=null){map.repeat.y=.499;map.offset.y=half?.0005:.5005}
 return map
}
const fieldMap=texture('campos')
const maps=[texture('oriente',0),texture('oriente',1),texture('belen',0),texture('belen',1),texture('establo')]
const names=['Oriente nevado','Jerusalén','Los pastores','Belén','Adoración']
const routes=[
 [[232,500],[374,478],[496,454],[604,438],[712,426],[794,395],[829,351],[783,311],[704,289],[626,270],[582,236],[627,207],[684,184],[753,179],[824,177],[892,187],[961,183],[1020,165],[1055,134]],
 [[222,542],[357,511],[485,488],[598,474],[705,463],[793,440],[841,405],[807,365],[744,338],[666,322],[617,291],[641,259],[697,230],[765,217],[839,220],[905,233],[974,233],[1029,217],[1055,188],[1032,171]],
 [[126,565],[255,546],[375,522],[488,494],[593,464],[700,443],[779,412],[768,366],[793,328],[889,325],[980,317],[1060,306],[1111,282],[1116,253],[1066,228],[1019,205],[1008,185],[1030,167],[1055,155],[1082,143],[1096,132]],
 [[139,566],[271,549],[394,521],[510,491],[618,463],[722,443],[801,414],[776,373],[761,336],[833,324],[908,321],[980,318],[1049,313]]
]
const stars=[[1053,65],[1050,40],[1095,56],[1024,38],[627,69]]
// Project the painted trail onto a receding surface. One map unit is one source pixel.
function project(x,y,z=(y-315)/50){
 const d=(20-z)/20
 return new T.Vector3((x-627)/62.7*d,(313.5-y)/62.7*d,z)
}
const geometry=new T.PlaneGeometry(1,1,96,48),attr=geometry.attributes.position
for(let i=0;i<attr.count;i++){
 const x=(attr.getX(i)+.5)*1254,y=(.5-attr.getY(i))*627
 const depth=(y-315)/50-2-Math.max(0,270-y)*.04
 const q=project(x,y,depth);attr.setXYZ(i,q.x,q.y,q.z)
}
geometry.computeVertexNormals()
const backdrop=new T.Mesh(geometry,new T.MeshBasicMaterial({map:maps[0]}))
scene.add(backdrop)
const messenger=herald(true),herod=herald(false)
scene.add(messenger,herod)
const magi=[0,1,2].map(king),travelers=new Map()
let actors=magi
const teamRings=[0,1].map(()=>{
 const ring=new T.Mesh(new T.TorusGeometry(.66,.047,6,48),new T.MeshBasicMaterial())
 ring.rotation.x=1.09;ring.visible=false;scene.add(ring);return ring
})
function caravan(g){
 const team=['ready','dice','number','move','back'].includes(g.phase)?g.players.filter(x=>x.team===g.active):[]
 const roles=team.map(x=>x.character??7)
 const companions=magi.filter((_,i)=>!roles.includes(i)).slice(0,3-team.length)
 for(const o of actors)o.visible=false
 actors=companions.concat(roles.map((id,i)=>{
   const key=id+(roles.indexOf(id)===i?0:10)
   if(!travelers.has(key))travelers.set(key,actor(id))
   const o=travelers.get(key)
   if(!o.parent)scene.add(o)
   return o
 }).reverse())
 teamRings.forEach((r,i)=>{
   r.visible=!!team[i]
   if(team[i])r.material.color.set(playerColors[g.players.indexOf(team[i])])
 })
}
const radial=new T.DataTexture(new Uint8Array(64*64*4),64,64)
for(let j=0;j<4096;j++){
 let r=Math.hypot(j%64-31.5,Math.floor(j/64)-31.5)/32
 radial.image.data.set([255,255,255,255*Math.pow(Math.max(0,1-r*r),3)],4*j)
}
radial.needsUpdate=true;radial.magFilter=T.LinearFilter
function sprite(color,opacity,light=false){
 let m=new T.Sprite(new T.SpriteMaterial({color,opacity,map:radial,transparent:true,depthWrite:false,blending:light?T.AdditiveBlending:T.NormalBlending}))
 scene.add(m);return m
}
let worship
const shadows=actors.map(o=>{scene.add(o);return sprite(0x210d32,.72)})
const glow=sprite(0xffb942,.6,true),sparks=Array.from({length:88},()=>sprite(0xffefba,.7,true))
const halo=new T.Mesh(new T.TorusGeometry(.69,.027,8,52),new T.MeshBasicMaterial({color:0xffea76}))
halo.rotation.x=1.09;scene.add(halo)
const knots=routes.map(path=>new T.CatmullRomCurve3(path.map(([x,y])=>new T.Vector3(x,y,0))))

// One independent rig per player. Both members of a pair follow the same square.
const pieces=new Map()
const ringGeometry=new T.TorusGeometry(.68,.064,6,48)
function piece(player,index){
 const color=playerColors[index]
 const token=actor(player.character)
 const ring=new T.Mesh(ringGeometry,new T.MeshBasicMaterial({color}))
 ring.rotation.x=1.09
 const shadow=sprite(0x12092d,.75)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96
 const ctx=canvas.getContext('2d')
 ctx.fillStyle=color;ctx.strokeStyle='#101d42';ctx.lineWidth=7
 ctx.beginPath();ctx.arc(48,48,44,0,Math.PI*2);ctx.fill();ctx.stroke()
 ctx.fillStyle='#101d42';ctx.font='900 55px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillText(String(index+1),48,47)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const badge=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false}))
 badge.renderOrder=20
 const root=new T.Group()
 root.add(token,ring,shadow,badge);scene.add(root)
 return {root,token,ring,shadow,badge,at:null}
}
const firstSquare=[0,5,15,20],steps=[4,9,4,4]
function raceFrame(t,dt,span){
 const start=firstSquare[world],last=start+steps[world]
 const square=p=>state.positions[p.team]
 state.players.forEach((p,index)=>{
   const target=square(p)
   if(!pieces.has(p.id))pieces.set(p.id,piece(p,index))
   const item=pieces.get(p.id),{root,token,ring,shadow,badge}=item
   root.visible=target>=start&&target<=last
   if(!root.visible){item.at=null;return}
   if(item.at===null)item.at=target
   const diff=target-item.at
   item.at+=Math.sign(diff)*Math.min(dt*1.85,Math.abs(diff))
   const moving=Math.abs(diff)>.001
   const u=span+(1-span)*(item.at-start)/steps[world]
   const pt=knots[world].getPoint(u)
   const occupants=state.players.filter(q=>square(q)===target)
   const count=occupants.length,j=occupants.indexOf(p)
   const cols=count>5?Math.ceil(count/2):count
   const row=Math.floor(j/cols),ncols=Math.min(cols,count-row*cols)
   const active=p.team===state.active
   const size=(count>5?.48:count>2?.62:.78)*(active?1.08:.92)*(.79+.21*T.MathUtils.clamp((pt.y-180)/270,0,1))
   const x=pt.x+(j%cols-(ncols-1)*.5)*(count>5?67:count>2?78:93)
   const y=pt.y+(count>5?(row-.5)*100:0)+(count===2?(j-.5)*16:0)
   const pos=project(x,y)
   root.position.copy(pos)
   const scale=size*(20-pos.z)/20
   token.scale.setScalar(scale)
   token.animate(t,moving,moving?Math.sign(diff)*knots[world].getTangent(u).x:Math.sin(t*.65+index)*.21)
   ring.position.y=.035;ring.scale.setScalar(scale*(active?1.15+.06*Math.sin(t*4):1))
   shadow.position.y=.015;shadow.scale.set(3.5*scale,1.11*scale,1)
   badge.position.set(.79*scale,1.95*scale,0)
   badge.scale.setScalar((active?.61:.53)*(20-pos.z)/20)
 })
}
let film
const marks=['🐑','🏮','🎵','🌟','🧩','🤝','🔥','☄️','❄️'].map(icon=>{
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#121b46';ctx.strokeStyle='#ffe292';ctx.lineWidth=6
 ctx.beginPath();ctx.arc(48,48,44,0,Math.PI*2);ctx.fill();ctx.stroke()
 ctx.font='52px "Segoe UI Emoji"';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(icon,48,51)
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex
})
const badges=Array.from({length:10},()=>{
 const m=new T.Sprite(new T.SpriteMaterial({map:marks[0],depthWrite:false}));scene.add(m);return m
})
function markers(){
 const first=[0,5,15,20][world],length=[4,9,4,4][world]
 badges.forEach((m,i)=>{
 m.visible=world<4&&i<=length&&first+i>state.pos&&first+i<24&&!Object.values(state.positions||{}).includes(first+i)&&state.phase!=='lobby'&&state.phase!=='cinema'
 if(!m.visible)return
 const span=2/(routes[world].length-1)
 const pt=knots[world].getPoint(span+(1-span)*i/length)
 m.material.map=marks[state.duels?6+state.turn%3:(first+i-1)%6]
 m.position.copy(project(pt.x,pt.y,1+(pt.y-315)/50));m.scale.setScalar(.56)
 })
}
let touring=false,pending=null,contest
let state={phase:'lobby',pos:0},preview=0,world=-1,progress=0,goal=0,last=0,entered=0
window.preview=delta=>{
 if(state.phase!=='lobby')return
 touring=true
 preview=(preview+delta+5)%5
 draw(state)
}
export function draw(g){
 state=g
 if(['land','watch','play','result'].includes(g.phase)){
   pending=null
   renderer.domElement.style.opacity=1
   if(!contest||contest.round!==g.round){
     contest?.close()
     contest=arena(g,stage,renderer,radial)
   }
   contest.update(g)
   return
 }
 if(contest){contest.close();contest=null}
 for(const {root} of pieces.values())root.visible=false
 caravan(g)
 const lobby=g.phase==='lobby'
 if(g.phase==='cinema'){pending=null;world=2;progress=goal=0;backdrop.material.map=fieldMap;return}
 if(backdrop.material.map===fieldMap){backdrop.material.map=maps[world];entered=-100}
 const next=g.phase==='end'?4:lobby?preview:g.pos<5?0:g.pos<15?1:g.pos<20?2:3
 const label=document.querySelector('#world')
 if(!lobby&&touring){progress=0;touring=false;world=-1}
 if(label)label.textContent=names[preview]
  if(!g.positions&&!lobby&&state.phase!=='ready'&&world>=0&&next===world+1&&progress<.98&&g.turn>=0){
 goal=1;pending=g;return
 }
 pending=null
 if(next!==world){
 world=next;backdrop.material.map=maps[world]
 progress=0;entered=performance.now()/1000
 renderer.domElement.animate([{opacity:.25},{opacity:1}],{duration:550})
 }
 goal=lobby?0:Math.min(1,(g.pos-[0,5,15,20,24][world])/[4,9,4,4,1][world])
}
draw(state)
renderer.setAnimationLoop(ms=>{
 const t=ms*.001,dt=Math.min(.14,t-last);last=t
 if(contest){contest.frame(t,dt);return}
  if(pending&&progress>=1)draw(pending)
 const cinema=state.phase==='cinema'
 markers()
 if(cinema&&!film)film=nativityField(scene,project,radial)
 film?.(cinema?state.beat:-1,t)
 key.intensity=cinema?(state.beat<3?.41:2.25):2.55
 if(cinema){
 for(const o of [messenger,herod,...actors,...shadows,halo,glow,...sparks])o.visible=false
 worship?.(false,t)
 renderer.domElement.style.opacity=1
 renderer.render(scene,camera);return
 }
 for(const o of [glow,...sparks])o.visible=true
 const age=t-entered
 messenger.visible=world===2&&age<5
 herod.visible=world===1&&age<5
 if(messenger.visible){
 const u=Math.min(1,age/5)
 messenger.position.copy(project(-125+1580*u,315+35*Math.sin(6*u),6))
 messenger.scale.setScalar(.52);messenger.animate(t)
 }
 if(herod.visible){
 herod.position.copy(project(200,282,3))
 herod.scale.setScalar(.61*Math.max(.001,Math.min(1,age*2,(5-age)*2)));herod.animate(t)
 }
 const lobby=state.phase==='lobby',end=world===4
 if(end&&!worship)worship=tableau(scene,project,radial)
 worship?.(end,t)
 if(lobby&&touring&&!end){
 const cycle=age%14
 progress=T.MathUtils.smoothstep(cycle,2,11)
 renderer.domElement.style.opacity=String(Math.min(1,cycle*3,(14-cycle)*3))
 }else renderer.domElement.style.opacity=1
 const moving=lobby&&touring?age%14>2&&age%14<11:Math.abs(progress-goal)>.001
 if(!lobby||!touring)progress=progress>goal?Math.max(goal,progress-dt*.53):Math.min(goal,progress+dt*(pending?1.05:.56))
 const route=knots[world],span=route?2/(routes[world].length-1):0
 const racing=state.positions&&!end&&state.phase!=='story'
 if(racing){
   for(const o of [...actors,...shadows,...teamRings])o.visible=false
   raceFrame(t,dt,span)
 }else actors.forEach((o,i)=>{
 o.visible=shadows[i].visible=!end
 if(end)return
 const u=span+(1-span)*progress-(2-i)*span*.5
 const point=route.getPoint(Math.max(0,u))
 const x=point.x,y=point.y
 const pos=project(x,y)
 let size=Math.min(1.07,.52+.57*Math.max(0,(y-200)/330))
 if(world===2&&progress>.42)size*=.82
 if(world===3&&progress>.61)size*=.81
 o.position.copy(pos)
 o.scale.setScalar(.95*size*(20-pos.z)/20)
 shadows[i].position.copy(pos);shadows[i].position.y+=.025
 shadows[i].scale.set(3.4*o.scale.x,1.09*o.scale.x,1)
 let angle=route.getTangent(u).x
 o.animate(t,moving||t-entered<.52,lobby&&!touring?.92-i*.13:angle*(moving?1.18:.68))
 const ring=teamRings[2-i]
 if(ring?.visible){ring.position.copy(pos);ring.position.y+=.03;ring.scale.setScalar(o.scale.x)}
 if(i===2){
 halo.position.copy(pos);halo.position.y+=.03
 halo.scale.setScalar(o.scale.x*(1+.06*Math.cos(t*4)))
 }
 })
 halo.visible=!racing&&!end&&!lobby&&!teamRings[0].visible
 const [sx,sy]=stars[world]
 glow.position.copy(project(sx,sy,7))
 glow.scale.setScalar(1.8+.35*Math.sin(t*3))
 sparks.forEach((p,i)=>{
 const snow=world===0,seed=i*173.71
 const x=(seed+34*Math.sin(t*.54+i)+1254)%1254
 const y=((seed*5+(snow?1:-1)*t*(16+i%38))%627+627)%627
 p.position.copy(project(x,y,6+i%5))
 p.scale.setScalar((.05+.025*(i%3))*(snow?1.6:1))
 p.material.opacity=(.48+.4*Math.sin(t*2+i))*(snow?1:.79)
 p.material.color.setHex(snow?0xdbfaff:0xffdb69)
 })
 renderer.render(scene,camera)
})





