import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fresh,order,remaining,products,save,restore} from '../helpers/game.ts'
import {grid,report,titles} from '../helpers/report.ts'
import {balanceFeedback,progressLabel} from '../helpers/display.ts'
import {START_INR as budget} from '../data/products.ts'
const read = path => JSON.parse(fs.readFileSync(new URL('../'+path,import.meta.url)))
test('small debits, refunds and near-zero labels',()=>{
  const after=remaining(order(fresh(),'cutting-chai',1))
  assert.equal(balanceFeedback(budget,after).delta,'−₹15')
  assert.equal(balanceFeedback(after,budget).delta,'+₹15')
  assert.equal(balanceFeedback(budget,after).spent,'<0.01%')
  assert.equal(balanceFeedback(budget,1).spent,'>99.99%')
  assert.equal(balanceFeedback(budget,1).complete,false)
  assert.equal(progressLabel(budget),'100%')
  assert.throws(()=>progressLabel(-1))
})
test('every item survives storage and reconciles with exact grid and receipt',()=>{
  const manifest=read('artwork/Asset-Manifest.json')
  assert.deepEqual(manifest.filter(a=>a.kind==='personalities').map(a=>a.name),titles)
  for(const p of products){
    assert.ok(manifest.some(a=>a.path===p.image&&a.id===p.id))
    const g=order(fresh(),p.id,p.maxQuantity)
    let payload
    assert.ok(save(g,{setItem:(_,v)=>payload=v}))
    const restored=restore({getItem:()=>payload})
    const r=report(restored)
    assert.equal(r.spent,p.maxQuantity*p.price)
    assert.equal(r.lines[0].total,r.spent)
    assert.equal(grid(restored).flat().reduce((sum,s)=>sum+s.rupees,0),r.spent)
    assert.equal(r.left+r.spent,budget)
  }
})
