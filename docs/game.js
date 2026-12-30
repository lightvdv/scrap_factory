export const parts = ['Шестерни','Болты','Банки','Батарейки','Медные катушки','Микросхемы']
const values = [2,3,4,5,9,14]
const orders = [
  ['Каркас',-1,8,25], ['Редуктор',0,5,45], ['Крепления',1,7,60],
  ['Проводка',4,6,80], ['Питание',3,8,95], ['Консервы',2,10,120],
  ['Процессор',5,8,140], ['Катушки',4,10,180], ['Генератор тунца',-1,60,300]
]
const job = n => orders[n] || ['Заказ Барона',(n-9)%6,12,200]
export const valid = a => Array.isArray(a) && a.length===5 &&
  a.every(v=>Number.isSafeInteger(v)&&v>=0) && a[1]<=5 && a[2]<=5 && a[4]<job(a[3])[2]

function spawn(s){
  s.x=77+(s.slot%8)*101+Math.random()*36-18
  s.y=316+Math.floor(s.slot/8)*105+Math.random()*38-19
  s.r=Math.random()*1.6-.8
}

export class Game {
  cargo=[]
  buff=0
  cooldown=0
  timer=0
  toast=''
  remaining=0
  constructor(data,save=()=>{}){
    ;[this.cash,this.level,this.mill,this.order,this.progress]=valid(data)?data:[0,0,0,0,0]
    this.write=save
    this.stock()
  }
  get stage(){return Math.min(2,Math.floor(this.order/3))}
  get task(){return job(this.order)}
  get capacity(){return 4+this.level*2}
  get radius(){return 99+12*this.level}
  save(){this.write([this.cash,this.level,this.mill,this.order,this.progress])}
  stock(){
    const slots=Array.from({length:24},(_,i)=>i)
    const kinds=slots.map(i=>i%(4+this.stage))
    this.pile=slots.map(slot=>{
      const s={slot,kind:kinds.splice(Math.floor(Math.random()*kinds.length),1)[0]}
      spawn(s)
      return s
    })
  }
  message(text){this.toast=text; this.remaining=2}
  pet(){
    if(this.cooldown>0) return this.message('Болтик отдыхает ещё '+Math.ceil(this.cooldown)+' с')
    this.cooldown=45
    this.buff=12
    this.message('Мур-р! Лом вдвое дороже')
  }
  cost(key){return (key==='mill'?50:25)*(this[key]+1)**2}
  upgrade(key){
    const cost=this.cost(key)
    if(this[key]>=5) return
    if(this.cash<cost) return this.message('Не хватает $'+(cost-this.cash))
    this.cash-=cost
    this[key]++
    this.save()
  }
  // Select along the entire swipe, including the initial press.
  collect(a,b){
    const dx=b.x-a.x, dy=b.y-a.y, len=dx*dx+dy*dy
    const distance=s=>(s.x-a.x)**2+(s.y-a.y)**2
    const hits=this.pile.filter(s=>{
      if(this.cargo.includes(s)) return false
      const t=Math.min(1,Math.max(0,((s.x-a.x)*dx+(s.y-a.y)*dy)/(len||1)))
      return (s.x-a.x-t*dx)**2+(s.y-a.y-t*dy)**2<=this.radius**2
    })
    hits.sort((x,y)=>distance(x)-distance(y))
    this.cargo.push(...hits.slice(0,this.capacity-this.cargo.length))
  }
  release(sell){
    const [,kind,count,bonus]=this.task
    let sum=0
    for(const s of this.cargo){
      spawn(s)
      if(!sell) continue
      sum+=(values[s.kind]+this.mill*2)*(this.buff>0?2:1)
      if(kind===-1||s.kind===kind) this.progress++
    }
    this.cargo=[]
    if(!sum) return 0
    if(this.progress>=count){
      sum+=bonus
      this.progress=0
      this.order++
      this.stock()
      this.message(this.order===9?'Генератор запущен!':'Заказ выполнен! +$'+bonus)
    }
    this.cash+=sum
    this.save()
    return sum
  }
  tick(dt){
    this.remaining-=dt
    this.buff=Math.max(0,this.buff-dt)
    this.cooldown=Math.max(0,this.cooldown-dt)
    if(this.order>=9){
      this.timer+=dt
      if(this.timer>=5){
        this.cash+=25*Math.floor(this.timer/5)
        this.timer%=5
        this.save()
      }
    }
  }
}
