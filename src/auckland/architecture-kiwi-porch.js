// Queen Street canopy. Profile, lettering and coloured finishes follow
// the hotel's entrance photograph. Brass fittings, seating beyond the
// first doors and interior lighting are indicative rather than surveyed.
import {kiwi as k,kiwiNose,kiwiSill,kiwiFront} from './architecture-kiwi-plan.js'
import {elevation} from './architecture-elevation.js'
import {field} from './architecture-shop-parts.js'
import {displayGlass} from './architecture-showroom-room.js'
const plaster=0xcdc6b4,ivory=0xe8e2d0,paper=0xf5f4e9,sash=0x475156
const shade=0x585c5c,ink=0x232326,black=0x17191c,grey=0x737778
const chrome=0xb7b8b2,dark=0x323437,graphite=0x44484a,bronze=0xa27e4b

function strip(b,u,y,v,floor,w){
  b.box(u,y+.021,v,w+.066,.052,.131,shade,'metal')
  b.face('archLantern',0xffe8b8,[u-w/2,y-.006,v-.047],[u+w/2,y-.006,v-.047],
    [u+w/2,y-.006,v+.047],[u-w/2,y-.006,v+.047])
  const a=b.worldPoint(u,y-.006,v)
  b.canopyLights??=[]
  b.canopyLights.push([a.x,a.z,a.y,a.y-floor,k.yaw,w])
}
function baluster(b,u,y,v,h,r,sides=9){
  b.pipe([u,y,v],[u,h,v],r,chrome,'metal',r,sides)
}
function canopy(b){
  const u=k.door,n=k.post-.106,s=-12.894,h=62.048,d=s-n,v=(s+n)*.5
  const wing=k.canopy+.064
  // A fabric bonnet curves over the outer seams. Chrome legs have a
  // pair of couplings where they attach to the angled perimeter brace.
  const rails=[[-wing,0],[-wing+.133,.183],[-wing+.269,.267],[0,.338],[wing-.269,.267],[wing-.133,.183],[wing,0]]
  for(let i=1;i<rails.length;i++){
    const [a,l]=rails[i-1],[c,t]=rails[i],p=[u+a,h+l,n],q=[u+c,h+t,n],r=[u+c,h+t,s],f=[u+a,h+l,s]
    b.face('paint',i%2?0x323337:0x37383c,f,r,q,p)
    b.face('paint',0x141519,p,q,r,f)
    if(i>1)b.face('paint',ink,[u-wing,h,n],p,q)
  }
  b.box(u,h-.125,n,wing*2,.277,.046,ink)
  for(const side of [-1,1]){
    const p=u+side*k.canopy
    b.at(u+side*wing,h-.162,v,side*Math.PI*.5,()=>{
      b.box(0,0,0,d,.342,.034,ink)
      if(b.level<2){
        for(const y of [-.131,.131])b.box(0,y,.019,d-.079,.011,.006,ivory)
        for(const x of [-(d-.083)/2,(d-.083)/2])b.box(x,0,.019,.011,.266,.006,ivory)
        b.label('KIWI INTERNATIONAL HOTEL',0,-.001,.027,d-.164,.261,paper,ink,'vinyl')
      }
    })
    baluster(b,p,k.drive-.091,k.post,h-.104,.033)
    if(b.level===2)continue
    for(const y of [k.drive+.014,h-.597,h-.347])baluster(b,p,y,k.post,y+.097,.054)
    b.box(p,k.drive+.047,k.post,.146,.096,.151,grey,'metal')
    b.pipe([p,h-.127,n],[p,h-.127,s],.026,chrome,'metal')
    b.pipe([p,h-.617,k.post],[p,h-.136,k.post+.617],.017,chrome,'metal')
    b.pipe([p,h-.189,s-.218],[p,h-.785,s-.023],.023,chrome,'metal')
  }
  if(b.level===2)return
  for(let i=0;i<4;i++){
    const w=n+(s-n)*i/4
    b.pipe([u-wing,h-.043,w],[u+wing,h-.043,w],.019,grey,'metal',.019,6,false)
  }
  strip(b,u,h-.142,-14.677,k.drive,1.21)
}
function doors(b){
  const q=k.half,d=k.door,end=k.back,a=kiwiSill(k.steps),h=62.766
  for(let i=1;i<=k.steps;i++){
    const y=kiwiSill(i),l=kiwiNose(i),r=i===k.steps?end+.107:kiwiNose(i+1)
    b.box(d,(y+k.drive-.218)*.5,(l+r)*.5,2*q,y-k.drive+.218,r-l,0xb4b1a4,'path',.538)
    if(b.level!==2){
      b.box(d,y-.022,l+.042,2*q-.037,.047,.084,0xd1cdbd,'path')
      b.box(d,y+.001,l+.057,2*q-.136,.007,.028,graphite)
    }
  }
  b.box(d,h+.053,(end+kiwiNose(1))*.5,q*2,.137,end-kiwiNose(1),ivory)
  // The glazed doors at the end of the accessible recess lead to an
  // optical room. The front wall is actually open, including at range.
  b.at(d,0,end,Math.PI,()=>{
    field(b,-q,q,a-.183,h+.031,-.051,dark)
    elevation(b,-q,a+.072,q,a+2.427,.001,33,21,0x374044,1,2,.741)
    elevation(b,-q,a+2.475,q,h,.003,0,119,0x394344,1,3,.489)
    if(b.level===2)return
    for(const x of [-q+.062,0,q-.062])b.box(x,(a+h)*.5,.028,.069,h-a,.101,sash,'metal')
    b.box(0,a+2.447,.028,q*2,.079,.101,sash,'metal')
    b.box(0,a+.066,.028,q*2,.123,.086,grey,'metal')
    for(const sign of [-1,1]){
      const x=.126*sign
      baluster(b,x,a+.742,.166,a+1.484,.018)
      for(const y of [a+.798,a+1.422])b.pipe([x,y,.052],[x,y,.162],.017,chrome,'metal')
      b.box(.628*sign,a+1.069,.056,.83,.019,.007,ivory)
    }
    b.box(0,a+.002,1.026,1.979,.011,1.163,0x4b4640,'aggregate')
    for(let i=0;!b.level&&i<22;i++)b.box(0,a+.009,.491+i*.05,1.957,.003,.015,0x373430)
  })
  for(const sign of [-1,1]){
    const x=d+sign*q,l=kiwiFront(x)
    b.box(x,60.342,(end+l)*.5,.147,5.351,end-l+.136,plaster,'plaster')
    b.box(x,60.389,l-.079,.216,4.059,.223,ivory,'plaster',.684)
    if(b.level===2)continue
    const t=x-sign*.098
    b.pipe([t,k.drive+1.029,k.toe],[t,a+.858,kiwiNose(k.steps)],.022,bronze,'metal')
    b.pipe([t,a+.858,kiwiNose(k.steps)],[t,a+.858,end-.76],.022,bronze,'metal')
    for(const [z,y,g] of [[k.toe,k.drive,k.drive+1.029],[kiwiNose(4),a,a+.858],[end-.774,a,a+.858]]){
      b.pipe([t,y,z],[t,g,z],.017,chrome,'metal')
      b.box(t,y+.026,z,.065,.055,.074,bronze,'metal')
    }
  }
  if(b.level<2)strip(b,d,h-.07,-11.342,a,.951)
}

function restaurant(b,l,r,seed){
  const w=r-l,u=(r+l)/2,a=60.139,h=62.374,head=63.138
  const opening=w>11,sill=w>11?60.137:60.223
  const z=kiwiFront(u)
  b.at(u,0,z,Math.PI-.00491,()=>{
    const p=-w/2,f=-p,span=w-.265,m=Math.max(1,Math.round(span/1.78))
    field(b,p,f,55.303,head,-.041,plaster,'plaster',.661)
    b.box(0,sill-.089,.017,w,.191,.288,ivory,'plaster')
    b.box(0,head-.326,.018,w,.649,.263,ivory,'plaster',.739)
    b.box(0,sill-1.774,-.026,w,3.238,.153,plaster,'plaster',.625)
    elevation(b,-span*.5,sill+.043,span*.5,h,.066,opening?34:33,seed,0x30363b,1,m,.654)
    if(b.level===2)return
    for(const y of [sill+.033,sill+.454,61.976,h]){
      b.box(0,y,.131,span+.119,.057,.121,sash,'metal')
    }
    for(let i=0;i<=m;i++){
      const x=(i/m-.5)*span
      b.box(x,(h+sill)*.5,.124,.075,h-sill,.139,sash,'metal')
      if(i%3===0||i===m)b.box(x,(sill+head)*.5,.133,.128,head-sill,.169,grey,'metal',.671)
      if(!b.level&&i<m&&i%3===1){
        // A hopper vent standing out from the sill.
        const dx=span/m,lo=x+.047,hi=x+dx-.039,y=sill+.452
        for(const u of [lo,hi])b.pipe([u,y,.169],[u,sill+.061,.361],.017,grey,'metal')
        b.box(x+dx*.5,sill+.067,.361,dx-.058,.05,.047,grey,'metal')
        b.face('balustrade',0x414344,[lo,sill+.067,.361],[hi,sill+.067,.361],[hi,y,.169],[lo,y,.169])
      }
    }
    b.box(0,sill-.013,.153,w,.049,.127,ivory)
    b.box(0,sill-1.534,.072,w,.105,.154,ivory)
    b.box(0,head-.054,.134,w,.136,.179,paper)
    // A single glazing plate sits a little in front of the optical
    // dining room, so passing pedestrians move the street reflection.
    if(!b.level&&b.quality>0)displayGlass(b,-span*.5,span*.5,a+.517,61.943,.087)
  })
}
export function kiwiPorch(b){
  const w=k.half-.012,a=kiwiSill(k.steps)
  restaurant(b,7.292,k.door-w,29)
  restaurant(b,k.door+w,36.195,66)
  b.box(k.door,62.742,-12.966,2*w+.1,.724,.311,ivory,'plaster')
  b.box(21.738,63.073,-12.9875,28.969,.213,.347,paper)
  b.box(21.738,62.996,-11.026,28.921,.224,4.113,grey,'roof')
  doors(b)
  canopy(b)
  // The two flanking doors and casement strips turn the corners.
  for(const [u,front,back,side] of [[36.172,-12.91,-9.554,1],[7.297,-13.03,-9.048,-1]]){
    const m=(front+back)*.5,t=back-front
    b.at(u,0,m,side*Math.PI/2,()=>{
      field(b,-t/2,t/2,55.46,63.107,0,plaster,'plaster')
      elevation(b,-1.055,a+.647,1.069,62.27,.017,34,71+side,0x3d474a,1,2,.621)
      if(b.level===2)return
      for(const x of [-1.068,0,1.074])b.box(x,61.091,.061,.082,2.469,.085,sash,'metal')
      for(const y of [a+.648,a+1.121,61.793,62.317])b.box(0,y,.063,2.184,.064,.086,sash,'metal')
      b.box(0,a+.527,.059,2.362,.164,.234,ivory)
      b.box(0,62.927,.046,t+.113,.512,.143,ivory,'plaster')
    })
  }
}
