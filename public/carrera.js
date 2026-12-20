// The server and both displays use the same clock, foot height and lane position.
// Times are milliseconds since the start of play. Coordinates are in track units.
const Carrera=(()=>{
 const clamp=x=>Math.max(0,Math.min(1,x))
 const groups=g=>g.players.filter(p=>g.links[p.id][0]===p.id).map(p=>g.links[p.id])
 function init(g){
   g.runs={}
   g.interval=Math.floor((g.duration-600)/(g.target.length+1))
   for(const ids of groups(g))g.runs[ids[0]]={step:0,attempt:0,at:g.interval,move:'',since:-2000,x:0,to:0,steer:-2000}
 }
 function pose(r,t){
   const u=clamp((t-r.since)/1440)
   const d=clamp((t-r.steer)/440)
   return {x:r.x+(r.to-r.x)*d*d*(3-2*d),y:r.move==='jump'?6.8*u*(1-u):0,
     low:r.move==='slide'?Math.min(1,6*u,6*(1-u)):0}
 }
 function input(g,id,action,attempt,t){
   const team=g.links[id],r=g.runs[team[0]]
   if(r.end!=null||r.at<=t||r.attempt!==attempt||id!==team[r.step%team.length])return false
   if(action==='left'||action==='right'){
     const to=action==='left'?-2:2
     if(r.to===to||t-r.steer<120)return false
     r.x=pose(r,t).x;r.to=to;r.steer=t
   }else if(action==='jump'||action==='slide'){
     if(t-r.since<1500)return false
     r.move=action;r.since=t
   }else return false
   return true
 }
 function resolve(g,t){
   let changed=false
   for(const team of groups(g)){
     const r=g.runs[team[0]]
     if(r.end!=null||t<r.at)continue
     const kind=g.target[r.step],id=team[r.step%team.length],p=pose(r,r.at)
     const ok=kind===0?p.y>=.86:kind===1?p.low>=.72:Math.abs(p.x-g.bridges[r.step]*2)<.68
     r.hit=r.at;r.ok=ok;r.attempt++
     if(ok)r.step++
     for(const key of team){
       if(!ok&&--g.lives[key]===0)g.lost[key]='Sin vidas'
       g.answers[key]=r.step===g.target.length?'ok':r.step
     }
     if(g.lost[id]||g.answers[id]==='ok')r.end=r.at
     r.at+=g.interval
     g.action={seq:(g.action?.seq||0)+1,id,n:kind,ok}
     changed=true
   }
   return changed
 }
 function hint(g,r){
   if(r.end!=null)return r.ok?'¡Llegaste a Belén!':'Sin vidas'
   return ['Roca · Salta','Rama · Deslízate',g.bridges[r.step]<0?'Puente ← izquierda':'Puente → derecha'][g.target[r.step]]
 }
 function pilot(g,id,t){
   const ids=g.links[id],r=g.runs[ids[0]]
   if(r.end!=null||id!==ids[r.step%ids.length]||r.at-t>820||r.at-t<=0)return
   return ['jump','slide',g.bridges[r.step]<0?'left':'right'][g.target[r.step]]
 }
 return {groups,init,pose,input,resolve,hint,pilot}
})()
if(typeof module!=='undefined')module.exports=Carrera
