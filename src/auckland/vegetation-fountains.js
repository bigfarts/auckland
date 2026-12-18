import {jitterSeed,hash} from './world.js'
import {albert,formalGarden,gardenPoint} from './vegetation-courts.js'
import {albertFountain} from './vegetation-victorian.js'
import {winterPool} from './vegetation-winter.js'
import {ponds} from './vegetation-ponds.js'

// The bedding follows the surveyed crescents and respects the two
// widths of grass at each end and along the outer edge of the stairs.
function borders(site){
  const b=site.block
  if(b.level>1||Math.abs(b.cx-albert.x)>b.size*.5+17||Math.abs(b.cz-albert.z)>b.size*.5+17)return
  for(let q=0;q<4;q++){
    const phase=q*Math.PI*.5
    for(let i=0;i<8;i++){
      const r=13.557+i*.441
      const gap=Math.asin(2.883/r),span=Math.PI*.5-2*gap
      const n=Math.ceil(r*span/.432)
      for(let j=0;j<n;j++){
        const key=hash(i+3,j,q*47+712),rnd=jitterSeed(key)
        const a=phase+gap+span*(j+rnd(.305,.695))/n,d=r+rnd(-.054,.056)
        const [x,z]=gardenPoint(albert,d*Math.cos(a),d*Math.sin(a))
        if(!b.covers(x,z))continue
        const outer=i===0||i===7||!j||j===n-1
        const inner=i===3||i===4
        const form=outer?'alyssum':inner&&q%2===1?'lobelia':'salvia'
        const h=outer?rnd(.177,.268):form==='lobelia'?rnd(.341,.433):rnd(.41,.591)
        const hue=outer?[1.131,1.039,1.114]:form==='salvia'?[1.127,.931,.934]:[1.249,1.111,1.371]
        b.crowns.push({form,bank:true,h,key,x:x-b.ox,z:z-b.oz,y:site.elevation(x,z),
          rx:rnd(.277,.354),rz:rnd(.273,.347),dx:0,dz:0,hue,light:rnd(7.84,10.379)})
      }
    }
  }
}

function rimPlants(b,origin){
  const top=(form,x,z,h,r,key)=>{
    b.crowns.push({form,key,x:x-b.ox,z:z-b.oz,y:origin.y-.132+Math.min(.077,h*.041),
      h,rx:r,rz:r*.952,dx:0,dz:0,deck:true,light:8.851})
  }
  const key=hash(origin.x,origin.z,951)
  top('cypress',origin.x,origin.z,2.016,.351,key)
  for(let i=0;i<14;i++){
    const a=i*Math.PI/7
    top('salvia',origin.x+Math.cos(a)*.391,origin.z+Math.sin(a)*.391,.207,.114,key+i+1)
  }
}

export function fountains(site){
  const b=site.block
  borders(site)
  for(const pond of ponds(b)){
    const frame=formalGarden(pond)
    if(!frame||!b.covers(frame.x,frame.z))continue
    const jets=[]
    const emit=(a,c,seconds,width)=>{
      const u=b.local(...a),v=b.local(...c)
      jets.push(u.x,u.y,u.z,seconds,v.x,v.y,v.z,width)
    }
    b.at(frame.x,pond.survey.level,frame.z,-frame.angle,()=>{
      if(frame===albert)albertFountain(b,emit)
      else winterPool(b,pond,emit,p=>rimPlants(b,p))
    })
    if(jets.length)return {form:'jets',data:Float32Array.from(jets)}
  }
}
