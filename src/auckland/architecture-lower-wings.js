// Direct skyline plans whose source height resolves to a different
// building or part of the same complex. The Wellesley roof outline
// includes a covered public pavement. The solid follows its inner edge.
// See scripts/auckland/lower-wings.md.
import {structureStamp,laneStamp} from './architecture-plan-stamp.js'
import {limitPitch} from './architecture-roof-limit.js'

const wings={
  '0_-1':[
    {
      source:[3972612,[11303,5388,11241,5545,11121,5500,11104,5546,10849,5451,10863,5414,10923,5437,10980,5287,11053,5315,11018,5406,11196,5473,11237,5364],262,376,376,3160901,5,12,0,'Wellesley Centre',[],[]],
      skyline:2437179,
      pair:3972626,
      wall:62,storeys:2,
      levels:[
        [110,[10947,5430,11121,5495,11103,5544,10929,5479]],
        [233,[10981,5289,10925,5438,10864,5416,10851,5450,10929,5479,10997,5295]]
      ]
    },
    {
      source:[3972626,[11196,5473,11018,5406,11053,5315,10992,5292,11027,5201,11039,5206,11053,5166,11349,5272,11303,5388,11237,5364],273,35,35,8815238,5,12,0,'Wellesley Centre',[[319,[11085,5225,11015,5405,11195,5475,11265,5295,11185,5255,11155,5255,11145,5235]],[376,[11085,5225,11015,5405,11195,5475,11265,5295]],[443,[11085,5225,11055,5315,11145,5345,11155,5305,11185,5275]]],[]],
      skyline:8025722,
      pair:3972612,
      walks:[[1444393597,2516338644],[1444393598,79782558]],
      path:[11196,5473,11018,5406,11053,5315,10992,5292,11027,5201,11037,5208,11328,5318,11303,5388,11237,5364],
      wall:51,storeys:12,
      levels:[
        [81,[11030,5205,11082,5225,11067,5265,11015,5246]],
        [380,[11083,5222,11270,5292,11200,5478,11014,5408]],
        [443,[11083,5223,11180,5259,11143,5358,11046,5321]]
      ]
    },
    {
      source:[3922709,[7053,8463,7152,8200,7243,8234,7250,8216,7485,8304,7394,8547,7278,8504,7269,8528,7278,8531,7268,8559,7257,8555,7251,8569,7098,8511,7108,8484],450,250,250,8620685,5,8,0,'TMACS Backpackers',[],[]],
      skyline:7765376,
      wall:59,storeys:2,title:'',
      facade:{frontage:'nelson',form:2,body:0x4e565e,trim:0xc9ccc9},
      apron:[12,1.14],
      pitch:[84,-14,29,26,188,204,-50,27,-53,79,382]
    }
  ],
  '1_-1':[
    {
      source:[3973177,[4764,449,4527,376,4569,254,4803,333],36,341,350,5461082,10,3,1,'The Pacifica Carpark',[],[]],
      skyline:4803152,
      adjacent:[[-810172303,1043650436,263,263,57]],
      wall:117,storeys:3,kind:5,title:'',
      facade:{frontage:'gore',form:3,body:0xe6e4dc,trim:0x33383c},
      pitch:[76,61,36,102,226,53]
    }
  ],
  '1_-2':[
    {
      source:[3972874,[4816,11735,4712,12017,4642,11992,4746,11709],35,501,501,13290441,3,16,0,'SO/ Auckland',[],[]],
      skyline:12040374,
      adjacent:[[3972876,3210927641,648,648,16]],
      wall:96,storeys:3,
      levels:[
        [134,[4807,11756,4711,12015,4644,11990,4740,11731]],
        [153,[4805,11757,4771,11848,4707,11824,4740,11733]],
        [153,[4744,11923,4711,12013,4646,11989,4679,11899]]
      ],
      // Common pitch of the two upper roofs in viewer coordinates.
      plane:[153,1681.6,-1226.5,19.845,.11979,.04169]
    }
  ]
}

const hotel=wings['1_-2'][0]
export function wingCover(r){
  if(r[0]===hotel.source[0]&&r[3]===hotel.wall&&structureStamp(r)===structureStamp(hotel.source)&&
    JSON.stringify(r[10])===JSON.stringify(hotel.levels))return hotel.plane
}

const centre=wings['0_-1'].filter(q=>q.pair)
const fronts=new Map(Object.values(wings).flat().filter(q=>q.facade).map(q=>[q.source[0],q]))
export function wingFinish(r){
  const w=fronts.get(r[0])
  if(w&&r[3]===w.wall&&r[6]===5&&r[7]===w.storeys&&r[8]===1&&r[9]===w.title&&
      r[4]===w.wall+w.pitch[2]&&structureStamp(r)===structureStamp(w.source)&&
      JSON.stringify(r[12])===JSON.stringify(w.pitch))return w.facade
}

export function wellesleyPlan(r){
  if(r[0]!==3972612&&r[0]!==3972626)return false
  const w=centre.find(q=>q.source[0]===r[0])
  return r[2]===w.source[2]&&r[3]===w.wall&&r[4]===w.wall&&r[7]===w.storeys&&
    r[9]===w.source[9]&&JSON.stringify(r[1])===JSON.stringify(w.path||w.source[1])&&
    JSON.stringify(r[10])===JSON.stringify(w.levels)
}

// Close the small vertical returns above a level eave. The LAZ fit
// includes the fall across each roof as well as between the two runs.
export function wingRoof(b,m,ring,h,wall,colour){
  const plane=wingCover(m.r)
  if(!plane||Math.abs(h*10-plane[0])>.01||ring.length!==4)return false
  const [,u,v,y,c,s]=plane
  const points=ring.map(([x,z])=>[x,y+c*(x-u)+s*(z-v),z])
  if(points.some(q=>q[1]<=wall||q[1]-wall>2))return false
  for(let k=0;k<4;k++){
    const a=points[k],d=points[(k+1)%4]
    b.face('paint',colour,[a[0],wall-.01,a[2]],[d[0],wall-.01,d[2]],d,a)
  }
  b.face('roof',colour,...points,points.flatMap(([x,,z])=>
    [(z-v)*.944-(x-u)*.33,(x-u)*.944+(z-v)*.33]))
  return true
}

export function lowerWings(i,j,rows,sky=false,roads){
  const entries=wings[i+'_'+j]
  if(!entries)return
  const prepared=new Map()
  for(const {source,skyline,adjacent,wall,storeys,levels,kind,title,pitch,pair,walks,path,apron} of entries){
    const k=rows.findIndex(q=>q[0]===source[0])
    if(k<0)continue
    const r=rows[k],before=source.slice()
    if(sky)before[5]=skyline
    if(JSON.stringify(r)!==JSON.stringify(before))continue
    if(!sky&&walks?.some(([id,stamp])=>!roads?.some(a=>a[0]===id&&laneStamp(a)===stamp)))continue
    if(adjacent?.some(([id,stamp,eave,peak,count])=>{
      const other=rows.find(q=>q[0]===id)
      return !other||structureStamp(other)!==stamp||other[3]!==eave||
        other[4]!==peak||other[7]!==count
    }))continue
    const q=r.slice()
    if(path)q[1]=path.slice()
    q[3]=q[4]=wall
    q[6]=kind??r[6]
    q[7]=storeys
    q[8]=0
    if(title!=null)q[9]=title
    if(levels)q[10]=levels.map(([h,ring])=>[h,ring.slice()])
    if(pitch){
      q[8]=1
      q[12]=pitch.slice()
      if(apron)limitPitch(q[12],...apron)
      for(let j=2;j<pitch.length;j+=5)q[4]=Math.max(q[4],wall+pitch[j])
    }
    prepared.set(q[0],{k,q,pair})
  }
  // A tower can project over its own low podium, so both records must
  // be current before either change is safe.
  for(const {k,q,pair} of prepared.values())if(!pair||prepared.has(pair))rows[k]=q
}
