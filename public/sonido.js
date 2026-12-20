// Host soundtrack. Controllers only play their own feedback and memory cues.
let audio,quiet=false,fxBus,bed,voice,track='',speechId=0,speaking=false
let musicLevel=.62
const buffers=new Map()
function soundOn(){
 if(quiet||!window.AudioContext)return
 if(!audio){
   audio=new AudioContext()
   fxBus=audio.createGain()
   fxBus.connect(audio.destination)
 }
 if(audio.state==='suspended')audio.resume().then(()=>score(current))
 if(!code)score(current)
}
document.addEventListener('click',soundOn,true)
function sound(hz,when=0,len=.38,vol=.09,type='sine',attack=.025){
 if(!audio||quiet)return
 const t=audio.currentTime+when,o=audio.createOscillator(),v=audio.createGain()
 o.type=type;o.frequency.value=hz
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+attack);v.gain.exponentialRampToValueAtTime(.0001,t+len)
 o.connect(v).connect(fxBus);o.start(t);o.stop(t+len+.02)
}
function clip(path){
 if(!buffers.has(path)){
   const loading=fetch(path).then(r=>{
     if(!r.ok)throw Error('No se pudo cargar '+path)
     return r.arrayBuffer()
   }).then(bytes=>audio.decodeAudioData(bytes)).catch(e=>{buffers.delete(path);throw e})
   buffers.set(path,loading)
   // Avoid retaining every uncompressed song during a long game.
   const songs=[...buffers.keys()].filter(k=>k.startsWith('/musica/'))
   if(songs.length>3)buffers.delete(songs[0])
 }
 return buffers.get(path)
}
function song(g){
 if(!g||g.phase==='watch'||g.phase==='result')return ''
 if(g.phase==='cinema')return g.beat===8?'belen':'pastores'
 if(g.phase==='end')return 'belen'
 if(g.phase==='story')return 'pastores'
 if(g.phase==='land')return 'caravana'
 if(g.phase==='play')return ['senderos','faro','','','','senderos','faro','meteoros','hielo'][g.kind]
 return 'caravana'
}
function mixMusic(){
 if(!bed)return
 const level=musicLevel*(speaking ? .15 : current?.phase==='land' ? .45 : .76)
 bed.gain.gain.setTargetAtTime(level,audio.currentTime,speaking ? .035 : .18)
}
function score(g){
 if(code||!audio||quiet||audio.state!=='running'||!g)return
 const name=song(g)
 if(name===track)return
 track=name
 if(bed){
   const t=audio.currentTime
   const fade=name ? .09 : .025
   bed.gain.gain.setTargetAtTime(0,t,fade)
   bed.source.stop(t+fade*5)
   bed=null
 }
 if(!name)return
 clip('/musica/'+name+'.mp3').then(buffer=>{
   if(quiet||name!==track||bed)return
   const source=audio.createBufferSource(),gain=audio.createGain()
   source.buffer=buffer;source.loop=true;gain.gain.value=0
   source.connect(gain).connect(audio.destination)
   bed={source,gain}
   source.start()
   mixMusic()
 }).catch(console.warn)
}
function stopVoice(){
 stopGesture()
 speechId++
 if(voice){voice.stop();voice=null}
 window.speechSynthesis?.cancel()
 speaking=false;mixMusic()
}
async function speak(line,mood='normal'){
 if(code||quiet||!audio)return
 stopVoice()
 const id=speechId
 const done=()=>{
   if(id!==speechId)return
   voice=null;speaking=false;mixMusic()
 }
 speaking=true;mixMusic()
 try{
   const file=locucion[line]
   if(!file)throw Error('Frase nueva')
   const buffer=await clip('/voces/'+file+'.mp3')
   if(id!==speechId||quiet)return
   voice=audio.createBufferSource();voice.buffer=buffer
   voice.connect(audio.destination);voice.onended=done;voice.start()
 }catch{
   if(id!==speechId||quiet)return
   const synth=window.speechSynthesis
   const voices=synth?.getVoices()||[]
   const fallback=['es-419','es-MX','es-US','es-CO','es-PE'].map(lang=>voices.find(v=>v.lang===lang)).find(Boolean)
   if(!fallback){done();return}
   const phrase=new SpeechSynthesisUtterance(line)
   phrase.lang=fallback.lang;phrase.voice=fallback
   phrase.rate=mood==='joy'?1.08:1.02
   phrase.onend=phrase.onerror=done
   synth.speak(phrase)
 }
}
function stopCues(){
 stopVoice()
 if(fxBus){
   fxBus.disconnect()
   fxBus=audio.createGain()
   fxBus.connect(audio.destination)
 }
}
function installSoundControls(){
 const panel=document.createElement('div')
 panel.id='audioSwitch'
 panel.innerHTML='<button>♫ Activar sonido</button><input type="range" min="0" max="100" value="62" aria-label="Volumen de la música" title="Volumen de la música">'
 const mute=panel.querySelector('button'),volume=panel.querySelector('input')
 function label(){
   mute.textContent=quiet||!audio?'♫ Activar sonido':'♫ Silenciar'
   mute.setAttribute('aria-pressed',String(!!audio&&!quiet))
 }
 document.addEventListener('click',e=>{if(e.target!==mute)label()},true)
 volume.oninput=()=>{
   musicLevel=Number(volume.value)/100
   soundOn();mixMusic();label()
 }
 mute.onclick=()=>{
   quiet=mute.getAttribute('aria-pressed')==='true'
   if(quiet){
     stopCues()
     audio?.suspend()
   }else{
     soundOn()
     if(current?.phase==='land'&&rulesDeadline-performance.now()>17000)narrateRules(current)
   }
   label()
 }
 document.querySelector('header').append(panel)
}

// One vocal at a time. Never compete with the narrator or the memory cues.
let gestureNode,gestureSerial=0,gestureUntil=0
function stopGesture(){
 gestureSerial++
 if(gestureNode){gestureNode.stop();gestureNode=null}
 gestureUntil=0
}
async function gesture(name,role=4,priority=false){
 if(!audio||quiet||speaking||audio.state!=='running'||current?.phase==='watch')return
 if(!priority&&performance.now()<gestureUntil)return
 stopGesture()
 const ticket=gestureSerial
 gestureUntil=performance.now()+700
 try{
   const buffer=await clip('/gestos/'+name+'.mp3')
   if(quiet||speaking||ticket!==gestureSerial||current?.phase==='watch')return
   const node=audio.createBufferSource(),gain=audio.createGain()
   gestureNode=node
   const pitch=[.84,.93,1.04,.8,1.16,1.09,.89,1.15,.96,.86][role]||1
   node.buffer=buffer
   node.playbackRate.value=name==='tarareo'?1:pitch*(.98+Math.random()*.04)
   gain.gain.value=({silbido:.35,shhh:.4,grito:.48,jadeo:.5,llanto:.47})[name]||.67
   node.connect(gain).connect(fxBus)
   node.start()
   gestureUntil=performance.now()+buffer.duration*1000/node.playbackRate.value+420
 }catch(e){console.warn(e)}
}
function sceneGesture(g){
 if(code||quiet)return
 const phase=g.phase,beat=g.beat,round=g.round
 const active=g.players.find(p=>p.team===g.active)?.character
 function after(ms,name,role){
   setTimeout(()=>{
     if(current?.phase===phase&&current.round===round&&current.beat===beat)gesture(name,role)
   },ms)
 }
 if(phase==='result'){
   const winner=g.players.find(p=>g.answers[p.id]==='ok')
   after(winner?.small===0&&!g.practice?2300:1600,winner?'risa':'llanto',winner?.character??g.players[0]?.character)
 }
 if(phase==='ready'&&g.turn===0)after(450,'carraspeo',active)
 if(phase==='cinema'&&beat===1)after(1560,'shhh',7)
 if(phase==='cinema'&&beat===3)after(1650,'suspiro',8)
 if(phase==='story'&&g.pos===0)after(2700,'tarareo',active)
 if(phase==='end')after(2300,'risa',active)
}
function runGesture(l,r,t){
 if(l.lastMove!==r.since){
   l.lastMove=r.since
   if(r.since>=0&&t-r.since<500)gesture(r.move==='jump'?'grunido':'suspiro',l.role)
 }
 if(l.lastHit!==r.hit){
   l.lastHit=r.hit
   if(!r.ok)gesture(r.end!=null?'grito':'gemido',l.role,true)
   else if(r.end!=null)gesture('risa',l.role)
   else if(r.step%2===0)gesture('jadeo',l.role)
 }
}
