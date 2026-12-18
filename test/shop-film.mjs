// node test/shop-film.mjs
// Physical fit of the visible shop window dressings. The door alignment,
// sill and ground remain owned by the frontage and entry plans.
import assert from 'node:assert/strict'
import {printWindow} from '../src/auckland/architecture-shop-print.js'
import {printUV} from '../src/auckland/architecture-print-sheet.js'

const tiles=new Map(Array.from({length:56},(_,i)=>[printUV(i).join(),i]))
const tests=[
  [26,'restaurant','Noodles'],[2,'cafe'],[14,'bakery'],[25,'pub'],
  [11,'hairdresser','Barbershop'],[11,'hairdresser'],[5,'gallery'],
  [5,'dentist'],[7,'pharmacy'],[16,'office'],[0,'copyshop'],[0,null]
]
let panes=0,cases=0,maxFaces=0
for(const [stock,detail,name=detail] of tests){
  const unit=detail?{label:{name,detail}}:{access:true}
  const menu=stock===26||stock===25||stock===2||stock===14
  for(const count of [2,3,5,8])for(let door=0;door<count;door++)for(let h=0;h<19;h++){
    const seed=(h*0x4af293+961371)>>>0
    const width=[.712,.953,1.144,1.405,1.826][h%5]
    const base=[-1.37,0,42.848][h%3],head=base+(h%2?2.173:1.934)
    let menus=0
    for(let i=0;i<count;i++){
      const l=width*(i-count*.5),r=l+width
      let faces=0,ends=0
      const b={face(id,col,a,c,d,e,uv){
        assert.notEqual(i,door)
        assert(id==='paint'||id==='archPrint')
        for(const [x,y,z] of [a,c,d,e]){
          assert(x>l+.034&&x<r-.034,'mullion clearance')
          assert(y>base+.463&&y<head-.047,'sill and transom clearance')
          assert(z>.067&&z<.11,'between the glazing and the face of the joinery')
        }
        faces++
        if(a[2]!==c[2]||a[2]!==e[2])ends++
        if(id!=='archPrint')return
        assert(detail,'no products or posters for unknown tenants')
        const tile=tiles.get(uv.join())
        assert(tile>=32&&tile<48)
        if(!menu)return
        assert(tile<40&&Math.abs(i-door)===1)
        assert(c[0]-a[0]>.412,'large enough to be seen across the street')
        menus++
      }}
      const used=printWindow(b,l,r,base,head,seed,unit,stock,false,i,door,count,0x525554,0x787878)
      if(menu&&ends){assert.equal(ends,4);cases++}
      if(i!==door&&detail)assert(used,'replace the standard stripe without stacking it over a case')
      if(i===door)assert(!used)
      maxFaces=Math.max(maxFaces,faces)
      panes++
    }
    assert.equal(menus,menu?1:0)
  }
}
assert(maxFaces<=12)
const empty={face(){assert.fail('not an eligible fixed pane')}}
for(const unit of [{},{access:false},{access:false,sign:[0x909090]}])
  assert(!printWindow(empty,0,1.4,0,2.17,1536,unit,1,false,0,1,3,0,0))
console.log({panes,cases,maxFaces})
