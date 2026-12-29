import {read,products,budget} from './validate-dataset.mjs'
import {solve} from './exact-zero.mjs'
import assert from 'node:assert/strict'
const fixtures=read('tests/solutions/solution-witnesses')
assert.deepEqual(solve(),fixtures)
const distinct=new Set()
for(const {basket,total} of fixtures){
 let left=budget
 for(const [id,n] of Object.entries(basket)){
 const p=products.find(p=>p.id===id)
 assert(p&&Number.isInteger(n)&&n>0&&n<=p.maxQuantity)
 left-=n*p.price
 assert(left>=0)
 }
 assert.equal(left,0)
 assert.equal(total,budget)
 distinct.add(JSON.stringify(Object.entries(basket).sort()))
}
assert(distinct.size>=3&&distinct.size===fixtures.length)
console.log(distinct.size,'distinct exact-zero baskets verified')
