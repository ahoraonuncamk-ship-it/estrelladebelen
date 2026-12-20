const app=require('express')(), server=require('http').createServer(app),io=require('socket.io')(server,{maxHttpBufferSize:16384}),qr=require('qrcode'),crypto=require('crypto')
app.disable('x-powered-by')
app.use((req,res,next)=>{
 res.set('Referrer-Policy','no-referrer')
 res.set('X-Content-Type-Options','nosniff')
 if(req.path==='/'||req.path.endsWith('.html'))res.set('Cache-Control','no-store')
 next()
})
app.use(require('express').static(__dirname+'/public'))
app.use('/three',require('express').static(__dirname+'/node_modules/three/build'))
const ip=Object.values(require('os').networkInterfaces()).flat().find(i=>i.family==='IPv4'&&!i.internal)?.address
const delay=module.parent?.exports?.testDelay||((fn,t)=>setTimeout(fn,t))
const rooms=new Map(), rand=n=>crypto.randomInt(n)
const Herd=require('./public/flock')
const Lamps=require('./public/lamparas')
// Keep private controller credentials outside the broadcast game state.
const sessions=new WeakMap()
const inputs=new WeakMap()
const Duel=require('./public/duel')
const Carrera=require('./public/carrera')
const Timing=require('./public/tiempos')
const briefings=new WeakMap()
const controls=[3,3,4,9,6,3,0,0,0]
const characters=[7,0,2,1,8,5,6,9,4,3]
io.on('connection',s=>{
 let g,id,p,host=false
 function sync(){io.to(id).emit('state',g,Date.now())}
 function later(fn,t){delay(()=>{if(rooms.get(id)===g && fn()!==false)sync()},t)}
 function canStart(){return host&&g.phase==='lobby'&&g.players.length&&g.players.every(x=>x.team&&characters.includes(x.character)&&x.ready)}

 function next(){
 if(g.positions){
   g.champions=Object.keys(g.positions).map(Number).filter(team=>g.positions[team]===24)
   if(g.champions.length){g.pos=24;g.phase='end';return}
 }else if(g.pos>=24){g.phase='end';return}
 g.turn++;g.phase='ready'
 const order=[...new Set(g.players.map(x=>x.team))]
 g.active=order[g.turn%order.length]
 if(g.positions)g.pos=g.positions[g.active]
 }
 // Only the first crossing of a milestone plays its full narrative.
 function milestone(pos,done){
 if(pos>20||pos%5||pos<=g.chapter){done();return}
 g.chapter=pos;g.pos=pos
 if(pos===15){
   g.phase='cinema';g.beat=0
   function beat(){
    if(g.beat===8){done();return}
    g.beat++;later(beat,[3200,3200,3000,3200,3600,3500,8000,3800,11000][g.beat])
   }
   later(beat,3200)
 }else{g.phase='story';later(done,5000)}
 }
 function travel(n,done){
 const end=Math.min(24,g.pos+n)
 g.from=g.pos;g.to=end
 function step(){
 if(g.pos===end){if(end===24)next();else done();return}
 g.pos++;if(g.positions)g.positions[g.active]=g.pos
 g.phase='move'
 later(()=>milestone(g.pos,step),900)
 }
 step()
 }
 function settleRace(){
 g.changes={}
 for(const team of Object.keys(g.positions)){
   const members=g.players.filter(p=>p.team===Number(team))
   const wins=members.filter(p=>g.answers[p.id]==='ok').length
   const delta=wins===members.length?1:wins===0?-1:0
   const old=g.positions[team]
   g.positions[team]=Math.max(0,Math.min(24,old+delta))
   g.changes[team]=g.positions[team]-old
 }
 }
 function movementRound(round){
 const lamps=g.kind===1
 const controls=new Map()
 if(!lamps)g.herds={}
 for(const player of g.players){
   if(!lamps)g.herds[player.id]=Herd.create(g.level)
   controls.set(player.id,{x:0,z:0,at:0,whistle:false})
 }
 inputs.set(g,controls)
 let last=Date.now()
 const loop=setInterval(()=>{
   const now=Date.now()
   if(rooms.get(id)!==g||g.round!==round||g.phase!=='play'||now>=g.until){clearInterval(loop);return}
   const dt=Math.min(.10,(now-last)/1000);last=now
   let changed=false
   for(const [key,stick] of controls){
     if(g.answers[key]==='ok'||g.lost[key])continue
     if(now-stick.at>400)stick.x=stick.z=0
     if(lamps){
       const goal=g.lamps[g.target[g.answers[key]||0]]
       Lamps.tick(g.walkers[key],stick,dt,goal)
       continue
     }
     const herd=g.herds[key],old=herd.count
     Herd.tick(herd,stick,g.level,dt)
     stick.whistle=false
     if(herd.count!==old){
       g.answers[key]=herd.count===herd.sheep.length?'ok':herd.count
       g.action={seq:(g.action?.seq||0)+1,id:key,n:herd.count-1,ok:true}
       changed=true
     }
   }
   if(lamps){
     io.to(id).volatile.emit('walkers',round,g.walkers)
     return
   }
   io.to(id).volatile.emit('herds',round,g.herds)
   if(changed){
     sync()
     if(g.players.every(p=>g.answers[p.id]==='ok')){
       clearInterval(loop);later(()=>finish(round),1250)
     }
   }
 },50)
 }
 function battle(round){
 const sticks=new Map(g.players.map(p=>[p.id,{at:0}]))
 inputs.set(g,sticks)
 const world=g.world
 let last=Date.now()
 const timer=setInterval(()=>{
   const now=Date.now()
   if(rooms.get(id)!==g||g.round!==round||g.phase!=='play'){clearInterval(timer);return}
   for(const c of sticks.values())if(now-c.at>400)c.x=c.z=0
   const dt=Math.min(.12,(now-last)/1000);last=now
   for(let i=0;i<3;i++)Duel.tick(world,sticks,dt/3)
   let changed=false
   for(const b of world.bodies){
     if(b.hp===g.lives[b.id])continue
     changed=true;g.lives[b.id]=b.hp
     if(!b.hp)g.lost[b.id]='Eliminado'
   }
   const alive=world.bodies.filter(b=>b.hp)
   const competitive=g.mode!=='Cooperativa'&&new Set(g.players.map(x=>x.team)).size>1
   if(!alive.length||(competitive&&new Set(alive.map(b=>b.team)).size===1)||now>=g.until){
     clearInterval(timer);finish(round);sync();return
   }
   if(changed)sync()
   io.to(id).volatile.emit('world',round,world)
 },50)
 }
 function challenge(kind=g.duels?6+g.turn%3:(g.pos-1)%6){
 delete g.world;delete g.runs;delete g.bridges
 const round=g.round=(g.round||0)+1
 delete g.lamps;delete g.walkers;delete g.herds;delete g.changes;g.kind=kind;g.phase='land';g.answers={};g.moves={};g.links={};g.action=null
 const level=g.level=g.practice?1:Math.min(2,Math.floor(g.pos/8))
 g.lives=Object.fromEntries(g.players.map(x=>[x.id,2]))
 g.lost={};g.due={};g.bonus=0;g.penalty=0
 const seq=(n,m)=>Array.from({length:n},()=>rand(m))
 g.target=[Array.from({length:2+level},(_,i)=>i),[],seq(5+level,4),[],[0,1,2,3,4,5],seq(6+level,3)][kind]
 if(kind>=6){
   g.target=[0,1]
   g.world=Duel.create(g.players,kind,level)
   if(g.mode==='Cooperativa')for(const b of g.world.bodies)b.team=0
 }
 if(kind===1){
   g.lamps=Lamps.layout(6+level)
   g.walkers=Object.fromEntries(g.players.map(p=>[p.id,Lamps.create()]))
   g.target=g.lamps.map((_,i)=>i)
   for(let i=g.target.length-1;i>0;i--){
     const j=rand(i+1)
     ;[g.target[i],g.target[j]]=[g.target[j],g.target[i]]
   }
 }
 if(kind===3){
 let cell=rand(9),path=[cell]
 while(path.length<5+level){
 let choices=[cell-3,cell+3,cell%3?cell-1:-1,cell%3<2?cell+1:-1].filter(x=>x>=0&&x<9&&x!==path[path.length-2])
 cell=choices[rand(choices.length)];path.push(cell)
 }
 g.target=path
 }
 g.phrase=['Hoy les ha nacido un Salvador','Gloria a Dios en las alturas','Los pastores fueron hacia el pesebre'][rand(3)].split(' ')
 Object.assign(g,Timing.round(kind,level,g.target.length))
 delete g.until
 const stride=g.mode==='Individual'?1:2
 let roster=[...g.players].sort((a,b)=>a.team-b.team)
 for(let i=0;i<roster.length;i+=stride){
 let pair=roster.slice(i,i+stride).map(x=>x.id)
 for(let id of pair)g.links[id]=pair
 }
 if(kind===5){
   // Each stretch of the route contains all three types of obstacle.
   let bridge=rand(2)?1:-1
   for(let i=0;i<g.target.length;i+=3){
     const pool=[0,1,2]
     if(i&&g.target[i-1]===0)pool.reverse()
     for(let j=i;j<Math.min(i+3,g.target.length);j++){
       const options=pool.filter(n=>n!==g.target[j-1])
       const n=options[rand(options.length)]
       g.target[j]=n;pool.splice(pool.indexOf(n),1)
     }
   }
   g.bridges=g.target.map(k=>k===2?(bridge*=-1):0)
   Carrera.init(g)
 }
 g.order=[2,5,0,4,1,3]
 for(let i=5;i>0;i--){let j=rand(60)%(i+1);[g.order[i],g.order[j]]=[g.order[j],g.order[i]]}
 let introTimer
 function schedule(ms){
   clearTimeout(introTimer)
   g.introUntil=Date.now()+ms
   introTimer=delay(()=>{
     if(rooms.get(id)!==g||g.phase!=='land'||g.round!==round)return
     briefings.delete(g)
     delete g.introUntil
     if(g.watchMs){g.phase='watch';later(begin,g.watchMs)}
     else begin()
     sync()
   },ms,'intro')
 }
 briefings.set(g,schedule)
 schedule(Timing.intro)
 function begin(){
 g.phase='play';g.until=Date.now()+g.duration
 if(kind>=6)battle(round)
 if(kind===0||kind===1)movementRound(round)
 if(kind===5){
   const started=g.until-g.duration
   function check(){
     if(g.phase!=='play'||g.round!==round)return false
     const t=Date.now()-started
     const changed=Carrera.resolve(g,t)
     const next=Math.min(...Object.values(g.runs).filter(r=>r.end==null).map(r=>r.at))
     if(Number.isFinite(next))later(check,Math.max(1,next-t))
     else later(()=>finish(round),1200)
     return changed
   }
   later(check,g.interval)
 }else for(const x of g.players)arm(x.id)
 later(()=>finish(round),g.duration)
 }
 }
 function arm(who){
 if(!g.windowMs)return
 const round=g.round
 const token=g.due[who]=Date.now()+g.windowMs
 later(()=>{
 if(g.phase!=='play'||g.round!==round||g.due[who]!==token||Date.now()>=g.until||Date.now()<token)return false
 attempt(who,-1)
 },g.windowMs+1)
 }
 function attempt(who,n){
 const a=g.answers[who]||0,ids=[who]
 const ok=n===g.target[a]
 delete g.due[who]
 const updated=ok?a+1:([2,3,4].includes(g.kind)?0:a)
 for(const id of ids){
 if(!ok&&--g.lives[id]<=0)g.lost[id]=n===-1?'Sin reacción':'Sin vidas'
 g.answers[id]=updated===g.target.length?'ok':updated
 }
 if(ok&&g.kind===1){
 ;(g.moves[who]??=[]).push(n)
 }
 if(!g.lost[who]&&g.answers[who]!=='ok')arm(ids[updated%ids.length])
 g.action={seq:(g.action?.seq||0)+1,id:who,n,ok}
 if(g.players.every(x=>g.answers[x.id]==='ok'||g.lost[x.id])){
 const round=g.round
 later(()=>finish(round),1250)
 }
 }
 function finish(round){
 if(g.round!==round||g.phase!=='play')return false
 if(g.world)for(const b of g.world.bodies)if(b.hp)g.answers[b.id]='ok'
 const winners=g.players.filter(x=>g.answers[x.id]==='ok')
 for(const x of g.players)if(g.answers[x.id]!=='ok'&&!g.lost[x.id])g.lost[x.id]='Tiempo agotado'
 g.due={}
 if(!g.practice)for(const x of winners){
   x.points++;x.coins+=10
   if(++x.small===3){x.small=0;x.stars++}
 }
 g.bonus=Math.min(2,new Set(winners.map(x=>x.team)).size)
 if(g.positions)settleRace()
 else if(!winners.length&&!g.practice)g.penalty=g.pos%5===0?0:1
 g.phase='result'
 later(()=>{
 if(g.positions){
   g.pos=g.positions[g.active]
   g.phase='adjust'
   later(()=>milestone(Math.max(...Object.values(g.positions)),next),1900)
   return
 }
 if(g.penalty){g.pos--;g.phase='back';later(next,1250);return}
 if(!g.practice)return travel(g.bonus,next)
 g.phase='lobby';g.practice=false;g.turn=-1
 g.players=g.players.filter(x=>sessions.get(x)?.online)
 for(let x of g.players){x.ready=false;if(!g.players.some(y=>y.id===x.want))x.want=null}
 regroup()
 return false
 },3500)
 }
 s.on('create',async origin=>{
 if(g||typeof origin!=='string'||origin.length>255||!/^https?:\/\/[\w.:-]+$/.test(origin))return
 host=true;id=crypto.randomBytes(12).toString('hex')
 g={phase:'lobby',mode:'Cooperativa',players:[],pos:0,turn:-1,id};rooms.set(id,g);s.join(id)
 let url=(process.env.PUBLIC_URL||origin.replace(/localhost|127\.0\.0\.1/,ip||'localhost')).replace(/\/$/,'')+'/?s='+id
 s.emit('invite',{url,img:await qr.toDataURL(url,{margin:2})});sync()
 })

 function regroup(){
 let n=0
 for(let x of g.players)x.team=0
 for(let x of g.players){
 if(x.team)continue
 if(g.mode!=='Parejas'){x.team=++n;continue}
 let y=g.players.find(y=>y.id===x.want&&y.want===x.id)
 if(y)x.team=y.team=++n
 }
 for(const x of g.players)if(!x.team)x.ready=false
 sync()
 }
 s.on('mode',mode=>{
 if(!host||g.phase!=='lobby'||!['Individual','Cooperativa','Parejas'].includes(mode)||mode===g.mode)return
 g.mode=mode;for(let x of g.players){x.want=null;x.ready=false}
 regroup()
 })
 s.on('partner',who=>{
 if(!p||g.phase!=='lobby'||g.mode!=='Parejas')return
 if(who!==null&&!g.players.some(x=>x!==p&&x.id===who&&!x.team))return
 if(p.team)for(let x of g.players)if(x.want===p.id)x.want=null
 p.want=who;regroup()
 })
 s.on('join',(code,name)=>{
 let r=rooms.get(code)
 if(g||!r||r.phase!=='lobby'||r.players.length>=10)return s.emit('errorMsg','Sala cerrada o completa.')
 name=typeof name==='string'?name.trim().slice(0,16):''
 if(!name||r.players.some(x=>x.name.toLowerCase()===name.toLowerCase()))return s.emit('errorMsg','Elige un nombre disponible.')
 id=code;g=r;p={name,points:0,coins:0,small:0,stars:0,id:s.id,character:null,ready:false};const token=crypto.randomUUID()
 sessions.set(p,{token,online:true})
 s.emit('controller',p.id,token)
 g.players.push(p);s.join(id);regroup()
 })
 s.on('resume',(code,token)=>{
 if(g||typeof token!=='string')return
 const room=rooms.get(code)
 const player=room?.players.find(x=>sessions.get(x)?.token===token)
 if(!player)return s.emit('expired')
 const session=sessions.get(player)
 if(session.online)return s.emit('busy')
 session.online=true
 id=code;g=room;p=player
 s.join(id)
 s.emit('controller',p.id,token)
 s.emit('state',g,Date.now())
 })
 s.on('character',n=>{
 if(!p||g.phase!=='lobby'||(n!==null&&!characters.includes(n))||p.character===n)return
 const owner=n===null?null:g.players.find(x=>x.character===n)
 if(owner)return s.emit('characterBusy',n,owner.name)
 p.character=n;p.ready=false
 sync()
 })
 s.on('ready',value=>{
 if(!p||g.phase!=='lobby'||typeof value!=='boolean'||p.ready===value)return
 if(value&&(!p.team||!characters.includes(p.character)))return
 p.ready=value;sync()
 })
 s.on('start',circuit=>{if(canStart()){
 g.duels=circuit==='duels'
 g.chapter=0
 if(g.mode!=='Cooperativa')g.positions=Object.fromEntries(g.players.map(x=>[x.team,0]))
 next();g.phase='story';later(()=>g.phase='ready',5000);sync()}})
 s.on('briefing',(round,action)=>{
   if(!host||g.phase!=='land'||round!==g.round||!briefings.has(g))return
   const left=g.introUntil-Date.now()
   if(left<=0)return
   if(action==='extra')briefings.get(g)(Math.min(120000,left+Timing.extra))
   else if(action==='start'&&left>Timing.countdown)briefings.get(g)(Timing.countdown)
   else return
   sync()
 })
 s.on('practice',kind=>{
 if(!canStart()||!Number.isInteger(kind)||kind<0||kind>=controls.length)return
 g.practice=true;g.turn=-2-(g.round||0);challenge(kind);sync()
 })
 s.on('roll',()=>{
 if(!g||g.phase!=='ready'||(!host&&p?.team!==g.active))return
 g.phase='dice';g.die=1+rand(6);sync()
 later(()=>{g.phase='number';later(()=>travel(g.die,challenge),2600)},1600)
 })

 s.on('stick',(round,x,z,whistle)=>{
 if(!p||g.phase!=='play'||(g.kind>1&&g.kind<6)||round!==g.round||g.answers[p.id]==='ok'||g.lost[p.id])return
 if(![x,z].every(n=>Number.isFinite(n)&&Math.abs(n)<=1))return
 const stick=inputs.get(g)?.get(p.id)
 if(!stick)return
 stick.x=x;stick.z=z;stick.at=Date.now()
 if(g.kind===1){
   const goal=g.target[g.answers[p.id]||0]
   if(whistle==='light'&&stick.at<g.until&&stick.at<g.due[p.id]&&Lamps.near(g.walkers[p.id],g.lamps[goal])){
     attempt(p.id,goal)
     sync()
   }
   return
 }
 if(whistle===true)stick.whistle=true
 if(whistle==='jump'||whistle==='push')stick[whistle]=true
 })
 s.on('run',(round,attempt,action)=>{
   if(!p||g.phase!=='play'||g.kind!==5||g.round!==round||Date.now()>=g.until)return
   if(Carrera.input(g,p.id,action,attempt,Date.now()-g.until+g.duration))sync()
 })
 s.on('pick',(n,turn)=>{
 if(!p||g.phase!=='play'||turn!==g.turn||!Number.isInteger(n)||n<0||n>=controls[g.kind]||Date.now()>g.until||g.answers[p.id]==='ok')return
 if(g.kind<=1||g.kind===5||g.lost[p.id])return
 if(g.windowMs&&Date.now()>=g.due[p.id])return
 attempt(p.id,n);sync()
 })
 s.on('disconnect',()=>{if(host){rooms.delete(id);io.to(id).emit('closed')}
 else if(p){sessions.get(p).online=false;if(g.phase==='lobby'){g.players=g.players.filter(x=>x!==p);for(let x of g.players)if(x.want===p.id)x.want=null;regroup()}}})
})
server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('http://localhost:'+server.address().port))
module.exports=server


