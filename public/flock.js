// The game server and the local exhibition use the same field coordinates.
const Herd = (()=>{
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
 function create(level){
  const spots=[
   [[-1.58,-.13],[1.47,-.46]],
   [[-2.03,-.22],[0,.12],[2.03,-.22]],
   [[-2.37,-.36],[-.88,.28],[.78,-.65],[2.35,.07]]
  ][level]
  return {x:0,z:-2.18,dir:0,running:false,sheep:spots.map(([x,z])=>({x,z,vx:0,vz:0,home:false})),count:0,cool:0,age:0}
 }
 function confine(p,w,h){
  const r=Math.hypot(p.x/w,p.z/h)
  if(r>1){p.x/=r;p.z/=r}
 }
 function tick(p,input,level,dt){
  const {x,z}=input,mag=Math.hypot(x,z)
  p.age+=dt
  p.running=mag>.07
  if(p.running){
   const d=4.68*dt/Math.max(1,mag)
   p.x+=x*d;p.z+=z*d
   confine(p,3.74,2.64)
   p.z=Math.min(1.51,p.z)
   p.dir=Math.atan2(x,z)
  }
  p.cool=Math.max(0,p.cool-dt)
  const whistle=input.whistle&&p.cool===0
  if(whistle)p.cool=3.4
  for(const [i,s] of p.sheep.entries()){
   if(s.home)continue
   const dx=s.x-p.x,dz=s.z-p.z,dist=Math.hypot(dx,dz)
   const flee=clamp((1.75-dist)*1.36,0,1)
   if(whistle&&dist<=2.24)s.boost=.94
   let vx,vz
   if(s.boost>0){
    s.boost-=dt
    const angle=Math.atan2(-s.x,1.98-s.z)
    vx=Math.sin(angle)*2.19;vz=Math.cos(angle)*2.19
   }else{
    // Flee from a nearby shepherd. A small inward bias keeps animals off the fence.
    const speed=(1.83+level*.18)*flee/Math.max(.14,dist)
    const drift=(.23+.066*level)*(1-flee)
    vx=dx*speed+drift*Math.sin(2*p.age+i*4.3)-s.x*(.06+flee*.13)
    vz=dz*speed+drift*Math.cos(1.73*p.age+i*2.4)+.26*flee
    for(const other of p.sheep){
     if(s===other||other.home)continue
     const ax=s.x-other.x,az=s.z-other.z
     const overlap=Math.max(0,.91-Math.hypot(ax,az))
     vx+=ax*overlap*3;vz+=az*overlap*3
    }
   }
   s.vx+=(vx-s.vx)*Math.min(1,9*dt)
   s.vz+=(vz-s.vz)*Math.min(1,9*dt)
   s.x+=s.vx*dt;s.z+=s.vz*dt
   confine(s,3.50,2.16)
   if(Math.abs(s.x)>2.82)s.x-=Math.sign(s.x)*dt*.74
   if(s.z< -1.52)s.z+=dt*.97
   if(s.z>1.14&&Math.abs(s.x)>1.56){s.z=1.14;s.x-=Math.sign(s.x)*dt*.77}
   if(s.z>=1.3&&Math.abs(s.x)<=1.56){
    s.home=true;s.vx=s.vz=0
    s.x=(p.count-(p.sheep.length-1)/2)*Math.min(1,3/p.sheep.length)
    s.z=1.84;p.count++
   }
  }
 }
 // Exhibition only: stand on the far side of the next sheep and follow it in.
 function pilot(p){
  const s=p.sheep.find(x=>!x.home)
  if(!s)return {x:0,z:0}
  const a=Math.atan2(s.x,s.z-2)
  const x=s.x+.77*Math.sin(a)-p.x,z=s.z+.77*Math.cos(a)-p.z
  return {x:x*1.8,z:z*1.8,whistle:Math.hypot(s.x-p.x,s.z-p.z)<1.18}
 }
 return {create,tick,pilot}
})()
if(typeof module!=='undefined')module.exports=Herd
