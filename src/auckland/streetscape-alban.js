// Saint Alban the Martyr, 443 Dominion Road. LINZ 2024–25
// BA31_1000_4150 shows a sealed court, a thin boundary separating it
// from the concrete access to the south, and established trees just
// north of the entry. KartaView 359426849 shows the low rail, yellow
// board and strap foliage. The small plants and board typography are
// estimates. The frame starts at the surveyed centre of the access,
// with u going west along it and v north along Dominion Road.
export const albanPoint=([u,v])=>[-196.85-.962519*u+.271214*v,3061.55-.271214*u-.962519*v]
export const albanCourt={
  pads:[
    {sealed:true,points:[[8.862,1.48],[39.84,1.44],[39.84,4.89],[43.92,4.89],
      [43.92,6.961],[36.92,6.961],[36.92,12.73],[21.647,15.93],
      [20.15,11.21],[18.19,8.22],[15.43,6.23],[11.57,5.82],[11.57,2.14],[8.862,2.14]].map(albanPoint)},
    {points:[[8.9,-3.305],[37.77,-3.37],[39.84,-1.46],[39.84,1.62],[8.9,1.65]].map(albanPoint)}
  ],
  stalls:[]
}

export function albanGarden(site,place){
  const b=site.block
  if(Math.abs(b.cx+208)>b.size*.5+8||Math.abs(b.cz-3051)>b.size*.5+11)return
  for(const [u,v,form,h,r] of [
    [10.25,2.74,'sedge',.72,.412],[11.01,3.12,'sedge',.538,.38],
    [10.751,4.63,'lily',.652,.413],[10.19,5.16,'sedge',.483,.364],
    [10.74,5.32,'hebe',.812,.514],[10.35,5.898,'lily',.914,.442],
    [10.281,6.621,'lily',.753,.418],[16.24,7.588,'shrub',1.734,.782],
    [15.303,7.139,'sedge',.496,.413],[17.161,7.981,'astelia',.621,.496],
    [14.74,7.534,'astelia',.781,.611]
  ]){
    const [x,z]=albanPoint([u,v])
    if(site.vacant(x,z,.244))place(site,form,x,z,h,r,{light:6,bed:true,exclusive:true,margin:.708*r})
  }
}

export function albanFront(b){
  if(b.level===2||Math.abs(b.cx+214)>b.size*.5+18||Math.abs(b.cz-3053)>b.size*.5+7)return
  const [x,z]=albanPoint([10.596,3.818])
  if(b.covers(x,z))b.at(x,b.ground(x,z)+.132,z,.632,()=>{
    const gold=0xe3b961,oak=0x543f28
    for(const s of [-1,1]){
      b.box(s*.436,1.123,0,.057,2.812,.071,0xa9aaa1,'metal')
      b.box(s*.436,.005,0,.119,.184,.136,0x98968c,'aggregate')
    }
    b.box(0,1.593,0,1.225,1.953,.069,0xb79154,'metal')
    for(const angle of [0,Math.PI])b.at(0,1.593,0,angle,()=>{
      b.box(0,0,.046,1.21,1.935,.024,gold,'paint')
      b.box(0,.777,.061,.022,.196,.012,oak,'paint')
      b.box(0,.811,.062,.116,.019,.012,oak,'paint')
      b.box(0,.068,.061,.929,.009,.009,oak,'paint')
      b.label('St Alban the Martyr',0,.522,.064,1.107,.155,oak,gold,'vinyl')
      b.label('ANGLICAN CHURCH',0,.327,.064,.867,.084,oak,gold,'vinyl')
      b.label('Balmoral',0,-.154,.064,.716,.139,oak,gold,'vinyl')
      b.label('443 Dominion Road',0,-.368,.064,.984,.089,oak,gold,'vinyl')
    })
    b.hit(0,0,1.238,.134)
  })
  // The boundary turns slightly with the drive. Follow its changing
  // crossfall in short lengths to avoid projecting through the surface.
  let last
  for(let i=0;i<=14;i++){
    const [x,z]=albanPoint([10.577+i*1.479,1.686])
    const y=b.ground(x,z)+.132
    if(i<=4&&b.covers(x,z))
      b.pipe([x,y-.086,z],[x,y+.889,z],.024,0xacaca2,'metal')
    if(last&&b.covers((x+last.x)*.5,(z+last.z)*.5)){
      b.line(last.x,last.y+.026,last.z,x,y+.026,z,.245,.161,0x939083,'aggregate')
      if(i<=4)b.pipe([last.x,last.y+.883,last.z],[x,y+.883,z],.025,0xabaeaa,'metal')
    }
    last={x,y,z}
  }
}
