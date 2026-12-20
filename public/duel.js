// Shared fixed-step simulation for the server and the offline exhibition.
const Duel=(()=>{
 function create(players,kind,level){
   const bodies=players.map(({id,team},i)=>{
     const a=2*Math.PI*i/players.length+.6
     return {id,team,x:3.5*Math.cos(a),z:3.5*Math.sin(a),vx:0,vz:0,hp:2,jump:0,cool:0,push:0,guard:0}
   })
   return {bodies,kind,level,time:0,r:5.1,angle:0,rocks:[],wave:0,next:1.3}
 }
 function tick(w,inputs,dt){
   w.time+=dt
   const {time:t,kind:k,level:l,bodies}=w
   const speed=.83+.14*l+t*.017
   w.angle+=dt*speed*(k===6?1.24:.67)
   w.r=Math.max(2.3,5.1-Math.max(0,t-3)*(k===8?.076:.032))
   if(k===7&&t>=w.next){
     w.next=t+1.65/speed
     const alive=bodies.filter(b=>b.hp)
     for(let i=0;i<Math.min(alive.length,3+l);i++){
       const b=alive[(w.wave+i)%alive.length]
       w.rocks.push({x:b.x,z:b.z,left:1.7-l*.16})
     }
     w.wave++
   }
   w.rocks=w.rocks.filter(a=>(a.left-=dt)>-.32)
   const live=bodies.filter(b=>b.hp)
   for(const b of live){
     const c=inputs.get(b.id)||{}
     for(const key of ['jump','cool','push','guard'])b[key]=Math.max(0,b[key]-dt)
     if(c.jump&&!b.jump&&!b.cool){b.jump=.72;b.cool=1.08}
     if(c.push&&!b.push){
       b.push=2.25
       for(const other of live){
         if(other.team===b.team||other.guard||other.jump>.12)continue
         const x=other.x-b.x,z=other.z-b.z,d=Math.hypot(x,z)
         if(d<2.25){
           other.vx+=13*(d?x/d:1);other.vz+=13*(d?z/d:0)
         }
       }
     }
     c.jump=c.push=false
   }
   for(const b of live){
     const c=inputs.get(b.id)||{},x=c.x||0,z=c.z||0,n=Math.max(1,Math.hypot(x,z))
     const ice=k===8,drag=Math.exp(-dt*(ice?3.7:6))
     b.vx*=drag;b.vz*=drag
     b.x+=(b.vx+4.5*x/n)*dt;b.z+=(b.vz+4.5*z/n)*dt
     const d=Math.hypot(b.x,b.z)
     const air=b.jump>.09&&b.jump<.67
     const beam=k===6&&t>1.4&&Math.abs(b.z*Math.cos(w.angle)-b.x*Math.sin(w.angle))<.43
     const hit=k===7&&w.rocks.some(a=>a.left<=0&&Math.hypot(a.x-b.x,a.z-b.z)<1.4)
     const gust=ice&&t>2&&Math.sin(t*2.4)>.35
     if(gust&&!air){b.vx+=Math.cos(w.angle)*dt*13*speed;b.vz+=Math.sin(w.angle)*dt*13*speed}
     if(d>w.r||(!b.guard&&!air&&(beam||hit))){
       if(!b.guard){b.hp--;b.guard=1.65}
       if(d>w.r){
         b.x*=.52;b.z*=.52;b.vx=b.vz=0
       }else{b.vx=-b.x;b.vz=-b.z}
     }
   }
 }
 function pilot(w){
   return new Map(w.bodies.map((b,i)=>{
     const a=w.time*(i?.95:-1.15)+i*2.4
     return [b.id,{x:2.5*Math.cos(a)-b.x,z:2.5*Math.sin(a)-b.z,jump:Math.sin(w.time*4+i)>.85,push:true}]
   }))
 }
 return {create,tick,pilot}
})()
if(typeof module!=='undefined')module.exports=Duel
