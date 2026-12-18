import {groundPoint} from './station-index.js'

// The platform access envelopes include the full length of a ramp or
// its upper landing. Keep these areas clear of ordinary furniture.
// Some have a light standard on the clear side. Positions and paired
// head spacing use LINZ Auckland 2024 returns, BA32 3904 (Grafton),
// 3812 (Ōrākei), 4107 (Remuera) and 4612 (Penrose), at 1:1000.
// Values are longitudinal, transverse, lens height and half spacing.
const posts={
  'Grafton:0':[[18.34,-.104,5.611,1.647]],
  'Orakei:0':[[39.89,-.488,5.859,1.708],[63.941,-.536,5.814,1.736]],
  'Remuera:0':[[24.829,.708,5.554,1.578],[47.508,-1.698,5.319,.867]],
  'Penrose:1':[[-50.086,.876,5.686,1.697],[-32.298,-1.019,5.665,1.692]]
}

// Approximate linear fittings below overpasses and flights. Each
// mounting elevation is the underside of that particular slab, not
// its road level. Across=1 spans the slope at constant elevation.
// Maungawhau's existing integrated lighting covers both tracks.
const soffits={
  'Grafton:0':[
    [-83.296,0.291,71.762],[-77.831,0.147,70.929],[-71.464,0.101,70.918],
    [-65.102,0.05,70.908],[-58.751,-0.201,70.898],[-52.944,0.5,70.815],
    [-47.774,0.191,72.046],[-42.561,0.179,70.567,1],[32.532,0.042,69.513],
    [39.848,-0.189,71.348],[46.994,0.146,71.325],[51.163,-0.08,71.341],
    [59.083,0.217,70.276],[64.481,0,70.448],[69.064,0,70.591],
    [75.216,0,70.565]
  ],
  'Henderson:0':[
    [-119.361,0.332,21.165,1],[-115.727,-1.65,21.915],[-111.694,1.051,21.915],
    [-106.741,-1.358,21.326,1],[-103.145,-0.738,19.75,1]
  ],
  'Otahuhu:1':[
    [45.12,-1.67,17.128],[51.356,-1.67,17.038],[57.93,-1.67,16.953]
  ],
  'Paerata:0':[
    [-59.636,-10.241,50.303],[-53.546,-7.126,49.079,1],[-48.836,-7.126,48.087,1]
  ],
  'Paerata:1':[
    [-59.636,3.885,50.303],[-53.546,-1.421,49.032,1],[-48.836,-1.421,47.976,1]
  ],
  'Pukekohe:0':[
    [27.628,-0.216,64.351,1],[32.501,-0.216,66.034,1],[37.514,-2.524,66.914],
    [37.515,2.384,66.914],[43.432,-0.218,66.914]
  ],
  'Pukekohe:1':[
    [-48.106,2.847,66.914],[-48.106,-2.859,66.914],[-43.271,-0.326,66.316,1],
    [-39.277,-0.326,64.802,1]
  ]
}

export function beneathSlab(s,u){
  return s.name==='Grafton'&&u>55&&u<78||
    s.name==='Maungawhau'&&!s.order&&u< -79||
    s.name==='Otahuhu'&&s.order===1&&u>44&&u<62
}

const depth=.138,width=.922
export function platformLights(s,add,obstacle,lights){
  const id=s.name+':'+s.order
  for(const [u,v,height,arm] of posts[id]||[]){
    const p=add('mast',u,v,1,{height,arm})
    obstacle(u,v,.247,.247)
    for(const side of [-1,1]){
      const [x,z]=groundPoint(s,u+side*arm,v)
      const back=s.island?side<0:!!s.low
      const yaw=s.yaw+(back?Math.PI:0)
      lights.push([x,z,p.y+height,height,yaw])
    }
  }
  for(const [u,v,top,across] of soffits[id]||[]){
    const yaw=across?Math.PI*.5:0
    const p=add('batten',u,v,1,{top,yaw})
    const y=top-depth
    lights.push([p.x,p.z,y,y-p.y,s.yaw+yaw,width])
  }
}

const grey=0x515960,zinc=0x828b8e,edge=0x394245,lens=0xe9ecdf

// Horizontal twin arms leave the boarding lane clear. The compact
// back plates and independent glass undersides remain visible below.
export function platformPost(b,{height:h,arm}){
  const n=b.level?5:9
  b.pipe([0,-.044,0],[0,h+.282,0],.109,edge,'metal',.074,n)
  b.box(0,h+.123,0,arm*2,.099,.107,grey,'metal')
  for(const d of [-1,1]){
    const x=d*arm
    b.box(x,h+.082,0,.538,.139,.302,grey,'metal')
    b.box(x,h+.006,0,.471,.014,.247,lens,'stationLight')
    if(!b.level){
      b.box(x,h+.156,0,.381,.024,.212,edge,'metal')
      b.box(x+.232*d,h+.055,0,.041,.051,.287,zinc,'metal')
    }
  }
  if(!b.level){
    b.pipe([0,.027,0],[0,.373,0],.138,grey,'metal',.113,n)
    b.box(0,.029,0,.302,.073,.302,grey,'metal')
    b.box(0,.978,.095,.082,.336,.022,grey,'metal')
    for(const y of [1.147,3.658,h+.083])b.pipe([0,y,0],[0,y+.039,0],.105,zinc,'metal',.103,n)
    for(const x of [-.114,.114])for(const z of [-.114,.114])b.box(x,.079,z,.027,.032,.027,zinc,'metal')
  }
}

export function platformBatten(b,p){
  const y=p.top-p.y-depth
  b.box(0,y+.081,0,width+.114,.113,.156,grey,'metal')
  b.box(0,y+.015,0,width,.031,.121,lens,'stationLight')
  if(!b.level)for(const x of [-.35,.35]){
    b.box(x,y+.144,0,.061,.112,.083,edge,'metal')
    b.box(x,y+.061,.081,.027,.035,.017,zinc,'metal')
  }
}
