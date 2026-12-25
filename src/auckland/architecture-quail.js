// Three neighbouring ridges, two full levels at the west and a lower
// one-storey wing facing the garden. The openings are estimated from
// the visible apartment bays, independent of the pavilion's glazing.
import {frame} from './architecture-frame.js'
import {main} from './architecture-northbridge-plan.js'
import {wall} from './architecture-northbridge-wall.js'

const pale=0xe1dfd8,iron=0x424345,tile=0x565654,edge=0x67675f
const sill=24.815

function wing(b,f,l,r,back,front,ridge,peak,steep,two,count,west,east,door){
  const eave=peak-steep*Math.max(front-ridge,ridge-back)
  const cap=eave-.051
  // Each ridge has an independent elevation, including the two
  // parallel upper ridges offset just over a metre at the shared gable.
  const t=ridge-(peak-eave)/steep-.211,d=ridge+(peak-eave)/steep+.211
  const top=eave-.211*steep,base=top-.13
  const a=l-(west?.211:0),c=r+(east?.211:0)
  for(const [p,q,v] of [[c,a,t],[a,c,d]]){
    f.face(tile,[p,top,v],[q,top,v],[q,peak,ridge],[p,peak,ridge],27)
    f.face(edge,[p,base,v],[q,base,v],[q,top,v],[p,top,v])
    // The bargeboard follows the rake. The full gable remains in
    // the wall plane on both sides of the ridge.
    f.face(edge,[p,base,v],[p,top,v],[p,peak,ridge],[p,peak-.13,ridge])
    f.face(edge,[q,base,v],[q,peak-.13,ridge],[q,peak,ridge],[q,top,v])
    f.face(pale,[p,base,v],[p,peak-.13,ridge],[q,peak-.13,ridge],[q,base,v])
  }
  const floor=two?[sill,27.369,cap]:[sill,cap]
  const soffit=z=>peak-.051-steep*Math.abs(z-ridge)
  for(const [i,side] of [[0,back],[1,front]]){
    const w=wall(b,main,i?[l,side]:[r,side],i?[r,side]:[l,side],pale)
    const bay=(r-l)/count
    w.fill(0,w.e.w,21.17,sill)
    w.fill(0,w.e.w,cap,soffit(side))
    for(let k=0;k<floor.length-1;k++){
      const y=floor[k],h=floor[k+1]
      for(let j=0;j<count;j++){
        const x=j*bay,z=x+bay,entry=i&&!k&&j===door
        const inset=entry?.25:.198
        w.fill(x,x+bay*inset,y,h)
        w.fill(z-bay*inset,z,y,h)
        const top=h-.22
        const doorSill=entry?.106:k&&i?.217:.679
        w.window(x+bay*inset,z-bay*inset,y,top,{sill:y+doorSill,top:h,
          depth:k&&i?.496:.127,seed:j*133+i*91+k*44+count+42,lights:2,door:entry,room:true})
        if(k&&i){
          w.band(x,z,y-.167,y+.067,.53,-.026,pale,true,!w.far)
          if(!w.far){
            w.fill(x,z,y+.168,y+1.014,.493,0x919899,'screenGlass')
            for(let n=0;n<3;n++){
              const m=x+(n+.5)*bay/3
              w.fill(m-.024,m+.024,y+.06,y+1.024,.519,iron,'paint')
            }
          }
          w.fill(x,z,y+1.012,y+1.063,.524,iron)
        }
      }
    }
  }
  for(const [x,v,w] of [[l,back,front],[r,front,back]]){
    const end=wall(b,main,[x,v],[x,w],pale)
    const distance=Math.abs(v-ridge)
    end.poly([[0,21.17],[distance,21.17],[distance,peak-.051],[0,soffit(v)]])
    end.poly([[distance,21.17],[end.e.w,21.17],[end.e.w,soffit(w)],[distance,peak-.051]])
  }
}
export function quailApartments(b){
  const f=frame(b,main.axis,0)
  wing(b,f,-51.64,-39.91,-6.77,-.34,-3.66,32.764,.704,true,3,true,false,0)
  wing(b,f,-39.91,-31.03,-5.86,1.52,-2.457,32.752,.70,true,2,false,false,1)
  wing(b,f,-31.03,-18.91,-4.53,2.04,-1.277,30.129,.702,false,3,false,true,2)
  f.box(-53.28,21.17,-3.575,3.28,5.814,1.73,pale,tile)
  f.box(-53.28,26.89,-3.575,3.37,.134,1.89,iron,tile)
}
