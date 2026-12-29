import fs from 'node:fs'
import assert from 'node:assert/strict'
export const read=name=>JSON.parse(fs.readFileSync(new URL('../'+name+'.json',import.meta.url)))
export const products=read('data/products'),budget=100_000_000_000
const cats=read('data/categories'),sources=read('data/sources')
assert.equal(products.length,60)
assert.deepEqual(cats.map(c=>products.filter(p=>p.category===c.id).length),[12,14,12,10,12])
for(const a of [products,cats,sources])assert.equal(new Set(a.map(x=>x.id)).size,a.length)
for(const p of products){
 for(const x of [p.price,p.maxQuantity,p.price*p.maxQuantity])assert(Number.isSafeInteger(x)&&x>0)
 assert(p.price*p.maxQuantity<budget)
 assert(p.name&&p.description&&p.unit&&p.image.endsWith('.webp'))
 assert(p.sourceIds.length)
 for(const id of p.sourceIds){
 const s=sources.find(s=>s.id===id)
 assert(s&&s.basis===p.basis&&new URL(s.url).protocol==='https:'&&s.benchmark)
 }
}
console.log('60 products, five category counts, source references, integer prices and single-item caps passed')
