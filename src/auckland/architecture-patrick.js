import {buttress,lancet} from './architecture-sanctuary.js'
import {towerX,towerZ} from './architecture-cathedral-shell.js'
import {warm,cool,stone,ash,dark,baseStone,lead,cream,front,west,east,face,grade,trim,
  gothic,sanctuaryDoor,forecourt} from './architecture-church-parts.js'
import {line} from './architecture-shop-parts.js'

const door=0x5d3029
function sill(b,x,w){
  trim(b,x,.349,w,.628,.141,baseStone)
  trim(b,x,.712,w,.11,.198,cool)
}
function transept(b,north){
  sill(b,0,15.324)
  trim(b,0,5.039,14.986,.184,.189,cool)
  const y=Math.max(.334,grade(b,0,.4)+.241)
  if(north){
    sanctuaryDoor(b,0,y,.137,2.62,3.833,warm,door)
    for(const side of [-1,1]){
      trim(b,side*2.143,y+1.421,.653,1.393,.153,0x64342c)
      if(!b.level)for(let j=0;j<5;j++)line(b,side*2.143,y+1.751-j*.158,.172,.475,.023,cream)
    }
  }else gothic(b,0,1.532,.116,2.409,3.16,2)
  gothic(b,0,5.427,.119,5.689,8.284,4,warm,true)
  for(const side of [-1,1]){
    gothic(b,side*5.144,1.472,.139,1.436,4.469,1,cream)
    if(b.level===2)continue
    buttress(b,side*7.121,.473,.088,.711,6.865,.491,warm,'plaster')
    b.line(side*7.72,7.422,.119,0,17.523,.119,.34,.273,cream)
    b.line(side*7.714,7.214,.217,0,17.315,.217,.107,.141,stone)
  }
}
function tower(b){
  const x=towerX,z=towerZ
  for(let i=0;i<4;i++){
    face(b,x,z,Math.PI*.5*i,()=>{
      b.at(0,0,2.846,0,()=>{
        for(let k=-1;k<=1;k++){
          lancet(b,k*1.183,14.016,.127,.921,3.121,1,warm)
          if(!b.level)for(let j=0;j<12;j++)
            line(b,k*1.183,14.32+j*.163,.194,.571,.052,lead)
        }
        for(const side of [-1,1]){
          const u=side*.984
          gothic(b,u,18.482,.127,1.361,3.616,1,cream)
          if(b.level===2)continue
          b.box(side*2.484,18.017,.101,.426,8.812,.243,cool)
          b.box(side*2.478,13.881,.138,.619,.315,.397,warm)
          b.box(side*2.478,18.016,.204,.596,.315,.453,warm)
          if(!b.level)for(let j=0;j<15;j++)line(b,u,18.789+.151*j,.197,.783,.049,lead)
        }
        if(b.level===2)return
        for(let j=0;j<10;j++){
          const u=(j-4.5)*.56
          b.box(u,22.966,.136,.291,.382,.239,cream)
          if(!b.level)b.box(u,22.799,.179,.183,.216,.217,cool)
        }
        b.box(0,23.518,.085,6.22,.144,.569,warm)
      })
    })
    if(b.level<2)b.at(x,0,z,Math.PI*.5*i,()=>{
      b.at(0,23.691,3.047,0,()=>{
        lancet(b,0,.149,0,1.228,3.396,1,stone)
        for(const s of [-1,1])b.line(0,4.357,.086,s*.889,1.842,.092,.118,.119,cool)
      },-.149)
    })
  }
}
function naveSide(b,w,high,n){
  sill(b,0,w)
  trim(b,0,high-.267,w,.164,.203,stone)
  for(let i=0;i<n;i++){
    const x=w*((i+.5)/n-.5)
    const k=w/n
    gothic(b,x,1.941,.069,Math.min(k*.527,1.751),4.651,1,cream)
    if(b.level===2)continue
    if(i)buttress(b,x-k*.5,.592,.017,.531,high-.971,.479,warm,'plaster')
    if(!b.level){
      const u=x+k*.365
      if(i%3===1)b.pipe([u,.249,.107],[u,high,.107],.061,ash,'paint',.061,6)
    }
  }
}
function roofLights(b){
  const z=18.942
  for(let i=0;i<6;i++){
    const x=11.84+i*3.649
    for(const sign of [-1,1]){
      const h=12.433
      face(b,x,z+sign*3.846,sign<0?front:0,()=>{
        b.face('paint',dark,[-.448,h,.061],[.448,h,.061],[0,h+.561,.061])
        for(const s of [-1,1]){
          b.face('roof',lead,[0,h+.619,.06],[s*.507,h,.06],[0,h+.612,-.581])
          b.line(0,h+.618,.088,s*.507,h,.088,.071,.077,ash)
        }
        if(!b.level)for(let j=0;j<3;j++)line(b,0,h+.091+j*.127,.091,.542-j*.128,.029,stone)
      })
    }
  }
}
export function saintPatrick(b){
  face(b,40.095,.024,front,()=>transept(b,true))
  face(b,40.095,34.623,0,()=>transept(b,false))
  face(b,20.046,11.174,front,()=>naveSide(b,11.641,7.411,4))
  face(b,18.25,26.294,0,()=>naveSide(b,28.256,7.413,7))
  face(b,29.14,.041,front,()=>{
    sill(b,0,6.452)
    for(let j=-1;j<=1;j++)gothic(b,j*1.813,1.598,.026,.936,2.465,1,stone)
  })
  face(b,-.033,18.953,west,()=>{
    sill(b,0,6.254)
    sanctuaryDoor(b,0,Math.max(.233,grade(b,0,.182)+.256),.129,2.706,3.721,warm,door)
    for(const s of [-1,1]){
      trim(b,s*2.64,2.056,.571,3.916,.164,stone)
      if(!b.level)b.line(s*3.211,3.882,.04,0,6.774,.04,.163,.182,warm)
    }
  })
  face(b,4.092,18.942,west,()=>{
    for(const s of [-1,1])gothic(b,s*5.204,1.173,.11,1.286,5.662,1,cream)
    trim(b,0,12.641,6.182,.099,.224,cool)
  })
  face(b,51.033,18.942,east,()=>{
    sill(b,0,15.021)
    gothic(b,0,5.173,.097,5.367,8.535,3,cream,true)
    for(const side of [-1,1])gothic(b,side*5.377,2.118,.107,1.383,5.184,1)
  })
  for(const z of [5.44,30.827])face(b,50.974,z,east,()=>{
    for(const x of [-2.54,0,2.54])gothic(b,x,1.41,.08,.968,2.669,1,stone)
  })
  tower(b)
  if(b.level===2)return
  roofLights(b)
  forecourt(b,25.656,-11.96,50.98,.228,0xb7b4a9,1.456)
  forecourt(b,1.713,-8.318,25.654,9.552,0xbab8af,1.54)
  forecourt(b,-5.051,12.286,.029,23.791,0xb3afa0,1.259)
}
