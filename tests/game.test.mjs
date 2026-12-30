import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,valid,roll,jobs,limit,salvage,costs} from '../docs/game.js'

test('different yields, exclusive rare parts and grades',()=>{
  for(let id=0;id<3;id++){
    assert.deepEqual(roll({id,grade:0},()=>.8),[{k:id*2,q:1}])
    const seq=[0,.6,.1,.99,.99,.99]
    assert.deepEqual(roll({id,grade:2},()=>seq.shift()),[id*2+1,id*2,6+id].map(k=>({k,q:3})))
  }
})
test('lots charge once, persist a fixed result, and can always be salvaged',()=>{
  let saved
  const game=new Game(null,d=>saved=d,()=>.3)
  const first=game.offer(0)
  assert.equal(first.id,0)
  assert.ok(game.start(0))
  assert.equal(game.start(1),false)
  assert.equal(game.cash,100-first.cost)
  const resumed=new Game(saved)
  resumed.tick(resumed.duration)
  assert.deepEqual(resumed.stock,game.pending)
  assert.deepEqual(resumed.market,game.market)
  assert.ok(new Set(game.market.map(o=>o.id)).size>=2)
  resumed.cash=0
  assert.equal(resumed.offer(0).cost,0)
  assert.ok(resumed.start(0))
  resumed.tick(3)
  const amount=salvage(resumed.stock[0])
  resumed.sell(0)
  assert.equal(resumed.cash,amount)
})
test('warehouse overflow never destroys items or charges the player',()=>{
  const game=new Game()
  game.sales=1
  game.stock=Array.from({length:limit},()=>({k:0,q:1}))
  assert.equal(game.start(0),false)
  assert.equal(game.cash,100)
  game.install(0)
  game.stock.push({k:2,q:1})
  assert.equal(game.select(3),false)
  assert.equal(game.cash,100)
  assert.equal(game.build.length,1)
  game.sell(0)
  assert.ok(game.select(3))
  assert.equal(game.stock.length,8)
  assert.equal(game.build.length,0)
  const balance=game.cash
  game.select(1)
  game.select(3)
  assert.equal(game.cash,balance)
})
test('a better part can replace an installed part, bonus works once',()=>{
  const game=new Game()
  game.stock=[{k:1,q:0},{k:0,q:0},{k:1,q:3}]
  game.install(0)
  game.install(0)
  const price=game.price
  assert.ok(game.complete)
  game.install(0)
  assert.equal(game.stock[0].q,0)
  assert.ok(game.price>price)
  const final=game.price
  game.pet()
  assert.equal(game.deliver(),2*final)
  assert.equal(game.deliver(),0)
  assert.equal(game.plan,0)
})
test('all designs can be bought and built independently, generator pays',()=>{
  let saved
  const game=new Game(null,d=>saved=d)
  game.cash=10000
  game.sales=6
  for(let i=jobs.length-1;i>=0;i--){
    const cash=game.cash
    assert.ok(game.select(i))
    assert.equal(game.cash,cash-costs[i])
    game.stock=game.required.map(k=>({k,q:2}))
    while(game.stock.length)assert.ok(game.install(0))
    assert.ok(valid(saved))
    assert.ok(new Game(saved).complete)
    assert.ok(game.deliver())
    assert.ok(valid(saved))
  }
  const balance=game.cash
  game.tick(5)
  assert.equal(game.cash,balance+25)
})
test('migrate old parts, progress, and upgrades, then reset',()=>{
  let saved
  const write=d=>saved=d
  const game=new Game({version:5,cash:99,order:4,level:2,mill:3,machine:null,installed:[0],trays:[null,1]},write)
  assert.deepEqual(game.installed,[0])
  assert.deepEqual(game.stock,[{k:1,q:0}])
  assert.equal(game.cash,99)
  assert.equal(game.plan,4)
  assert.ok(valid(saved))
  assert.deepEqual(new Game([100,0,0,0,4]).installed,[0])
  new Game(null,write)
  assert.equal(saved.cash,100)
  assert.deepEqual(saved.owned,[0,1,2])
  assert.equal(saved.stock.length,0)
})

test('sales unlock groups without forcing a purchase or changing the active plan',()=>{
  let saved
  const game=new Game(null,data=>saved=data)
  game.cash=2000
  assert.ok(game.select(2))
  for(let n=0;n<=6;n++){
    const before=game.cash
    for(const [start,ids] of [[1,[3,4,5]],[3,[9,10,11]],[6,[6,7,8]]]){
      for(const id of ids){
        assert.equal(game.unlocked(id),n>=start)
        if(n<start)assert.equal(game.select(id),false)
      }
    }
    assert.equal(game.cash,before)
    assert.equal(game.plan,2)
    assert.deepEqual(game.owned,[0,1,2])
    if(n===6)break
    game.stock=game.required.map(k=>({k,q:0}))
    game.install(0)
    game.install(0)
    game.deliver()
    assert.equal(new Game(saved).sales,n+1)
  }
  assert.ok(game.select(8))
  assert.equal(game.nextTier,undefined)
})

test('prior purchases stay available below the new sales thresholds',()=>{
  let saved
  const game=new Game(null,data=>saved=data)
  game.owned.push(8)
  game.save()
  const loaded=new Game(saved)
  assert.ok(loaded.select(8))
  assert.equal(loaded.cash,100)
  assert.equal(loaded.sales,0)
  assert.equal(loaded.select(6),false)
})

test('yard hints track missing parts, including optional salvage',()=>{
  const game=new Game()
  game.plan=10
  assert.deepEqual(game.targets(0),[0,1,6])
  assert.deepEqual(game.targets(1),[])
  game.stock=[{k:0,q:0},{k:1,q:3}]
  game.install(0)
  assert.deepEqual(game.targets(0),[6])
  game.stock.push({k:6,q:1})
  assert.deepEqual(game.targets(0),[])
  game.sell(1)
  assert.deepEqual(game.targets(0),[6])
  game.select(2)
  assert.deepEqual(game.targets(0),[])
  assert.deepEqual(game.targets(2),[4,5])
})
