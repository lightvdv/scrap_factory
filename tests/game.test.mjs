import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,valid,duration} from '../docs/game.js'

test('all orders, repeating contract and generator via the workshop',()=>{
  let saved
  const game=new Game(null,data=>saved=data)
  for(let n=0;n<100&&game.order<10;n++){
    const kind=game.task[1]
    const count=id=>game.contents(id).flat().filter(k=>k===kind).length
    const best=[0,1,2].sort((a,b)=>count(b)-count(a))[0]
    if(kind>=0)assert.ok(count(best)>0)
    assert.ok(game.start(best))
    game.tick(duration)
    for(let i=0;i<2;i++){
      assert.ok(game.process(i,i)>0)
      assert.ok(valid(saved))
    }
  }
  assert.equal(game.order,10)
  const resumed=new Game(saved)
  resumed.tick(5)
  assert.equal(resumed.cash,game.cash+25)
})

test('old saves, upgrades, manual hits, wrong drop, pet and partial delivery',()=>{
  let saved
  const game=new Game([100,0,0,0,0],data=>saved=data)
  game.upgrade('mill')
  game.upgrade('level')
  assert.equal(game.capacity,5)
  assert.equal(game.cash,25)
  assert.equal(game.process(0,0),0)
  game.start(0)
  assert.equal(new Game(saved).machine,0)
  assert.equal(game.start(1),false)
  game.tick(duration-.3)
  assert.equal(game.ready,false)
  game.strike()
  game.tick(.01)
  assert.equal(game.ready,true)
  assert.equal(game.process(1,0),0)
  assert.equal(game.start(2),false)
  game.pet()
  assert.equal(game.process(0,0),(2*4+5+2*5)*2)
  const resumed=new Game(saved)
  assert.equal(resumed.process(0,0),0)
  assert.equal(resumed.bins[1].length,5)
  assert.ok(resumed.process(1,1)>0)
  assert.ok(resumed.start(1))
  game.tick(12)
  game.pet()
  assert.equal(game.buff,0)
  game.tick(33)
  game.pet()
  assert.equal(game.buff,12)
})
