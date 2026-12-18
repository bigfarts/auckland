import {interchange,curvedRamp} from './station-transfer.js'
import {flights} from './station-crossings.js'

// The two Southern Line infill stations opened together in 2026.
// Measurements in the platform 1 frame. Each bridge is a single
// enclosed public passage with staggered stairs and offset lift doors.
// Use the same surveyed openings and landings in the shell and walks.
export const southernLinks=[
  {name:'Drury',l:-19.966,r:-16.704,a:-18.684,b:6.814,y:17.761,
    stairs:[
      [-38.076,5.273,11.117,5.352,2.803],
      [-41.077,-17.483,11.119,-17.166,2.818]
    ],
    lifts:[
      [-9.523,5.188,11.047,2.593,2.809],
      [-23.498,-13.536,11.103,2.441,2.648]
    ],
    gates:[
      [4.724,23.577,9.106,1,.061,5],
      [-43.345,-30.784,10.872,-1,-.037,5]
    ]
  },
  {name:'Paerata',l:-61.461,r:-57.956,a:-59.173,b:-5.421,y:51.076,
    stairs:[
      [-35.224,-7.134,44.508,-6.828,2.666],
      [-36.411,-26.279,44.526,-26.246,2.961]
    ],
    lifts:[
      [-56.668,-9.414,44.299,2.137,2.417],
      [-63.911,-26.127,44.246,2.534,2.443]
    ],
    gates:[
      [-22.947,7.121,44.655,1,-.021,3,true],
      [-59.084,-71.147,50.583,-1,-.112,5]
    ]
  }
]

export function shellDoors(d){
  const doors={l:[],r:[]}
  for(const [u,,,v,w] of d.stairs){
    doors[u<d.l?'l':'r'].push([v-w*.5-.067,v+w*.5+.067])
  }
  for(const [u,v,,w] of d.lifts){
    doors[u<d.l?'l':'r'].push([v-w*.5,v+w*.5])
  }
  if(d.name==='Paerata')doors.a=true
  for(const side of ['l','r'])doors[side].sort((a,b)=>a[0]-b[0])
  return doors
}
const onGrade={rails:0},outside={rails:0,exit:1}
export function druryAccess(connect){
  for(const d of southernLinks){
    const site=interchange(connect,d.name)
    const {l,r,a,b,y}=d
    site.floor(l,r,a,b,y,shellDoors(d),{closed:true})
    for(const [u,v,h,z,w] of d.stairs)flights(site,[u,v,h],[u<l?l:r,z,y],w,3)
    for(const [u,v,,w,depth] of d.lifts){
      const face=u<l?u+depth*.5+.403:u-depth*.5-.403
      if(u<l?l-face>.546:face-r>.546)
        site.walk([u<l?l:r,v,y],[face,v,y],w,{glass:true})
    }
    if(d.name==='Drury')drury(site)
    else paerata(site)
  }
}

function drury({walk,steps,floor,end}){
  // The Great South Road approach has a long accessible switchback
  // beside the shorter stair. The upper return meets the north stair.
  const street=9.106
  walk(end(4.161,.126),[4.651,3.151,11.04],3.283,onGrade)
  walk([4.651,3.135,11.04],[5.029,8.811,10.991],3.291)
  floor(3.397,6.77,8.747,10.989,10.991,{a:true,b:true,l:true})
  steps([5.122,10.932,10.991],[5.309,15.821,street],3.121)
  floor(3.607,6.968,15.774,18.011,street,{a:true,b:true,l:true})
  walk([5.277,17.941,street],[4.11,29.837,street],10.615,onGrade)
  walk([4.119,29.799,street],[4.35,36.663,8.665],10.517,{...outside,paved:true})
  walk([3.422,9.861,10.991],[-18.256,10.49,10.129],2.243,{rails:1})
  floor(-20.367,-18.201,9.359,15.604,10.129,{l:true,r:true})
  walk([-18.27,14.538,10.129],[3.631,16.885,street],2.151)
  walk([-19.253,10.513,10.129],[-36.243,8.436,11.117],2.287,{rails:1})
  walk([-36.233,8.444,11.117],[-39.824,8.42,11.117],2.516,onGrade)
  walk([-39.783,8.446,11.116],end(-39.936,.166),3.449,onGrade)
  walk([-11.341,5.185,11.047],[-11.384,1.965,11.05],2.273,onGrade)
  walk([-11.393,2.038,11.05],[4.569,2.565,11.041],2.51,onGrade)

  // Southbound side to the interchange and car park. The grade of
  // this area predates the embankment in the regional terrain mosaic.
  walk(end(-42.573,null,1),[-42.811,-17.495,11.119],3.51,onGrade)
  walk([-21.681,-13.52,11.105],[-21.617,-11.186,11.105],2.022,onGrade)
  walk([-21.617,-11.182,11.105],[-42.596,-12.234,11.119],1.831,onGrade)
  walk([-42.809,-17.467,11.119],[-43.148,-24.826,10.872],4.062,onGrade)
  walk([-43.148,-24.812,10.872],[-43.613,-36.898,10.872],10.663,onGrade)
  walk([-43.737,-36.749,10.872],[-43.88,-40.733,10.751],25.728,{...onGrade,paved:true})
  walk([-55.687,-38.667,10.799],[-57.569,-36.048,10.79],3.276,onGrade)
  curvedRamp(walk,[[-57.523,-36.04,10.79],[-59.051,-35.467],[-95.14,-21.878,10.923]],
    2.582,i=>i?outside:onGrade)
}

function paerata({walk,end}){
  walk([-35.282,-7.131,44.508],[-22.599,-6.941,44.638],2.792,onGrade)
  walk([-22.602,-6.928,44.638],end(-22.45,-9.912),2.756,onGrade)
  walk([-22.61,-6.951,44.638],[-22.834,2.684,44.655],3.052,onGrade)
  // Gate to the future neighbourhood is closed beyond this shelter.
  walk([-22.837,2.676,44.655],[-23.168,11.317,44.655],9.428,onGrade)
  walk([-58.312,-9.397,44.271],[-58.304,-10.632,44.273],1.858,onGrade)
  walk([-36.474,-26.281,44.526],[-34.707,-26.267,44.526],2.989,onGrade)
  walk([-34.729,-26.284,44.526],end(-34.56,3.766,1),2.815,onGrade)
  walk([-62.311,-26.118,44.246],end(-62.412,3.845,1),2.411,onGrade)
  walk([-59.705,-59.128,51.076],[-59.677,-64.151,50.804],3.455)
  walk([-59.679,-64.12,50.804],[-59.614,-66.739,50.583],3.51,onGrade)
  walk([-59.611,-66.69,50.583],[-58.497,-76.054,50.583],10.221,onGrade)
  walk([-58.507,-76.021,50.583],[-57.481,-83.618,49.917],6.671,{...outside,paved:true})
  walk([-55.221,-77.628,50.391],[-49.63,-76.671,49.382],2.917,outside)
}
