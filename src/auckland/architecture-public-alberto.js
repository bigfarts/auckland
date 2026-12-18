// 4 Alberto Lane. Street retail and the high entry approached by
// the surveyed stair. The two upper wings have opposite shed pitches.
// https://www.makocommercial.co.nz/projects/beststart
import {shade} from '../mesh.js'
import {elevation} from './architecture-elevation.js'
import {field,sill} from './architecture-public-foyer.js'
import {centreX,centreZ,yaw,level,silverdaleStreet} from './terrain-silverdale.js'

const west=20.084,east=58.247,trough=33.168
const front=-6.411,end=32.146,patio=5.184
const snow=0xd8d7cf,cement=0xa59f94,iron=0x46474a,dark=0x292c2c
const glass=0x4c5757,blade=0x785c43,grey=0x8f9290,roof=0xa09f9c
const sillHeight=25.908
const shops=[
  [west,29.24,'Fa Artisan Bake',30],
  [29.24,35.983,'Official Cuts',27],
  [35.983,41.97,'Liquor Store',17],
  [41.97,48.442,'',18],
  [48.442,east,'The Cheesecake Shop',30]
]
const top=u=>u<trough?31.044+(trough-u)*.0987:31.044+(u-trough)*.0821

function cementWall(b,l,r,y,h,z=.003,c=cement){
  field(b,l,r,y,h,z,c,b.level>1?'far':'plaster',[.614,.614,.884,.884])
  if(b.level>1)return
  for(let v=y+.385;v<h;v+=.384){
    field(b,l,r,v-.006,v+.006,z+.011,shade(c,.527))
  }
  if(!b.level)for(let u=l+.341;u<r;u+=2.57){
    field(b,u-.006,u+.006,y,h,z+.009,shade(c,.603))
    for(let v=y+.469;v<h;v+=1.462)
      field(b,u-.106,u-.084,v-.01,v+.012,z+.016,shade(c,.461))
  }
}
function panes(b,l,r,y,h,z=.027,form=1,step=1.348,seed=18){
  const n=Math.max(1,Math.round((r-l)/step))
  field(b,l,r,y,h,z-.018,dark)
  elevation(b,l+.02,y+.037,r-.024,h-.038,z,form,seed,glass,1,n,.49)
  if(b.level>1)return
  for(let i=0;i<=n;i++){
    const x=l+i*(r-l)/n
    sill(b,x,(h+y)*.5,.058,h-y,.115,iron,z+.067)
  }
  for(const v of [y,h])sill(b,(r+l)*.5,v,r-l,.062,.118,iron,z+.062)
  if(h-y>2.529)sill(b,(r+l)*.5,h-.744,r-l,.049,.128,iron,z+.071)
}
function screens(b,l,r,y,h,vertical=false){
  if(b.level>1)return
  if(vertical){
    for(let x=l+.04;x<r;x+=.323)sill(b,x,(h+y)*.5,.081,h-y,.212,blade,.248)
    return
  }
  for(let x=l+.081;x<r;x+=1.458){
    sill(b,x,(h+y)*.5,.059,h-y,.182,iron,.234)
    if(!b.level)for(const v of [y+.148,h-.148])b.box(x,v,.12,.062,.062,.251,iron)
  }
  const count=Math.max(2,Math.round((h-y)/.377))
  for(let i=0;i<count;i++){
    const v=y+(h-y)*(i+.5)/count
    sill(b,(l+r)*.5,v,r-l,.059,.124,i%4===1?0x604731:blade,.276)
  }
}
function overhang(b,l,r,y,w,c=iron){
  const center=(l+r)*.5
  b.box(center,y,w*.5,r-l,.138,w,snow,'plaster',.578)
  b.box(center,y+.032,w,r-l+.139,.213,.097,c)
  for(const x of [l,r])b.box(x,y+.026,w*.5,.067,.214,w,c)
  if(b.level)return
  for(let x=l+1.123;x<r;x+=2.514){
    b.box(x,y-.073,w*.577,.121,.024,.121,grey)
    b.box(x,y-.088,w*.577,.104,.013,.103,0xffeaca,'archLantern')
  }
}

function tenant(b,item,i){
  const [a,z,name,form]=item,l=-z,r=-a
  const y=silverdaleStreet((a+z)*.5)
  const jamb=i===0?.423:.22
  const bottom=y+.063,high=i===4?24.748:24.426
  field(b,l,r,20.44,bottom,.009,grey,'plaster')
  field(b,l,r,high,sillHeight,.011,i<4?snow:cement,'plaster')
  field(b,l,l+jamb,bottom,high,.009,snow,'plaster')
  field(b,r-jamb,r,bottom,high,.009,snow,'plaster')
  panes(b,l+jamb,r-jamb,bottom,high,.042,form,1.249,205+i)
  if(b.level>1)return
  const centre=(l+r)*.5
  if(name)b.label(name,centre,y+2.327,.177,Math.min((r-l)*.721,name.length*.156),.252,snow,dark,'vinyl')
  if(!b.level){
    const dx=centre+(i%2===1?-1:1)*.614
    for(const sign of [-1,1]){
      const u=dx+sign*.106
      b.pipe([u,y+.831,.232],[u,y+1.397,.232],.011,grey,'metal',.011,7,false)
      for(const h of [.852,1.376])b.pipe([u,y+h,.104],[u,y+h,.239],.011,grey,'metal',.011,6,false)
      b.box(dx+sign*.944,y+1.228,.161,.061,2.334,.042,iron,'paint',.563)
    }
    sill(b,dx,y+2.234,1.951,.062,.046,iron,.149)
    for(let x=l+jamb+.12;x<r-jamb-.096;x+=.137)
      field(b,x,x+.041,y+1.061,y+1.09,.185,0xb4b4b4)
  }
  if(i===0)screens(b,l+.098,l+1.259,bottom,sillHeight,true)
}

function frontage(b){
  for(const [i,item] of shops.entries())tenant(b,item,i)
  const y=sillHeight
  field(b,-east,-west,y,30.997,.009,snow,'plaster')
  for(const [a,c,col] of [[west,29.288,snow],[29.288,41.97,cement],[41.97,east,snow]]){
    const u=top(a),v=top(c)
    b.face('plaster',col,[-c,30.978,.014],[-a,30.978,.014],[-a,u,.014],[-c,v,.014])
  }
  cementWall(b,-41.986,-29.272,y,31.012,.034)
  panes(b,-25.437,-20.198,26.617,31.274,.054,1,1.119,123)
  panes(b,-28.113,-26.682,27.334,29.331,.054)
  screens(b,-28.88,-20.127,26.176,31.612)
  for(let x=-47.141;x< -42.557;x+=1.177)panes(b,x,x+.477,26.864,31.283,.047)
  panes(b,-57.952,-49.424,26.821,31.771,.064,1,1.262)
  screens(b,-57.99,-49.11,26.159,32.113,true)
  overhang(b,-29.22,-19.137,y,2.111)
  overhang(b,-41.96,-29.39,y-.142,2.733)
  overhang(b,-east,-42.143,y-.021,1.867)
  if(b.level<2)for(let u=-58.13;u<=-43.13;u+=2.257)b.box(u,y-.238,1.059,.071,.239,2.311,iron)
}

function stairSide(b){
  const y=sillHeight
  field(b,front,end,20.197,y,.007,snow,'plaster')
  panes(b,-6.276,-3.651,21.554,24.428,.066,30,1.131,231)
  cementWall(b,-3.594,4.77,20.823,y,.014)
  field(b,front,end,y,top(west),.011,snow,'plaster')
  panes(b,-6.182,-3.361,26.61,31.223,.051)
  screens(b,-6.337,-3.211,26.192,31.591)
  cementWall(b,-3.145,6.813,y,32.193,.019)
  panes(b,4.842,5.653,27.7,30.437,.042)
  panes(b,8.143,9.284,27.523,30.539,.052)
  for(const [l,r] of [[17.841,21.82],[23.683,25.676],[27.311,31.131]]){
    panes(b,l,r,28.179,30.882,.038)
    screens(b,l,r,28.166,30.917)
  }
  const floor=level(14.294),head=30.396,l=12.197,r=16.391
  // The inner curtain sits behind the stair landing. Leave a continuously
  // clear footpath beside the stair edge and the full roof car park.
  panes(b,l,r,floor,head,.028,1,1.047)
  const center=(l+r)*.5
  for(const s of [-1,1]){
    sill(b,center+s*.994,(floor+head)*.5,.068,head-floor,.087,iron,.116)
    sill(b,center+s*.499,floor+.083,.969,.126,.068,iron,.122)
  }
  overhang(b,10.337,17.016,30.866,2.396)
  overhang(b,-8.477,-3.276,sillHeight,.947)
  if(!b.level){
    b.box(center,head-.214,.133,2.188,.134,.128,iron)
    for(let x=l+.087;x<r;x+=.144)field(b,x,x+.046,floor+1.023,floor+1.076,.162,grey)
    b.box(16.774,floor+1.037,.076,.157,.286,.077,iron)
  }
}

function sideReturn(b,l,r,high,slope,back=false){
  const last=high+slope*(r-l)
  field(b,l,r,19.98,Math.min(last,high)-.21,.002,snow,'plaster')
  const foot=Math.min(last,high)-.218
  b.face('plaster',snow,[l,foot,.002],[r,foot,.002],[r,last,.002],[l,high,.002])
  const n=Math.max(1,Math.floor((r-l)/6.238))
  for(let i=0;i<n;i++){
    const a=l+(i+.118)*(r-l)/n,end=a+(r-l)*.724/n
    panes(b,a,end,27.711,30.252,.037)
    if(!back&&i%2===0)screens(b,a,end,27.541,30.304)
  }
}
function butterfly(b,a,c,v){
  const u=top(a),w=top(c),low=front-.733
  b.face('roof',roof,[a,u,v],[c,w,v],[c,w,low],[a,u,low])
  b.line(a,u,low,c,w,low,.214,.184,grey)
  b.line(a,u,v,c,w,v,.182,.173,grey)
  if(b.level>1)return
  for(const [x,h] of [[a,u],[c,w]])b.box(x,h-.039,(low+v)*.5,.161,.23,v-low,grey)
  if(!b.level)for(let z=low+.217;z<v;z+=.642)b.line(a,u+.019,z,c,w+.019,z,.035,.033,0xb5b1a9)
}

export function albertoLane(b){
  b.at(centreX,0,centreZ,yaw,()=>{
    b.at(0,0,front,Math.PI,()=>frontage(b))
    b.at(west,0,0,-Math.PI*.5,()=>stairSide(b))
    b.at(0,0,end,0,()=>sideReturn(b,west,trough,top(west),-.0987,true))
    b.at(trough,0,0,Math.PI*.5,()=>sideReturn(b,-end,-patio,top(trough),0))
    b.at(0,0,patio,0,()=>sideReturn(b,trough,east,top(trough),.0821))
    b.at(east,0,0,Math.PI*.5,()=>sideReturn(b,-patio,-front,top(east),0,true))
    butterfly(b,west-.363,trough,end+.274)
    butterfly(b,trough,east+.424,patio+.216)
  })
  return true
}
