// The server, 3D stage, radar and demo share the same coordinates and reach.
const Lamps=(()=>{
 const reach=1.12
 function layout(size){
   return Array.from({length:size},(_,i)=>{
     const angle=i*2*Math.PI/size
     return {x:3.02*Math.sin(angle),z:-2.14*Math.cos(angle)}
   })
 }
 function create(){return {x:0,z:0,dir:0}}
 function near(p,lamp){
   return !!lamp&&Math.hypot(p.x-lamp.x,p.z-lamp.z)<=reach
 }
 function tick(p,stick,dt,goal){
   const {x,z}=stick
   const magnitude=Math.hypot(x,z)
   if(magnitude<.08)return
   const step=dt*(near(p,goal)?2.45:4.75)/Math.max(1,magnitude)
   p.x+=x*step;p.z+=z*step
   const radius=Math.max(1,Math.hypot(p.x/3.57,p.z/2.6))
   p.x/=radius;p.z/=radius
   p.dir=Math.atan2(x,z)
 }
 function pilot(p,lamp){
   const dx=lamp.x-p.x,dz=lamp.z-p.z,d=Math.hypot(dx,dz)
   return d<.87?{x:0,z:0,light:true}:{x:dx/d,z:dz/d,light:false}
 }
 return {reach,layout,create,near,tick,pilot}
})()
if(typeof module!=='undefined')module.exports=Lamps
