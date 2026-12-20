// Shared by the server and the local preview. All intervals are milliseconds.
const Timing={
 intro:20000, extra:15000, countdown:3000,
 round(kind,level,size){
   const seconds=[
     [50,45,40], [50,49,48], [30,27,24], [30,27,24], [30,27,24], [45,40,36]
   ]
   const beatMs=[1150,1000,850][level]
   const windowMs=kind===1?[8000,7000,6000][level]:0
   const watchMs=kind===4?8000:kind===2||kind===3?1200+beatMs*size:0
   return {duration:kind>=6?40000:seconds[kind][level]*1000,beatMs,windowMs,watchMs}
 }
}
if(typeof module!=='undefined')module.exports=Timing
