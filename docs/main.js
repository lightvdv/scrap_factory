import {Game,parts,objects,grades,conditions,jobs,costs,limit,salvage,odds,tiers,unlockAt} from './game.js?v=081'
import {load,save,writable} from './save.js?v=081'

const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d')
const initial=await load()
let game=new Game(initial,save)
const ink='#192b40', dark='#0f1e30', gold='#ffca48', white='#fff8e5', mint='#61e1c3', red='#f55945'
const tau=Math.PI*2
let tip={x:793,y:161}, aim={...tip}, pointer=null, time=0, flash=0
const buttons=[['mill',582,274,'Качество','+20 за заказ'],['level',870,305,'Инструменты','быстрее разборка']]
function resize(){
  const scale=Math.min(2,Math.max(1,canvas.clientWidth*devicePixelRatio/1200))
  canvas.width=Math.round(scale*1200)
  canvas.height=Math.round(scale*720)
  ctx.setTransform(canvas.width/1200,0,0,canvas.height/720,0,0)
  ctx.lineJoin=ctx.lineCap='round'
}
resize()
window.addEventListener('resize',resize)
function point(e){
  const r=canvas.getBoundingClientRect()
  return {x:(e.clientX-r.left)*1200/r.width,y:(e.clientY-r.top)*720/r.height}
}
let drag=null
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
function move(p){
  aim={x:clamp(p.x,60,1140),y:clamp(p.y,190,545)}
}
function overBench(){return aim.x>=330&&aim.x<850}
let panel=initial?false:'start',selected=0,notice=''
const colors=['#bfd1da',mint,'#d2a7ff',gold]
const price=()=>game.price*(game.buff>0?2:1)
const slots=Array.from({length:limit},(_,i)=>[407+i%4*123,465+Math.floor(i/4)*69])
const slotAt=(x,y)=>slots.findIndex(([u,v])=>Math.abs(x-u)<61&&Math.abs(y-v)<34)
const cards=tiers.flatMap((tier,row)=>tier.ids.map((id,col)=>({id,x:57+col*366,y:115+row*132})))
const starterX=[250,600,950]
function openCatalog(text=''){
  notice=text
  panel='catalog'
}
function help(){
  if(drag?.object!==undefined)return 'Отпусти на верстаке для покупки'
  if(hover>=0&&!drag){
    const {id,grade}=game.offer(hover)
    const wanted=game.targets(id)
    if(wanted.length)return 'Могут выпасть: '+wanted.map(k=>parts[k]).join(', ')
    return objects[id]+'  •  '+conditions[grade]+'  •  Нажми для осмотра'
  }
  if(drag)return 'Перетащи на чертёж для установки или замены'
  if(game.busy)return 'Нажимай на технику, чтобы помочь котам'
  if(game.complete)return 'Продай изделие или замени детали на лучшие'
  if(game.free<3)return 'Нужно 3 места. Установи или продай детали'
  if(game.stock.some(p=>game.needed(p.k)))return 'Перетащи деталь со склада на чертёж справа'
  return 'Нажми на технику или перетащи её на верстак'
}
function panelClick(x,y){
  if(panel==='start'){
    const id=starterX.findIndex(u=>Math.abs(x-u)<163)
    if(id<0||y<220||y>552)return
    game.select(id)
    // The first premium offer always supplies the selected starter parts.
    game.market[0].id=id
    game.diversify(2)
    game.save()
    panel=false
    return
  }
  if(panel==='lot'){
    if(y>=472&&y<=544){
      if(x>=325&&x<=575)panel=false
      if(x>=595&&x<=875){game.start(selected);panel=false}
    }
    return
  }
  if(panel==='reset'){
    if(x>=610&&x<=868&&y>=406&&y<=478){
      game=new Game(null,save)
      flash=0
      game.message('Новая игра')
      panel='start'
    }else if(x>=332&&x<=590&&y>=406&&y<=478)panel=false
    return
  }
  if(panel==='catalog'){
    if(x>1020&&y<112){panel=false;return}
    const card=cards.find(c=>x>=c.x&&x<c.x+351&&y>=c.y&&y<c.y+122)
    if(!card)return
    const {id}=card
    if(!game.unlocked(id)){
      notice='До открытия группы осталось продаж: '+(unlockAt(id)-game.sales)+'. Подойдут любые изделия.'
      return
    }
    if(!game.owned.includes(id)){selected=id;panel='buy';return}
    if(game.select(id))panel=false
    else notice=game.toast
    return
  }
  if(y<410||y>484)return
  if(x>=325&&x<=575){panel=panel==='buy'?'catalog':false;return}
  if(x<595||x>875)return
  if(panel==='buy'){
    if(!game.select(selected)){openCatalog(game.toast);return}
  }
  else game.sell(selected)
  panel=false
}
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel!=='start')panel=false})
canvas.onpointerdown=e=>{
  if(pointer!==null||e.button!==0)return
  const p=point(e),{x,y}=p
  if(panel){panelClick(x,y);return}
  if(x>650&&x<875&&y<72){panel='reset';return}
  if(x>=865&&x<=1183&&y>=485&&y<=570&&game.complete){
    const amount=game.deliver()
    if(game.newlyAvailable.length)game.message('+$'+amount+'   •   Открыты новые чертежи!')
    return
  }
  if(y>=605&&y<=682){
    for(const [key,left,w] of buttons)if(x>=left&&x<=left+w)game.upgrade(key)
    return
  }
  if(x>=863&&x<=1183&&y>=101&&y<161){openCatalog();return}
  if(x>=153&&x<=317&&y>=104&&y<=153){game.reroll();return}
  if(x>330&&x<850&&y>160&&y<430){
    if(game.busy)game.strike()
    else game.pet()
    return
  }
  const slot=findLot(x,y)
  if(slot>=0){
    if(game.busy){game.message('Коты ещё работают');return}
    drag={slot,object:game.offer(slot).id}
  }else{
    const bin=slotAt(x,y)
    if(!game.stock[bin])return
    drag={bin}
  }
  canvas.setPointerCapture(e.pointerId)
  pointer=e.pointerId
  move(p)
}
canvas.onpointermove=e=>{
  const p=point(e)
  if(pointer===e.pointerId)move(p)
  else if(e.pointerType==='mouse'&&!panel)hover=findLot(p.x,p.y)
}
canvas.onpointerleave=()=>{hover=-1}
canvas.onpointerup=e=>{
  if(pointer!==e.pointerId)return
  const p=point(e)
  move(p)
  if(drag.object!==undefined){
    if(overBench()&&p.y>=155&&p.y<584){game.remaining=0;game.start(drag.slot)}
    else if(findLot(p.x,p.y)===drag.slot){selected=drag.slot;panel='lot'}
    else game.message('Перетащи лот на верстак')
  }else if(p.x>=850&&p.y>=112&&p.y<=578){
    if(game.install(drag.bin)){game.remaining=0;flash=.45}
  }else if(slotAt(p.x,p.y)===drag.bin){
    selected=drag.bin
    panel='sell'
  }
  cancel()
}
function cancel(){
  pointer=null
  hover=-1
  drag=null
  aim={x:793,y:161}
}
canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(pointer===e.pointerId)cancel()}
window.addEventListener('blur',cancel)
canvas.oncontextmenu=e=>e.preventDefault()

function paint(color,b){
  ctx.fillStyle=color
  ctx.fill()
  if(b){ctx.lineWidth=b;ctx.strokeStyle=ink;ctx.stroke()}
}
function box(x,y,w,h,c,r=0,b=0){
  if(!r&&!b){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);return}
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);paint(c,b)
}
function dot(x,y,r,c,b=0,h=r){
  ctx.beginPath();ctx.ellipse(x,y,r,h,0,0,tau);paint(c,b)
}
function line(x,y,u,v,c,w=3){
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
}
function poly(points,c,b=0){
  ctx.beginPath()
  for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
  ctx.closePath();paint(c,b)
}
function label(str,x,y,size,c=white,align='center',weight=800){
  ctx.font=weight+' '+size+'px "Trebuchet MS",Arial,sans-serif'
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=c;ctx.fillText(str,x,y)
}
function gradient(y,h,a,b){
  const g=ctx.createLinearGradient(0,y,0,y+h)
  g.addColorStop(0,a);g.addColorStop(1,b);return g
}
function local(x,y,r=0){ctx.save();ctx.translate(x,y);ctx.rotate(r)}
function fish(x,y,c){
  dot(x-2,y,10,c,0,6)
  poly([x+3,y,x+13,y-7,x+13,y+7],c)
  dot(x-7,y,1.5,ink)
}
function landscape(){
  const stage=game.stage
  const wall=['#6cabb6','#ac6366','#343d65'][stage]
  const windowColor=['#b6e5e3','#ffce82','#b0b7ff'][stage]
  box(0,70,1200,190,gradient(70,190,['#58c6e4','#f68b69','#344277'][stage],['#ffefd1','#ffd27f','#b08ac0'][stage]))
  dot(704,155,47,'#fff7cf55');dot(704,155,36,'#fff5c9')
  for(let i=0;i<5;i++){
    const x=(i*301+time*5)%1470-140,y=118+i%3*23
    dot(x,y,53,'#ffffff6b',0,10);dot(x+8,y-9,25,'#ffffff6b',0,13)
  }
  for(let i=0;i<11;i++){
    const x=i*119-11,y=178+(i*37)%43
    box(x,y,105,90,wall)
    poly([x,y,x+52,y-22,x+52,y,x+105,y-22,x+105,y],wall)
    if(i%3===1){
      box(x+18,y-57,20,62,wall)
      for(let j=0;j<3;j++)box(x+18,y-51+j*16,20,6,windowColor)
    }
    for(let j=0;j<5;j++)box(x+7+j*19,y+7,12,13,windowColor)
  }
  box(0,238,1200,353,gradient(238,350,['#dfab72','#cc8658','#837b9c'][stage],['#ffe2aa','#ffc589','#c1afbf'][stage]))
  for(let i=0;i<31;i++){
    const x=i*40-4
    box(x,223,40,36,'#ae7455',3,2)
    line(x+4,227,x+36,227,'#e7a873',4);dot(x+20,238,3,ink)
  }
  box(0,251,1200,9,'#754d40',0,3)
  box(0,260,1200,11,'#5a302329')
  for(let i=0;i<140;i++)box(i*157%1200,270+i*79%310,5+i%12,4,'#693d3226',2)
  // Power lines along the fence, behind the workshop.
  for(const x of [280,604,928]){
    box(x-4,128,9,102,'#475763',2)
    line(x-18,138,x+18,138,'#475763',6)
    for(const dx of [-12,12]){
      line(x+dx,129,x+dx,141,'#475763',4)
      ctx.beginPath()
      ctx.moveTo(x+dx,132)
      ctx.quadraticCurveTo(x+dx+166,192+dx,x+dx+324,132)
      ctx.strokeStyle='#364859'
      ctx.lineWidth=2
      ctx.stroke()
    }
  }
}
function paw(x,y,c){
  dot(x,y+5,10,c,0,7)
  for(const i of [-1,1]){
    dot(x+i*12,y-3,3.5,c);dot(x+i*5,y-9,4,c)
  }
}
function cat(cx,cy,grey){
  local(cx,cy)
  ctx.scale(.73,.73)
  const fur=grey?'#99a8c5':'#f7993d'
  for(const k of [-1,1]){
    poly([k*84,-10,k*83,-85,k*24,-44],fur,5)
    poly([k*73,-24,k*76,-67,k*47,-42],'#f58476')
  }
  box(-82,-50,164,115,grey?gradient(-50,115,'#65789a','#c4d0e9'):gradient(-50,115,'#ef8136','#ffb855'),51,5)
  for(const k of [-1,1]){
    for(const y of [-12,1])poly([k*79,y-5,k*58,y,k*79,y+6],grey?'#455a7b':'#d36127')
    dot(k*47,21,12,'#ff8170',0,6)
    if(game.buff>0||time%4<.13){
      ctx.beginPath();ctx.arc(k*32,8,10,Math.PI,tau);ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.stroke()
    }else{
      const x=k*33+(tip.x-650)*.006
      dot(x,3,9,ink,0,12);dot(x-3,0,3,white)
    }
    dot(k*13,28,18,white,0,15)
    ctx.beginPath();ctx.arc(k*9,23,9,0,Math.PI);ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.stroke()
    for(const j of [-1,1])line(k*58,22+j*5,k*100,23+j*14,ink)
  }
  poly([-7,17,7,17,0,24],ink,3)
  box(-64,-107,128,65,grey?mint:gradient(-107,65,'#ffea77','#ffad21'),35,5)
  box(-12,-111,24,55,gold,8,4)
  box(-80,-64,160,20,grey?mint:gold,10,5)
  dot(0,-72,19,ink);paw(0,-72,gold)
  ctx.restore()
}
function appliance(id,x,y,scale=1,damage=0){
  local(x,y)
  ctx.scale(scale,scale)
  const glass=gradient(-40,60,'#93e2e1','#458298')
  if(id===0){
    // Rusty coupe. Wheels and windows come off in stages.
    if(damage<.68){
      poly([-67,-7,-42,-43,24,-43,59,-8],red,5)
      poly([-55,-9,-37,-36,-12,-36,-12,-9],glass,3)
      poly([-5,-36,20,-36,45,-9,-5,-9],glass,3)
      line(-31,-30,-38,-17,white,3)
    }
    box(-87,-12,174,44,gradient(-12,44,'#ff8a4d','#ce3636'),12,5)
    box(-92,17,184,11,'#9bb4c7',4,4)
    box(65,-5,17,13,'#ffef9f',4,3)
    box(-84,-3,11,13,'#9c3733',2)
    line(-7,-7,-7,16,ink,2);line(0,0,9,0,ink,4)
    for(const k of [-1,1]){
      dot(k*53,27,23,ink)
      if(damage<(k<0?.27:.5)){
        dot(k*53,27,15,'#abc3ce',3);dot(k*53,27,7,'#587085',2)
      }
    }
    dot(25,12,5,'#a5382b');dot(33,6,3,'#a5382b')
  }else if(id===1){
    box(-44,-52,88,106,'#409b9d',12,5)
    box(-43,-50,72,103,'#d9eee1',9,4)
    if(damage>.3){
      box(-36,-8,58,53,'#335465',3)
      for(let i=0;i<3;i++)box(-30,i*16,44,7,'#de854b',3,2)
    }else{
      box(-34,0,7,23,'#7e9fa7',3,2)
      box(-10,15,23,20,'#fff5be',2)
      fish(1,25,red)
    }
    line(-42,-14,28,-14,ink,4)
    box(-34,-40,7,18,'#9bb4c7',3,2)
    dot(10,-33,6,red,2)
    if(damage>.7)box(-36,-45,57,25,ink,3)
  }else{
    if(damage<.26){
      line(-5,-28,-37,-54,ink,5);line(-5,-28,28,-55,ink,5)
      dot(-37,-54,5,ink);dot(28,-55,5,ink)
    }
    box(-50,38,99,12,ink,5)
    box(-69,-31,138,77,'#af785b',11,5)
    box(-61,-24,93,63,damage<.55?glass:dark,15,4)
    if(damage<.55){
      poly([-39,-22,-20,-22,-48,30,-58,21],'#ffffff40')
      line(8,-20,-9,3,ink);line(-9,3,7,6,ink);line(7,6,-4,28,ink)
    }else component(5,-15,8,.8)
    for(const j of [-12,10])dot(49,j,8,gold,3)
    for(let i=0;i<3;i++)line(40,24+i*5,58,24+i*5,ink,2)
  }
  ctx.restore()
}
// Back-to-front placement. The price tag and the tilted body are both draggable.
const heaps=[
  {x:103,y:220,r:-.17,size:.96},
  {x:225,y:343,r:.19,size:1.02},
  {x:119,y:480,r:-.09,size:1.13}
]
let hover=-1
function findLot(x,y){
  for(let i=heaps.length-1;i>=0;i--){
    const h=heaps[i],dx=x-h.x,dy=y-h.y
    if(Math.abs(dy-62)<21&&Math.abs(dx)<(game.targets(game.offer(i).id).length?91:55))return i
    const u=(dx*Math.cos(h.r)+dy*Math.sin(h.r))/h.size
    const v=(dy*Math.cos(h.r)-dx*Math.sin(h.r))/h.size
    if(Math.abs(u)<[94,49,73][game.offer(i).id]&&Math.abs(v)<56)return i
  }
  return -1
}
function tire(x,y,r,a){
  local(x,y,a)
  dot(0,0,r,'#455261',3,r*.87)
  for(let i=0;i<14;i++){
    ctx.rotate(tau/14)
    line(0,-r*.9,3,-r*.7,'#273747',3)
  }
  dot(0,0,r*.55,'#1a2936',2,r*.48)
  dot(2,3,r*.36,'#776355',0,r*.29)
  ctx.restore()
}
function drum(x,y,a){
  local(x,y,a)
  box(-26,-33,52,65,gradient(-33,66,'#b56b42','#743f37'),5,3)
  for(const j of [-17,10,27])box(-28,j,56,6,'#6e7a78',3,2)
  dot(0,-31,26,'#8d5440',3,7)
  dot(12,-32,5,ink,0,3)
  ctx.restore()
}
function heap(x,y,width,depth,seed){
  const shades=['#936148','#596777','#796660','#667877','#a77754','#4d575d']
  local(x,y)
  dot(0,depth*.65,width*.57,'#502c2644',0,depth*.43)
  poly([-width*.55,depth*.7,-width*.4,0,0,-depth*.7,width*.48,0,width*.5,depth*.7,0,depth], '#4b4650')
  for(let i=0;i<26;i++){
    const n=seed+i*41,dx=Math.sin(n*13)*width*.44
    const dy=(i/26-.6+Math.abs(dx)/width)*depth
    local(dx,dy,Math.sin(n)*.9)
    const w=19+n%31
    box(-w/2,-8,w,18,shades[n%6],3,2)
    line(3-w/2,-5,w/2-4,-5,'#ffffff40',2)
    if(i%2===0)dot(5-w/2,3,2,ink)
    ctx.restore()
  }
  ctx.restore()
}
function yard(){
  ctx.save()
  ctx.beginPath();ctx.rect(0,90,336,498);ctx.clip()
  // Stacked metal, a derelict chassis and half-buried tyres.
  heap(100,282,226,80,20)
  heap(288,284,104,61,5)
  local(261,247,.31)
  box(-53,-37,106,68,'#a16949',6,4)
  for(let j=-38;j<=38;j+=13)line(j,-30,j,25,'#714333',5)
  ctx.restore()
  tire(307,242,33,-.6)
  drum(38,319,-.34)
  tire(76,350,29,.6)
  heap(211,388,210,61,10)
  heap(74,443,134,89,43)
  for(let i=0;i<3;i++){
    local(45,390+i*12,-.35)
    box(-64,-6,126,13,'#7c9699',4,3)
    dot(58,0,6,ink)
    ctx.restore()
  }
  tire(11,427,39,.28)
  drum(276,478,.43)
  heap(140,532,260,58,37)
  tire(255,530,36,.33)
  tire(304,553,21,-.6)
  for(const [x,y] of [[15,369],[308,313],[303,491],[28,571],[218,562],[324,574]]){
    for(let k=-2;k<=2;k++){
      poly([x-4,y,x+k*13,y-16-14*Math.cos(k),x+5,y],k%2?'#688748':'#425c44',1)
    }
  }
  for(const [i,h] of heaps.entries()){
    const {id,cost,grade}=game.offer(i)
    const useful=game.targets(id).length>0
    if(drag?.slot===i)continue
    const hot=hover===i&&!panel&&!drag
    dot(h.x,h.y+44,80,'#13212b5e',0,19)
    local(h.x,h.y-(hot?7:0),h.r)
    ctx.shadowColor=useful?'#36ff9d':'#fff389'
    ctx.shadowBlur=hot?18:useful?10:0
    appliance(id,0,0,h.size)
    ctx.restore()
    // A small salvage tag stays horizontal even on a tilted appliance.
    local(h.x,h.y+62)
    const width=useful?180:102
    box(-width/2,-17,width,34,hot?gold:ink,9,2)
    label(cost?'$'+cost:'Даром',-width/2+30,1,cost?17:15,hot?ink:game.cash>=cost?white:'#ffab95')
    for(let j=0;j<3;j++)box(-width/2+60+j*12,-6,8,13,j<=grade?hot?ink:gold:'#506070',2)
    if(useful){
      box(8,-14,79,28,mint,6)
      label('Для сборки',48,1,13,ink)
    }
    ctx.restore()
  }
  ctx.restore()
  box(14,104,303,46,ink,12)
  label('СВАЛКА',32,128,20,white,'left')
  box(157,109,155,36,'#34566a',9)
  label(game.refresh>0?'Ещё '+Math.ceil(game.refresh)+' с':'Новый завоз',235,128,17,mint)
}
function worker(x,k){
  const beat=(1+Math.cos(game.elapsed* Math.PI*5+(k<0?Math.PI:0)))/2
  const hit=game.busy?beat**3:0
  const y=308+hit*11+Math.sin(time*3+k)*3
  local(x,y)
  box(-42,13,84,86,k===1?'#249e98':'#8e69aa',24,5)
  box(-24,44,48,40,ink,8)
  paw(0,62,gold)
  ctx.restore()
  cat(x,y,k<0)
  local(x+k*52,y+49,k*(.38+.9*hit))
  line(0,6,0,-76,ink,14);line(0,6,0,-76,'#be7240',7)
  box(-24,-87,49,27,'#829bae',5,4)
  line(-17,-81,17,-81,white,3)
  dot(0,0,14,white,4)
  ctx.restore()
  if(hit>.52){
    for(let i=0;i<5;i++){
      const x1=x+k*110,y1=y+25
      line(x1+Math.cos(i)*12,y1-Math.sin(i)*12,x1+Math.cos(i)*27,y1-Math.sin(i)*27,gold,5)
    }
  }
}
function component(k,x,y,scale=1){
  local(x,y)
  ctx.scale(scale,scale)
  switch(k){
    case 0:
      poly([-90,-22,-68,-22,-51,4,72,4,85,19,-75,19],red,5)
      box(-79,15,167,12,'#8dacbb',4,4)
      for(let i=0;i<4;i++)dot(-52+i*37,12,3,ink)
      break
    case 1:
      for(const dx of [-49,49]){
        dot(dx,0,25,ink);dot(dx,0,17,'#abc3ce',3);dot(dx,0,8,'#587085',3)
        for(let j=0;j<4;j++)dot(dx+Math.sin(j*1.57)*12,Math.cos(j*1.57)*12,2,white)
      }
      break
    case 2:
      box(-45,-34,90,68,'#34465d',7,4)
      for(let j=-2;j<=2;j++)box(-37,j*12-4,74,9,'#ef9350',4,2)
      line(-34,-24,-34,24,'#ffbd72',4)
      break
    case 3:
      box(-36,16,72,13,'#7694ae',3,3)
      box(-31,-26,62,47,gradient(-26,47,'#7496aa','#254661'),16,4)
      box(-39,-10,14,24,gold,4,3)
      line(27,-9,39,-9,'#eb8e57',6);line(39,-9,39,-30,'#eb8e57',6)
      dot(0,-1,10,mint,3)
      break
    case 4:
      box(-46,-33,92,66,'#50637c',9,4)
      box(-38,-26,76,50,gradient(-24,48,'#75e7da','#26989d'),8,3)
      fish(0,-1,white)
      break
    case 5:
      box(-38,-28,76,56,'#298760',5,4)
      for(let j=-2;j<=2;j++){
        line(-32,j*9,33,j*9,mint,2)
        dot(28,j*9,3,gold)
      }
      box(-19,-17,35,35,ink,3)
      paw(-2,0,gold)
      break
    case 6:
      box(-44,-21,88,46,'#7896b3',8,4)
      for(let i=-2;i<=2;i++)box(i*13-6,-29,12,45,'#b8d3d8',4,3)
      box(-21,-5,42,30,red,4,3);paw(0,10,white)
      break
    case 7:
      dot(0,0,37,'#3b566a',4)
      for(let i=0;i<5;i++){ctx.rotate(tau/5);dot(17,0,15,mint,2,8)}
      dot(0,0,9,gold,3)
      break
    case 8:
      box(-33,-35,66,70,'#975c3d',9,4)
      dot(0,0,27,'#50677f',5);dot(0,0,14,dark);dot(0,0,9,gold)
  }
  ctx.restore()
}
function crate(bin,x,y){
  const p=game.stock[bin]
  local(x,y)
  box(-58,-31,116,63,p?dark:'#314b62',9,2)
  if(p){
    component(p.k,-12,-9,p.k===0?.4:.46)
    label('★'+(p.q+1),35,-12,16,colors[p.q])
    label(parts[p.k],0,18,15,colors[p.q])
    if(game.needed(p.k))dot(-46,-19,5,mint)
  }else label('+',0,0,22,'#668299')
  ctx.restore()
}
function workshop(){
  const active=drag?.object!==undefined
  if(active&&overBench())box(329,155,527,420,mint,21)
  box(340,328,505,241,'#456277',16,5)
  for(const x of [353,814]){
    box(x,180,17,169,'#648795',4,4)
    for(let y=200;y<333;y+=40)dot(x+8,y,4,ink)
  }
  box(339,162,507,43,ink,8)
  const title=game.busy?'Разбираем!':active?'Отпусти здесь':'Разборка'
  label(title.toUpperCase(),593,185,22,active?mint:white)
  box(349,381,486,47,'#263e52',5)
  box(336,369,513,29,active?mint:'#dc9150',7,4)
  for(let i=0;i<16;i++)line(351+i*31,377,344+i*31,390,ink,6)
  worker(428,1);worker(755,-1)
  if(game.busy){
    const d=game.elapsed/game.duration
    appliance(game.machine,592+Math.sin(52*time)*3,318+Math.cos(time*32)*3,1-.26*d,d)
    box(378,408,427,10,dark,5)
    box(378,408,427*d,10,mint,5)
  }else{
    ctx.setLineDash([9,6])
    box(531,251,122,110,active?'#55dfb8ae':'#fff9de98',14,3)
    ctx.setLineDash([])
    label('Сюда',591,303,28,ink)
    label('технику',591,327,20,ink)
    label(game.buff?'МУР ×2   '+Math.ceil(game.buff)+' с':game.cooldown?'Отдых  '+Math.ceil(game.cooldown)+' с':'Погладь кота для бонуса ×2',592,415,17,white)
  }
  for(const [i,[x,y]] of slots.entries()){
    if(drag?.bin!==i)crate(i,x,y)
  }
  if(game.busy){
    const d=game.elapsed/game.duration
    game.pending.forEach((p,i)=>{
      const t=clamp((d-.22-.18*i)*3,0,1)
      const [x,y]=slots[game.stock.length+i]
      if(t>0)component(p.k,592+(x-592)*t,318+(y-318)*t-80*Math.sin(t*Math.PI),.3+.15*t)
    })
  }
}
function product(plan,installed,x0,y0,scale,active=false){
  const required=jobs[plan][1]
  const complete=required.every(k=>installed.includes(k))
  if(plan>=9){
    const layout=[[[5,-44,0],[8,43,0]],[[0,0,4],[1,0,39],[6,0,-31]],[[4,-42,4],[7,45,0]]][plan-9]
    local(x0,y0)
  ctx.scale(scale,scale)
    if(complete){
      box(-100,-48,200,96,plan===9?'#dba365':'#479eaa',18,5)
      for(const k of [-1,1])poly([k*93,-44,k*90,-76,k*55,-45],gold,4)
    }
    for(const [k,x,y] of layout){
      ctx.globalAlpha=installed.includes(k)?1:active&&game.stock[drag.bin].k===k?.8:.25
      component(k,x,y)
    }
    ctx.globalAlpha=1
    ctx.restore()
  }else{
  const wheels=required.includes(1), cool=required.includes(2), screen=required.includes(4)
  const layout=[[0,0,33],[1,3,68],[2,-40,0],[3,49,5],[4,-37,-60],[5,51,-58]]
  local(x0,y0)
  ctx.scale(scale,scale)
  // Seat each pair on the same chassis, collapsing absent tiers.
  const yShift=wheels&&cool&&screen?0:wheels&&!cool&&!screen?-38:wheels?-12:screen&&cool?27:screen?60:0
  const height=required.length===6?1:1.18
  ctx.scale(height,height)
  if(complete){
    if(cool||screen){
      const top=cool&&screen||screen&&!wheels?-99:-40
      const bottom=screen&&!cool&&!wheels?-19:44
      box(-94,top+yShift,192,bottom-top,'#a1c2cf',10,5)
      if(!wheels)box(-85,bottom+yShift,175,12,ink,4)
    }else{
      box(-46,-6+yShift,110,41,'#c78c54',5,4)
      fish(7,14+yShift,white)
    }
  }
  for(const [k,x,y] of layout){
    if(!required.includes(k))continue
    const placed=installed.includes(k)
    const hovered=active&&game.stock[drag.bin].k===k
    ctx.globalAlpha=placed?1:hovered?.78:.24
    component(k,x,y+yShift+(k>=4&&!cool&&wheels?58:0))
    ctx.globalAlpha=1
  }
  if(complete){
    const model=plan
    if(model===6){
      for(const k of [-1,1])poly([k*90,-47,k*88,-72,k*57,-47],gold,4)
      paw(4,18,gold)
    }
    if(model===7){
      for(let i=0;i<3;i++)box(-33+i*24,74,21,18,'#b2faff',5,2)
    }
    if(model===8){
      box(-29,-15,58,32,red,8,3)
      fish(0,1,white)
    }
    if(model===2){
      line(62,16,80,-21,ink,5)
      dot(80,-21,6,red,2)
    }
  }
  ctx.restore()
  }
}

function starter(){
  box(0,0,1200,720,'#08121ede')
  box(48,91,1104,528,ink,25)
  label('Что соберём первым?',600,144,36)
  label('Три бесплатных чертежа. Переключаться между ними можно в любой момент.',600,191,21,mint)
  starterX.forEach((x,id)=>{
    const [title,list,base]=jobs[id]
    box(x-162,220,324,332,'#304960',17)
    label(title,x,256,25)
    product(id,list,x,344,.91)
    label(list.map(k=>parts[k]).join(' + '),x,426,18)
    label(objects[id]+'  •  $32',x,461,17,mint)
    box(x-144,485,288,50,gold,12)
    label('Собрать  ·  от $'+base,x,511,20,ink)
  })
  label('Первый лот даст обе детали. Деньги спишутся только при покупке техники.',600,586,18)
}
function blueprint(){
  const active=drag?.bin!==undefined
  box(863,118,320,453,active?mint:ink,19,4)
  box(870,125,306,439,ink,14)
  box(863,103,320,56,gold,14,4)
  label('Сменить чертёж',1023,132,24,ink)
  label(game.task[0],1023,181,25,white)
  box(882,207,282,225,'#254963',9)
  for(let i=1;i<14;i++)line(882+i*20,208,882+i*20,431,'#ffffff12',1)
  for(let i=1;i<11;i++)line(883,207+i*20,1163,207+i*20,'#ffffff12',1)
  product(game.plan,game.installed,1023,316,1,active)
  if(game.build.length){
    const score=1+game.build.reduce((sum,p)=>sum+p.q,0)/game.build.length
    box(982,209,82,25,dark,9)
    label('★ '+score.toFixed(1),1023,222,16,colors[Math.round(score)-1])
  }
  if(flash>0){
    for(let i=0;i<12;i++)dot(1023+Math.sin(i*tau/12)*(130-flash*100),320+Math.cos(i*tau/12)*(107-flash*100),flash*10,gold)
  }
  const missing=game.required.filter(k=>!game.installed.includes(k))
  if(game.complete){
    label('Качество  ★ '+(1+game.quality).toFixed(1)+' / 4',1023,461,19,mint)
    box(880,488,286,65,gold,13)
    label('Продать   +$'+price(),1023,521,22,ink)
  }else{
    label(active?'Отпусти деталь здесь':'Нужны детали   •   $'+price(),1023,458,19,active?mint:gold)
    missing.forEach((k,i)=>{
      const x=954+i%2*139,y=489+Math.floor(i/2)*26
      label(parts[k],x,y,17,game.stock.some(p=>p.k===k)?mint:white)
    })
  }
}
function overlay(){
  if(panel==='reset'){resetPanel();return}
  if(panel==='start'){starter();return}
  box(0,0,1200,720,'#08121ede')
  if(panel==='lot'){
    const {id,grade,cost}=game.offer(selected)
    const [both,extra]=odds[grade]
    box(255,105,690,475,ink,24)
    label(objects[id]+'   •   '+conditions[grade],600,153,29,gold)
    label('Хотя бы одна основная деталь   •   обе с шансом '+both+'%',600,211,20)
    for(const [i,k] of [id*2,id*2+1,id+6].entries()){
      const x=399+i*200
      const wanted=game.missing(k)
      box(x-91,235,182,142,wanted?'#226352':dark,12)
      const status=wanted?'Для сборки':game.installed.includes(k)?'Установлено':game.stock.some(p=>p.k===k)?'На складе':''
      label(status,x,254,16,wanted?mint:'#9eb8ca')
      component(k,x,302,.8)
      label(parts[k],x,356,19,wanted?mint:i===2?gold:white)
    }
    label('Дополнительно: '+parts[id+6]+'   •   '+extra+'%',600,399,21,gold)
    label('Чем лучше лот, тем чаще выпадают детали с 3–4 звёздами',600,436,17)
    box(325,472,250,72,'#bdd3e1',14)
    box(595,472,280,72,gold,14)
    label('Назад',450,508,22,ink)
    label(cost?'Купить за $'+cost:'Забрать даром',735,508,22,ink)
    return
  }
  if(panel==='catalog'){
    box(33,30,1134,660,ink,24)
    label('ЧЕРТЕЖИ',58,74,30,white,'left')
    label('Продажи: '+game.sales+'     •     Мои чертежи: '+game.owned.length+' / '+jobs.length+'     •     $'+game.cash,631,65,20,gold)
    const goal=game.nextTier
    label(goal?'Следующая группа: '+game.sales+' / '+goal.sales+' проданных изделий':'Все группы открыты',631,94,17,mint)
    box(1020,48,122,49,'#42627c',12)
    label('Закрыть',1081,73,19)
    cards.forEach(({x,y,id:i})=>{
      const [name,list,base]=jobs[i]
      if(!game.unlocked(i)){
        box(x,y,351,122,dark,13)
        label(name,x+17,y+28,20,'#b5c9da','left')
        label('Продажи   '+game.sales+' / '+unlockAt(i),x+17,y+65,18,'#a1bcd3','left')
        box(x+17,y+94,311,9,'#344960',5)
        if(game.sales)box(x+17,y+94,311*game.sales/unlockAt(i),9,mint,5)
        ctx.beginPath()
        ctx.arc(x+310,y+38,10,Math.PI,2*Math.PI)
        ctx.lineWidth=4;ctx.strokeStyle='#9bb3c6';ctx.stroke()
        box(x+294,y+38,32,25,'#9bb3c6',5)
        dot(x+310,y+50,4,dark)
        return
      }
      const have=game.owned.includes(i)
      const available=list.filter(k=>game.installed.includes(k)||game.stock.some(p=>p.k===k)).length
      box(x,y,351,122,i===game.plan?'#216962':game.newlyAvailable.includes(i)?'#534937':'#304960',13)
      label(name,x+14,y+24,20,white,'left')
      label(available+'/'+list.length,x+332,y+24,18,available===list.length?mint:white,'right')
      list.forEach((k,n)=>{
        const pos=x+33+n*53
        component(k,pos,y+59,k===0?.25:.41)
        if(game.installed.includes(k)||game.stock.some(p=>p.k===k))line(pos-15,y+78,pos+15,y+78,mint,3)
      })
      label('От $'+(base+game.mill*20),x+14,y+101,17,white,'left')
      label(i===game.plan?'Выбран':have?'Выбрать':'Купить $'+costs[i],x+333,y+101,18,have?mint:gold,'right')
    })
    label(notice||'При смене чертежа детали вернутся на склад. Зелёная линия — деталь уже есть.',600,660,19,notice?gold:white)
    return
  }
  const buying=panel==='buy'
  const p=game.stock[selected]
  box(270,186,660,340,ink,23,4)
  label(buying?jobs[selected][0]:parts[p.k],600,243,32,white)
  if(buying){
    label('Чертёж останется у тебя навсегда',600,304,22,gold)
    label('Баланс  $'+game.cash,600,355,21,white)
  }else{
    label('Качество  ★'+(p.q+1)+'   •   '+grades[p.q],600,303,23,colors[p.q])
    label('Для сборки перетащи деталь на чертёж',600,354,20)
  }
  box(325,410,250,74,'#c0d6e2',14)
  label('Назад',450,447,22,ink)
  box(595,410,280,74,gold,14)
  label(buying?'Купить за $'+costs[selected]:'Продать за $'+salvage(p),735,447,22,ink)
}
function resetPanel(){
  box(0,0,1200,720,'#08121ecc')
  box(290,212,620,300,ink,22,4)
  label('Начать заново?',600,268,34,gold)
  label('Сбросятся деньги, улучшения, детали',600,328,23)
  label('и все заказы в этом браузере.',600,361,23)
  box(332,406,258,72,'#c0d6e2',14)
  label('Отмена',461,442,24,ink)
  box(610,406,258,72,red,14)
  label('Сбросить игру',739,442,24,white)
}
function crane(){
  const {x,y}=tip
  box(0,72,1200,16,'#496075',0,4)
  const base=y-(drag?48:5)
  for(const k of [-12,12])line(x+k,81,x+k,Math.max(82,base-40),ink,5)
  box(x-41,69,82,31,gold,7,5)
  for(const k of [-24,24])dot(x+k,84,6,ink)
  if(drag){
    if(drag.object!==undefined)appliance(drag.object,x,y,.96)
    else crate(drag.bin,x,y)
  }
  box(x-31,base-57,62,39,red,8,5)
  line(x-21,base-48,x+5,base-48,'#ffad70',4)
  box(x-51,base-34,102,32,ink,6)
  for(let i=0;i<5;i++)line(x-43+i*18,base-11,x-32+i*18,base-29,gold,8)
  box(x-49,base-9,98,10,'#cde6ea',3,3)
}
function hud(){
  box(0,0,1200,72,ink)
  box(24,13,46,46,gold,14)
  paw(47,38,ink)
  label('SCRAP',87,38,32,white,'left',900)
  label('CATS',209,38,32,gold,'left',900)
  const goal=game.nextTier
  label(game.generator?'Тунец +$25 каждые 5 с':goal?'Продажи   '+game.sales+' / '+goal.sales:'Продано: '+game.sales,476,38,21,mint)
  box(651,10,223,52,'#3c5670',14)
  label('Начать заново',762,38,21,white)
  dot(970,36,21,gold,3);dot(970,36,15,'#ec9226');label('$',970,38,22,white)
  label(game.cash,1168,39,game.cash>=1e7?24:32,gold,'right')
  box(0,588,1200,132,ink)
  label(game.remaining>0?game.toast:'Склад  '+game.stock.length+' / '+limit+'    •    Нажми на деталь для продажи',25,623,18,game.remaining>0?gold:white,'left')

  box(30,650,518,11,dark,6)
  if(game.stock.length)box(30,650,518*game.stock.length/limit,11,game.free<3?gold:mint,6)
  label(help(),30,690,18,'#bed3dc','left',600)
  for(const [key,x,w,name,desc] of buttons){
    const max=game[key]===5,ok=!max&&game.cash>=game.cost(key)
    box(x,610,w,75,ok?'#c77a28':'#40546c',15)
    box(x,605,w,74,ok?gold:'#c0d6e2',15)
    label(name,x+17,631,22,ink,'left')
    label(max?'MAX':'$'+game.cost(key),x+w-17,631,21,ink,'right')
    label('Ур. '+game[key]+'   ·   '+desc,x+17,659,16,ink,'left',600)
  }
  label((writable?'':'Без сохранения  ·  ')+'Scrap Cats   v0.8.1',1172,701,16,'#bbcedb','right')
}
let last=performance.now()
function frame(now){
  const dt=Math.max(0,Math.min(.1,(now-last)/1000))
  last=now; time+=dt
  flash=Math.max(0,flash-dt)
  if(!panel)game.tick(dt)
  const follow=1-Math.exp(-40*dt)
  tip.x+=(aim.x-tip.x)*follow
  tip.y+=(aim.y-tip.y)*follow
  landscape()
  yard()
  workshop()
  blueprint()
  crane()
  hud()
  if(panel)overlay()
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
