import {interchange} from './station-transfer.js'

// Open steel overbridges from the 2026 pedestrian crossing programme.
// Each staircase has intermediate resting landings. The same accurate
// treads are used for ascending, descending and the shadow mesh.
export function flights(site,p,q,width,count=3,options={}){
  const {walk,steps}=site
  const span=Math.hypot(q[0]-p[0],q[1]-p[1])
  const rest=Math.min(1.827,span/(2*count))
  const run=(span-rest*(count-1))/count
  const point=(i,d)=>{
    const t=d/span
    return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*i/count]
  }
  const opts={accessBridge:true,glass:false}
  for(let i=0;i<count;i++){
    const d=(run+rest)*i
    const low=point(i,d),high=point(i+1,d+run)
    steps(low,high,width,{...opts,tactile:i===0,
      exit:options.exit===1&&i===count-1?1:options.exit===0&&!i?0:undefined})
    if(i<count-1)walk(high,point(i+1,d+run+rest),width,opts)
  }
}
export function steelDeck(site,p,q,width){
  return site.walk(p,q,width,{glass:false,accessBridge:true,mesh:true})
}

export const accessLevels={'Te Mahia':23.634,Takaanini:22.944,'Glen Innes':28.553}
function teMahia(connect){
  const site=interchange(connect,'Te Mahia')
  const {end,floor,walk}=site
  const h=accessLevels['Te Mahia']
  flights(site,end(-60.764,-1.465),[-82.578,-2.544,h],3.052)
  floor(-87.182,-82.494,-4.314,-.98,h,{l:true,r:true,a:true,b:true})
  steelDeck(site,[-84.186,-1.075,h],[-84.255,15.738,h],3.174)
  floor(-87.674,-82.54,15.663,19.034,h,{l:true,a:true,b:true})
  flights(site,[-84.577,18.955,h],[-89.398,42.722,14.842],2.945,4)
  walk([-89.398,42.722,14.842],[-91.528,49.056,13.564],2.938,{rails:0,exit:1})

  steelDeck(site,[-84.153,-4.214,h],[-84.073,-17.986,h],3.175)
  floor(-86.619,-82.456,-25.054,-17.902,h,{
    b:[[-85.789,-82.469]],l:[[-24.92,-21.937],[-21.087,-18.054]]
  })
  flights(site,[-86.545,-23.447,h],[-96.064,-23.395,20.092],2.782,2)
  floor(-98.981,-95.997,-29.477,-21.843,20.092,{r:true})
  flights(site,[-96.048,-28.031,20.092],[-85.847,-27.854,16.524],2.776,2)
  floor(-85.903,-82.918,-29.278,-26.397,16.524,{l:true,a:true})
  walk([-84.498,-29.206,16.524],[-84.409,-31.369,16.455],2.837,{rails:0,exit:1})
}

function takaanini(connect){
  const site=interchange(connect,'Takaanini')
  const {end,floor,walk}=site
  const h=accessLevels.Takaanini
  flights(site,end(55.361,.016),[80.94,-.241,h],3.128)
  floor(80.863,86.019,-1.967,1.484,h,{l:true,r:true,a:true,b:true})
  steelDeck(site,[82.511,-1.891,h],[82.734,-13.327,h],3.212)
  floor(81.062,84.424,-16.619,-13.24,h,{b:true,l:true,r:true})
  flights(site,[55.732,-14.601,15.692],[81.114,-14.882,h],3.043,3,{exit:0})
  steelDeck(site,[82.511,1.391,h],[82.47,13.637,h],3.217)
  floor(80.809,84.167,13.544,16.987,h,{a:true,l:true})
  flights(site,[80.896,15.301,h],[77.658,15.287,21.026],2.512,1)
  floor(75.112,77.724,10.741,16.629,21.026,{r:true})
  flights(site,[77.666,12.092,21.026],[87.094,12.048,17.144],2.524,2)
  floor(87.042,89.817,10.737,17.657,17.144,{l:true})
  flights(site,[87.205,16.174,17.144],[84.631,16.252,15.316],2.511,1)
  walk([84.631,16.252,15.316],[83.239,20.804,15.344],2.611,{rails:0,exit:1})
}

export function accessibleCrossings(connect){
  teMahia(connect)
  takaanini(connect)
}
