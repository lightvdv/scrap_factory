import {Game,parts} from './game.js'
import {load,save,writable} from './save.js'

const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d')
const game=new Game(await load(),save)
const ink='#192b40', dark='#0f1e30', gold='#ffca48', white='#fff8e5', mint='#61e1c3', red='#f55945'
const tau=Math.PI*2
let tip={x:563,y:262}, aim={...tip}, pointer=null, time=0, flash=0, payout=0
const buttons=[['mill',582,274,'Дробилка','+2 за предмет'],['level',870,305,'Магнит','+2 места и радиус']]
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
function move(p){
  const next={x:Math.max(55,Math.min(1145,p.x)),y:Math.max(272,Math.min(554,p.y))}
  if(pointer!==null) game.collect(aim,next)
  aim=next
}
canvas.onpointerdown=e=>{
  if(pointer!==null||e.button!==0)return
  const p=point(e),{x,y}=p
  if(y>=605&&y<=682){
    for(const [key,left,w] of buttons) if(x>=left&&x<=left+w)game.upgrade(key)
    return
  }
  if(x>902&&x<1127&&y>103&&y<330){game.pet();return}
  if(y<245||y>588)return
  canvas.setPointerCapture(e.pointerId)
  move(p)
  pointer=e.pointerId
  game.collect(aim,aim)
}
canvas.onpointermove=e=>{
  const p=point(e)
  if(pointer===e.pointerId) {
    for(const sample of e.getCoalescedEvents?.()||[])move(point(sample))
    move(p)
  } else if(pointer===null&&e.pointerType==='mouse'&&p.y>245&&p.y<589&&p.x<842)move(p)
}
canvas.onpointerup=e=>{
  if(pointer!==e.pointerId)return
  move(point(e))
  pointer=null
  const sum=game.release(aim.x>845)
  if(sum){flash=1;payout=sum}
  if(aim.x>845)aim={x:812,y:274}
}
function cancel(){
  if(pointer!==null)game.release(false)
  pointer=null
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
function gear(x,y,r){
  local(x,y,r)
  for(let i=0;i<8;i++){
    ctx.rotate(tau/8);box(-6,-25,12,15,'#97b2c7',2,3)
  }
  dot(0,0,18,'#afc8d7',3)
  dot(0,0,12,'#7590a6')
  dot(0,0,7,ink)
  ctx.restore()
}
function fish(x,y,c){
  dot(x-2,y,10,c,0,6)
  poly([x+3,y,x+13,y-7,x+13,y+7],c)
  dot(x-7,y,1.5,ink)
}
function scrap(s,carried){
  const {x,y,kind}=s
  if(!carried){
    dot(x,y+20,29,'#7f493847',0,7)
    if(kind===game.task[1]){
      dot(x,y,35+Math.sin(time*5)*2,'#fff4b2aa')
      ctx.strokeStyle=white;ctx.lineWidth=3;ctx.stroke()
    }
  }
  local(x,y,s.r)
  switch(kind){
    case 0:gear(0,0,0);break
    case 1:
      box(-9,-14,18,37,'#93afc3',4,3)
      for(let i=-5;i<20;i+=6)line(-7,i+3,7,i,ink,2)
      box(-18,-21,36,14,'#cadde7',4,3)
      line(-12,-17,7,-17,white,2);break
    case 2:
      box(-16,-19,32,38,red,3,3)
      box(-14,-10,28,20,white)
      fish(0,0,red)
      for(const i of [-22,16])box(-18,i,36,7,'#c8d6d6',3,3)
      break
    case 3:
      box(-9,-25,18,9,ink,2)
      box(-16,-19,32,42,'#259a93',5,3)
      box(-14,-17,28,9,gold,3)
      poly([1,-5,-8,8,-1,8,-4,19,9,3,2,3],white);break
    case 4:
      box(-18,-23,36,46,ink,5)
      for(let i=-17;i<17;i+=7)box(-15,i,30,7,'#f6803f',3,1.5)
      line(-7,-13,-7,13,'#ffd8a4',3);break
    case 5:
      for(let i=-12;i<=12;i+=8){line(i,-25,i,25,ink,5);line(-25,i,25,i,ink,5)}
      box(-19,-19,38,38,'#9863bc',5,3);box(-10,-10,20,20,gold,3,2)
  }
  ctx.restore()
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
function cat(){
  local(1015,278+Math.sin(time*3)*3)
  for(const k of [-1,1]){
    poly([k*84,-10,k*83,-85,k*24,-44],'#f7993d',5)
    poly([k*73,-24,k*76,-67,k*47,-42],'#f58476')
  }
  box(-82,-50,164,115,gradient(-50,115,'#ef8136','#ffb855'),51,5)
  for(const k of [-1,1]){
    for(const y of [-12,1])poly([k*79,y-5,k*58,y,k*79,y+6],'#d36127')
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
  box(-64,-107,128,65,gradient(-107,65,'#ffea77','#ffad21'),35,5)
  box(-12,-111,24,55,gold,8,4)
  box(-80,-64,160,20,gold,10,5)
  dot(0,-72,19,ink);paw(0,-72,gold)
  ctx.restore()
}
function crusher(){
  const active=pointer!==null&&aim.x>845
  dot(1015,556,166,'#56383445',0,25)
  box(872,359,286,204,'#115661',20,6)
  box(872,410,286,136,gradient(410,130,'#45cab6','#259896'),14,5)
  cat()
  box(854,329,322,104,active?mint:gold,17,6)
  box(868,342,294,78,dark,8)
  for(let i=0;i<5;i++)gear(901+i*57,381,(time-flash*5)*(i%2?1:-1))
  for(const x of [941,1089]){
    box(x-22,313,44,32,white,14,4)
    for(const k of [-1,1])line(x+k*6,336,x+k*6,343,'#ac7660',2)
  }
  box(895,455,240,62,ink,10)
  label(active?'СБРОСЬ!':'ДРОБИЛКА',1015,488,27,active?mint:white)
  for(const x of [890,1140])for(const y of [447,530])dot(x,y,5,'#bacdd3',2)
  box(901,104,228,45,ink,22)
  const boost=game.buff>0
  const bubble=boost?'МУР ×2  ·  '+Math.ceil(game.buff)+' с':game.cooldown>0?'Отдых  '+Math.ceil(game.cooldown)+' с':'Погладь меня!'
  label(flash>0?'+$'+payout:bubble,1015,128,23,boost||flash?gold:white)
  if(flash>0){
    const t=1-flash
    for(let i=0;i<29;i++){
      const x=1015+Math.sin(73*i)*t*220,y=387-(240+i*11)*t+410*t*t
      dot(x,y,flash*6,i%2?gold:white)
    }
  }
}
function crane(){
  const {x,y}=tip
  box(0,72,1200,16,'#496075',0,4)
  for(const k of [-12,12]){
    const u=x+k
    if(u>901&&u<1129){line(u,81,u,104,ink,5);line(u,149,u,y-45,ink,5)}
    else line(u,81,u,y-45,ink,5)
  }
  box(x-41,69,82,31,gold,7,5)
  for(const k of [-24,24])dot(x+k,84,6,ink)
  if(pointer!==null){
    dot(x,y,game.radius,'#fffbd94a')
    ctx.strokeStyle=white;ctx.lineWidth=2;ctx.setLineDash([9,7]);ctx.stroke();ctx.setLineDash([])
  }
  for(const s of game.cargo)scrap(s,true)
  box(x-31,y-57,62,39,red,8,5)
  line(x-21,y-48,x+5,y-48,'#ffad70',4)
  box(x-51,y-34,102,32,ink,6)
  for(let i=0;i<5;i++)line(x-43+i*18,y-11,x-32+i*18,y-29,gold,8)
  box(x-49,y-9,98,10,'#cde6ea',3,3)
}
function hud(){
  const [title,type,goal,bonus]=game.task
  box(0,0,1200,72,ink)
  box(24,13,46,46,gold,14)
  paw(47,38,ink)
  label('SCRAP',87,38,32,white,'left',900)
  label('CATS',209,38,32,gold,'left',900)
  label(['Дедушкина свалка','Медный порт','Технопарк'][game.stage],476,38,23,white)
  box(651,14,223,44,dark,22)
  label('ГРУЗ   '+game.cargo.length+' / '+game.capacity,762,38,23,mint)
  dot(970,36,21,gold,3);dot(970,36,15,'#ec9226');label('$',970,38,22,white)
  label(game.cash,1168,39,game.cash>=1e7?24:32,gold,'right')
  box(22,109,487,104,ink,18)
  label(game.order>=9?'ТУНЕЦ  +$25 КАЖДЫЕ 5 С':'ГЕНЕРАТОР ТУНЦА   ·   '+(game.order+1)+' / 9',44,133,17,gold,'left')
  label(title,44,166,26,white,'left')
  label('+$'+bonus,484,165,24,mint,'right')
  for(let i=0;i<9;i++)box(43+i*50,190,44,7,i<game.order?gold:i===game.order?mint:'#40546c',4)
  box(0,588,1200,132,ink)
  label(game.remaining>0?game.toast:type<0?'Любой лом':parts[type],30,627,25,game.remaining>0?gold:white,'left')
  label(game.progress+' / '+goal,548,627,24,mint,'right')
  box(30,650,518,11,dark,6)
  if(game.progress)box(30,650,518*game.progress/goal,11,mint,6)
  label('Зажми, собери лом и отпусти над дробилкой',30,690,19,'#bed3dc','left',600)
  for(const [key,x,w,name,desc] of buttons){
    const max=game[key]===5,ok=!max&&game.cash>=game.cost(key)
    box(x,610,w,75,ok?'#c77a28':'#40546c',15)
    box(x,605,w,74,ok?gold:'#c0d6e2',15)
    label(name,x+17,631,22,ink,'left')
    label(max?'MAX':'$'+game.cost(key),x+w-17,631,21,ink,'right')
    label('Ур. '+game[key]+'   ·   '+desc,x+17,659,16,ink,'left',600)
  }
  label((writable?'':'Без сохранения  ·  ')+'Scrap Cats   v0.3.0',1172,701,16,'#bbcedb','right')
}
let last=performance.now()
function frame(now){
  const dt=Math.max(0,Math.min(.1,(now-last)/1000))
  last=now; time+=dt
  flash=Math.max(0,flash-dt)
  game.tick(dt)
  const follow=1-Math.exp(-40*dt), pull=1-Math.exp(-24*dt)
  tip.x+=(aim.x-tip.x)*follow
  tip.y+=(aim.y-tip.y)*follow
  game.cargo.forEach((s,i)=>{
    s.x+=(tip.x+(i%4-1.5)*31-s.x)*pull
    s.y+=(tip.y+13+Math.floor(i/4)*25-s.y)*pull
    s.r+=dt*2
  })
  landscape()
  for(const s of game.pile)if(!game.cargo.includes(s))scrap(s,false)
  crusher()
  crane()
  hud()
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
