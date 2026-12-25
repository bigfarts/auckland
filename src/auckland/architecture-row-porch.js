// Continuous sheltered entries on a measured row. Stations are in the
// roof survey's metric frame, independently of the rounded collision ring.
import {shade} from '../mesh.js'
import {level} from './architecture-wing-math.js'

export function rowPorch(b,section,datum,p){
  const {arcade,base:[x,z,c,s],roofs}=section
  const {roof,posts,front,sill,beam,colour,rails,crosses,drain}=arcade
  const [[l,r,,back],planes]=roofs[roof]
  const depth=back-front,edge=-front
  b.at(x,datum,z,Math.atan2(-s,c),()=>{
    const height=u=>level(planes,u,front)-.087
    const width=r-l,top=height((l+r)*.5)
    b.box((l+r)*.5,(top+beam)*.5,edge,width,top-beam,.134,colour)
    for(const [j,u] of posts.entries()){
      const a=b.ground(x+c*u+s*front,z+s*u-c*front)-datum-.12
      b.box(u,(a+beam)*.5,edge,.119,beam-a,.137,colour,'paint',.69)
      if(!b.level){
        b.box(u,beam-.061,edge,.142,.121,.163,shade(colour,1.12))
        for(const sign of [-1,1]){
          if(sign<0&&!j||sign>0&&j===posts.length-1)continue
          b.line(u,beam-.29,edge,u+.29*sign,beam+.01,edge,.07,.093,colour)
        }
      }
    }
    // Connect adjacent landings under the balustrades. The four corners
    // of each run stop at the opening instead of covering the front steps.
    for(const [left,right] of rails){
      const centre=(left+right)*.5,span=right-left
      b.box(centre,sill-.256,edge-depth*.5,span,.496,depth,0x8a7f72,'plaster',.65)
      b.box(centre,sill-.04,edge-depth*.5,span+.021,.063,depth+.04,0xbab2a2,'paint',.79)
      b.box(centre,sill+.796,edge,span,.077,.147,p.trim)
      b.box(centre,sill+.106,edge,span,.065,.106,p.trim)
      const steps=Math.ceil(span/(b.level?.208:.139))
      for(let i=0;i<steps;i++){
        const v=left+span*(i+.5)/steps
        if(!posts.some(t=>Math.abs(v-t)<.085))b.box(v,sill+.443,edge,.054,.701,.072,p.trim)
      }
    }
    for(const [k,u,w,h] of crosses){
      const [box,gable]=roofs[k]
      const halfway=Math.min(u-box[0],box[1]-u)*.748
      const brace=level(gable,u+halfway,w)-.058
      const end=h+.318
      b.box(u,(end+brace-.143)*.5,-w+.031,.091,end-brace+.143,.123,colour)
      b.box(u,brace,-w+.019,2*halfway,.093,.119,colour)
      b.pipe([u,end,-w+.031],[u,h+.665,-w+.031],.054,colour,'paint',.009,7)
    }
    if(b.level===2)return
    for(const u of drain){
      const foot=b.ground(x+c*u+s*front,z+s*u-c*front)-datum-.12
      const a=[u-.118,foot,edge+.109],d=[a[0],beam-.106,a[2]]
      // Terminate inside the gutter, whose centre is 97 mm below
      // the roof surface. Keep the outlet inside the front lip.
      const drip=roofs[roof][0][2]
      const e=[a[0],beam+.037,-drip-.024]
      b.pipe(a,d,.043,p.trim)
      b.pipe(d,e,.043,p.trim)
      b.pipe(e,[a[0],level(planes,u,drip)-.106,e[2]],.043,p.trim)
    }
    if(!b.level){
      const n=Math.round(width/.642)
      for(let j=0;j<n;j++){
        const u=l+width*(j+.5)/n,d=-roofs[roof][0][2]-.068
        b.line(u,level(planes,u,-d)-.128,d,u,level(planes,u,back)-.128,-back,.088,.061,colour)
      }
    }
  })
}
