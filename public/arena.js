// Una sola cámara para todas las pistas. El eje vertical de pantalla es Y cos(a) - Z sin(a).
import * as T from '/three/three.module.js'
import {actor} from './kings.js'

const tilt=.56, gold=0xffbd4a, wood=0x884928, white=0xfff6de
const clamp=T.MathUtils.clamp
const palettes=[0x71b845,0x465c8f,0xe699bb,0x92d9ff,0x914435,0xde8347]
const bases=[0x844832,0x212342,0x834a93,0x325594,0x481e26,0x853e30]
const sky=new T.TextureLoader()
const scenes=['pastos','cielo','viaje'].map(name=>{
 const tex=sky.load('/art/'+name+'.png')
 tex.colorSpace=T.SRGBColorSpace
 tex.repeat.y=.498
 return tex
})
const globe=new T.SphereGeometry(1,14,10),cube=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,24)
const cone=new T.CylinderGeometry(.25,1,1,10),torus=new T.TorusGeometry(1,.075,6,32)
const colors=new Map(),texts=new Map(),models=[]
function mat(c){
 if(typeof c==='object')return c
 if(!colors.has(c))colors.set(c,new T.MeshStandardMaterial({color:c,metalness:c===gold?.32:.02,roughness:c===gold?.25:.72}))
 return colors.get(c)
}
function add(parent,o,x=0,y=0,z=0){
 parent.add(o);o.position.set(x,y,z);return o
}
const group=(p,...xyz)=>add(p,new T.Group(),...xyz)
function shape(p,geo,c,x,y,z,a,b=a,d=a){
 const o=add(p,new T.Mesh(geo,mat(c)),x,y,z)
 o.scale.set(a,b,d);return o
}
const ball=(p,...a)=>shape(p,globe,...a),block=(p,...a)=>shape(p,cube,...a)
const disc=(p,...a)=>shape(p,rod,...a)
function ring(p,c,x,y,z,r){
 const o=shape(p,torus,c,x,y,z,r);o.rotation.x=Math.PI/2;return o
}
function text(p,label,x,y,z,w,h,dark=false){
 const key=label+':'+dark
 if(!texts.has(key)){
 const c=document.createElement('canvas');c.width=384;c.height=144
 const ctx=c.getContext('2d')
 ctx.font='900 110px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillStyle=dark?'#351233':'#ffffff'
 if(!dark){ctx.lineWidth=14;ctx.lineJoin='round';ctx.strokeStyle='#171332';ctx.strokeText(label,192,67,360)}
 ctx.fillText(label,192,67,360)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const m=new T.SpriteMaterial({map,transparent:true,depthWrite:false})
 m.userData.ratio=384/Math.min(378,ctx.measureText(label).width+15)
 texts.set(key,m)
 }
 const sprite=add(p,new T.Sprite(texts.get(key)),x,y,z)
 sprite.scale.set(Math.min(h*2.67,w*sprite.material.userData.ratio),h,1)
 return sprite
}
function shadow(p,x,z,w,d){
 const o=disc(p,0x271c37,x,.023,z,w,.017,d)
 o.material=shade;return o
}
const shade=new T.MeshBasicMaterial({transparent:true,color:0x221330,opacity:.26,depthWrite:false})
function makeGlow(p,radial,x,y,z,color,size){
 const light=add(p,new T.Sprite(new T.SpriteMaterial({map:radial,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending})),x,y,z)
 light.scale.setScalar(size);return light
}
function star(p,c,x,y,z,r){
 const o=group(p,x,y,z)
 for(let j=0;j<4;j++)ball(o,c,0,0,0,r*.19,r*(j%2?.64:1),r*.15).rotation.z=j*Math.PI/4
 return o
}
// Reuse geometry, materials and character rigs across rounds.
function avatar(players,i){
 const role=players[i].character??[7,0][i]??7
 // Each simultaneous instance needs its own articulated rig.
 const copy=players.slice(0,i).filter(x=>x.character===role).length
 const slot=role+10*copy
 if(!models[slot])models[slot]=actor(role)
 return models[slot]
}
const terrain=[]
function ground(k){
 if(terrain[k])return terrain[k]
 const c=document.createElement('canvas')
 c.width=c.height=512
 const ctx=c.getContext('2d'),bg=ctx.createRadialGradient(252,238,36,256,256,263)
 bg.addColorStop(0,'#'+palettes[k].toString(16))
 bg.addColorStop(1,['#2e671c','#171d50','#995b8f','#4588ce','#3f1524','#a04024'][k])
 ctx.fillStyle=bg;ctx.fillRect(0,0,512,512)
 if(k===1||k===4){
 ctx.strokeStyle='#20133370';ctx.lineWidth=3
 for(let j=0;j<12;j++)for(let i=-1;i<8;i++){
 const x=78*i+(j%2)*39,y=j*49
 ctx.strokeRect(x,y,78,49)
 ctx.fillStyle='#fff1';ctx.fillRect(x+1,y+2,76,3)
 }
 }
 for(let n=0;n<15000;n++){
 const x=Math.random()*512,y=Math.random()*512
 ctx.fillStyle=['#ffefaf32','#32243e25','#05011423','#fff8df22'][n%4]
 if(k===0){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.random()*6-3,y-8);ctx.lineTo(x+2,y);ctx.fill()
 }else ctx.fillRect(x,y,Math.random()*5,Math.random()*3)
 }
 for(let r of [224,230,245]){
 ctx.strokeStyle=k===0?'#ffed9e33':'#ffda9788'
 ctx.lineWidth=r===230?3:1
 ctx.beginPath();ctx.arc(256,256,r,0,Math.PI*2);ctx.stroke()
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 terrain[k]=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.048,color:0xe4e6ed})
 return terrain[k]
}
function island(p,k,accent){
 for(const [y,h,r,c] of [[-.53,.44,3.77,bases[k]],[-.32,.095,4.06,gold],[-.172,.34,4.15,palettes[k]]]){
 disc(p,h===.34?ground(k):c,0,y,0,r,h,r*.76)
 }
 const edge=ring(p,accent,0,-.255,0,4.07)
 edge.scale.y*=.76;edge.scale.z*=.18
 for(let j=0;j<17;j++){
 const a=j*Math.PI/16,x=Math.cos(a)*3.82,z=-Math.sin(a)*2.88
 if(k===0||k===5){
 const shrub=k===0?0x3c9348:0x57804f
 for(let e of [-1,1])ball(p,shrub,x+.08*e,.13,z,.11,.26,.12).rotation.z=-e*.48
 ball(p,j%2?white:gold,x,.32,z,.085)
 }else if(k===3){
 ball(p,0xe8fbff,x,.07,z,.32,.23,.32)
 if(j%3===1)shape(p,cone,0x5bc5fa,x,.46,z,.23,.96,.2).rotation.z=.22
 }else if(k===2)ball(p,white,x,.12,z,.44,.42,.49)
 else if(j%2===0){disc(p,gold,x,.072,z,.098,.15);ball(p,0xfff2ac,x,.175,z,.083)}
 }
}
function sheep(p){
 const o=group(p)
 ball(o,white,0,.41,0,.51,.4,.44)
 for(let i=0;i<8;i++)ball(o,white,.374*Math.cos(i*.785),.44+.22*Math.sin(i*.785),.14,.184)
 ball(o,0x9e6045,0,.456,.369,.316,.315,.241)
 for(let side of [-1,1]){
 ball(o,0x4b272b,side*.32,.49,.375,.163,.079,.069).rotation.z=-side*.37
 ball(o,0x301a2b,side*.116,.484,.59,.044,.061,.034)
 ball(o,white,side*.111,.51,.62,.015)
 for(let z of [-.15,.15])ball(o,wood,side*.247,.118,z,.089,.13,.085)
 }
 ball(o,0x341726,0,.36,.611,.052,.033,.024)
 for(let j=-2;j<=2;j++)ball(o,white,.105*j,.69-j*j*.017,.455,.111)
 return o
}
function pasture(l){
 const {p}=l
 for(let i of [-2,-.67,.67,2]){
 for(let z of [1.17,2.41]){
 if(z<2&&Math.abs(i)<2)continue
 block(p,wood,.95*i,.435,z,.118,.85,.118)
 ball(p,gold,.95*i,.894,z,.095)
 }
 }
 for(let h of [.22,.455]){
 block(p,0xc68443,0,h,2.4,3.95,.128,.115)
 for(let s of [-1,1])block(p,0xc68443,s*1.9,h,1.78,.112,.13,1.34)
 }
 const initial=Herd.create(l.start.level??1)
 const flock=initial.sheep.map(({x,z})=>{
   const o=sheep(p)
   o.position.set(x,0,z);o.scale.setScalar(.78)
   return {o,shade:shadow(p,x,z,.44,.26)}
 })
 const wave=ring(p,gold,0,.08,0,1)
 text(p,'Corral',0,.37,2.53,1.7,.47)
 const {o:hero,base,blur}=l.people[0]
 base.scale.setScalar(.47);blur.scale.set(.52,.017,.29)
 hero.position.set(initial.x,0,initial.z)
 return (s,t,dt)=>{
   const h=l.herd||initial
   for(const [i,{o,shade}] of flock.entries()){
     const animal=h.sheep[i]
     const speed=Math.hypot(animal.vx,animal.vz)
     const bounce=animal.home?.012:Math.min(.14,speed*.097)
     o.position.x=T.MathUtils.damp(o.position.x,animal.x,18,dt)
     o.position.z=T.MathUtils.damp(o.position.z,animal.z,18,dt)
     o.position.y=.033+bounce*Math.abs(Math.sin(t*11+i))
     o.rotation.y=T.MathUtils.damp(o.rotation.y,clamp(animal.vx,-1.18,1.18)+.11*Math.sin(t*3+i),13,dt)
     shade.position.x=o.position.x;shade.position.z=o.position.z
   }
   l.move(0,h.x,h.z,0,0,.64)
   hero.rotation.y=h.dir
   wave.visible=h.cool>2.85
   if(wave.visible){
     wave.position.set(hero.position.x,.08,hero.position.z)
     wave.scale.setScalar(.47+3.2*(3.4-h.cool))
   }
 }
}
function lanterns(l){
 const lamps=l.start.lamps.map(({x,z},i)=>{
 const p=group(l.p,x,0,z)
 p.scale.setScalar(.66)
 shadow(p,0,0,.74,.395)
 disc(p,0x242447,0,.122,0,.553,.2)
 disc(p,gold,0,.226,0,.43,.106)
 disc(p,0x402431,0,.522,0,.097,.54)
 disc(p,gold,0,.82,0,.48,.108)
 const light=ball(p,0x172049,0,1.259,0,.394,.491,.394)
 for(let j=0;j<6;j++)block(p,gold,.396*Math.cos(j*1.047),1.266,.396*Math.sin(j*1.047),.04,.886,.04)
 shape(p,cone,gold,0,1.802,0,.531,.364)
 ball(p,gold,0,2.042,0,.108)
 const flame=makeGlow(p,l.radial,0,1.3,.55,0xffad28,3.56)
 const pool=disc(p,0xffc445,0,.028,0,.81,.02,.72)
 const label=text(p,String(i+1),0,1.29,.58,.75,.86)
 const pointer=group(p,0,2.78,0)
 shape(pointer,cone,0xffd334,0,0,0,.47,.65,.47).rotation.z=Math.PI
 block(pointer,0xffed7d,0,.44,0,.32,.38,.32)
 const range=ring(p,gold,0,.06,0,Lamps.reach/.66)
 range.scale.z=.42
 return {light,flame,pool,label,pointer,range}
 })
 const {o:hero,base,blur}=l.people[0]
 base.scale.setScalar(.49);blur.scale.set(.51,.018,.32)
 return (s,t)=>{
 const id=l.ids[0],h=l.walker||s.walkers[id]
 const count=s.answers[id]||0,done=count==='ok'
 const goal=done||s.lost?.[id]?-1:s.target[count]
 lamps.forEach(({light,flame,pool,pointer,range},i)=>{
   const lit=done||s.moves[id]?.includes(i),active=i===goal
   light.material=mat(lit?0xffec88:active?0xfa8d29:0x172049)
   flame.visible=pool.visible=!!lit
   flame.material.opacity=.68+.14*Math.sin(t*8+i)
   pointer.visible=range.visible=active
   pointer.position.y=2.88+.15*Math.sin(t*6)
   if(active)range.material=mat(Lamps.near(h,s.lamps[i])?0x74ffc3:gold)
 })
 l.move(0,h.x,h.z,l.action?.ok?l.pulse*.26:0,0,.61)
 hero.rotation.y=done?0:h.dir
 }
}
const pitch=[0xee486d,0xffa629,0x1abc9e,0x7657db]
function instrument(l){
 const keys=pitch.map((c,i)=>{
 const x=(i-1.5)*1.648,o=group(l.p,x,.18,1.06)
 block(o,0x45243b,0,.015,0,1.55,.35,2.25)
 const cap=block(o,c,0,.221,0,1.49,.21,2.17)
 text(o,notes[i],0,.456,.37,1.26,.82)
 const pipe=disc(l.p,gold,x,.6,-1.86,.227,1.47)
 disc(l.p,0x522c40,x,1.37,-1.86,.205,.044)
 ring(l.p,gold,x,1.37,-1.86,.244)
 const sparkle=star(l.p,gold,x,2,-1.86,.56)
 return {x,o,cap,pipe,sparkle}
 })
 return (s,t,dt,demo)=>{
 const active=s.phase==='watch'?demo:l.action&&t-l.at<.52?l.action.n:-1
 keys.forEach(({o,cap,sparkle,pipe},i)=>{
 const on=active===i
 o.position.y=on?.055:.18
 cap.material=mat(on?(l.action?.ok===false?0xbd1834:0xffffa3):pitch[i])
 sparkle.visible=on;sparkle.rotation.z=t*3
 sparkle.position.y=on?2.2+.18*Math.sin(t*7):2
 pipe.material=mat(on?0xffee98:gold)
 })
 const which=s.phase==='watch'?demo:l.action?.n
 l.move(0,keys[which]?.x??0,-.73,active>=0?.41:0,0,.89)
 }
}
function trail(l){
 const cells=Array.from({length:9},(_,i)=>{
 const x=(i%3-1)*1.85,z=(Math.floor(i/3)-1)*1.73
 const base=disc(l.p,0x285183,x,.121,z,.79,.24)
 const ice=disc(l.p,0x347bbe,x,.274,z,.704,.124)
 const label=text(l.p,String(i+1),x,.44,z+.157,.66,.85)
 const shine=makeGlow(l.p,l.radial,x,.59,z,gold,2.15)
 return {x,z,base,ice,label,shine}
 })
 return (s,t,dt,demo)=>{
 const watching=s.phase==='watch'
 const n=watching?demo:l.action?.n
 cells.forEach(({ice,shine,label},i)=>{
 const lit=i===n
 shine.visible=lit
 ice.material=mat(lit?l.action?.ok===false&&!watching?0xec405a:0xffb21b:0x2669b7)
 label.position.y=lit?.56:.44
 })
 const cell=cells[n]
 l.move(0,cell?cell.x-.86:-2.98,cell?cell.z-.32:-.61,l.pulse*.39,0,.665)
 }
}
function scrolls(l){
 const tiles=l.start.order.map((n,i)=>{
 const o=group(l.p,(i%3-1)*2.27,.41,.06+Math.floor(i/3)*1.66)
 o.rotation.x=-tilt
 const paper=block(o,0xffe7ac,0,0,0,2.04,.795,.128)
 for(let a of [-1,1])disc(o,gold,.999*a,0,0,.079,.93)
 text(o,words[n],0,0,.083,1.838,.592,true)
 return {o,n,paper}
 })
 return (s,t,dt)=>{
 const a=s.answers[l.ids[0]],count=a==='ok'?s.target.length:a||0
 const order=[...s.target.slice(0,count),...s.order.filter(v=>v>=count)]
 for(let [i,{o,n,paper}] of tiles.entries()){
 const placed=n<count
 const slot=order.indexOf(n)
 const x=(slot%3-1)*2.27
 const z=.06+Math.floor(slot/3)*1.66
 o.position.x=T.MathUtils.damp(o.position.x,x,9,dt)
 o.position.z=T.MathUtils.damp(o.position.z,z,9,dt)
 o.position.y=.41+(l.action?.n===n?.44*l.pulse:0)
 paper.material=mat(placed?0x8dffbf:l.action?.n===n&&!l.action.ok&&t-l.at<.54?0xff675a:0xffe7ac)
 }
 l.move(0,l.action?(order.indexOf(l.action.n)%3-1)*1.4:0,-1.72,.32*l.pulse,0,.88)
 }
}
const builders=[pasture,lanterns,instrument,trail,scrolls]
const labels=[['Oveja 1','Oveja 2','Oveja 3'],Array.from({length:8},(_,i)=>'Luz '+(i+1)),notes,Array.from({length:9},(_,i)=>'Paso '+(i+1)),words,['Salto','Agacharse','Puente']]
function status(l,s){
 const answer=s.answers[l.ids[0]],count=answer==='ok'?s.target.length:answer||0
 const action=l.action
 l.badges.forEach(({id,el,tag,live})=>{
 const done=answer==='ok'
 let detail='Listo'
 if(s.phase==='watch')detail='Memoriza'
 else if(s.phase==='play'||s.phase==='result'){
 if(done)detail='★ ¡Logrado!'
 else if(s.phase==='result')detail='Fin del reto'
 else if(s.kind===0)detail=count?'¡Al corral!':'Guía al rebaño'
 else if(s.kind===1)detail='Ve a la lámpara '+(s.target[count]+1)
 else if(action)detail=labels[s.kind][action.n]
 else detail='A jugar'
 if(action?.id===id&&!action.ok&&!done&&s.kind!==0)detail=action.n===-1?'¡Más rápido!':'✕ '+labels[s.kind][action.n]
 }
 const lost=s.lost?.[id]
 if(lost)detail='Derrota · '+lost
 else if(!done&&s.phase==='play'&&s.kind!==0&&s.lives)detail='♥'.repeat(s.lives[id])+' '+detail
 el.classList.toggle('miss',!!lost||action?.id===id&&!action.ok)
 el.classList.toggle('done',done)
 tag.textContent=detail;live.textContent=count+'/'+s.target.length
 })
}
function createBadge(panel,s,id){
 const i=s.players.findIndex(x=>x.id===id),el=document.createElement('div')
 el.className='playerLabel'
 el.style.setProperty('--user',playerColors[i])
 const name=document.createElement('strong'),live=document.createElement('b'),tag=document.createElement('span')
 name.textContent=(i+1)+' · '+s.players[i].name
 el.append(name,live,tag);panel.append(el)
 return {id,el,tag,live}
}
function lane(scene,panel,s,ids,i,total,radial){
 const rowCount=total>3?2:1,cols=Math.ceil(total/rowCount)
 const row=Math.floor(i/cols),ncols=Math.min(cols,total-row*cols)
 const scale=Math.min(19.7/(cols*8.87),9.67/(rowCount*7.36))
 const x=(i%cols-(ncols-1)/2)*8.94*scale
 const y=(.5-(row+.5)/rowCount)*9.72-.25*scale
 const p=group(scene,x,y*Math.cos(tilt),-y*Math.sin(tilt))
 p.scale.setScalar(scale)
 const players=ids.map(id=>s.players.findIndex(x=>x.id===id))
 const accent=playerColors[players[0]]
 island(p,s.kind,new T.Color(accent).getHex())
 const badges=ids.map(id=>createBadge(panel,s,id))
 const width=Math.min(19.45/cols,Math.max(8.1*scale,3))
 badges.forEach(({el},j)=>{
 const dx=(j-(ids.length-1)*.5)*width/ids.length
 el.style.left=(50+(x+dx)*5)+'%'
 el.style.width=(width*4.93/ids.length)+'%'
 el.style.top=(50-y*10+scale*21.7)+'%'
 })
 const people=players.map(index=>{
 const doll=avatar(s.players,index),o=group(p)
 o.add(doll)
 const blur=shadow(p,0,0,.731,.382)
 const base=ring(p,new T.Color(playerColors[index]).getHex(),0,.082,0,.645)
 return {o,doll,base,blur}
 })
 const l={p,ids,badges,start:s,radial,at:-100,people,move(i,x,z,jump,bow,size){
 const {o,doll,blur,base}=people[i],dx=x-o.position.x,dz=z-o.position.z
 const walking=Math.hypot(dx,dz)>.15
 const done=this.state.answers[this.ids[i]]==='ok'
 const error=this.action&&!this.action.ok&&this.action.id===this.ids[i]&&this.pulse>0
 o.position.x=T.MathUtils.damp(o.position.x,x,12,this.dt)
 o.position.z=T.MathUtils.damp(o.position.z,z,12,this.dt)
 o.position.y=jump+(done?.126*Math.abs(Math.sin(this.t*6)):0)
 o.scale.set(size,size*(1-bow*.4),size)
 o.rotation.z=error?.127*Math.sin(this.t*35):0
 doll.animate(this.t,walking,clamp(dx*.69,-1.33,1.33),bow)
 for(let m of [blur,base]){m.position.x=o.position.x;m.position.z=o.position.z}
 }}
 l.step=builders[s.kind](l)
 return l
}
export function arena(initial,stage,renderer,radial){
 if(initial.kind===5)return runningArena(initial,stage,renderer,radial)
 if(initial.kind>=6)return duelArena(initial,stage,renderer)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-10,10,5,-5,.1,120)
 const map=scenes[Math.floor(initial.kind/2)];map.offset.y=initial.kind%2?.001:.501
 scene.background=map
 camera.position.set(0,36*Math.sin(tilt),36*Math.cos(tilt));camera.lookAt(0,0,0)
 const key=new T.DirectionalLight(0xffe9cf,2.46),rim=new T.DirectionalLight(0xffda95,3.31)
 key.position.set(-4,7,5);rim.position.set(3,4,-4)
 scene.add(key,rim,new T.HemisphereLight(0xfff7ff,0xb394ff,1.63))
 const panel=document.createElement('div')
 panel.className='arenaPanel';stage.append(panel)
 const groups=initial.players.map(x=>[x.id])
 const lanes=groups.map((ids,i)=>lane(scene,panel,initial,ids,i,groups.length,radial))
 let state,seq=0,screenWidth=0
 function onHerd(round,herds){
   if(state?.kind===0&&state.round===round)for(const l of lanes){
     const h=herds[l.ids[0]]
     if(h?.cool>3.2&&(!l.herd||l.herd.cool<1))gesture('silbido',state.players.find(p=>p.id===l.ids[0]).character)
     l.herd=h
   }
 }
 function onWalkers(round,walkers){
   if(state?.kind===1&&state.round===round)for(const l of lanes)l.walker=walkers[l.ids[0]]
 }
 socket.on('walkers',onWalkers)
 socket.on('herds',onHerd)
 function update(s){
 state=s
 if(s.walkers)onWalkers(s.round,s.walkers)
 if(s.herds)onHerd(s.round,s.herds)
 if(s.action&&s.action.seq>seq){
 seq=s.action.seq
 const l=lanes.find(x=>x.ids.includes(s.action.id))
 if(l){
 l.at=performance.now()/1000;l.action=s.action
 if(s.kind===1&&s.action.ok){sound(660,0,.31,.036);sound(988,.08,.38,.033)}
 if(s.kind===2)sound(freq[s.action.n],0,.31,.045)
 }
 }
 for(const l of lanes){
   if(s.kind===0||s.phase!=='play'||!s.action||l.ids.includes(s.action.id))status(l,s)
 }
 }
 function frame(t,dt){
 const w=renderer.domElement.clientWidth
 if(w!==screenWidth){screenWidth=w;panel.style.width=w+'px';panel.style.height=w/2+'px'}
 const elapsed=performance.now()-startWatch-400
 const beat=state.beatMs||800
 const demo=elapsed>=0&&elapsed%beat<beat*.76?state.target[Math.floor(elapsed/beat)]:-1
 for(const l of lanes){
 l.t=t;l.dt=dt;l.state=state
 l.pulse=Math.sin(Math.PI*clamp((t-l.at)/.46,0,1))
 l.step(state,t,dt,demo)
 }
 renderer.render(scene,camera)
 }
 function close(){
 socket.off('walkers',onWalkers);socket.off('herds',onHerd);panel.remove()
 for(const l of lanes)for(const a of l.people)a.doll.removeFromParent()
 scene.traverse(o=>{if(o.isSprite&&o.material.map===radial)o.material.dispose()})
 }
 return {update,frame,close,round:initial.round}
}
function duelArena(initial,stage,renderer){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-11,11,5.5,-5.5,.1,80)
 cam.position.set(0,22,14);cam.lookAt(0,0,0)
 const k=initial.kind,theme=k-6
 const map=scenes[[0,2,1][theme]]
 map.offset.y=.001
 scene.background=map
 const key=new T.DirectionalLight(0xffe3a6,2.4)
 key.position.set(-5,9,4)
 scene.add(key,new T.HemisphereLight(0xfffaff,0xaaaaff,2))
 const floor=group(scene),accent=[0xffbc54,0xff8462,0x70efff][theme]
 disc(floor,[0x392856,0x692f32,0x19579c][theme],0,-.42,0,1,.8,1)
 disc(floor,ground([1,5,3][theme]),0,-.08,0,1,.15,1)
 ring(floor,accent,0,.01,0,.974).scale.z=.24
 for(let i=0;i<24;i++){
   const a=i*Math.PI/12,x=Math.cos(a),z=Math.sin(a)
   block(floor,accent,.86*x,.02,.86*z,.026,.02,i%3?.05:.12).rotation.y=-a-Math.PI/2
   if(i%3===0)block(floor,accent,.19*x,.01,.19*z,.014,.012,.25).rotation.y=-a+Math.PI/2
 }
 for(let side of [-1,1])for(let i=0;i<5;i++){
   const x=side*(6.6+.7*Math.sin(i*7)),z=i*2.75-5
   const p=group(scene,x,-1.9,z)
   p.scale.setScalar(.78+Math.cos(i*5)*.16)
   if(theme===0){
     disc(p,wood,0,0,0,.36,2,.36)
     disc(p,gold,0,1,0,.54,.21,.54)
     star(p,0xffdc75,0,1.64,0,.56)
   }else{
     for(let j=-1;j<=1;j++)shape(p,cone,j===0?accent:theme===2?0xaddfff:0x803337,j*.4,0,0,.55,1.5+Math.cos(i+j)*.8,.6).rotation.z=-j*.35
   }
 }
 const beam=group(scene)
 beam.visible=k===6
 const ray=block(beam,0xff410d,0,.24,0,10,.23,.28)
 block(beam,0xffed7c,0,.365,0,10,.04,.11)
 ball(beam,gold,0,.38,0,.44)
 const gust=group(scene)
 for(let i=0;i<7;i++){
   const z=(i-3)*1.18
   block(gust,white,0,.14,z,1.2,.03,.06)
   for(let j of [-1,1])block(gust,white,.42,.14,z+j*.12,.5,.04,.06).rotation.y=j*.52
 }
 const rocks=Array.from({length:12},()=>{
   const p=group(scene)
   ring(p,0xffeb66,0,.065,0,1.37)
   ring(p,0xff3222,0,.067,0,1.22)
   const stone=ball(p,0xff551d,0,0,0,.7)
   return {p,stone}
 })
 const panel=document.createElement('div')
 panel.className='arenaPanel duelPanel';stage.append(panel)
 const rigs=initial.players.map((p,i)=>{
   const o=group(scene),doll=avatar(initial.players,i)
   o.add(doll);doll.scale.setScalar(.68)
   const color=new T.Color(playerColors[i]).getHex()
   ring(o,color,0,.055,0,.55)
   const wave=ring(o,white,0,.24,0,1)
   const tag=text(o,String(i+1),0,2.28,0,.72,.66)
   const el=document.createElement('div')
   el.className='duelName';el.style.cssText='color:'+playerColors[i]+';top:'+(4+(i%5)*18)+'%;'+(i<5?'left':'right')+':1%'
   panel.append(el)
   return {doll,o,wave,tag,el}
 })
 let w=initial.world
 function receive(round,data){
   if(round!==initial.round)return
   data.bodies.forEach((b,i)=>{
     if(b.push>2.1&&!w.bodies[i].push)gesture('grunido',initial.players[i].character)
   })
   w=data
 }
 socket.on('world',receive)
 function update(g){
   w=g.world
   rigs.forEach(({el},i)=>{
     const b=w.bodies[i]
     el.textContent=(i+1)+' · '+initial.players[i].name+' '+(b.hp?'♥'.repeat(b.hp):'✕')
     el.style.opacity=b.hp?1:.55
   })
 }
 function frame(t,dt){
   const width=renderer.domElement.clientWidth
   panel.style.width=width+'px';panel.style.height=width/2+'px'
   floor.scale.set(w.r,1,w.r)
   beam.rotation.y=gust.rotation.y=-w.angle
   ray.scale.x=2*w.r;beam.children[1].scale.x=2*w.r
   gust.visible=k===8&&w.time>1&&Math.sin(w.time*2.4)>-.45
   gust.position.set(Math.cos(w.angle),0,Math.sin(w.angle)).multiplyScalar((w.time*6)%6-3)
   rocks.forEach(({p,stone},i)=>{
     const a=w.rocks[i];p.visible=!!a
     if(a){p.position.set(a.x,0,a.z);stone.position.y=Math.max(.12,a.left*4);stone.scale.setScalar(a.left<0?1.15:.55)}
   })
   rigs.forEach(({o,doll,wave,tag},i)=>{
     const b=w.bodies[i],dx=b.x-o.position.x,dz=b.z-o.position.z
     o.visible=b.hp>0
     o.position.lerp(new T.Vector3(b.x,0,b.z),1-Math.exp(-dt*30))
     doll.position.y=1.25*Math.sin(Math.PI*b.jump/.72)
     doll.visible=!b.guard||Math.sin(t*24)>-.4
     tag.position.y=2.28+doll.position.y
     doll.animate(t,Math.hypot(dx,dz)>.05,clamp(dx*4,-1.3,1.3),0)
     wave.visible=b.push>1.9;wave.scale.setScalar(.5+5*(2.25-b.push))
   })
   renderer.render(scene,cam)
 }
 function close(){
   socket.off('world',receive);panel.remove()
   for(const {doll} of rigs){doll.position.y=0;doll.visible=true;doll.scale.setScalar(1);doll.removeFromParent()}
 }
 return {update,frame,close,round:initial.round}
}

const bethlehem=sky.load('/art/belen.png')
bethlehem.colorSpace=T.SRGBColorSpace
bethlehem.repeat.y=.499
function trailSurface(grass){
 const c=document.createElement('canvas')
 c.width=512;c.height=512
 const ctx=c.getContext('2d')
 const fill=ctx.createLinearGradient(0,0,512,0)
 fill.addColorStop(0,grass?'#395537':'#a56342')
 fill.addColorStop(.2,grass?'#798840':'#d79557')
 fill.addColorStop(.5,grass?'#5d7636':'#eaba76')
 fill.addColorStop(.8,grass?'#788e43':'#d79557')
 fill.addColorStop(1,grass?'#465933':'#a56342')
 ctx.fillStyle=fill;ctx.fillRect(0,0,512,512)
 for(let i=0;i<29000;i++){
   const x=Math.random()*512,y=Math.random()*512
   ctx.fillStyle=['#fff9bc26','#35231524','#ffa23a1a'][i%3]
   ctx.fillRect(x,y,grass?2:Math.random()*6,grass?6:2)
 }
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.wrapT=T.RepeatWrapping;map.repeat.y=6
 map.anisotropy=4
 return new T.MeshStandardMaterial({map})
}
const sandTrack=trailSurface(false),grassTrack=trailSurface(true)
// Each team gets the same course and an independent chase camera.
function runningArena(initial,stage,renderer,radial){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,2,.1,85)
 scene.background=bethlehem
 scene.fog=new T.Fog(0xf1b78c,18,48)
 const sun=new T.DirectionalLight(0xffe3c0,2.22)
 sun.position.set(-5,8,-4)
 scene.add(sun,new T.HemisphereLight(0xfff3ef,0xffc29a,1.87))
 const panel=document.createElement('div')
 panel.className='arenaPanel';stage.append(panel)
 const path=group(scene)
 block(path,sandTrack,0,-.18,-14,8,.32,47)
 for(const side of [-1,1]){
   block(path,grassTrack,side*9,-.4,-14,10,.6,47)
   block(path,0xffda8b,side*3.76,0,-14,.13,.04,47)
 }
 const tiles=[]
 for(let i=0;i<14;i++){
   const tile=group(path)
   tiles.push(tile)
   for(const side of [-1,1]){
     block(tile,0xf4c786,side*1.18,.012,0,.064,.02,.93)
     block(tile,i%2?0xb16b3d:0xf3c277,side*4,.09,0,.31,.21,2.84)
     const x=side*(4.6+Math.sin(i*5)*.2)
     if(i%3===0){
       disc(tile,wood,x,1.22,0,.102,2.6)
       disc(tile,gold,x,2.46,0,.24,.14)
       ball(tile,0xffe195,x,2.78,0,.29,.38,.29)
       shape(tile,cone,0x763c43,x,3.18,0,.41,.36,.41)
       makeGlow(tile,radial,x,2.81,.16,0xffbd54,1.62)
     }else{
       ball(tile,0x6c8747,x,.16,0,.64,.48,.77)
       ball(tile,0x92a754,x+.34,.13,.42,.47,.36,.59)
       if(i%2)shape(tile,cone,0x285545,x+side*1.02,1.28,0,.74,3.88,.73)
     }
     const rock=block(tile,0xe6b577,side*(1.5+.8*Math.sin(i)),.008,.51,.52,.018,.22)
     rock.rotation.y=i*.57
   }
 }
 const obstacles=[group(scene),group(scene),group(scene)]
 const [rocks,branch,river]=obstacles
 for(let i=-4;i<=4;i++){
   const b=ball(rocks,i%2?0x815857:0xa87763,i*.89,.29,0,.62,.53,.48)
   b.rotation.z=Math.cos(i)*.27
   ball(rocks,0xe0a47b,i*.89,.64,.07,.36,.16,.29)
 }
 for(const side of [-1,1]){
   disc(branch,wood,side*3.83,1.45,0,.27,3.4)
   ball(branch,0x366a41,side*3.82,3.15,0,1.3,.94,.98)
 }
 disc(branch,wood,0,1.44,0,.24,8.35).rotation.z=Math.PI/2
 for(let i=-4;i<=4;i++)ball(branch,i%2?0x71983b:0x47803c,i*.84,1.84,0,.72,.45,.55)
 block(river,0x0989c5,0,.14,0,20,.24,3.8)
 for(let i=-9;i<=9;i++)block(river,0x86edff,i,.27,Math.sin(i*2)*1.27,.67,.03,.09)
 const bridge=group(river)
 for(let j=-5;j<=5;j++)block(bridge,j%2?0xbc7439:0xe89b4c,0,.33,.41*j,3.16,.19,.388)
 for(const side of [-1,1]){
   block(bridge,wood,1.53*side,.67,0,.12,.15,4.54)
   for(const z of [-2,0,2])disc(bridge,wood,side*1.53,.47,z,.1,1.11)
 }
 const gate=group(scene)
 for(const side of [-1,1])disc(gate,gold,side*3.58,2.45,0,.16,5)
 block(gate,0x322150,0,4.42,0,7.3,1.1,.23)
 text(gate,'BELÉN',0,4.42,.52,3.6,1.08)
 for(const side of [-1,1])star(gate,gold,side*2.53,4.43,.34,.42)
 const teams=Carrera.groups(initial)
 const cols=Math.min(teams.length,teams.length<=4?2:teams.length<=6?3:teams.length<=8?4:5)
 const rows=Math.ceil(teams.length/cols)
 const lanes=teams.map((ids,i)=>{
   const root=group(scene)
   const runners=ids.map((id,j)=>{
     const idx=initial.players.findIndex(x=>x.id===id)
     const doll=avatar(initial.players,idx),body=group(root)
     body.add(doll)
     const shade=shadow(root,0,0,.54,.36)
     const base=ring(root,new T.Color(playerColors[idx]).getHex(),0,.04,0,.55)
     return {body,doll,shade,base}
   })
   const el=document.createElement('div')
   el.className='runLane'
   const row=Math.floor(i/cols),size=Math.min(cols,teams.length-row*cols)
   const x=(i%cols)/size,y=row/rows
   el.style.cssText='left:'+x*100+'%;top:'+y*100+'%;width:'+100/size+'%;height:'+100/rows+'%'
   el.innerHTML='<div><strong></strong><b></b></div><span></span><i></i>'
   panel.append(el)
   root.visible=false
   return {ids,root,runners,el,x,y,size,tip:el.querySelector('span'),bar:el.querySelector('i')}
 })
 let g
 function update(s){
   g=s
   for(const l of lanes){
     const r=g.runs[l.ids[0]],id=l.ids[r.step%l.ids.length]
     const idx=g.players.findIndex(p=>p.id===id)
     l.el.querySelector('strong').textContent=r.end==null?g.players[idx].name:l.ids.map(key=>g.players.find(p=>p.id===key).name).join(' + ')
     l.el.style.setProperty('--user',playerColors[idx])
     l.el.querySelector('b').textContent='♥'.repeat(g.lives[id])+'  '+r.step+'/'+g.target.length
   }
 }
 function frame(t){
   const w=renderer.domElement.clientWidth,h=w/2
   panel.style.width=w+'px';panel.style.height=h+'px'
   const time=runTime(g)
   renderer.setScissorTest(true)
   for(const l of lanes){
     const r=g.runs[l.ids[0]],moving=g.phase==='play'&&r.end==null
     l.role=g.players.find(p=>p.id===l.ids[r.step%l.ids.length]).character
     if(g.phase==='play')runGesture(l,r,time)
     const elapsed=Math.min(time,r.end==null?Infinity:r.end+1100)
     const pose=Carrera.pose(r,elapsed),pace=27/g.interval
     const speed=elapsed*pace
     sandTrack.map.offset.y=grassTrack.map.offset.y=speed*6/47
     const width=w/l.size,height=h/rows
     const x=l.x*w,y=h-height-l.y*h
     renderer.setViewport(x,y,width,height);renderer.setScissor(x,y,width,height)
     camera.aspect=width/height
     camera.position.set(pose.x*.37,5,Math.max(8.4,7.15/camera.aspect))
     camera.lookAt(0,1,-6)
     camera.updateProjectionMatrix()
     tiles.forEach((tile,i)=>tile.position.z=7-((3*i-speed%42+42)%42))
     const left=r.at-elapsed
     const last=r.hit!=null&&elapsed-r.hit<680
     const step=last?r.step-Number(r.ok):r.step
     const kind=g.target[step],z=(last?elapsed-r.hit:-left)*pace
     const hit=last&&!r.ok
     obstacles.forEach((o,i)=>{
       o.visible=i===kind&&(r.end==null||last)&&z<(i===1?1.6:4.3)
       o.position.z=z
     })
     bridge.position.x=g.bridges[step]*2
     gate.visible=r.step>=g.target.length-1&&!(r.end!=null&&!r.ok)
     gate.position.z=r.end!=null?-3:-(r.at-elapsed)*pace-3
     const deck=kind===2&&Math.abs(z)<2.35&&Math.abs(pose.x-bridge.position.x)<1.1 ? .43 : 0
     l.root.visible=true
     l.runners.forEach(({body,doll,base,shade},j)=>{
       const px=pose.x+(j-(l.ids.length-1)/2)*1.22
       body.position.set(px,pose.y+deck,0)
       body.rotation.y=g.phase==='land'?0:r.end!=null?Math.PI*(1-clamp((elapsed-r.end-420)/600,0,1)):Math.PI
       body.rotation.z=hit?.21*Math.sin(t*28):0
       body.scale.set(.72,.72*(1-.57*pose.low),.72)
       doll.animate(t*1.52,moving&&!pose.y,0,pose.low)
       base.position.set(px,.05+deck,0);shade.position.set(px,.035+deck,0)
       base.visible=j===r.step%l.ids.length
     })
     const now=left<=1210&&left>=220&&kind!==2
     const message=r.end!=null?Carrera.hint(g,r):last?(hit?'¡Choque! Inténtalo otra vez':'¡Bien!'):Carrera.hint(g,r)+(now?' · ¡Ahora!':'')
     if(l.tip.textContent!==message)l.tip.textContent=message
     l.tip.style.background=hit?'#932d3e':now||last?'#126447':'#101a38ed'
     l.bar.style.width=100*(r.end!=null?1:1-clamp(left/g.interval,0,1))+'%'
     renderer.render(scene,camera)
     l.root.visible=false
   }
   renderer.setScissorTest(false);renderer.setViewport(0,0,w,h)
 }
 function close(){
   panel.remove()
   for(const l of lanes)for(const {doll} of l.runners)doll.removeFromParent()
   scene.traverse(o=>{if(o.isSprite&&o.material.map===radial)o.material.dispose()})
 }
 return {update,frame,close,round:initial.round}
}
