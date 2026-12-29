import fs from 'node:fs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
const products=JSON.parse(fs.readFileSync(new URL('../data/products.json',import.meta.url)))
const target=100000000000
export function solve(){
 // Enumerate distinct triples of large tickets, then search for a complementary triple.
 const items=products.filter(p=>p.price>=1e8).sort((a,b)=>b.price-a.price)
 const seen=new Map(),out=[],anchors=new Set()
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++)for(let k=j+1;k<items.length;k++){
 for(let a=1;a<=Math.min(2,items[i].maxQuantity);a++)for(let q=1;q<=Math.min(4,items[k].maxQuantity);q++){
 const t=[...Array(a).fill(items[i]),items[j],...Array(q).fill(items[k])],sum=t.reduce((a,p)=>a+p.price,0)
 if(sum>=target)continue
 for(const prev of seen.get(target-sum)??[]){
 if(prev.some(p=>t.includes(p)))continue
 const list=[...prev,...t]
 const key=list.map(p=>p.id).sort().join(',')
 if(anchors.has(key))continue
 anchors.add(key)
 out.push({basket:Object.fromEntries(list.map(p=>[p.id,list.filter(x=>x===p).length])),total:target})
 }
 if(!seen.has(sum))seen.set(sum,[])
 seen.get(sum).push(t)
 }
 }
 assert(out.length>=3)
 const picked=[],usage=new Map()
 while(picked.length<20&&out.length){
 const score=x=>Object.keys(x.basket).reduce((n,id)=>n+(usage.get(id)||0),0)
 out.sort((x,y)=>score(x)-score(y))
 const x=out.shift();picked.push(x)
 for(const id of Object.keys(x.basket))usage.set(id,(usage.get(id)||0)+1)
 }
 return picked
}
if(path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(solve(),null,2))
