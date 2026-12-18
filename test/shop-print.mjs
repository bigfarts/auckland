// node test/shop-print.mjs
// Check the canvas cells shared by the main thread and the mesh worker.
// Exercise left, middle, right doors and low transoms at the min/max bay sizes.
import assert from 'node:assert/strict'
import {printRows,lightRows,printUV} from '../src/auckland/architecture-print-sheet.js'
import {printWindow} from '../src/auckland/architecture-shop-print.js'

const ids=new Map()
for(let i=0;i<printRows*8;i++){
  const uv=printUV(i)
  assert.equal(uv.length,8)
  for(let j=0;j<uv.length;j+=2){
    const u=uv[j],v=1-uv[j+1]
    assert(u>0&&u<1&&v>0&&v<1)
    assert.equal(Math.floor(8*u)+8*Math.floor(printRows*v),i)
    assert.equal(v<lightRows/printRows,i<32)
  }
  ids.set(uv.join(),i)
}
const label={name:'Dairy',detail:'convenience'}
let windows=0,cards=0
for(const count of [2,3,4,6,10])for(let entry=0;entry<count;entry++)for(let seed=0;seed<256;seed+=11){
  const inUse=new Set()
  for(let i=0;i<count;i++){
    if(i===entry)continue
    const w=[.711,.901,1.148,1.191,1.523,1.798][seed%6]
    const head=seed%4?2.173:1.935
    const printed=[]
    const b={face:(material,colour,a,c,d,e,uv)=>{
      assert([a,c,d,e].flat().every(Number.isFinite))
      for(const [u,v,z]of[a,c,d,e]){
        assert(u>.034&&u<w-.034,'jamb overlap')
        assert(z>.067)
        assert(v>.468&&v<head-.033,'transom overlap')
      }
      if(material!=='archPrint')return
      const id=ids.get(uv.join())
      assert(id>=48&&id<56)
      assert(!inUse.has(id))
      inUse.add(id)
      const l=Math.min(a[0],e[0]),r=Math.max(c[0],d[0])
      assert(printed.every(([x,y])=>x>r+.013||y<l-.013))
      printed.push([l,r])
      cards++
    }}
    printWindow(b,0,w,0,head,seed*977,{label},1,false,i,entry,count,0,0)
    windows++
  }
}
assert(cards>500)
console.log({cells:ids.size,windows,cards})
