export const objects=['Автомобиль','Холодильник','Телевизор']
export const parts=['Рама','Колёса','Радиатор','Компрессор','Экран','Плата','Мотор','Вентилятор','Динамик']
// Parts are installed once each. The drawing updates after every installation.
export const jobs=[
  ['Тележка',[0,1],65],
  ['Охладитель',[2,3],80],
  ['Эхолот',[4,5],95],
  ['Холодный фургон',[0,1,2,3],160],
  ['Робот-курьер',[0,1,4,5],180],
  ['Умная морозилка',[2,3,4,5],200],
  ['Котобот',[0,1,4,5],240],
  ['Ледогенератор',[2,3,4,5],260],
  ['Генератор тунца',[0,1,2,3,4,5],500],
  ['Мяу-колонка',[5,8],150],
  ['Усатый турбоход',[0,1,6],220],
  ['Обдув для лап',[4,7],165]
]
const job=n=>jobs[n<9?n:3+(n-9)%6]
const nat=n=>Number.isSafeInteger(n)&&n>=0
const source=n=>n===null||[0,1,2].includes(n)
const part=n=>Number.isInteger(n)&&n>=0&&n<6
const oldGoals=[8,5,7,6,8,10,8,10,60]
function legacy(a){
  if(Array.isArray(a))return [5,7].includes(a.length)&&a.slice(0,5).every(nat)&&
    a[1]<=5&&a[2]<=5&&a[4]<(oldGoals[a[3]]||12)&&
    (a.length===5||(source(a[5])&&Array.isArray(a[6])&&a[6].length===2&&a[6].every(b=>Array.isArray(b)&&b.every(part))))
  return a?.version===5&&[a.cash,a.level,a.mill,a.order].every(nat)&&a.level<=5&&a.mill<=5&&
    source(a.machine)&&Array.isArray(a.installed)&&a.installed.every(k=>job(a.order)[1].includes(k))&&
    new Set(a.installed).size===a.installed.length&&Array.isArray(a.trays)&&a.trays.length===2&&
    a.trays.every((k,i)=>k===null||(part(k)&&k%2===i&&job(a.order)[1].includes(k)&&!a.installed.includes(k)))
}

// Keep blueprint IDs stable for existing saves, independent of catalog order.
export const tiers=[
  {sales:0,ids:[0,1,2]},
  {sales:1,ids:[3,4,5]},
  {sales:3,ids:[9,10,11]},
  {sales:6,ids:[6,7,8]}
]
export const unlockAt=id=>tiers.find(t=>t.ids.includes(id))?.sales
export const costs=[0,0,0,90,110,130,210,240,480,75,145,95]
export const grades=['Б/у','Хорошая','Отличная','Редкая']
export const conditions=['Износ','Стандарт','Премиум']
export const limit=8
const item=p=>p&&nat(p.k)&&p.k<parts.length&&nat(p.q)&&p.q<4
const offer=o=>o&&nat(o.id)&&o.id<3&&nat(o.grade)&&o.grade<3&&nat(o.cost)
export const salvage=p=>[5,9,15,25][p.q]
const fresh=k=>({k,q:0})
export function valid(a){
  if(a?.version!==6)return legacy(a)
  return [a.cash,a.level,a.mill,a.sales,a.plan].every(nat)&&a.level<=5&&a.mill<=5&&
    Array.isArray(a.owned)&&a.owned.every(i=>nat(i)&&i<jobs.length)&&a.owned.includes(a.plan)&&
    Array.isArray(a.market)&&a.market.length===3&&a.market.every(offer)&&
    [a.stock,a.build,a.pending].every(list=>Array.isArray(list)&&list.every(item))&&
    a.stock.length+a.pending.length<=limit&&source(a.machine)&&
    (a.machine===null?a.pending.length===0:a.pending.length>0)&&
    a.build.every(p=>jobs[a.plan][1].includes(p.k))&&new Set(a.build.map(p=>p.k)).size===a.build.length
}

// Premium lots have better odds of intact pairs, rare components and higher grades.
export const odds=[[34,8],[65,20],[100,40]]
export function roll(offer,rng=Math.random){
  const {id,grade}=offer
  const pair=[id*2,id*2+1]
  if(rng()<.4)pair.reverse()
  if(rng()>=odds[grade][0]/100)pair.pop()
  if(rng()<odds[grade][1]/100)pair.push(6+id)
  const thresholds=[[.7,.93,.99],[.38,.78,.96],[.10,.48,.85]][grade]
  return pair.map(k=>{
    const r=rng()
    return {k,q:thresholds.filter(t=>r>=t).length}
  })
}
const fields=['cash','level','mill','sales','plan','owned','stock','build','market','pending','machine','generator']
export class Game {
  cash=100
  level=0
  mill=0
  sales=0
  plan=0
  owned=[0,1,2]
  stock=[]
  build=[]
  market=[]
  pending=[]
  machine=null
  generator=false
  elapsed=0
  buff=0
  cooldown=0
  timer=0
  refresh=0
  toast=''
  remaining=0
  constructor(data,save=()=>{},rng=Math.random){
    this.write=save
    this.rng=rng
    if(valid(data)&&data.version===6){
      for(const key of fields)this[key]=structuredClone(data[key])
      return
    }
    if(legacy(data)){
      const old=Array.isArray(data)
      const [cash,level,mill,n]=old?data:[data.cash,data.level,data.mill,data.order]
      this.cash=cash
      this.level=level
      this.mill=mill
      this.sales=n
      this.generator=n>=9
      this.plan=jobs.indexOf(job(n))
      this.owned=jobs.map((_,i)=>i).filter(i=>i<3||(i<=n&&i<9))
      this.build=(old?this.required.slice(0,Math.floor(data[4]*this.required.length/(oldGoals[n]||12))):data.installed).map(fresh)
      if(!old)this.stock=data.trays.filter(part).map(fresh)
      this.machine=(old?data[5]:data.machine)??null
      if(this.busy)this.pending=[2*this.machine,2*this.machine+1].map(fresh)
    }
    this.restock()
    if(!valid(data))this.market[0]={id:0,grade:2,cost:32}
    this.diversify(2)
    this.save()
  }
  save(){
    const data={version:6}
    for(const key of fields)data[key]=structuredClone(this[key])
    this.write(data)
  }
  get stage(){return Math.min(2,Math.floor(this.sales/3))}
  get task(){return jobs[this.plan]}
  get required(){return this.task[1]}
  get installed(){return this.build.map(p=>p.k)}
  get duration(){return 2.4-.28*this.level}
  get busy(){return this.machine!==null}
  get complete(){return this.required.every(k=>this.installed.includes(k))}
  get quality(){return this.build.reduce((sum,p)=>sum+p.q,0)/this.required.length}
  get price(){return Math.round((this.task[2]+this.mill*20)*(1+this.quality*.35))}
  get free(){return limit-this.stock.length-this.pending.length}
  needed(k){return this.required.includes(k)&&!this.installed.includes(k)}
  missing(k){return this.needed(k)&&!this.stock.some(p=>p.k===k)}
  targets(id){return [id*2,id*2+1,id+6].filter(k=>this.missing(k))}
  restock(){
    const first=Math.floor(this.rng()*3)
    this.market=[first,(first+1+Math.floor(this.rng()*2))%3,Math.floor(this.rng()*3)].map(id=>this.lot(id))
  }
  diversify(slot){
    const id=this.market[slot].id
    if(this.market.every(o=>o.id===id))this.market[slot].id=(id+1+Math.floor(this.rng()*2))%3
  }
  lot(id=Math.floor(this.rng()*3)){
    const grade=Math.floor(this.rng()*3)
    return {id,grade,cost:[10,19,32][grade]+Math.floor(this.rng()*5)}
  }
  offer(slot){
    if(slot===0&&this.market.every(o=>o.cost>this.cash))return {id:this.market[0].id,grade:0,cost:0}
    return this.market[slot]
  }
  reroll(){
    if(this.refresh>0)return
    this.restock()
    this.refresh=5
    this.save()
  }
  start(slot){
    const lot=this.offer(slot)
    if(this.busy||!lot)return false
    if(this.cash<lot.cost)return this.message('Не хватает $'+(lot.cost-this.cash))
    if(this.free<3)return this.message('Нужно 3 места. Продай лишние детали')
    this.cash-=lot.cost
    this.machine=lot.id
    this.pending=roll(lot,this.rng)
    this.market[slot]=this.lot()
    this.diversify(slot)
    this.elapsed=0
    this.save()
    return true
  }
  strike(){if(this.busy)this.elapsed=Math.min(this.duration,this.elapsed+.32)}
  message(text){this.toast=text;this.remaining=2.2;return false}
  pet(){
    if(this.cooldown>0)return this.message('Болтик отдыхает ещё '+Math.ceil(this.cooldown)+' с')
    this.cooldown=45
    this.buff=12
    this.message('Мур-р! Цена изделия ×2')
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
  unlocked(id){
    return this.owned.includes(id)||this.sales>=unlockAt(id)
  }
  get nextTier(){
    return tiers.find(t=>t.ids.some(id=>!this.unlocked(id)))
  }
  get newlyAvailable(){
    return tiers.find(t=>t.sales===this.sales)?.ids.filter(id=>!this.owned.includes(id))??[]
  }
  select(id){
    if(!jobs[id])return false
    if(!this.unlocked(id))return this.message('Нужно продаж: '+unlockAt(id))
    if(id===this.plan)return true
    const cost=this.owned.includes(id)?0:costs[id]
    if(this.cash<cost)return this.message('Не хватает $'+(cost-this.cash))
    if(this.free<this.build.length)return this.message('Освободи места: '+(this.build.length-this.free))
    this.cash-=cost
    if(cost)this.owned.push(id)
    this.stock.push(...this.build)
    this.build=[]
    this.plan=id
    this.save()
    return true
  }
  sell(slot){
    const p=this.stock[slot]
    if(!p)return
    this.cash+=salvage(p)
    this.stock.splice(slot,1)
    this.save()
  }
  install(slot){
    const p=this.stock[slot]
    if(!p||!this.required.includes(p.k))return this.message('Нужен другой чертёж')
    const index=this.build.findIndex(old=>old.k===p.k)
    if(index<0)this.build.push(...this.stock.splice(slot,1))
    else [this.build[index],this.stock[slot]]=[p,this.build[index]]
    this.save()
    return true
  }
  deliver(){
    if(!this.complete)return 0
    const amount=this.price*(this.buff>0?2:1)
    this.cash+=amount
    this.sales++
    this.build=[]
    if(this.plan===8)this.generator=true
    this.message('Продано! +$'+amount)
    this.save()
    return amount
  }
  tick(dt){
    this.remaining-=dt
    this.refresh=Math.max(0,this.refresh-dt)
    this.buff=Math.max(0,this.buff-dt)
    this.cooldown=Math.max(0,this.cooldown-dt)
    if(this.busy){
      this.elapsed+=dt
      if(this.elapsed>=this.duration){
        this.stock.push(...this.pending)
        this.message('На склад: '+this.pending.map(p=>parts[p.k]).join(', '))
        this.machine=null
        this.pending=[]
        this.save()
      }
    }
    if(this.generator){
      this.timer+=dt
      if(this.timer>=5){
        this.cash+=25*Math.floor(this.timer/5)
        this.timer%=5
        this.save()
      }
    }
  }
}
