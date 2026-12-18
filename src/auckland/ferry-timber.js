import {overhead,silver,steel,zinc,white,ivory,coal,inside,pane,light} from './ferry-hall.js'

const beam=0xb99466,pine=0xdabb8d,pale=0xc7a779
const shades=[0x234f91,0x168687,0x3c8a8c,0x365896,0x788a37,0x31789e]
const kinds=['Pūweto','Tōrea','Kōtare','Kawau','Tarāpunga','Kākīānau']

// Laminated beams and the alternating timber screens along the seaward
// edge of the two newer public wharves. Metre UVs keep the timber grain
// running down the member and the rain streaks upright on glass.
export function timberLink(f,m){
  const {l,w,depth:h,point:p,east}=m
  const {b}=f
  const a=-Math.atan2(m.s,m.c)
  const n=Math.round(l/(east?3.472:4.019)),bay=l/n
  const c=(t,d,y=0)=>p(t,d,h+(east?-.137:.063)*d+y)
  const colour=east?0xe4dfce:0xf0ece2
  const edge=w-.191
  const guardD=w-.449
  const bar=(x,z,width,tint=beam,depth=width,mat=inside)=>{
    if(f.coarse)f.line(x,z,width,tint,depth)
    else b.line(...x,...z,width,depth,tint,mat)
  }
  const roof=[c(0,w),c(l,w),c(l,-w),c(0,-w)]
  if(f.far)f.face(colour,...roof)
  else{
    b.face('stationSail',colour,...roof,[0,0,n*2,0,n*2,3,0,3])
    const d=w+.132
    b.face('stationPavers',0xb6afa0,p(0,d,.024),p(l,d,.024),p(l,-d,.024),p(0,-d,.024),
      [0,9+2*d,l,9+2*d,l,9,0,9])
  }
  for(const d of [-w,0,w])bar(c(0,d,-.069),c(l,d,-.069),.138,d===0?pine:silver,.098)
  for(let i=0;i<=n;i++){
    const t=i*bay
    bar(c(t,-w-.054,-.142),c(t,w+.049,-.142),.291,pale,.154)
    if(f.far)continue
    bar(p(t,edge,-.071),c(t,edge,-.137),.193,beam,.268)
    bar(p(t,-edge,-.052),c(t,-edge,-.136),.095,silver)
    if(f.coarse)continue
    const [x,y,z]=p(t,edge)
    b.at(x,y,z,a,()=>{
      b.box(0,.129,0,.258,.276,.332,steel,'metal')
      if(!b.level){
        const t=h+(east?-.137:.063)*edge
        for(let j=0;j<3;j++)for(const side of [-1,1]){
          b.box(side*.056,t-.366-j*.142,-.139,.033,.033,.022,steel,'metal')
        }
      }
    })
    if(i===n)continue
    const end=(i+1)*bay
    bar(c(t+bay*.5,-w,-.098),c(t+bay*.5,w,-.098),.152,pine,.073)
    if(i%2===1){
      bar(c(t,-edge,-.288),c(end,edge,-.288),.023,steel)
      bar(c(t,edge,-.288),c(end,-edge,-.288),.023,steel)
      bar(c(t+.094,-1.233,-.219),c(t+.094,.811,-.219),.071,white,.126,light)
    }
    const full=i%3!==2
    const right=full?end-.14:end-.836
    const left=t+.116
    const bottom=.161
    const q=[p(left,edge,bottom),p(right,edge,bottom),c(right,edge,-.288),c(left,edge,-.288)]
    b.face(pane,0x9fb6bb,...q,[left,0,right,0,right,h,left,h])
    if(!full){
      for(let j=0;j<6;j++){
        const u=end-.78+j*.109
        bar(p(u,edge,-.018),c(u,edge,-.223),.068,j%2?pine:pale,.169)
      }
    }
    const word=kinds[i%kinds.length]
    const hue=shades[(i+(east?0:2))%shades.length]
    const panel=t+bay*(i%2?.315:.435)
    b.at(...p(panel,edge),a,()=>{
      b.box(-.64,1.368,-.097,.134,1.692,.031,east?0x1f8c78:0x8dc3c3,inside)
      b.box(.591,1.548,-.097,.227,i%2?1.783:1.639,.033,i%3?0x51819e:0xca9b45,inside)
      b.box(0,1.435,-.11,.826,1.375,.038,hue,inside)
      if(b.level)return
      // The small teaching panels use original linework and local bird
      // names, with no imported artwork or photographic transfers.
      b.at(.009,1.898,-.134,Math.PI,()=>{
        b.label(word,0,0,0,.673,.123,white,hue,'backlit')
        b.label('Waitematā',0,-.161,0,.652,.081,0xd2edea,hue,'backlit')
        const flight=[[-.304,-.404],[-.151,-.346],[0,-.431],[.132,-.367],[.257,-.381]]
        for(let j=1;j<flight.length;j++){
          const [a,c]=flight[j-1],[d,e]=flight[j]
          b.line(a,c,.01,d,e,.01,.014,.014,ivory,inside)
        }
      })
    })
    if(i<2||i>n-3||i%2===0)continue
    const center=t+bay*.513
    b.at(...p(center,.934),a,()=>{
      b.hit(0,0,1.015,.581)
      b.box(0,.245,0,.873,.363,.508,0x665140,inside)
      b.box(0,.077,0,.551,.128,.378,steel,'metal')
      for(let j=0;j<9;j++){
        const u=(j-4)*.107
        const tint=j%3===0?beam:j%3===1?pine:pale
        b.box(u,.477,0,.099,.064,.592,tint,inside)
        if(!b.level)for(const side of [-1,1])b.box(u,.259,side*.278,.099,.384,.031,tint,inside)
      }
      if(!b.level)for(const side of [-1,1])for(let j=0;j<5;j++)
        b.box(side*.452,.26,(j-2)*.104,.048,.388,.097,j%2===0?pine:pale,inside)
    })
  }
  if(f.far)return
  for(const s of [-1,1]){
    const d=s*guardD
    bar(p(0,d,1.118),p(l,d,1.118),.088,coal,.074,'metal')
    bar(p(0,d,.094),p(l,d,.094),.068,steel)
    if(f.coarse||s>0)continue
    const n=Math.floor(l/.143)
    for(let j=1;j<n;j++){
      const t=l*j/n
      const width=b.level?.068:.049
      bar(p(t,d,.123),p(t,d,1.086),width,j%2?beam:pine,.058)
    }
  }
  if(f.coarse)return
  const q=p(l-.787,-.212,h-.463)
  overhead(b,...q,a+Math.PI*.5,m.name,3.19,'Exit')
  overhead(b,...q,a-Math.PI*.5,'Ferries',3.19,'Boarding pontoon')
}
