import {Game,parts,objects} from './game.js?v=050'
import {load,save,writable} from './save.js?v=050'

const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d')
let game=new Game(await load(),save)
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
const rows=[250,380,510], trays=[475,712]
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
function move(p){
  aim={x:clamp(p.x,60,1140),y:clamp(p.y,190,545)}
}
function overBench(){return aim.x>=330&&aim.x<850}
let panel=false
const price=()=>game.price*(game.buff>0?2:1)
function help(){
  if(drag?.object!==undefined)return 'Отпусти технику на верстаке между котами'
  if(drag)return 'Поставь деталь на чертёж справа'
  if(game.complete)return 'Готово! Нажми «Сдать заказ» справа'
  if(game.busy)return 'Нажимай на технику, чтобы помочь котам'
  if(game.ready)return 'Перетащи детали на чертёж справа'
  return 'На верстак: '+objects.filter((_,i)=>game.needed(i)).join(', ')
}
function panelClick(x,y){
  if(x>=610&&x<=868&&y>=406&&y<=478){
    game=new Game(null,save)
    game.save()
    flash=0
    game.message('Новая игра')
    panel=false
  }else if(x>=332&&x<=590&&y>=406&&y<=478)panel=false
}
window.addEventListener('keydown',e=>{if(e.key==='Escape')panel=false})
canvas.onpointerdown=e=>{
  if(pointer!==null||e.button!==0)return
  const p=point(e),{x,y}=p
  if(panel){panelClick(x,y);return}
  if(x>650&&x<875&&y<72){panel=true;return}
  if(x>=865&&x<=1183&&y>=485&&y<=570&&game.complete){
    game.deliver()
    return
  }
  if(y>=605&&y<=682){
    for(const [key,left,w] of buttons)if(x>=left&&x<=left+w)game.upgrade(key)
    return
  }
  if(x>330&&x<850&&y>160&&y<430){
    if(game.busy)game.strike()
    else game.pet()
    return
  }
  if(x>=15&&x<330&&y>=188&&y<578){
    const object=Math.floor((y-188)/130)
    if(game.busy||game.ready||game.complete||!game.needed(object)){
      game.message(game.busy?'Коты ещё работают':game.ready?'Установи детали':game.complete?'Сдай заказ':'Не нужно для заказа')
      return
    }
    drag={object}
  }else if(x>=340&&x<845&&y>=430&&y<=578){
    const bin=x<594?0:1
    if(game.trays[bin]===null)return
    drag={bin}
  }else return
  canvas.setPointerCapture(e.pointerId)
  pointer=e.pointerId
  move(p)
}
canvas.onpointermove=e=>{if(pointer===e.pointerId)move(point(e))}
canvas.onpointerup=e=>{
  if(pointer!==e.pointerId)return
  const p=point(e)
  move(p)
  if(drag.object!==undefined){
    if(overBench()&&p.y>=155&&p.y<584){game.remaining=0;game.start(drag.object)}
    else game.message('Сначала на верстак к котам')
  }else if(p.x>=850&&p.y>=112&&p.y<=578){
    game.install(drag.bin)
    game.remaining=0
    flash=.45
  }else game.message('Перенеси на чертёж справа')
  cancel()
}
function cancel(){
  pointer=null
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
  for(let i=0;i<12;i++)box(839,276+i*26,5,14,white,2)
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
function yard(){
  for(const [id,y] of rows.entries()){
    const n=game.needed(id)
    box(19,y-58,294,121,'#6d493c',15,4)
    box(19,y-58,294,112,gradient(y-58,112,'#fff0c9','#e7b775'),14,4)
    dot(103,y+41,69,'#69372840',0,9)
    if(drag?.object!==id)appliance(id,101,y,.81)
    label(objects[id],237,y-15,18,ink)
    box(184,y+5,106,31,n?ink:'#c8955e',14)
    label(n?'К заказу':'Позже',237,y+21,16,n?mint:ink)
  }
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
  }
  ctx.restore()
}
function crate(bin,x,y){
  const k=game.trays[bin]
  local(x,y)
  box(-105,-48,210,98,ink,12,4)
  if(k!==null){
    component(k,0,-16,.78)
    box(-106,13,212,38,mint,8,4)
    label(parts[k],0,33,20,ink)
  }else label('Деталь '+(bin+1),0,1,18,'#91a9bc')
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
  const title=game.busy?'Разбираем!':game.ready?'Детали готовы':game.complete?'Сдай заказ справа':active?'Отпусти здесь':'Разборка'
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
    label(game.complete?'Заказ':game.ready?'Сними':'Сюда',591,303,28,ink)
    label(game.complete?'готов':game.ready?'детали':'технику',591,327,20,ink)
    label(game.buff?'МУР ×2   '+Math.ceil(game.buff)+' с':game.cooldown?'Отдых  '+Math.ceil(game.cooldown)+' с':'Погладь кота для бонуса ×2',592,415,17,white)
  }
  for(const [i,x] of trays.entries()){
    if(drag?.bin!==i)crate(i,x,500)
  }
  if(game.busy){
    const d=game.elapsed/game.duration
    for(let i=0;i<2;i++){
      const t=clamp((d-.28-.25*i)*3,0,1)
      if(t>0&&game.contents(game.machine)[i]!==null){
        component(2*game.machine+i,592+(trays[i]-592)*t,318+166*t-80*Math.sin(t*Math.PI),.25+.53*t)
      }
    }
  }
}
function blueprint(){
  const active=drag?.bin!==undefined
  box(863,118,320,453,active?mint:ink,19,4)
  box(870,125,306,439,ink,14)
  label(game.complete?'ГОТОВО':'СБОРКА',1023,150,17,gold)
  label(game.task[0],1023,181,25,white)
  box(882,207,282,225,'#254963',9)
  for(let i=1;i<14;i++)line(882+i*20,208,882+i*20,431,'#ffffff12',1)
  for(let i=1;i<11;i++)line(883,207+i*20,1163,207+i*20,'#ffffff12',1)
  const wheels=game.required.includes(1), cool=game.required.includes(2), screen=game.required.includes(4)
  const layout=[[0,0,33],[1,3,68],[2,-40,0],[3,49,5],[4,-37,-60],[5,51,-58]]
  local(1023,316)
  // Seat each pair on the same chassis, collapsing absent tiers.
  const yShift=wheels&&cool&&screen?0:wheels&&!cool&&!screen?-38:wheels?-12:screen&&cool?27:screen?60:0
  const height=game.required.length===6?1:1.18
  ctx.scale(height,height)
  if(game.complete){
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
    if(!game.required.includes(k))continue
    const placed=game.installed.includes(k)
    const hovered=active&&game.trays[drag.bin]===k
    ctx.globalAlpha=placed?1:hovered?.78:.24
    component(k,x,y+yShift+(k>=4&&!cool&&wheels?58:0))
    ctx.globalAlpha=1
  }
  if(game.complete){
    const model=game.order<9?game.order:3+(game.order-9)%6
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
  if(flash>0){
    for(let i=0;i<12;i++)dot(1023+Math.sin(i*tau/12)*(130-flash*100),320+Math.cos(i*tau/12)*(107-flash*100),flash*10,gold)
  }
  const missing=game.required.filter(k=>!game.installed.includes(k))
  if(game.complete){
    label('Все детали установлены',1023,461,19,mint)
    box(880,488,286,65,gold,13)
    label('Сдать заказ   +$'+price(),1023,521,22,ink)
  }else{
    label(active?'Отпусти деталь здесь':'Нужны детали',1023,458,19,active?mint:gold)
    missing.forEach((k,i)=>{
      const x=954+i%2*139,y=489+Math.floor(i/2)*26
      label(parts[k],x,y,17,game.trays.includes(k)?mint:white)
    })
  }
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
  const [title]=game.task
  box(0,0,1200,72,ink)
  box(24,13,46,46,gold,14)
  paw(47,38,ink)
  label('SCRAP',87,38,32,white,'left',900)
  label('CATS',209,38,32,gold,'left',900)
  label(['Дедушкина свалка','Медный порт','Технопарк'][game.stage],476,38,23,white)
  box(651,10,223,52,'#3c5670',14)
  label('Начать заново',762,38,21,white)
  dot(970,36,21,gold,3);dot(970,36,15,'#ec9226');label('$',970,38,22,white)
  label(game.cash,1168,39,game.cash>=1e7?24:32,gold,'right')
  box(19,102,294,81,ink,13)
  label(game.order>=9?'ТУНЕЦ  +$25 / 5 С':'ЗАКАЗ   '+(game.order+1)+'/9',34,120,15,gold,'left')
  label(title,34,146,19,white,'left')
  label('+$'+price(),298,146,17,mint,'right')
  for(let i=0;i<9;i++)box(35+i*29,164,24,6,i<game.order?gold:i===game.order?mint:'#40546c',3)
  box(0,588,1200,132,ink)
  label(game.remaining>0?game.toast:'Детали на чертеже',30,627,24,game.remaining>0?gold:white,'left')
  label(game.installed.length+' / '+game.required.length,548,627,24,mint,'right')
  box(30,650,518,11,dark,6)
  if(game.installed.length)box(30,650,518*game.installed.length/game.required.length,11,mint,6)
  label(help(),30,690,18,'#bed3dc','left',600)
  for(const [key,x,w,name,desc] of buttons){
    const max=game[key]===5,ok=!max&&game.cash>=game.cost(key)
    box(x,610,w,75,ok?'#c77a28':'#40546c',15)
    box(x,605,w,74,ok?gold:'#c0d6e2',15)
    label(name,x+17,631,22,ink,'left')
    label(max?'MAX':'$'+game.cost(key),x+w-17,631,21,ink,'right')
    label('Ур. '+game[key]+'   ·   '+desc,x+17,659,16,ink,'left',600)
  }
  label((writable?'':'Без сохранения  ·  ')+'Scrap Cats   v0.5.0',1172,701,16,'#bbcedb','right')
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
  if(panel)resetPanel()
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
