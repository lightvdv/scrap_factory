import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,valid} from '../docs/game.js'

test('all orders, first repeating contract and generator',()=>{
  let saved
  const game=new Game(null,data=>saved=data)
  for(let n=0;n<250&&game.order<10;n++){
    assert.equal(game.pile.length,24)
    const kind=game.task[1]
    const p=game.pile.find(s=>kind<0||s.kind===kind)
    assert.ok(p)
    game.collect(p,{x:1000,y:370})
    assert.ok(game.cargo.includes(p))
    assert.ok(game.cargo.length<=game.capacity)
    assert.ok(game.release(true)>0)
    assert.ok(valid(saved))
  }
  assert.equal(game.order,10)
  const resumed=new Game(saved)
  resumed.tick(5)
  assert.equal(resumed.cash,game.cash+25)
})

test('swipe, cancellation, pet bonus and upgrades',()=>{
  const game=new Game([100,0,0,0,0])
  game.collect({x:0,y:316},{x:840,y:316})
  assert.equal(game.cargo.length,4)
  assert.equal(game.release(false),0)
  game.upgrade('mill')
  game.upgrade('level')
  assert.equal(game.capacity,6)
  assert.equal(game.cash,25)
  game.pet()
  game.cargo=[game.pile.find(s=>s.kind===0)]
  assert.equal(game.release(true),8)
  game.tick(12)
  game.pet()
  assert.equal(game.buff,0)
  game.tick(33)
  game.pet()
  assert.equal(game.buff,12)
})
