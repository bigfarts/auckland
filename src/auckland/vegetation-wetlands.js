// The walking sheets contain 4 metre canopy cells. Rasterise the wetland
// polygons on the same centres once per tile, retaining mapped mānawa
// even where a separate water polygon was painted over the land-use code.
import {hash,clamp,jitterSeed} from './world.js'
import {wetlandSubtype} from './vegetation-wetland-types.js'

export const WETLAND=1,MANGROVE=2,SALTMARSH=3,REED=4,FLAT=5
const codes={wetland:WETLAND,mangrove:MANGROVE,saltmarsh:SALTMARSH,reedbed:REED,tidalflat:FLAT}
const cache=new WeakMap()
const cell=x=>Math.max(0,Math.min(300,Math.ceil((x-20)/40)))

export function wetlandMask(tile){
  if(cache.has(tile))return cache.get(tile)
  const areas=(tile.a||[]).filter(a=>a[0]===13).sort((a,b)=>b[2].length-a[2].length)
  const mask=areas.length?new Uint8Array(90000):null
  for(const [,,path] of areas){
    const value=codes[wetlandSubtype(tile,path)]
    const rows=[]
    for(let i=0,j=path.length-2;i<path.length;j=i,i+=2){
      const x=path[i],z=path[i+1],v=path[j+1]
      const lo=cell(Math.min(z,v)),hi=cell(Math.max(z,v))
      for(let k=lo;k<hi;k++){
        const t=(20+40*k-z)/(v-z)
        const row=rows[k]??=[]
        row.push(x+t*(path[j]-x))
      }
    }
    for(let k=0;k<rows.length;k++){
      const row=rows[k]
      if(!row)continue
      row.sort((a,b)=>a-b)
      for(let i=0;i<row.length-1;i+=2){
        const start=cell(row[i]),end=cell(row[i+1])
        mask.fill(value,k*300+start,k*300+end)
      }
    }
  }
  cache.set(tile,mask)
  return mask
}

export function wetlandAt(world,x,z){
  const tile=world.at(x,z)
  const mask=tile&&wetlandMask(tile)
  return mask?mask[Math.floor((x-tile.x)/4)+300*Math.floor((z-tile.z)/4)]:0
}

// Exclude cells already filled by a measured crown. Work in local tile
// metres and keep this cache weak so travelling the coast releases it.
const occupied=new WeakMap()
export function canopyMask(tile){
  if(occupied.has(tile))return occupied.get(tile)
  const a=tile.plants,cover=new Uint8Array(90000)
  for(let k=0;k<a.length;k+=9){
    const x=a[k]+a[k+1]*256+.5+((a[k+7]&15)-8)*.5
    const z=a[k+2]+a[k+3]*256+.5+((a[k+7]>>4)-8)*.5
    const r=Math.max(1.96,(a[k+5]+a[k+6])*.035+.416)
    const lo=Math.max(0,Math.floor((x-r)/4)),hi=Math.min(299,Math.floor((x+r)/4))
    const south=Math.min(299,Math.floor((z+r)/4))
    for(let v=Math.max(0,Math.floor((z-r)/4));v<=south;v++)for(let u=lo;u<=hi;u++){
      if((x-u*4-2)**2+(z-v*4-2)**2<r*r)cover[u+v*300]=1
    }
  }
  occupied.set(tile,cover)
  return cover
}

// Low mangrove stands often sit below the canopy extractor's peak
// threshold. The colour overview helps distinguish closed mats of leaves,
// patchier scrub and clear mud. One cell can contain several low bushes.
export function mangroveCell(tile,index,includeMeasured=false){
  if(wetlandMask(tile)?.[index]!==MANGROVE)return
  if(!includeMeasured&&canopyMask(tile)[index])return
  const u=index%300,v=Math.floor(index/300),at=u+301*v
  const dem=tile.heights
  const y=(dem[at]+dem[at+1]+dem[at+301]+dem[at+302])/128
  if(y<-.53||y>3.58)return
  const tone=tile.colour[(u>>1)+(v>>1)*150]
  const red=(tone>>11)*8+4,green=(tone>>5&63)*4+2,blue=(tone&31)*8+4
  const canopy=tile.cover[index]*.4
  if(canopy<.34&&(green>144&&green-red<8||y<.51&&blue>green*1.061))return
  const x=tile.x+u*4+2,z=tile.z+v*4+2,key=hash(x,z,99135)
  const random=jitterSeed(key)
  const greenish=green>=red*.93&&green>=blue*1.043
  const strong=green>red*1.092&&green>blue*1.16
  const wave=.5+.25*Math.cos(x*.314+z*.212)+.25*Math.sin(x*.156-z*.276)
  const chance=canopy>.41?.978:strong?.989:greenish?.916:.429+.314*wave
  if(random()>chance||y<.036&&canopy<.41&&!strong)return
  const low=clamp(.766+.914*wave+(strong?.371:0)+random(-.327,.421),.751,2.374)
  const h=clamp(canopy*.813+low*(canopy<.61?1:.619),.81,7.965)
  const r=clamp(1.096+.668*h+.447*wave+(strong?.461:0)+random(-.373,.371),1.214,3.964)
  const aspect=random(.843,1.183)
  return {x:x+random(-1.137,1.137),z:z+random(-1.137,1.137),y,h,rx:r*aspect,rz:r/aspect,
    dx:random(-.213,.261),dz:random(-.191,.241),key,form:h>3.756?'manawaTree':'manawa',
    kind:0,light:clamp((.24*red+.67*green+.09*blue-33)*.17,3,13),grove:true,
    wet:true,infill:true,inferred:true}
}

export function* mangroveInfills(b,pad=0){
  const r=b.size*.5+pad
  for(const tile of b.region.near(b.cx,b.cz,r)){
    const mask=wetlandMask(tile)
    if(!mask)continue
    const lo=Math.max(0,Math.floor((b.cx-r-tile.x)*.25)),hi=Math.min(300,Math.ceil((b.cx+r-tile.x)*.25))
    const first=Math.max(0,Math.floor((b.cz-r-tile.z)*.25)),last=Math.min(300,Math.ceil((b.cz+r-tile.z)*.25))
    for(let j=first;j<last;j++)for(let i=lo;i<hi;i++){
      const k=i+j*300
      if(mask[k]!==MANGROVE)continue
      const tree=mangroveCell(tile,k)
      if(!tree)continue
      if(tree.x<b.cx-r||tree.x>=b.cx+r||tree.z<b.cz-r||tree.z>=b.cz+r)continue
      yield tree
    }
  }
}
