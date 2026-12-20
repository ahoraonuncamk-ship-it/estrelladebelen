import * as T from '/three/three.module.js'
const gold=0xffbd45,ivory=0xffedc6,ink=0x261324
const robes=[0x006d86,0xb50e2a,0x6313a1,0x811734,ivory,0x0856bb,0x973723,0x826442,0xa36026,0x596b62]
const tones=[0x995134,0xffb27d,0xe39257,0xbe6035,0xffbb83,0xf3a76e,0xcd7847,0xffac6a,0xb4653a,0xf2a263]
const hair=[0x211322,0xffedd1,0x632813,0x281621,0xba5415,0x361924,0x452019,0x5c2712,0x30181b,0xfce3bb]
const globe=new T.SphereGeometry(1,20,14),small=new T.SphereGeometry(1,12,9),block=new T.BoxGeometry()
const mats=new Map()
function material(color){
 if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:color===gold?.24:.59,metalness:color===gold?.42:0,side:T.DoubleSide}))
 return mats.get(color)
}
function put(p,o,x=0,y=0,z=0){p?.add(o);o.position.set(x,y,z);return o}
const group=(p,...a)=>put(p,new T.Group(),...a)
function mesh(p,g,c,...a){return put(p,new T.Mesh(g,material(c)),...a)}
function oval(p,c,x,y,z,w,h=w,d=w){const o=mesh(p,w<.17?small:globe,c,x,y,z);o.scale.set(w,h,d);return o}
function box(p,c,x,y,z,w,h,d){const o=mesh(p,block,c,x,y,z);o.scale.set(w,h,d);return o}
function cord(p,c,r,...points){
 return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),Math.max(9,points.length*2),r,7),c)
}
function ring(p,c,y,r,t){let o=mesh(p,new T.TorusGeometry(r,t,10,48),c,0,y,0);o.rotation.x=Math.PI/2;return o}
// Combine rigid parts within each joint, retaining independent eyelids, sleeves and feet.
function batch(parent){
 const bins=new Map()
 for(const child of [...parent.children]){
 if(child.isGroup){batch(child);continue}
 if(!child.isMesh||child.userData.dynamic)continue
 let m=child.material
 if(!bins.has(m))bins.set(m,[])
 bins.get(m).push(child)
 }
 for(let [mat,parts] of bins){
 if(parts.length<2)continue
 const xyz=[],normal=[],indices=[]
 for(const part of parts){
 part.updateMatrix()
 let geo=part.geometry.clone().applyMatrix4(part.matrix),base=xyz.length/3
 for(let n of geo.attributes.position.array)xyz.push(n)
 for(let n of geo.attributes.normal.array)normal.push(n)
 for(let n of geo.index.array)indices.push(n+base)
 parent.remove(part)
 }
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));geo.setIndex(indices)
 parent.add(new T.Mesh(geo,mat))
 }
}
const fabrics=new Map()
function brocade(color){
 if(fabrics.has(color))return fabrics.get(color)
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512
 const c=canvas.getContext('2d')
 c.fillStyle='#'+color.toString(16).padStart(6,'0');c.fillRect(0,0,1024,512)
 for(let i=0;i<512;i++){c.fillStyle=i%2?'#fff1':'#0001';c.fillRect(0,i,1024,1)}
 c.strokeStyle='#ffc054';c.fillStyle='#ffdc78'
 for(let side of [0,1]){
 c.save();if(side){c.translate(1024,0);c.scale(-1,1)}
 for(let x of [7,17,82]){c.lineWidth=x===7?9:3;c.strokeRect(x,0,1024-2*x,512-x)}
 for(let i=0;i<14;i++){
 let y=30+i*31
 c.beginPath();c.ellipse(50+(i%2?10:-10),y,7,18,i%2?.68:-.68,0,7);c.fill()
 }
 c.restore()
 }
 c.font='34px Georgia';for(let i=0;i<25;i++)c.fillText('✦',21+i*40,477)
 c.font='16px Georgia';for(let i=0;i<10;i++)for(let j=0;j<5;j++)c.fillText('✧',105+i*84+(j%2)*36,50+j*80)
 let map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const m=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.014,side:T.DoubleSide,roughness:.64})
 fabrics.set(color,m);return m
}
function drape(p,color,cloak){
 const pivot=group(p,0,1.22,0),geo=new T.PlaneGeometry(1,1,80,24),xyz=geo.attributes.position
 for(let j=0;j<=24;j++)for(let i=0;i<=80;i++){
 const v=j/24,a=(i/80-.5)*(cloak?4.93:Math.PI*2),r=(cloak?.43:.36)+v*(cloak?.39:.19)+(.017+.042*v)*Math.cos(12*a)
 xyz.setXYZ(j*81+i,Math.sin(a)*r,-v*(cloak?1.09:1.04),-Math.cos(a)*r*(cloak?1:.79)-(cloak?v*.39:0))
 }
 geo.computeVertexNormals();pivot.add(new T.Mesh(geo,brocade(color)))
 return pivot
}
function face(head,id,eyes){
 const skin=tones[id],locks=hair[id],beard=id<4||id===6||id>7
 oval(head,locks,0,.11,-.13,.655,.667,.62)
 oval(head,skin,0,.015,.052,.612,.622,.582)
 oval(head,skin,0,-.168,.126,.55,.422,.531)
 if(beard){
 oval(head,locks,0,-.399,.174,.565,id===1?.476:.365,.456)
 for(let j=-6;j<=6;j++){
 let u=j/6
 oval(head,locks,.49*u,-.53+u*u*.315,.44-.19*u*u,.127,.18+(1-u*u)*(id===1?.135:.03),.137).rotation.z=u*.44
 }
 }
 for(let k of [-1,1]){
 oval(head,skin,.584*k,-.049,.043,.122,.157,.1)
 oval(head,skin,.324*k,-.15,.417,.205,.159,.148)
 let eye=group(head,.228*k,.015,.581);eyes.push(eye)
 eye.rotation.y=k*.29
 const lid=group(head,.228*k,.015,.581);eye.userData.lid=lid;lid.rotation.y=k*.29
 cord(lid,ink,.019,[-.128,.01,.029],[0,-.038,.064],[.128,.01,.029])
 oval(eye,ink,0,.012,-.009,.151,.193,.076)
 oval(eye,0xfff9ee,0,0,0,.15,.182,.077)
 oval(eye,0x442016,-k*.013,.004,.047,.116,.156,.062)
 oval(eye,0xa65521,-k*.014,-.041,.069,.095,.104,.047)
 oval(eye,0x170f20,-k*.017,.027,.079,.089,.116,.051)
 oval(eye,0xffffff,-.042,.088,.122,.037);oval(eye,0xffe6b8,.039,-.04,.122,.017)
 cord(head,locks,.035,[k*.094,id===3?.194:.265,.58],[k*.237,.31,.515],[k*.392,id===3?.327:.245,.441])
 if(beard){
 cord(head,locks,.059,[k*.025,-.176,.662],[k*.137,-.166,.668],[k*.269,-.215,.595])
 for(let i=0;i<5;i++)oval(head,locks,k*(.5-i*.043),-.15-i*.082,.303+i*.062,.105,.128,.113)
 }
 }
 oval(head,skin,0,-.104,.657,.105,.089,.098)
 // Curved smile with upper teeth, tongue and lifted corners.
 const y=beard?-.282:-.238
 oval(head,0x511323,0,y,.637,.163,.095,.049)
 oval(head,0xf77777,0,y-.044,.671,.094,.04,.017)
 cord(head,0xfff3db,.021,[-.134,y+.055,.665],[0,y+.033,.689],[.134,y+.055,.665])
 for(let j=0;j<19;j++){
 let a=j*2*Math.PI/19
 oval(head,locks,.546*Math.sin(a),.46+.047*Math.cos(a*4),.486*Math.cos(a),.162,.167,.144).rotation.z=a
 }
 for(let k of [-1,1])for(let j=0;j<3;j++)oval(head,locks,k*(.47+.05*j),.371-j*.132,.314-j*.077,.13,.165,.126)
 if(id<4){
 const gem=[0x00e5ec,0xfa1539,0x932cff,0xea1728][id]
 oval(head,robes[id],0,.625,0,.585,id===0?.44:.26,.579)
 if(!id)for(let i=0;i<3;i++)ring(head,robes[id],.669+i*.093,.54-i*.052,.099).rotation.y=.14*(i-1)
 const crown=mesh(head,new T.CylinderGeometry(.603,.562,.169,48),gold,0,.593,0)
 ring(head,gold,.505,.564,.026);ring(head,gold,.678,.594,.021)
 for(let j=0;j<10;j++){
 let a=j*Math.PI/5,x=Math.sin(a),z=Math.cos(a),h=id===0?.14:id===3?.45:.262
 const tip=mesh(head,new T.ConeGeometry(.156,h,5),gold,x*.544,.662+h/2,z*.544);tip.rotation.y=a
 oval(head,gold,x*.545,.658+h,z*.545,.047)
 oval(head,gem,x*.592,.594,z*.592,.058)
 }
 oval(head,gold,0,.693,.594,.163,.196,.072)
 oval(head,gem,0,.693,.65,.121,.147,.057);oval(head,ivory,-.04,.764,.701,.024)
 }else if(id===4)ring(head,gold,.856,.435,.029)
 else{
 const scarf=id===5?robes[5]:id===6?0xeec098:0xf3d6a1
 oval(head,scarf,0,.503,-.088,.692,.321,.691)
 for(let k of [-1,1])oval(head,scarf,k*.597,-.121,-.131,.151,.75,.461).rotation.z=k*.133
 ring(head,id===5?gold:robes[id],.47,.681,id===5?.021:.049);ring(head,id===5?gold:scarf,.51,.686,.013)
 }
}

export function actor(id){
 const root=group(),body=group(root),head=group(body,0,1.887,0),eyes=[],feet=[],wings=[],arms=[]
 const c=robes[id],angel=id===4,royal=id<3
 face(head,id,eyes)
 oval(body,tones[id],0,1.271,0,.22,.299,.213)
 oval(body,c,0,1.10,0,.48,.236,.34)
 ring(body,gold,1.185,.34,.029).scale.y=.92
 oval(body,gold,0,1.109,.357,.088)
 oval(body,0x158cba,0,1.109,.419,.054)
 drape(body,royal?ivory:c,false)
 const cloak=angel?null:drape(body,c,true)
 ring(body,gold,.826,.417,.044).scale.y=.85
 const offering=group(body,0,.863,.739)
 if(id===1){
 oval(offering,gold,0,0,0,.302,.214,.302)
 ring(offering,gold,.125,.25,.035)
 mesh(offering,new T.CylinderGeometry(.065,.257,.15,32),gold,0,.204,0)
 oval(offering,robes[1],0,.302,0,.063)
 }else if(royal){
 box(offering,c,0,0,0,.678,.318,.424)
 for(let y of [-.151,.112,.16])box(offering,gold,0,y,0,.711,.033,.456)
 for(let x of [-.264,.264])box(offering,gold,x,0,0,.04,.342,.463)
 if(id===0)oval(offering,gold,0,.15,0,.344,.133,.216)
 else for(let j=0;j<12;j++)oval(offering,gold,.1*(j%4)-.15,.18+.057*Math.sin(j*7),.106*(Math.floor(j/4)-1),.084)
 for(let k of [-1,1])for(let n=0;n<3;n++)oval(offering,gold,k*(.13+.045*n),.009,.224,.017,.051,.018).rotation.z=k*.56
 oval(offering,gold,0,.01,.233,.09);oval(offering,0x00defa,0,.01,.285,.062)
 }
 for(let k of [-1,1]){
 const foot=group(body,k*.214,.108,.084);feet.push(foot)
 oval(foot,0x51231a,0,0,0,.173,.115,.274)
 oval(foot,0x925129,0,.028,.106,.177,.084,.14)
 const arm=group(body,k*.363,1.103,0);arms.push(arm)
 const x=royal?0:angel?.46:-.283
 cord(arm,angel?ivory:c,.145,[0,0,0],[k*.111,-.28,.22],[x*k,-.251,.47])
 oval(arm,ivory,x*k,-.24,.485,.164,.174,.15)
 oval(arm,gold,x*k,-.231,.566,.151,.158,.049)
 const palm=group(arm,x*k,-.218,.654)
 if(!royal&&!angel){palm.rotation.x=-1.09;palm.position.y=-.088}
 oval(palm,tones[id],0,0,0,.095,.115,.139)
 for(let i=0;i<4;i++)oval(palm,tones[id],-.032*k,.052-i*.04,.117,.061,.031,.091-i*.007)
 oval(palm,tones[id],.05*k,.086,.05,.048,.058,.094)
 if(angel){
 let wing=group(body,.357*k,1.207,-.233);wings.push(wing)
 for(let i=0;i<9;i++)oval(wing,i%2?0xffefd2:0xffffff,k*(.87-.083*i),.665-i*.112,0,.137,.94-i*.068,.087).rotation.z=-k*(.73+i*.125)
 for(let i=0;i<5;i++)oval(wing,ivory,k*(.58-.093*i),.31-i*.083,.096,.12,.51-i*.06,.082).rotation.z=-k*.98
 }
 }
 batch(root)
 root.animate=(t,walking=false,yaw=0,bow=0,prayer=false)=>{
 let stride=walking?Math.sin(t*10+id*2):0
 body.position.y=.017*Math.sin(t*2+id)+.09*Math.abs(stride)-.114*bow
 body.rotation.set(0,yaw,0)
 body.rotateX(.209*bow)
 body.rotateZ(.044*stride)
 if(cloak)cloak.rotation.x=.055*Math.cos(t*3+id)+(walking?.155+.05*stride:0)
 head.rotation.y=.098*Math.sin(t*1.62+id)-yaw*(prayer?.05:.23)
 head.rotation.x=(prayer?.209:-.084)+.257*bow+.042*Math.sin(t*2.2+id)
 let blink=Math.min(1,Math.abs((t+id*.71)%3.72-1.5)*13)
 for(let eye of eyes){
 const closed=blink<.4||bow>.73
 eye.visible=!closed;eye.userData.lid.visible=closed
 eye.scale.y=.65+.35*blink
 }
 feet.forEach((foot,j)=>{let f=stride*(j?1:-1);foot.position.z=.11+.31*f;foot.position.y=.113+.167*Math.max(0,f);foot.rotation.x=-.43*f})
 offering.position.z=.739+.109*bow;offering.position.y=.863+.103*bow
 arms.forEach((arm,i)=>{
 arm.position.z=royal?.108*bow:0
 arm.position.y=1.103+(royal?.058*bow:0)
 arm.rotation.z=angel?(i?1:-1)*(.64+.22*Math.cos(t*1.8)):-.024*Math.sin(t*2)
 })
 wings.forEach((w,i)=>{w.rotation.y=(i?1:-1)*(.28+.54*Math.cos(t*4));w.rotation.z=.138*Math.sin(t*4)})
 }
 return root
}
export const king=i=>actor(i)
export const herald=angel=>actor(angel?4:3)
function crib(){
 const root=group(),baby=group(root,0,.95,.03)
 for(let k of [-1,1]){
 box(root,0x70381a,.661*k,.374,0,.142,.867,.707).rotation.z=k*.56
 box(root,0xaa5e2a,0,.605,.372*k,1.96,.272,.077)
 }
 for(let i=-4;i<=4;i++){
 box(root,i%2?0x8b3e1b:0x9b4a23,i*.212,.603,.428,.208,.297,.064)
 oval(root,0x562812,i*.212,.679,.47,.019)
 }
 for(let i=0;i<48;i++)box(root,i%3?gold:ivory,Math.sin(i*9)*.93,.781,.439,.013,.208,.014).rotation.z=i*.7
 oval(root,0xffc04d,0,.769,0,1.026,.179,.486)
 for(let i=0;i<54;i++)box(root,i%2?gold:0xffdf92,Math.sin(i*84)*.974,.753,.348*Math.cos(i*84),.039,.381,.033).rotation.z=Math.cos(i*11)*1.2
 oval(baby,ivory,-.135,0,0,.709,.285,.334)
 for(let i=0;i<4;i++)oval(baby,0xfff4dd,-.534+i*.196,.039,0,.183,.266,.342).rotation.z=.43
 const h=group(baby,.403,.189,.044)
 oval(h,ivory,0,0,0,.406,.399,.314)
 oval(h,0xffb886,0,0,.131,.317,.318,.26)
 for(let k of [-1,1])cord(h,0x602919,.016,[k*.069,0,.383],[k*.119,-.016,.373],[k*.182,.012,.343])
 for(let i=-2;i<=2;i++)oval(h,0x633219,i*.08,.253-Math.abs(i)*.021,.221,.078)
 oval(h,0xf39469,0,-.063,.386,.042)
 cord(h,0xa74632,.013,[-.059,-.121,.357],[0,-.14,.359],[.06,-.12,.357])
 batch(root)
 root.animate=t=>{baby.position.y=.95+.018*Math.sin(2.3*t);h.rotation.z=-.56+.037*Math.sin(1.5*t)}
 return root
}
export function tableau(scene,project,radial){
 const stage=group(scene),performers=[]
 function place(o,x,y,z,size,shadow=true){
 stage.add(o);o.position.copy(project(x,y,z));o.scale.setScalar(size*(20-z)/20)
 if(shadow){
 let shade=new T.Sprite(new T.SpriteMaterial({map:radial,color:0x290c06,opacity:.88,depthWrite:false}))
 stage.add(shade);shade.position.copy(o.position);shade.scale.set(3.23*o.scale.x,.78*o.scale.x,1)
 }
 }
 const layout=[[0,104,512,4,1.32],[1,247,471,3,1.34],[2,390,445,2,1.28],[5,525,449,1.7,1.37],[6,715,452,1.7,1.39],[7,838,490,3,1.09],[8,995,426,2,1.34],[9,1144,507,3,1.35]]
 for(let [id,x,y,z,s] of layout){
 let o=actor(id);place(o,x,y,z,s)
 performers.push((t)=>{let bow=.17+.83*Math.pow(.5-.5*Math.cos(t*.95-id*.26),1.46)
 o.animate(t,false,(x<627?1:-1)*(id===5||id===6?.46:.84),bow,true)})
 }
 for(let i=0;i<6;i++){
 let x=[139,325,485,769,929,1115][i],y=[214,164,221,221,164,214][i]
 let o=actor(4);place(o,x,y,-1,.79-Math.sin(i*2)*.069,false)
 performers.push(t=>{o.position.y=project(x,y+12*Math.sin(t*1.62+i),-1).y;o.animate(t+i,false,x<627?.37:-.37,.35+.26*Math.sin(t*1.53+i),true)})
 }
 for(let [x,y,s] of [[967,535,1.36],[327,547,1.09]]){
 const lamb=group(),head=group(lamb,0,.64,.349)
 oval(lamb,ivory,0,.418,0,.5,.372,.374)
 for(let i=0;i<15;i++)oval(lamb,0xfff8de,.404*Math.cos(i*2.7),.461+.189*Math.sin(i*2.7),.189,.164)
 oval(head,0xdb965d,0,0,0,.263,.25,.218)
 for(let k of [-1,1]){
 oval(head,0x8e4b25,k*.27,.051,0,.128,.063,.066).rotation.z=-k*.61
 oval(head,ink,k*.105,.009,.207,.036,.052,.022);oval(head,ivory,k*.105,.031,.228,.012)
 oval(lamb,0x6a321c,k*.265,.123,0,.072,.126,.078)
 }
 oval(head,0x763929,0,-.079,.219,.044,.028,.032)
 for(let j=-2;j<=2;j++)oval(head,ivory,j*.089,.197-j*j*.013,.081,.098)
 batch(lamb);place(lamb,x,y,5.4,s)
 performers.push(t=>{head.rotation.y=x>600?-.61:.61;head.rotation.x=-.236+.184*Math.sin(t*2+x)})
 }
 const manger=crib();place(manger,627,556,5.8,1.97)
 const lamp=put(stage,new T.PointLight(0xffb751,11,9),0,-1.88,5)
 stage.visible=false
 return (show,t)=>{
 stage.visible=show
 if(!show)return
 for(let animate of performers)animate(t)
 manger.animate(t);lamp.intensity=11+2*Math.cos(2*t)
 }
}

export function nativityField(scene,project,radial){
 const stage=group(scene),cast=[],flames=[],lambs=[]
 function locate(o,x,y,z,size,ground=true){
 stage.add(o);o.position.copy(project(x,y,z));o.scale.setScalar(size*(20-z)/20)
 if(ground){
 const shade=put(stage,new T.Sprite(new T.SpriteMaterial({map:radial,color:0x100b20,opacity:.84,depthWrite:false})))
 shade.position.copy(o.position);shade.scale.set(3*o.scale.x,.88*o.scale.x,1)
 }
 return o
 }
 for(let [i,x,y] of [[7,370,465],[8,500,408],[9,801,454]]){
 const o=locate(actor(i),x,y,3,1.12)
 cast.push((t,b,u)=>{
 const jump=b===5?Math.sin(u*3.14)*Math.exp(-u*.9):0
 const rise=b<5?0:b===5?T.MathUtils.smoothstep(u,0,1):1
 o.animate(t,false,x>600?-.78:.78,b<5?.57:0)
 o.scale.y=o.scale.x*(.76+.24*rise)
 o.position.y=project(x,y,3).y+.46*jump
 const torso=o.children[0],head=torso.children[0]
 head.rotation.x-=rise*.51
 torso.rotation.z=(x>600?1:-1)*jump*.26
 })
 }
 for(let [x,y,s] of [[224,516,1.36],[320,556,1.22],[914,528,1.5],[1046,471,1.23],[982,417,1.05]]){
 const o=group(),h=group(o,0,.23,.316)
 oval(o,ivory,0,.241,0,.56,.28,.339)
 for(let i=0;i<14;i++)oval(o,0xfff9e9,.424*Math.sin(i*2.14),.28+.12*Math.cos(i*2.14),.128,.147)
 oval(h,0xb8784b,0,0,0,.26,.223,.235)
 for(let k of [-1,1]){
 oval(h,0x9a5231,k*.26,.012,0,.128,.061,.065)
 cord(h,ink,.015,[.06*k,.01,.242],[.107*k,-.014,.222],[.165*k,.008,.187])
 }
 oval(h,ink,0,-.08,.218,.038,.023,.028)
 for(let i=-2;i<=2;i++)oval(h,ivory,i*.083,.173,.096,.081)
 batch(o);locate(o,x,y,5,s);h.rotation.z=.29;lambs.push(o)
 }
 const fire=locate(group(),603,472,4,1.4)
 for(let i=0;i<12;i++){
 let a=i*Math.PI/6
 oval(fire,0x765342,.661*Math.cos(a),.1,.452*Math.sin(a),.163,.12,.149)
 const m=oval(fire,i%2?0xff8125:gold,.293*Math.cos(a),.45,.215*Math.sin(a),.172,.41,.133)
 m.material=new T.MeshBasicMaterial({color:i%2?0xff7821:0xffe977});flames.push(m)
 }
 const warm=put(fire,new T.PointLight(0xff842b,14,9),0,.86,.15)
 const light=put(stage,new T.Sprite(new T.SpriteMaterial({map:radial,color:0xffc24d,blending:T.AdditiveBlending,depthWrite:false})))
 light.position.copy(project(674,203,-2));light.scale.set(17,9,1)
 const host=locate(actor(4),655,271,1,1.27,false)
 for(let i=0;i<10;i++){
 const x=[129,259,386,505,803,923,1044,1151,909,307][i]
 const y=[172,236,147,211,159,232,143,207,139,138][i]
 const angel=locate(actor(4),x,y,-1,.57,false)
 cast.push((t,b,u)=>{
 angel.visible=b>=7
 if(!angel.visible)return
 const v=b===8?1:T.MathUtils.smoothstep(u,i*.19,i*.19+1.3)
 angel.position.y=project(x,y-270*(1-v)+10*Math.cos(t*1.85+i),-1).y
 angel.animate(t+i,false,x<627?.4:-.4)
 })
 }
 const straw=new T.InstancedMesh(new T.ConeGeometry(.022,.29,3),material(0x79bf41),800),dummy=new T.Object3D()
 const blades=Array.from({length:800},()=>project(Math.random()*1254,367+Math.random()*260,6))
 stage.add(straw);straw.frustumCulled=false
 let last=-1,at=0
 return (beat,t)=>{
 stage.visible=beat>=0
 if(last!==beat){last=beat;at=t}
 if(!stage.visible)return
 const u=t-at
 for(const pose of cast)pose(t,beat,u)
 for(const o of lambs)o.scale.y=o.scale.x*(1+.041*Math.sin(t*2+o.position.x))
 flames.forEach((f,i)=>{f.scale.y=.37+.156*Math.sin(t*10+i);f.rotation.z=.23*Math.cos(i+t*7)})
 warm.intensity=13+Math.cos(t*14)*2
 light.material.opacity=beat<3?0:beat===3?Math.min(.89,u*.32):.83+.07*Math.sin(t*3)
 host.visible=beat>=4
 if(host.visible){
 host.position.y=project(655,271-331*(beat===4?1-T.MathUtils.smoothstep(u,0,2.1):0)+10*Math.sin(t*2),1).y
 host.animate(t,false,0,.22)
 }
 for(let i=0;i<blades.length;i++){
 const p=blades[i];dummy.position.copy(p)
 dummy.rotation.z=beat<2?0:.58*Math.sin(p.x*2+t*4+p.y)
 dummy.scale.setScalar(.44+.36*(i%7)/7);dummy.updateMatrix();straw.setMatrixAt(i,dummy.matrix)
 }
 straw.instanceMatrix.needsUpdate=true
 }
}

