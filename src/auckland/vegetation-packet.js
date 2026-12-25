// Build one tightly packed, transferable record array per species in the
// survey worker. The active camera only needs to select a subset of these
// records for each LOD, without allocating a matrix or colours per plant.
import {clamp} from './world.js'
import {species,compactPalm} from './vegetation-species.js'
import {gardenForms,leafyShrub,groundHugging,treeScale,bankRange,tallTreeHeight} from './vegetation-habits.js'

export const conifers=new Set(['cedar','norfolk','norfolkTall','pine','pineGrove'])
const canopy=new Set(['coast','rock','broad','bush','fig','kauri','podocarp','thicket'])

// Matrix (0–15), bark tint or grade (16–18), leaf RGB (19–21), centre
// height (22), reach (23), LOD scale (24) and squared visibility limit.
export const stride=26

// The clearance solver and the instances use the same spread, azimuth
// and lean. The horizontal axes can be fitted to more than one facade.
export function treeAxes(data,k,t,form){
  if(t.fittedAxes){
    data.set(t.fittedAxes,k)
    return
  }
  // Adjacent clipped plants expose different faces. A quarter turn of
  // the square template exchanges its two local scales, so the actual
  // clearance and row direction are unchanged even on narrow hedges.
  const turn=form==='hedge'&&t.yaw!==undefined?t.face??(t.key&3):0
  const a=(t.yaw??t.key*.00421)+turn*(Math.PI*.5),c=Math.cos(a),s=Math.sin(a)
  const width=t.wet?.232:form==='shrub'||form==='scrub'||form==='flowers'?.201:form.startsWith('nikau')?.31:.259
  const x=(turn&1?t.rz:t.rx)*width,z=(turn&1?t.rx:t.rz)*width,h=t.h*.097
  data[k]=x*c
  data[k+2]=-(t.yaw===undefined?z:x)*s
  data[k+4]=t.dx*.124;data[k+5]=h;data[k+6]=t.dz*.124
  data[k+8]=(t.yaw===undefined?x:z)*s
  data[k+10]=z*c
  if(t.branchAngle&&(t.inferredPlan||form.startsWith('vault'))){
    // Rotate the scaffold inside the measured ellipse. Rotating the
    // ellipse itself would push wider crowns off the planting line.
    const c=Math.cos(t.branchAngle),s=Math.sin(t.branchAngle)
    for(const i of [k,k+2]){
      const u=data[i],v=data[i+8]
      data[i]=c*u-s*v
      data[i+8]=s*u+c*v
    }
  }
  if(t.trim){
    const {nx,nz,scale}=t.trim
    for(let j=k;j<k+12;j+=4){
      const normal=(1-scale)*(nx*data[j]+nz*data[j+2])
      data[j]-=normal*nx
      data[j+2]-=normal*nz
    }
  }
}

function place(data,k,t,form,quality){
  treeAxes(data,k,t,form)
  const h=data[k+5],stone=form==='basalt'||form==='stone'
  // The upper terrain skin sits 132 mm above the base. Tiny plants
  // need a proportionally shallower root than a full-size tree.
  const grade=stone?.129:groundHugging.has(form)?.132-Math.min(.077,.041*t.h):.055
  data[k+12]=t.x;data[k+13]=t.y+grade;data[k+14]=t.z
  data[k+15]=1
  if(stone||t.pitch||t.roll){
    const factor=stone?.718:1
    data[k+1]=(data[k]*t.pitch+data[k+2]*t.roll)*factor
    data[k+9]=(data[k+8]*t.pitch+data[k+10]*t.roll)*factor
  }else if(t.lobes&&form.startsWith('vault')){
    // Upright planes have no pitch or roll. Two 24-bit words fit in
    // the otherwise zero vertical components of their horizontal axes.
    // The nonzero sentinel makes each slope strictly negative. At most
    // 2^-20 per component means <10 micrometres over a whole scaffold.
    data[k+1]=-(t.lobes[0]+1)*2**-44
    data[k+9]=-(t.lobes[1]+1)*2**-44
  }
  const tint=(t.key%19)*.017-.124
  const grain=stone?.819+t.key%17*.018:.864+t.key%8*.049
  if(t.gradeX!==undefined||t.shallow||t.rootForm){
    // The low 152 phases reproduce grain (%8) and tint (%19). The
    // quotient encodes ordinary, capped, bank or kerb-facing roots.
    // Even the largest kerb code is exact in a float32 instance colour.
    data[k+16]=t.gradeX??0
    data[k+17]=-1-t.key%152-152*(t.shallow?1:t.rootForm||0)
    data[k+18]=t.gradeZ??0
    if(t.walkEdge&&t.rootForm>=3){
      // Slopes here have magnitude <=1.08. The nearest multiple of
      // four stores an optional second boundary, preserving grade
      // to much better than 0.1 mm over a metre.
      const edge=t.walkEdge-3
      data[k+16]+=4*((edge&63)+2)
      data[k+18]+=4*((edge>>6)+2)
    }
  }else{
    data[k+16]=grain*(stone?.917+.312*tint:1+tint)
    data[k+17]=grain*(stone?.928:1)
    data[k+18]=grain*(stone?.963-.25*tint:1-tint*.37)
  }

  // A fitted lower fork needs one of eight profiles on the wood draw
  // only. Grade X with a secondary kerb is in [-1.08,261.08]. Leave
  // those values in place to within 0.13 mm/m in a float32 instance.
  if(t.fork&&form.startsWith('vault'))data[k+16]+=320*t.fork

  let light=clamp(.58+t.light*.027,.63,.963)*(t.grove?.96:1)
  // The high returns in the orthophotos trend cooler in darker crowns.
  // Use the existing two-metre sample as a weak pigment cue. Clip the
  // extremes (roof spill, deep shade) and keep variation within a row.
  // Match the same four-bit response in grove-shape.wgsl.js.
  const garden=gardenForms.has(form)
  const measured=t.h>=tallTreeHeight&&!garden&&!t.hue&&!t.wet
  const tone=measured?clamp(t.light-9,-5,4):0
  // Adjacent sections of a measured crown share more of their leaf colour.
  // Keep the light sample and branch variation independent of this cue.
  const pigment=t.inferredPlan?.029+.4*(tint-.029):measured?.029+.66*(tint-.029):tint
  light*=1+.007*tone
  let red=(.793+pigment)*(1+.022*tone),green=1
  let blue=(1.013-.618*pigment)*(1-.013*tone)
  if(canopy.has(form)){red*=1.38;green*=1.066;blue*=1.113}
  if(conifers.has(form)){red*=1.332;green*=.956;blue*=.713}
  if(form==='coast'||form==='rock'){red*=1.08;green*=.906;blue*=1.198}
  if(garden){
    red*=1.34;green*=1.12;blue*=1.21
    if(leafyShrub.has(form))light*=1.184
  }
  if(t.wet){red*=.951;green*=.927;blue*=1.179}
  if(t.hue){red*=t.hue[0];green*=t.hue[1];blue*=t.hue[2]}
  data[k+19]=red*light;data[k+20]=green*light;data[k+21]=blue*light
  data[k+22]=t.y+grade+h*3.6
  data[k+23]=t.h*.81+Math.max(t.rx,t.rz)
  data[k+24]=treeScale(10*h,quality)
  const limit=t.bank?bankRange+1:t.wet?500:stone?78:t.h<1.5?48:t.h<tallTreeHeight?78:500
  data[k+25]=limit*limit
}

export function treeForm(t){
  if(t.trailing)return 'road-trailing'
  let kind=t.vault!==undefined&&!t.raised?'vault'+t.vault:t.avenue?'avenue':species(t)
  if(kind==='verge'&&t.raised&&t.h<4.851&&!t.berm)kind=t.h<3.941||t.trained?'young':'standard'
  if(kind==='norfolk'&&(t.whorlProfile?t.whorlProfile===13:t.h>=28))kind='norfolkTall'
  if(kind==='pine'&&t.grove&&t.h>=20)kind='pineGrove'
  if(kind==='ti'){
    const radius=Math.sqrt(t.rx*t.rz)
    if(t.h<2.42)return 'tiRosette'
    if(t.h<3.71)return 'tiYoung'
    if(radius<.17*t.h||t.h>=5.8&&radius<.231*t.h)return 'tiTall'
    return 'ti'
  }
  const mamaku=kind==='fern'&&(t.h>7.711||(t.key>>>5)%5<2)
  return (t.raised&&!t.bank?'road-':'')+(mamaku?'mamaku':compactPalm(t)?'fanCompact':kind)
}

// On tall, narrow clipped fronts the usual shrub would stretch each
// small leaf vertically. Overlap two shorter sprays in the same prism
// and turn the upper branches around the stem. Both use the original
// view distance and LOD so they fade together.
function hedgeTiers(data,k,t){
  const top=k+stride,h=data[k+5]
  data.copyWithin(top,k,top)
  const split=.422+(t.key%17)*.006
  data[k+5]=h*(split+.172)
  data[top+5]=h*(1-split)
  data[top+13]+=h*10.255*split
  for(const i of [0,2,8,10])data[top+i]*=-1
  for(let i=19;i<=21;i++)data[k+i]*=.887
}

export function treePacket(trees,quality){
  const groups=new Map()
  for(const t of trees){
    const form=(t.bank?'bank-':'')+treeForm(t)
    if(!groups.has(form))groups.set(form,[])
    groups.get(form).push(t)
  }
  const packet=[]
  for(const [key,records] of groups){
    const bank=key.startsWith('bank-')
    const form=bank?key.slice(5):key
    const base=form.startsWith('road-')?form.slice(5):form
    let count=records.length
    if(base==='hedge')for(const t of records)if(t.twoTiers)count++
    const data=new Float32Array(count*stride)
    let k=0
    for(const t of records){
      place(data,k,t,base,quality)
      if(base==='hedge'&&t.twoTiers){
        hedgeTiers(data,k,t)
        k+=stride
      }
      k+=stride
    }
    packet.push({form,data,bank})
  }
  return packet
}
