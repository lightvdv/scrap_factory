export const parts = ['Шестерни','Болты','Банки','Батарейки','Медные катушки','Микросхемы']
const values = [2,3,4,5,9,14]
const orders = [
  ['Каркас',-1,8,25], ['Редуктор',0,5,45], ['Крепления',1,7,60],
  ['Проводка',4,6,80], ['Питание',3,8,95], ['Консервы',2,10,120],
  ['Процессор',5,8,140], ['Катушки',4,10,180], ['Генератор тунца',-1,60,300]
]
const job = n => orders[n] || ['Заказ Барона',(n-9)%6,12,200]
export const valid = a => Array.isArray(a) && (a.length===5||(
    a.length===7 && [null,0,1,2].includes(a[5]) &&
    Array.isArray(a[6]) && a[6].length===2 && a[6].every(bin=>
      Array.isArray(bin) && (bin.length===0 || (a[5]===null && bin.length>=4 && bin.length<=9)) &&
      bin.every(k=>Number.isInteger(k)&&k>=0&&k<parts.length))
  )) &&
  a.slice(0,5).every(v=>Number.isSafeInteger(v)&&v>=0) && a[1]<=5 && a[2]<=5 && a[4]<job(a[3])[2]

export const objects=['Автомобиль','Холодильник','Телевизор']
export const routes=['Дробилка','Плавильня']
export const duration=2.4

// Each appliance yields a box of mechanisms and a box of metal.
const recipes=[
  [[0,0,0,3],[1,1,1,2]],
  [[3,3,0,3],[2,2,2,1]],
  [[3,0,3,0],[1,1,2,2]]
]

export class Game {
  machine=null
  elapsed=0
  bins=[[],[]]
  buff=0
  cooldown=0
  timer=0
  toast=''
  remaining=0
  constructor(data,save=()=>{}){
    ;[this.cash,this.level,this.mill,this.order,this.progress]=valid(data)?data:[0,0,0,0,0]
    if(valid(data)&&data.length===7){
      this.machine=data[5]
      this.bins=data[6].map(bin=>[...bin])
    }
    this.write=save
  }
  get stage(){return Math.min(2,Math.floor(this.order/3))}
  get task(){return job(this.order)}
  get capacity(){return 4+this.level}
  get busy(){return this.machine!==null}
  get ready(){return this.bins.some(bin=>bin.length)}
  save(){this.write([this.cash,this.level,this.mill,this.order,this.progress,this.machine,this.bins.map(bin=>[...bin])])}
  contents(id){
    const [chips,metal]=recipes[id].map(bin=>[...bin])
    if(this.stage>=1){
      if(id===1)metal.splice(0,2,4,4)
      else metal[3]=4
    }
    if(this.stage===2){
      if(id===2)chips.splice(0,3,5,5,5)
      else chips[3]=5
    }
    return [chips,metal].map(bin=>Array.from({length:this.capacity},(_,i)=>bin[i%4]))
  }
  start(id){
    if(this.busy||this.ready||!recipes[id])return false
    this.machine=id
    this.elapsed=0
    this.save()
    return true
  }
  strike(){
    if(this.busy)this.elapsed=Math.min(duration,this.elapsed+.32)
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
  process(bin,destination){
    if(!this.bins[bin]?.length||bin!==destination)return 0
    const [,kind,count,bonus]=this.task
    let sum=0
    for(const part of this.bins[bin]){
      sum+=(values[part]+this.mill*2)*(this.buff>0?2:1)
      if(kind===-1||part===kind)this.progress++
    }
    this.bins[bin]=[]
    if(this.progress>=count){
      sum+=bonus
      this.progress=0
      this.order++

      this.message(this.order===9?'Генератор запущен!':'Заказ выполнен! +$'+bonus)
    }
    this.cash+=sum
    this.save()
    return sum
  }
  tick(dt){
    if(this.busy){
      this.elapsed+=dt
      if(this.elapsed>=duration){
        this.bins=this.contents(this.machine)
        this.machine=null
        this.save()
      }
    }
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
