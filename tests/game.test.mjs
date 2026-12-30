import test from 'node:test'
import assert from 'node:assert/strict'
import {Game,valid} from '../docs/game.js'

test('distinct salvage, installation and delivery of all products',()=>{
  let saved
  const game=new Game(null,data=>saved=data)
  for(let order=0;order<10;order++){
    const initial=game.cash
    assert.equal(game.deliver(),0)
    for(const id of [0,1,2]){
      if(!game.needed(id)){
        assert.equal(game.start(id),false)
        continue
      }
      assert.ok(game.start(id))
      assert.ok(valid(saved))
      assert.equal(game.start(id),false)
      game.tick(game.duration)
      assert.deepEqual(game.trays,[id*2,id*2+1])
      assert.ok(game.install(0))
      assert.equal(game.install(0),false)
      assert.ok(valid(saved))
      assert.deepEqual(new Game(saved).installed,game.installed)
      assert.ok(game.install(1))
    }
    assert.ok(game.complete)
    assert.equal(game.cash,initial)
    const price=game.price
    assert.equal(game.deliver(),price)
    assert.equal(game.cash,initial+price)
    assert.equal(game.order,order+1)
    assert.ok(valid(saved))
  }
  const balance=game.cash
  game.tick(5)
  assert.equal(game.cash,balance+25)
  assert.equal(game.cash,saved.cash)
  assert.ok(game.timer<5)
})

test('old credit, upgrades, pet, reset and saved trays',()=>{
  let saved
  const write=data=>saved=data
  const game=new Game([100,0,0,0,4,null,[[],[]]],write)
  assert.deepEqual(game.installed,[0])
  game.upgrade('mill')
  game.upgrade('level')
  assert.equal(game.cash,25)
  assert.ok(game.duration<2.4)
  game.start(0)
  game.tick(game.duration-.3)
  game.strike()
  game.tick(.01)
  assert.deepEqual(new Game(saved).trays,[null,1])
  game.install(1)
  game.pet()
  assert.equal(game.deliver(),170)
  new Game(null,write).save()
  assert.ok(valid(saved))
  assert.equal(saved.cash+saved.level+saved.mill+saved.order,0)
  assert.deepEqual(saved.installed,[])
})
