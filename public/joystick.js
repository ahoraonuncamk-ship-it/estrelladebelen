// Touch controls send directions, never animal positions or captures.
let drive=null
function stopDriving(){
 if(!drive)return
 drive.stop()
 clearInterval(drive.timer)
 drive=null
}
function startDriving(s){
 const pad=document.querySelector('#stick')
 if(!pad)return
 const thumb=pad.querySelector('span'),call=document.querySelector('#whistle')
 const radar=document.querySelector('#radar'),ctx=radar.getContext('2d')
 let x=0,z=0,pointer=null
 const keys=new Set()
 function transmit(signal=false){
 if(socket.connected)socket.emit('stick',s.round,x,z,signal)
 }
 function set(dx,dz){
 const len=Math.max(1,Math.hypot(dx,dz))
 x=dx/len;z=dz/len
 thumb.style.transform='translate('+x*96+'%,'+z*96+'%)'
 transmit()
 }
 function stop(){pointer=null;keys.clear();set(0,0)}
 function drag(e){
 if(e.pointerId!==pointer)return
 const b=pad.getBoundingClientRect()
 set((e.clientX-b.left-b.width*.5)/(b.width*.34),(e.clientY-b.top-b.height*.5)/(b.height*.34))
 }
 pad.onpointerdown=e=>{
 if(pointer!==null)return
 pointer=e.pointerId;pad.setPointerCapture(pointer);drag(e)
 }
 pad.onpointermove=drag
 pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{if(pointer===e.pointerId)stop()}
 call.onclick=()=>{if(!call.disabled){transmit(true);gesture('silbido',s.players.find(p=>p.id===controllerId)?.character);call.disabled=true}}
 let pending=-1,lastLit=s.moves?.[controllerId]?.length||0,lastLives=2
 if(s.kind===1){
   const fire=()=>{
     if(call.disabled)return
     pending=current.answers[controllerId]||0
     transmit('light');call.disabled=true
     setTimeout(()=>{pending=-1},260)
   }
   call.onpointerdown=e=>{e.preventDefault();fire()}
   call.onclick=e=>{if(!e.detail)fire()}
 }
 const push=document.querySelector('#push')
 if(push){
   for(const [key,button] of [['jump',call],['push',push]]){
     const fire=()=>{if(!button.disabled){transmit(key);sound(key==='jump'?650:190);button.disabled=true}}
     button.onpointerdown=e=>{e.preventDefault();fire()}
     button.onclick=e=>{if(!e.detail)fire()}
   }
 }
 function keyboard(e,down){
 if(push&&e.key.toLowerCase()==='e'){if(down&&!e.repeat)push.click();return}
 const k=e.key.toLowerCase()
 if(!['arrowleft','arrowright','arrowup','arrowdown','a','s','d','w',' '].includes(k))return
 e.preventDefault()
 if(k===' '){if(down&&!e.repeat)call.click();return}
 if(down)keys.add(k);else keys.delete(k)
 const held=(k,d)=>Number(keys.has(k)||keys.has(d))
 set(held('arrowright','d')-held('arrowleft','a'),held('arrowdown','s')-held('arrowup','w'))
 }
 function draw(h){
 if(!h)return
 const w=radar.width,hgt=radar.height
 ctx.clearRect(0,0,w,hgt);ctx.save()
 ctx.translate(w/2,hgt/2)
 if(s.kind===1){
   const g=current,lit=g.moves[controllerId]||[],index=g.target[lit.length],goal=g.lamps[index]
   if(!goal){ctx.restore();return}
   const close=Lamps.near(h,goal),lives=g.lives[controllerId]
   if(lit.length>lastLit){sound(784);sound(1047,.09);navigator.vibrate?.(45)}
   if(lives<lastLives){sound(150);navigator.vibrate?.(100)}
   lastLit=lit.length;lastLives=lives
   ctx.scale(42,41)
   ctx.fillStyle='#253562';ctx.beginPath();ctx.ellipse(0,0,3.98,2.94,0,0,Math.PI*2);ctx.fill()
   ctx.strokeStyle='#587bb3';ctx.lineWidth=.04;ctx.stroke()
   ctx.beginPath();ctx.moveTo(h.x,h.z);ctx.lineTo(goal.x,goal.z)
   ctx.strokeStyle='#ffde80';ctx.lineWidth=.065;ctx.setLineDash([.13,.12]);ctx.stroke();ctx.setLineDash([])
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold .48px system-ui'
   g.lamps.forEach(({x,z},i)=>{
     const active=i===index,done=lit.includes(i)
     if(active){
       dot(x,z,Lamps.reach,close?'#79ffba30':'#ffce5730')
       ctx.strokeStyle=close?'#79ffba':'#ffcb5c';ctx.lineWidth=.04;ctx.stroke()
       ctx.fillStyle='#ffda74';ctx.fillText('▼',x,z-.68)
     }
     dot(x,z,.44,active?'#ffce57':done?'#72f9c1':'#829bd0')
     dot(x,z,.37,active?'#ffce57':done?'#72f9c1':'#122144')
     ctx.fillStyle=active||done?'#142146':'#fff'
     ctx.fillText(done?'✓':String(i+1),x,z)
   })
   dot(h.x,h.z,.25,'#ffffff');dot(h.x,h.z,.19,'#00baf5')
   ctx.restore()
   call.disabled=!close||pending===lit.length
   call.classList.toggle('near',close)
   document.querySelector('#hearts').textContent='♥'.repeat(lives)+'♡'.repeat(2-lives)
   document.querySelector('#saved').textContent=lit.length+' / '+g.lamps.length+' encendidas'
   document.querySelector('#lampHint').textContent=close?'¡Pulsa A para encender la lámpara '+(index+1)+'!':'Mueve la palanca hacia la lámpara '+(index+1)
   return
 }
 if(push){
   ctx.scale(22,22)
   const b=h.bodies.find(a=>a.id===controllerId)
   if(!b){ctx.restore();return}
   dot(0,0,h.r,'#26456b')
   ctx.strokeStyle='#ffcc68';ctx.lineWidth=.1;ctx.stroke()
   ctx.save();ctx.rotate(h.angle)
   if(h.kind===6){ctx.fillStyle='#ff7646';ctx.fillRect(-h.r,-.14,2*h.r,.28)}
   if(h.kind===8&&h.time>1&&Math.sin(h.time*2.4)>-.45){
     ctx.fillStyle='white';ctx.font='1.5px system-ui';ctx.fillText('➜  ➜  ➜',-3,.5)
   }
   ctx.restore()
   for(const a of h.rocks){dot(a.x,a.z,1.4,'#ff404088');ctx.stroke()}
   h.bodies.forEach((a,i)=>{
     if(!a.hp)return
     if(a===b)dot(a.x,a.z,.58,'white')
     dot(a.x,a.z,.42,playerColors[i])
     ctx.fillStyle='#0a1730';ctx.font='bold .55px system-ui';ctx.textAlign='center';ctx.fillText(i+1,a.x,a.z+.2)
   })
   ctx.restore()
   for(const [btn,txt,cool] of [[call,'A · Saltar',b.cool],[push,'B · Empujar',b.push]]){
     btn.disabled=cool>0;btn.textContent=txt+(cool?' '+cool.toFixed(1):'')
   }
   const hearts=document.querySelector('#hearts')
   if(hearts.dataset.hp&&+hearts.dataset.hp>b.hp){sound(148);navigator.vibrate?.(90)}
   hearts.dataset.hp=b.hp;hearts.textContent='♥'.repeat(b.hp)+'♡'.repeat(2-b.hp)
   return
 }
 ctx.scale(43,40)
 ctx.fillStyle='#1d594b';ctx.beginPath();ctx.ellipse(0,0,4.1,3.08,0,0,7);ctx.fill()
 ctx.lineWidth=.08;ctx.strokeStyle='#ffca62';ctx.beginPath();ctx.moveTo(-1.86,1.16);ctx.lineTo(-1.86,2.46);ctx.lineTo(1.86,2.46);ctx.lineTo(1.86,1.16);ctx.stroke()
 function dot(a,b,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.fill()}
 dot(h.x,h.z,2.24,'#9aefff24')
 dot(h.x,h.z,.29,'#0c1d38');dot(h.x,h.z,.215,'#6bf5ff')
 for(const a of h.sheep)dot(a.x,a.z,.19,a.home?'#ffc84c':'white')
 ctx.restore()
 call.disabled=h.cool>0
 call.textContent=h.cool>0?'Silbar · '+h.cool.toFixed(1)+' s':'Silbar'
 call.classList.toggle('near',h.sheep.some(a=>!a.home&&Math.hypot(a.x-h.x,a.z-h.z)<2.24))
 document.querySelector('#saved').textContent=h.count+' / '+h.sheep.length
 }
 drive={stop,keyboard,draw,timer:setInterval(()=>{if(x||z)transmit()},86)}
 draw(s.world||s.walkers?.[controllerId]||s.herds?.[controllerId])
}
window.addEventListener('blur',()=>drive?.stop())
document.addEventListener('visibilitychange',()=>{if(document.hidden)drive?.stop()})
window.addEventListener('keydown',e=>drive?.keyboard(e,true))
window.addEventListener('keyup',e=>drive?.keyboard(e,false))

function rankBoard(g,me){
 const panel=document.querySelector('#ranking')
 const visible=g.positions&&!g.practice&&!['lobby','cinema','land','watch','play'].includes(g.phase)
 panel.hidden=!visible;document.body.classList.toggle('racing',!!visible)
 if(!visible)return
 const entries=Object.entries(g.positions).sort((a,b)=>b[1]-a[1])
 const top=entries[0][1],tied=entries.filter(x=>x[1]===top).length>1
 const title=g.phase==='end'?'🏆 '+(tied?'Victoria compartida':'Victoria'):tied?'Empate en cabeza':'Clasificación'
 const details=['adjust','result'].includes(g.phase)
 panel.innerHTML='<h3>'+title+'</h3>'+entries.map(([id,pos],i)=>{
 const team=Number(id),members=g.players.filter(p=>p.team===team)
 const color=playerColors[g.players.indexOf(members[0])],delta=details?g.changes[team]:0
 const names=members.map(p=>{
 const i=g.players.indexOf(p)
 return '<i style="--user:'+playerColors[i]+'">'+(i+1)+'</i> '+esc(p.name)+' <small class="purse">🪙 '+p.coins+' ★ '+p.stars+' ✦ '+p.small+'/3</small>'
 }).join(' + ')
 const label=members.length>1?'P'+team+' · ':''
 const rank=entries.findIndex(x=>x[1]===pos)+1
 return '<div class="place '+(pos===top?'leading ':'')+(team===g.active?'activeTeam':'')+'" style="--user:'+color+';--pos:'+100*pos/24+'%"><b>'+(rank===1?'★':rank+'º')+'</b><span>'+label+names+(team===me?.team?' · tú':'')+'</span><strong>'+pos+'</strong>'+(details?'<em class="'+(delta>0?'up':delta<0?'down':'')+'">'+(delta>0?'+1':delta<0?'−1':'=')+'</em>':'')+'</div>'
 }).join('')+'<small>Meta · 24</small>'
}

// In the original puzzles the stick moves a focus ring, A confirms the option.
function puzzlePad(box){
 const cells=[...box.querySelectorAll('[data-cell]:enabled')]
 if(!cells.length)return
 const row=document.createElement('div')
 row.className='drive puzzle'
 row.innerHTML='<div id="stick" aria-label="Joystick"><span></span></div><button>A · Elegir</button>'
 box.append(row)
 const pad=row.firstChild,thumb=pad.firstChild
 let focus=cells[0],pointer=null,last=0
 focus.classList.add('aim')
 function move(e){
   if(e.pointerId!==pointer)return
   const r=pad.getBoundingClientRect()
   const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5
   const len=Math.max(.36,Math.hypot(x,y))
   thumb.style.transform='translate('+x/len*96+'%,'+y/len*96+'%)'
   if(Math.hypot(x,y)<.16){last=0;return}
   if(performance.now()-last<165)return
   last=performance.now()
   const a=focus.getBoundingClientRect()
   let best=Infinity,target
   for(const cell of cells){
     const b=cell.getBoundingClientRect(),dx=b.x-a.x,dy=b.y-a.y
     const ahead=dx*x+dy*y
     if(ahead<=0)continue
     const cost=Math.hypot(dx,dy)+Math.abs(dx*y-dy*x)*8/len
     if(cost<best){best=cost;target=cell}
   }
   if(target){focus.classList.remove('aim');focus=target;focus.classList.add('aim')}
 }
 pad.onpointerdown=e=>{pointer=e.pointerId;pad.setPointerCapture(pointer);move(e)}
 pad.onpointermove=move
 pad.onlostpointercapture=()=>{pointer=null;last=0;thumb.style.transform=''}
 row.lastChild.onclick=()=>focus.click()
}

function runTime(g){
 if(g.phase==='land')return 0
 return Math.max(0,Math.min(g.duration,g.duration-deadline+performance.now()))
}
function runControls(){
 return '<div class="runInfo"><b id="pace"></b><span id="runner"></span><strong id="obstacle"></strong><div class="approach"><i></i></div><span id="pose"></span></div><div class="drive runPad"><div id="stick" aria-label="Palanca del puente"><span></span></div><div class="actions"><button id="jump">A · Saltar</button><button id="slide">B · Deslizarse</button></div></div>'
}
function startRunPad(){
 const pad=document.querySelector('.runPad #stick')
 if(!pad)return
 const el=id=>document.getElementById(id)
 const ids=current.links[controllerId],thumb=pad.firstChild
 const state=()=>current.runs[ids[0]]
 let pointer=null,previous=state().attempt,lastCue=-1
 function send(action){
   const r=state()
   if(ids[r.step%ids.length]!==controllerId)return
   socket.emit('run',current.round,r.attempt,action)
 }
 function stop(){pointer=null;thumb.style.transform=''}
 function steer(e){
   if(e.pointerId!==pointer)return
   const rect=pad.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width-.5
   thumb.style.transform='translateX('+Math.max(-96,Math.min(96,x*270))+'%)'
   if(Math.abs(x)>.14)send(x<0?'left':'right')
 }
 pad.onpointerdown=e=>{pointer=e.pointerId;pad.setPointerCapture(pointer);steer(e)}
 pad.onpointermove=steer
 pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=stop
 for(const key of ['jump','slide']){
   el(key).onpointerdown=e=>{e.preventDefault();send(key)}
   el(key).onclick=e=>{if(!e.detail)send(key)}
 }
 function keyboard(e,down){
   const k=({arrowleft:'left',arrowright:'right',arrowup:'jump',arrowdown:'slide',a:'left',d:'right',' ':'jump',e:'slide'})[e.key.toLowerCase()]
   if(!k||!down||e.repeat)return
   e.preventDefault();send(k)
 }
 function draw(){
   const g=current,r=state(),t=runTime(g),left=r.at-t
   const id=ids[r.step%ids.length],active=id===controllerId
   const pose=Carrera.pose(r,t),bridge=g.target[r.step]===2
   const now=!bridge&&left<=1210&&left>=220
   const recent=r.hit!=null&&t-r.hit<700
   if(previous!==r.attempt){
     sound(r.ok?840:160);previous=r.attempt
   }
   if(active&&now&&lastCue!==r.attempt){lastCue=r.attempt;navigator.vibrate?.(45)}
   el('pace').textContent='♥'.repeat(g.lives[id])+' · '+r.step+' / '+g.target.length
   el('runner').textContent=active?(ids.length===1?'Vas corriendo':'¡Te toca!'):'Dirige '+g.players.find(p=>p.id===id).name
   el('obstacle').textContent=recent?(r.ok?'¡Bien!':'¡Choque! Vuelve a intentarlo'):Carrera.hint(g,r)
   el('pose').textContent=pose.y>0?'Saltando':pose.low>0?'Deslizándote':bridge?(r.to===g.bridges[r.step]*2?'En dirección al puente':'Mueve la palanca'):now?'¡Ahora!':'Prepárate'
   const bar=document.querySelector('.approach i')
   bar.style.width=Math.min(100,100*(1-left/g.interval))+'%'
   bar.style.background=now?'#79ffba':'#ffd783'
   el('jump').disabled=el('slide').disabled=!active||t-r.since<1500
   pad.style.opacity=active?1:.45
 }
 drive={stop,draw,keyboard,timer:setInterval(draw,50)}
 draw()
}
