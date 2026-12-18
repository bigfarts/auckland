import {steel,zinc,silver} from './airport-frame.js'

// Break up the sunlit long-run roof with its raised lanterns, weather
// hoods, louvred return grilles and the shadow lines of shallow ducts.
const grey=0x8f9998,grille=0x555e60
function plant(f,u,v,y,width,depth,count=2){
  f.box(u,y-.04,v,width+.413,.329,depth+.412,steel,zinc)
  for(let i=0;i<count;i++){
    const x=u-width*.5+(i+.5)*width/count,w=width/count-.176
    const h=1.092+(i%2)*.283
    f.box(x,y+.271,v,w,h,depth,grey,0xb7c0c0)
    const fan=Math.min(w,depth)*.766
    f.box(x,y+h+.271,v,fan,.083,fan,grille,steel)
    if(f.far)continue
    for(let j=0;j<5;j++)f.box(x,y+.402+j*.168,v+depth*.503,w*.862,.042,.061,grille)
    if(f.coarse)continue
    for(let j=0;j<4;j++)
      f.box(x,y+h+.355,v+fan*(j-1.5)*.22,fan,.041,.039,grey)
  }
}
function grilleRun(f,x,z,y,w,d,n){
  for(let i=0;i<n;i++){
    const u=x+i*w*1.13
    f.box(u,y-.029,z,w,.482,d,zinc,0x61747a)
    if(f.far)continue
    for(let k=-1;k<2;k++)f.box(u,y+.446,z+d*.273*k,w,.059,.108,silver)
  }
}
export function internationalRoofs(f){
  for(const p of [[-269,21,19.746,10.1,3.7,3],[-256,37.6,19.746,6.3,2.47],
    [-290,-15,19.746,4.17,7.1],[-210,153.5,25.079,12.22,3.32,3],
    [-190,165.3,25.079,8.16,2.361],[-133,146,29.62,4.307,5.519],
    [-125.2,137.26,29.62,5.746,4.108],[-79,194.47,24.108,9.77,3.63],
    [-100,179,24.108,5.359,2.352],[-144.54,192.86,23.556,7.16,2.847],
    [-299.4,354.55,23.234,10.628,4.339,3],[-619,-119,22.83,9.245,3.413],
    [-519.22,-119,22.83,7.46,2.732],[-463.77,-91,22.492,8.224,3.792],
    [-399.5,-111.39,22.492,5.777,2.758]])plant(f,...p)
  grilleRun(f,-490,-110.92,22.492,4.375,2.426,7)
  grilleRun(f,-475.92,-96.633,22.492,3.904,1.818,4)
  grilleRun(f,-446.73,-93.616,22.492,2.563,1.981,8)
  grilleRun(f,-316.48,65.54,19.746,3.516,9.122,4)
  grilleRun(f,-211.85,144.13,25.079,2.118,5.882,6)
  grilleRun(f,-80,200.15,24.108,1.816,3.448,7)
  for(const v of [-124.87,-113.51])f.line([-678.62,22.93,v],[-512.19,22.93,v],.28,grey,.117)
  f.line([-311.391,23.46,315],[-311.391,23.46,383.12],.64,silver,.711)
  f.line([-311.391,23.46,315],[-211.51,23.46,214.01],.64,silver,.711)
}
export function domesticRoofs(f){
  for(const p of [[335.2,475.13,13.212,9.11,3.11],[413.69,469.834,13.48,5.63,3.278],
    [470.551,480.254,13.212,9.617,2.986],[504.691,486.635,14.66,7.993,3.149],
    [586.314,479.631,13.212,11.813,2.476],[598.196,469.155,13.48,7.981,3.593],
    [632.493,483.622,13.212,4.326,4.723]])plant(f,...p)
  for(let i=0;i<8;i++)grilleRun(f,465.122+i*22.54,492.536,13.212,1.837,2.157,4)
  for(let j=0;j<3;j++)grilleRun(f,371.331+15.291*j,483.82,13.212,1.785,4.713,4)
  for(const v of [473.62,496.561])f.line([332.56,13.422,v],[624.675,13.422,v],.418,zinc,.373)
}
