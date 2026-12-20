let rulesDeadline=0,demoSchedule=null
function rulesFor(g,me){
 const n=g.target.length
 const limit=String(g.windowMs/1000).replace('.',',')
 const duo=me?g.links[me.id]?.length===2:Object.values(g.links).some(pair=>pair.length===2)
 const rivals=g.mode!=='Cooperativa'&&new Set(g.players.map(p=>p.team)).size>1
 const buttons='Toca la opción o usa la palanca y confirma con A.'
 const retry='Un error reinicia la serie y cuesta una vida. Tienes dos.'
 const move=rivals?'Muévete con la palanca. A para saltar y B para empujar rivales cercanos.':'Muévete con la palanca y pulsa A para saltar.'
 const survive='Tienes dos vidas. Evita el borde y sobrevive hasta el final.'
 return [
   ['Lleva las '+n+' ovejas al corral de abajo antes de que termine el tiempo.',
    'Usa la palanca para colocarte detrás de cada oveja.',
    'Pulsa Silbar desde cerca para que avance en dirección contraria a ti.'],
   ['Ilumina las '+n+' lámparas siguiendo la flecha dorada.',
    'Mueve a tu personaje con la palanca. Cuando estés cerca, pulsa A para encender la lámpara.',
    'Tienes '+limit+' segundos por lámpara. Si se agota la barra, pierdes una de tus dos vidas.'],
   ['Escucha y memoriza las '+n+' notas. Cuando termine la música, repítelas en el mismo orden.',
    buttons,retry],
   ['Memoriza las '+n+' casillas que se iluminan. Después, recorre el camino en el mismo orden.',
    buttons,retry],
   ['Lee el anuncio durante ocho segundos. Cuando desaparezca, ordena las seis palabras de memoria.',
    buttons,'Cada error te devuelve al inicio y cuesta una de tus dos vidas.'],
   ['Tu personaje corre solo. Supera '+n+' obstáculos para llegar a Belén.',
    'Cuando aparezca «¡Ahora!», pulsa A para saltar la roca o B para deslizarte bajo la rama. Mueve la palanca hacia el puente.',
    duo?'Tú y tu compañero se turnan y comparten dos vidas.':'Tienes dos vidas. Si chocas, repites el obstáculo.'],
   ['Salta cuando el rayo se acerque a tus pies. Cada golpe te quita una vida.',move,survive],
   ['Sal de los círculos rojos antes de que caigan los meteoros. Cada impacto cuesta una vida.',move,survive],
   ['Camina contra las flechas del viento. Salta durante las ráfagas para evitar que te arrastren.',move,survive]
 ][g.kind]
}
function narrateRules(g){
 speak(games[g.kind].split(' ').slice(1).join(' ')+'. '+rulesFor(g).join(' '),'normal',g.players.find(p=>p.team===g.active)?.character)
}
function briefing(g,me){
 const lines=rulesFor(g,me)
 const controls=code?'':'<div class="prepButtons"><button onclick="changeIntro(\'extra\')">+15 s</button><button id="startSoon" onclick="changeIntro(\'start\')">Empezar en 3 s</button></div>'
 const name=me?'<div class="controlName" style="--user:'+playerColors[g.players.indexOf(me)]+'">'+faceIcon(me)+' '+esc(me.name)+'</div>':''
 return name+'<div class="guide"><div class="guideTitle"><h2>'+games[g.kind]+'</h2><span>'+(g.demo?'Demostración':levels[g.level])+' · '+g.duration/1000+' s de juego</span></div>'+
   '<ol>'+lines.map((line,i)=>'<li><b>'+['Objetivo','Cómo jugar','Recuerda'][i]+'</b>'+line+'</li>').join('')+'</ol>'+
   '<div class="prepFooter"><span>'+(g.watchMs?'Memoriza en':'El reto empieza en')+' <b id="prepTime" role="timer"></b></span>'+controls+'</div></div>'
}
function changeIntro(action){
 if(code||current?.phase!=='land')return
 if(!current.demo){socket.emit('briefing',current.round,action);return}
 const left=rulesDeadline-performance.now()
 if(left>0)demoSchedule(action==='extra'?Math.min(120000,left+Timing.extra):Math.min(left,Timing.countdown))
}
function tickIntro(){
 const label=document.querySelector('#prepTime')
 if(!label)return
 const left=Math.max(0,Math.ceil((rulesDeadline-performance.now())/1000))
 if(label.dataset.left===String(left))return
 label.dataset.left=left
 label.textContent=left+' s'
 const start=document.querySelector('#startSoon')
 if(start)start.disabled=left<=3
 label.classList.toggle('soon',left<=3)
 if(left>0&&left<=3&&!code)sound(left===1?880:660,0,.17,.05)
}
