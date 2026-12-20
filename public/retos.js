const games=['🐑 Reúne el rebaño','🏮 Enciende las lámparas','🎵 Melodía celestial','🌟 Sigue la luz','🧩 El mensaje del ángel','🤝 Juntos hacia Belén','🔥 El faro de Oriente','☄️ Cañón de meteoros','❄️ Témpano del norte']
const instructions=['Muévete detrás de las ovejas y guíalas al corral de abajo. Silba de cerca para empujarlas.','Camina hacia la flecha dorada y pulsa A para encender la lámpara.','Repite la melodía de memoria. Un fallo reinicia la serie.','Recuerda el sendero y repite los pasos. Un fallo te devuelve al inicio.','Memoriza el anuncio y ordena sus palabras. Un error reinicia la frase.','Corre hacia Belén. Salta, deslízate y dirige la carrera hacia el puente.','Salta el rayo giratorio. Empuja a tus rivales fuera del círculo.','Esquiva los círculos rojos antes del impacto. Empuja a tus rivales hacia ellos.','Camina contra las ráfagas blancas. Salta para esquivar el viento y evita el borde.']
const levels=['Inicial','Avanzado','Experto']
const captions=['Los pastores descansan junto al fuego.','Las ovejas duermen bajo las estrellas.','El viento agita la hierba.','Una luz dorada ilumina las montañas.','¡Un ángel del Señor aparece ante ellos!','Los pastores se llenan de temor y asombro.','No tengan miedo. Hoy, en la ciudad de David, les ha nacido un Salvador, que es Cristo el Señor.','Una multitud de ángeles se une al mensajero.','¡Gloria a Dios en las alturas y paz en la tierra!']
const notes=['Do','Mi','Sol','La'],freq=[261.63,329.63,392,440],words=['Hoy','les','ha','nacido','un','Salvador']
let stamp='',startWatch=0,lastCry=0
function cues(g){
 reaction(g)
 if(g.phase==='land')words.splice(0,6,...(g.phrase||['Hoy','les','ha','nacido','un','Salvador']))
 let key=[g.turn,g.phase,g.phase==='cinema'?g.beat:g.pos].join('/')
 if(stamp===key)return
 stamp=key
 score(g)
 dialogue(g)
 sceneGesture(g)
 if(g.phase==='result'&&!code){const won=Object.values(g.answers).includes('ok');(won?[523,659,784,1047]:[349,294,220]).forEach((n,i)=>sound(n,i*.14,.57))}
 if(g.phase==='number')speak('¡Salió el '+g.die+'!')
 if(g.phase==='move'&&!code)sound(370+g.pos*19)
 if(g.phase==='land')narrateRules(g)
 if(!code&&['watch','play'].includes(g.phase))stopVoice()
 if(g.phase==='play'&&g.kind===5)speak(Carrera.groups(g).some(ids=>ids.length>1)?'¡Vamos juntos!':'¡A correr!','joy')
 if(g.phase==='cinema'&&!code){
 if(g.beat===6||g.beat===8)speak(captions[g.beat],g.beat===8?'joy':'normal',4)
 
 if(g.beat===4)[523,659,784,1047].forEach((n,i)=>sound(n,i*.31,2))
 }
 if(g.phase==='watch'){
 startWatch=performance.now()
 if(g.kind!==4)g.target.forEach((n,i)=>sound(g.kind===2?freq[n]:540+n*34,.4+i*(g.beatMs||800)/1000,.47))
 }
}
const playerColors=['#61e8fb','#ff9973','#df9aff','#ffe365','#6ff7ad','#ff91be','#a2b6ff','#fbb772','#91ffed','#e3ff85']
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;')
function choose(n){
 const g=current
 if(g.phase!=='play')return
 if(g.kind===2)sound(freq[n])
 else sound(n===g.target[g.answers[controllerId]||0]?760:170)
 socket.emit('pick',n,g.turn)
}
function mini(g,me){
 const k=g.kind,a=g.answers[controllerId]||0,m=k===0&&a!=='ok'&&a%3===0?[]:g.moves[controllerId]||[],watch=g.phase==='watch'
 const size=g.target.length,level=levels[g.level??0],lives=g.lives?.[controllerId]??2
 const failed=g.action?.id===controllerId&&!g.action.ok
 const loss=g.lost?.[controllerId]
 const heading='<h2>'+games[k]+'</h2>'
 const timer=watch?'<b>Memoriza</b>':g.phase==='play'?'<b id="time"></b>':''
 const total=Object.values(g.answers).filter(x=>x==='ok').length
 if(k>=6){
   const left=g.world.bodies.filter(b=>b.hp).length
   if(!code)return heading+timer+'<p>'+instructions[k]+' · '+left+' en juego'+'</p>'
   const player=g.players.indexOf(me)
   const label='<div class="controlName" style="--user:'+playerColors[player]+'">'+faceIcon(me)+(player+1)+' · '+esc(me.name)+'</div>'
   if(loss)return label+'<h2>Eliminado</h2><p>Vuelves en el siguiente reto.</p>'
   return label+heading+timer+' <b id="hearts"></b><canvas id="radar" width="360" height="250"></canvas><p>'+instructions[k]+'</p><div class="drive"><div id="stick" aria-label="Joystick"><span></span></div><div class="actions"><button id="whistle">A · Saltar</button><button id="push">B · Empujar</button></div></div>'
 }
 if(!code&&k===5)return heading+timer+'<p>A · Saltar &nbsp; B · Deslizarse &nbsp; Palanca · Cruzar por el puente</p>'
 if(!code){
 const lamps=k===1?' · '+instructions[1]:''
 const status=watch?(k===4?words.join(' '):'Memoriza '+size+' pasos'):level+' · '+total+' victorias · '+Object.keys(g.lost||{}).length+' derrotas'+lamps
 return heading+timer+'<p>'+status+'</p>'
 }
 const i=g.players.indexOf(me)
 let html='<div class="controlName" style="--user:'+playerColors[i]+'">'+faceIcon(me)+' '+(i+1)+' · '+esc(me.name)+'</div>'+heading+timer
 if(loss)return html+'<h2 class="loss">Perdiste el reto</h2><p>'+loss+' · '+a+' de '+size+'</p><p>Volverás en el próximo reto.</p>'
 if(a==='ok')return html+'<div class="complete">★</div><h2>¡Lo lograste!</h2><p>Mira a tus compañeros en la pantalla principal.</p>'
 if(k===1)return html+'<div class="lampInfo"><b id="hearts"></b><b id="saved"></b></div><progress id="reaction" max="'+g.windowMs+'" value="'+g.windowMs+'"></progress><canvas id="radar" width="360" height="250" aria-label="Ubicación de las lámparas y tu personaje"></canvas><p id="lampHint"></p><div class="drive"><div id="stick" role="group" aria-label="Joystick"><span></span></div><button id="whistle" disabled>A · Encender</button></div>'
 if(k===5)return html+runControls()
 const btn=(label,i)=>'<button data-cell="'+i+'" '+(watch?'disabled':'onclick="choose('+i+')"')+'>'+label+'</button>'
 if(k===0)return html+'<div class="herdCount">Al corral ↓ <b id="saved">0 / '+size+'</b></div><canvas id="radar" width="360" height="250"></canvas><p>Acércate por detrás y silba cerca de las ovejas.</p><div class="drive"><div id="stick" role="group" aria-label="Joystick"><span></span></div><button id="whistle">Silbar</button></div>'
 if(!watch){
 html+='<div class="health">'+'♥'.repeat(lives)+'♡'.repeat(2-lives)+' <b>'+a+' / '+size+'</b></div>'
 if(g.windowMs)html+='<progress id="reaction" max="'+g.windowMs+'" value="'+g.windowMs+'"></progress>'
 }
 if(k===4&&watch)return html+'<p class="phrase">'+words.join(' ')+'</p>'
 html+='<p>'+(watch?'Mira la pantalla principal y memoriza la secuencia.':instructions[k])+'</p>'



 if(k===2||k===3)return html+'<div class="keys k'+k+'">'+Array.from({length:k===2?4:9},(_,i)=>btn(k===2?notes[i]:i+1,i)).join('')+'</div>'+(watch?'':(failed?'Vuelve a empezar · ':'')+'')
 if(k===4)return html+'<p class="phrase"><b>'+words.slice(0,a).join(' ')+'</b>'+(failed?'Vuelve a empezar':'')+'</p><div class="scramble">'+g.order.map(i=>i<a?'<span>✓</span>':btn(words[i],i)).join('')+'</div>'

}
setInterval(()=>{
 if(current?.phase!=='watch')return
 const elapsed=performance.now()-startWatch-400
 const beat=current.beatMs||800,active=elapsed%beat<beat*.76?current.target[Math.floor(elapsed/beat)]:-1
 document.querySelectorAll('[data-cell]').forEach(x=>x.classList.toggle('lit',+x.dataset.cell===active))
},45)


// Local exhibition while the room is empty. Never emits input or alters a score.
function previewGame(k){
 const ids=['demo-a','demo-b']
 const target=[[0,1,2],[1,5,3,0,4,6,2],[0,2,1,3,2],[0,1,4,5,8],[0,1,2,3,4,5],[0,1,2,2,1,0]][k]||[0,1]
 const g={demo:true,practice:true,kind:k,turn:-10-k,round:'demo-'+k,pos:0,target,order:[4,3,1,5,0,2],
   players:ids.map((id,i)=>({id,name:['Luz','José'][i],team:i+1})),
   links:{'demo-a':ids,'demo-b':ids},answers:{},moves:{'demo-a':[],'demo-b':[]}}
 Object.assign(g,Timing.round(k,1,target.length))
 if(k===1){
   g.lamps=Lamps.layout(target.length)
   g.walkers=Object.fromEntries(ids.map(id=>[id,Lamps.create()]))
   g.lives={'demo-a':2,'demo-b':2};g.lost={}
 }
 if(k===5){
   g.bridges=[0,0,-1,1,0,0];g.lives={'demo-a':2,'demo-b':2};g.lost={}
   g.players[0].character=5;g.players[1].character=6
   Carrera.init(g)
 }
 if(k>=6){g.world=Duel.create(g.players,k,1);g.lost={}}
 let seq=0
 const next=(fn,ms)=>{showTimer=setTimeout(fn,ms)}
 function play(){
   g.phase='play'
   if(k===5){
     deadline=performance.now()+g.duration
     render(g)
     function demoRun(){
       const t=runTime(g)
       for(const id of ids){
         const action=Carrera.pilot(g,id,t)
         if(action&&Carrera.input(g,id,action,g.runs[ids[0]].attempt,t))window.draw?.(g)
       }
       if(Carrera.resolve(g,t))window.draw?.(g)
       if(g.runs[ids[0]].end!=null)next(stopFilm,2000)
       else next(demoRun,35)
     }
     demoRun();return
   }
   if(k>=6){
     deadline=performance.now()+g.duration;render(g)
     function simulate(){
       Duel.tick(g.world,Duel.pilot(g.world),.05)
       window.draw?.(g)
       if(g.world.time*1000>=g.duration||g.world.bodies.some(b=>!b.hp))next(stopFilm,1500)
       else next(simulate,50)
     }
     simulate();return
   }
   if(k===1){
     deadline=performance.now()+g.duration
     const pause=[450,1080]
     render(g)
     function walkDemo(){
       for(const [i,id] of ids.entries()){
         if(g.answers[id]==='ok'||(pause[i]-=50)>0)continue
         const p=g.walkers[id],n=target[g.moves[id].length],goal=g.lamps[n]
         const stick=Lamps.pilot(p,goal)
         Lamps.tick(p,stick,.033,goal)
         if(stick.light){
           g.moves[id].push(n);g.action={seq:++seq,id,n,ok:true}
           g.answers[id]=g.moves[id].length===target.length?'ok':g.moves[id].length
           pause[i]=840+i*180
         }
       }
       window.draw?.(g)
       if(ids.every(id=>g.answers[id]==='ok'))next(stopFilm,2000)
       else next(walkDemo,50)
     }
     walkDemo();return
   }
   if(k===0){
    g.herds=Object.fromEntries(ids.map(id=>[id,Herd.create(1)]))
    deadline=performance.now()+g.duration
    render(g)
    function driveDemo(){
      for(const id of ids){
        const h=g.herds[id]
        Herd.tick(h,Herd.pilot(h),1,.022)
        g.answers[id]=h.count===3?'ok':h.count
      }
      window.draw?.(g)
      if(g.herds[ids[0]].count===3)next(stopFilm,2200)
      else next(driveDemo,50)
    }
    next(driveDemo,450);return
   }
   const count=target.length*2,interval=(g.duration-2600)/count
   deadline=performance.now()+g.duration
   function advance(){
     const nStep=Math.floor(seq/2),index=seq%2
     const id=ids[index],n=target[nStep]
     g.action={seq:++seq,id,n,ok:true}
     g.answers[id]=nStep+1===target.length?'ok':nStep+1
     render(g)
     next(seq===count?stopFilm:advance,seq===count?2200:interval)
   }
   render(g);next(advance,1150)
 }
 demoSchedule=ms=>{
   clearTimeout(showTimer)
   rulesDeadline=performance.now()+ms
   next(()=>{
     if(g.watchMs){g.phase='watch';render(g);next(play,g.watchMs)}
     else play()
   },ms)
 }
 g.phase='land';demoSchedule(Timing.intro);render(g)
}


function dialogue(g){
 if(code||quiet)return
 const active=g.players.find(p=>p.team===g.active)
 if(g.phase==='story')speak(['¡Miren esa estrella! Sigámosla.','¿Dónde habrá nacido el rey?','Ya falta poco, María.','¡Qué luz tan hermosa!','¡Vamos al pesebre!'][Math.floor(g.pos/5)],'wonder',active?.character)
 if(g.phase==='cinema'&&g.beat<6)speak(['Descansemos aquí.','Ya se durmieron.','¿Oyes ese viento?','¡Mira la montaña!','¡Un ángel!','¡Tengo miedo!'][g.beat],g.beat<2?'soft':g.beat<4?'wonder':'alarm',g.beat%2?8:7)
 if(g.phase==='end')speak('¡Llegamos a Belén! ¡Qué alegría!','joy',active?.character)
 if(g.phase==='result'){
   const winner=g.players.find(p=>g.answers[p.id]==='ok')
   speak(winner?(winner.small===0&&!g.practice?'¡Una estrella grande!':'¡Lo logramos!'):'¡Casi! Lo intentaré de nuevo.',winner?'joy':'soft',winner?.character)
 }
}
function reaction(g){
 if(code||quiet||g.demo||!g.world||g.phase!=='play'||g.round!==current?.round||current.phase!=='play')return
 const hit=g.players.find(p=>g.lives[p.id]<current.lives[p.id])
 if(!hit)return
 const lost=g.lost[hit.id]
 ;(lost?[370,293,185]:[294,220]).forEach((n,i)=>sound(n,i*.09,.28,.08,'triangle'))
 if(performance.now()-lastCry>1000){
   lastCry=performance.now()
   gesture(lost?'grito':'gemido',hit.character,true)
 }
}
