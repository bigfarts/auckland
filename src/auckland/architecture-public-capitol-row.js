// 594–600 Dominion Road. The three survey polygons form a single row
// under an almost flat parapet. The high roof slopes away from the
// street, then drops to the service wings. A ridge across each narrow
// shop would create a false wall of gables beside the Capitol.
// KartaView sequence 1344029 photographs 363639535 and 363639539.
import {shade} from '../mesh.js'
import {capitol} from './architecture-public-capitol-plan.js'
import {field,sill,plate,room} from './architecture-public-foyer.js'

const ivory=0xe5e0d4,paint=0xd7d4c8,buff=0xb6a48a,lead=0x898780
const grey=0xc5c5be,stone=0xa4a49c,white=0xf3efe1,glass=0x6b756f
const black=0x252624,red=0x993429,oak=0x98633d,gold=0xe4c282
const fronts=[
  [["Daxa's",white,0x303340,.337]],
  [['596',0x582d3b,white,.319]],
  [['Jade Town Uyghur Cuisine',white,black,.209],['600',red,gold,.288]]
]

function upper(b,w,i){
  field(b,-w/2,w/2,54.163,59.041,0,paint,'plaster',[.733,.728,.961,.961])
  if(b.level>1)return
  for(const [h,d,c] of [[58.991,.139,buff],[58.871,.067,ivory],[58.011,.117,buff],[57.886,.072,ivory],[54.63,.191,buff],[54.772,.057,ivory]])
    sill(b,0,h,w,d,.253,c,.071)
  const n=i===2?4:i?3:2
  for(let j=0;j<=n;j++){
    const x=(j/n-.5)*w
    if(j>0||i===0){
      if(!j||j===n||n===4&&j===2){
        b.box(x,56.573,.077,.273,4.974,.227,ivory,'plaster')
        for(const y of [58.003,58.961])b.box(x,y,.132,.384,.156,.238,buff)
      }
    }
    if(j===n)break
    const u=x+w/(2*n),a=54.913,h=56.981,ww=n===4?.928:1.097
    field(b,u-ww*.5,u+ww*.5,a,h,.015,0x494b48)
    plate(b,u-ww*.5,u+ww*.5,a,h,.026,glass)
    for(const m of [-1,0,1])sill(b,u+m*ww/2,(a+h)*.5,m===0?.049:.081,h-a,.081,ivory,.081)
    for(const y of [a,a+.84,h-.326,h])sill(b,u,y,ww,.066,.107,ivory,.078)
    sill(b,u,a-.069,ww+.224,.117,.208,buff,.091)
    sill(b,u,h+.067,ww+.151,.141,.146,buff,.062)
    if(!b.level&&i===0){
      b.box(u,55.818,.381,.621,.521,.623,grey)
      b.pipe([u,55.829,.693],[u,55.829,.722],.203,lead,'metal',.198,14)
      for(let k=-2;k<=2;k++)sill(b,u,55.826+k*.069,.416,.016,.021,cream,.728)
    }
  }
}
const cream=0xf0ebdd
function unit(b,w,y,d,spec,id){
  const [name,panel,ink,size]=spec
  room(b,-w/2,w/2,y,53.834,3.816,{material:'batten',old:true},false)
  const n=Math.ceil(w/1.228)
  const tile=panel===white?0x384640:black
  field(b,-w/2,w/2,53.027,53.857,0,tile)
  b.box(0,y+.064,0,w,.247,.091,lead)
  for(let i=0;i<n;i++){
    const a=(i/n-.5)*w,h=((i+1)/n-.5)*w,x=(a+h)*.5
    plate(b,a+.018,h-.018,y+.127,53.052,.031,glass)
    if(b.level)continue
    if(i===n-1)b.pipe([a+.136,y+.814,.119],[a+.136,y+1.373,.119],.019,lead,'metal')
    else{
      b.box(x,y+.573,-.854,w/n-.022,1.056,.476,oak)
      b.box(x,y+1.111,-.854,w/n,.082,.519,grey)
    }
    b.pipe([x,52.183,-.947],[x,53.842,-.947],.015,lead,'metal')
    b.pipe([x,52.161,-.947],[x,52.413,-.947],.181,shade(0xffcf8c,.748),'archLantern',.09,9)
    const accent=id===2?red:id===1?0x936c7e:0xbb9a78
    field(b,a+.114,h-.114,y+1.236,y+2.849,-3.11,shade(accent,.217),'archLantern')
    field(b,a+.211,h-.211,y+1.415,y+2.662,-3.084,shade(paint,.181),'archLantern')
  }
  for(let i=0;i<=n;i++)sill(b,(i/n-.5)*w,(53.043+y)/2,.058,53.043-y,.109,tile,.014)
  for(const h of [52.429,53.038])sill(b,0,h,w,.073,.113,tile,.013)
  b.box(0,54.003,d,w-.021,.722,.171,panel)
  if(b.level<2){
    const label=Math.min(w*.878,Math.max(.786,name.length*.188))
    b.label(name,0,53.992,d+.095,label,size,ink,panel,'vinyl')
    if(name.startsWith('Jade'))b.label('598',w*.404,53.789,d+.097,.264,.112,ink,panel,'vinyl')
    b.label(name,0,53.397,.033,label,size*.941,white,tile,'backlit')
    for(const x of [-.333,.333])b.box(x*w,53.758,d*.5,.103,.038,.732,white,'archLantern')
    if(id===1&&!b.level){
      const x=-w*.5+.524
      b.box(x,55.481,.717,.092,1.368,1.312,panel)
      b.box(x,54.846,.632,.136,.103,1.437,black)
      for(const k of [-1,1])b.at(x+k*.051,0,.717,k*Math.PI*.5,()=>{
        b.label('596',0,55.717,0,.773,.351,white,panel,'vinyl')
        b.label('D O M I N I O N',0,55.349,0,.966,.109,white,panel,'vinyl')
      })
    }
  }
}
function rowRoof(b,w,d,i){
  const l=-w/2,r=w/2,h=58.676,t=56.793,hi=-12.867
  b.face('roof',lead,[l,h,0],[r,h,0],[r,t,hi],[l,t,hi])
  function wing(a,bx,z,v){
    b.box((a+bx)/2,51.175,(z+v)/2,bx-a,4.694,v-z,stone,'archBlock')
    b.box((a+bx)/2,53.552,(z+v)/2,bx-a,.137,v-z,grey,'roof')
  }
  if(i===2){
    wing(l,r,-14.728,hi)
    wing(l+2.78,r,d,-14.728)
  }else{
    wing(l,r,d,hi)
    if(i===1)wing(r,r+2.529,d,d+2.159)
  }
  b.face('plaster',grey,[r,48.826,hi],[l,48.826,hi],[l,t,hi],[r,t,hi])
  for(const x of [l,r]){
    const a=[x,48.81,hi],c=[x,48.81,0],e=[x,h,0],f=[x,t,hi]
    b.face('plaster',paint,...(x<0?[a,c,e,f]:[c,a,f,e]))
    b.line(x,h+.072,0,x,t+.092,hi,.179,.136,grey,'metal')
  }
  b.box(0,58.671,-.111,w,.768,.201,stone)
}
export function cinemaNeighbours(b,record){
  const [l,r,v,back,i]=record
  const u=(l+r)/2,w=r-l,d=1.862-v
  b.at(capitol.x,0,capitol.z,-Math.atan2(capitol.s,capitol.c),()=>{
    b.at(u,0,v,0,()=>{
      rowRoof(b,w,back-v,i)
      upper(b,w,i)
      const y=49.857+(u+36.31)*.0084
      const items=fronts[i]
      b.box(0,54.026,d/2,w,.264,d,stone,'metal')
      b.box(0,53.868,d/2,w,.141,d,ivory)
      if(b.level<2)for(const k of [-1,1]){
        const x=k*(w/2-.381)
        b.pipe([x,54.107,d-.089],[x,56.329,.063],.019,lead,'metal',.019,5)
      }
      items.forEach((spec,k)=>{
        const n=items.length
        b.at(w*((k+.5)/n-.5),0,0,0,()=>unit(b,w/n,y,d,spec,i))
      })
    })
  })
  return true
}
