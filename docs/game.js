export const objects=['Автомобиль','Холодильник','Телевизор']
export const parts=['Рама','Колёса','Радиатор','Компрессор','Экран','Плата']
// Parts are installed once each. The drawing updates after every installation.
const jobs=[
  ['Тележка',[0,1],65],
  ['Охладитель',[2,3],80],
  ['Эхолот',[4,5],95],
  ['Холодный фургон',[0,1,2,3],160],
  ['Робот-курьер',[0,1,4,5],180],
  ['Умная морозилка',[2,3,4,5],200],
  ['Котобот',[0,1,4,5],240],
  ['Ледогенератор',[2,3,4,5],260],
  ['Генератор тунца',[0,1,2,3,4,5],500]
]
const job=n=>jobs[n<9?n:3+(n-9)%6]
const nat=n=>Number.isSafeInteger(n)&&n>=0
const source=n=>n===null||[0,1,2].includes(n)
const part=n=>Number.isInteger(n)&&n>=0&&n<6
const oldGoals=[8,5,7,6,8,10,8,10,60]
export function valid(a){
  if(Array.isArray(a))return [5,7].includes(a.length)&&a.slice(0,5).every(nat)&&
    a[1]<=5&&a[2]<=5&&a[4]<(oldGoals[a[3]]||12)&&
    (a.length===5||(source(a[5])&&Array.isArray(a[6])&&a[6].length===2&&a[6].every(b=>Array.isArray(b)&&b.every(part))))
  return a?.version===5&&[a.cash,a.level,a.mill,a.order].every(nat)&&a.level<=5&&a.mill<=5&&
    source(a.machine)&&Array.isArray(a.installed)&&a.installed.every(k=>job(a.order)[1].includes(k))&&
    new Set(a.installed).size===a.installed.length&&Array.isArray(a.trays)&&a.trays.length===2&&
    a.trays.every((k,i)=>k===null||(part(k)&&k%2===i&&job(a.order)[1].includes(k)&&!a.installed.includes(k)))
}

export class Game {
  cash=0
  level=0
  mill=0
  order=0
  installed=[]
  trays=[null,null]
  machine=null
  elapsed=0
  buff=0
  cooldown=0
  timer=0
  toast=''
  remaining=0
  constructor(data,save=()=>{}){
    this.write=save
    if(!valid(data))return
    if(Array.isArray(data)){
      ;[this.cash,this.level,this.mill,this.order]=data
      // Convert legacy order credit to installed parts, keeping the order unfinished.
      const credit=Math.floor(data[4]*this.required.length/(oldGoals[this.order]||12))
      this.installed=this.required.slice(0,credit)
      if(this.needed(data[5]))this.machine=data[5]
      if(data[6]?.some(b=>b.length)){
        const id=this.nextSource
        this.trays=this.contents(id)
      }
      this.save()
    }else{
      for(const key of ['cash','level','mill','order','machine'])this[key]=data[key]
      this.installed=[...data.installed]
      this.trays=[...data.trays]
    }
  }
  save(){
    const {cash,level,mill,order,machine}=this
    this.write({version:5,cash,level,mill,order,machine,installed:[...this.installed],trays:[...this.trays]})
  }
  get stage(){return Math.min(2,Math.floor(this.order/3))}
  get task(){return job(this.order)}
  get required(){return this.task[1]}
  get duration(){return 2.4-.28*this.level}
  get busy(){return this.machine!==null}
  get ready(){return this.trays.some(part)}
  get complete(){return this.required.every(k=>this.installed.includes(k))}
  get price(){return this.task[2]+this.mill*20}
  get nextSource(){return objects.findIndex((_,id)=>this.needed(id))}
  contents(id){
    return [2*id,2*id+1].map(k=>this.required.includes(k)&&!this.installed.includes(k)?k:null)
  }
  needed(id){return Number.isInteger(id)&&this.contents(id).some(part)}
  start(id){
    if(this.busy||this.ready||!this.needed(id))return false
    this.machine=id
    this.elapsed=0
    this.save()
    return true
  }
  strike(){
    if(this.busy)this.elapsed=Math.min(this.duration,this.elapsed+.32)
  }
  message(text){this.toast=text;this.remaining=2}
  pet(){
    if(this.cooldown>0)return this.message('Болтик отдыхает ещё '+Math.ceil(this.cooldown)+' с')
    this.cooldown=45
    this.buff=12
    this.message('Мур-р! Цена заказа ×2')
  }
  cost(key){return (key==='mill'?50:25)*(this[key]+1)**2}
  upgrade(key){
    const cost=this.cost(key)
    if(this[key]>=5)return
    if(this.cash<cost)return this.message('Не хватает $'+(cost-this.cash))
    this.cash-=cost
    this[key]++
    this.save()
  }
  install(slot){
    const k=this.trays[slot]
    if(!part(k)||this.installed.includes(k)||!this.required.includes(k))return false
    this.installed.push(k)
    this.trays[slot]=null
    this.save()
    return true
  }
  deliver(){
    if(!this.complete)return 0
    const amount=this.price*(this.buff>0?2:1)
    this.cash+=amount
    this.order++
    this.installed=[]
    this.message(this.order===9?'Генератор запущен!':'Заказ сдан! +$'+amount)
    this.save()
    return amount
  }
  tick(dt){
    if(this.busy){
      this.elapsed+=dt
      if(this.elapsed>=this.duration){
        this.trays=this.contents(this.machine)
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
