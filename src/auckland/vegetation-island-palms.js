import {hash} from './world.js'

// Parking island crown forms from visual interpretation of the LINZ
// Auckland 7.5 cm urban orthophotos (2024–25, CC BY 4.0, layer 121752).
// Candidate groups were found using canopy roundness, radial falloff
// and narrow stem shadows, then checked at native resolution. The
// tags describe frond arrangement, not a taxonomic identification.
// Each record is an existing one-metre cell x,z and its stored height
// byte (units of 20 cm). Optional spread radii are in metres, fitted
// to upper returns where the grid merges multiple low plants.
export const islandPalms=[
  // BA31_1000_0350
  [-425,-24581,64,'fan'],
  [-404,-24511,42,'plume'],
  [-381,-24559,32,'plume'],
  // BA31_1000_1550
  [-304,-15778,56,'palm'],
  // BA31_1000_1646
  [-2317,-14977,34,'plume'],
  // BA31_1000_2303
  [-22575,-10293,32,'plume'],
  // BA31_1000_3728
  [-10719,-205,37,'plume'],
  // BA31_1000_4046
  [-2114,1694,42,'plume'],
  // BA31_1000_4050
  [-408,1932,44,'plume'],
  // BA31_1000_4747
  [-1710,6962,34,'plume'],
  // BA31_1000_4845
  [-2561,7554,71,'fan'],
  // BA32_1000_1201
  [348,-17992,61,'fan'],
  // BA32_1000_3605
  [2365,-651,39,'fan'],
  // BA32_1000_4315. The cafe drive has five narrow arching crowns.
  // Optional pairs after the radii are the measured shaft offset from
  // the original cell and crown offset from the shaft, both in metres.
  [6929,3840,44,'plume',2.71,2.71],
  [6923,3846,50,'plume',2.78,2.78,.30,.42,.27,-.01],
  [6949,3851,55,'plume',2.78,2.78,-.26,.24,.18,-.08],
  [6959,3860,58,'plume',3.40,3.40,-.74,.11,.28,-.01],
  [6978,3861,42,'plume',2.64,2.64,0,.37,-.14,0],
  // BA32_1000_4320
  [9224,4303,34,'plume'],
  // BA32_1000_4336. Pruned feather palm behind the stepped screen.
  // KartaView 3644289, frames 121–122, contributor 40982 and Grab.
  [16877,4463,20,'palm',1.88,1.59],
  // BA32_1000_4344
  [21025,4205,64,'fan'],
  // BA32_1000_4345
  [21355,3970,42,'plume'],
  [21368,3992,39,'plume'],
  [21374,3963,44,'plume'],
  [21383,4017,37,'plume'],
  [21389,4027,47,'plume'],
  [21393,4034,37,'plume'],
  [21396,4043,28,'plume'],
  // BA32_1000_4419
  [9054,5086,71,'fan'],
  // BA32_1000_4429
  [13596,4974,47,'plume'],
  // BA32_1000_4605
  [2019,6111,67,'fan'],
  [2045,6118,64,'fan'],
  [2052,6120,64,'fan'],
  [2063,6123,64,'fan'],
  // BA32_1000_4618
  [8314,6219,50,'plume'],
  // BA32_1000_4706
  [2682,6767,58,'palm'],
  // BA32_1000_4809
  [3890,7862,71,'palm'],
  [3912,7886,81,'palm'],
  [3919,7878,74,'palm'],
  // BA32_1000_4830
  [14373,7851,37,'plume'],
  [14373,7874,42,'plume'],
  // BA32_1000_4930
  [14014,8425,42,'fan'],
  // BA32_1000_5030
  [14004,9175,64,'palm'],
  // BB32_1000_0309
  [3877,11093,34,'plume'],
  // BB32_1000_0328
  [13306,11590,55,'fan'],
  // BB32_1000_0411
  [4849,12004,47,'fan'],
  // BB32_1000_0423
  [10646,11844,44,'plume'],
  // BB32_1000_0428
  [13131,11978,32,'plume'],
  // BB32_1000_0509
  [3956,12549,30,'plume'],
  [3970,12543,42,'plume'],
  [3978,12565,32,'plume'],
  [3987,12571,37,'plume'],
  [3995,12584,24,'plume'],
  [4002,12575,34,'plume'],
  [4149,12712,77,'fan'],
  [4152,12713,74,'fan'],
  [4172,12716,74,'fan'],
  [4310,12622,42,'fan'],
  // BB32_1000_0510
  [4330,12661,42,'fan'],
  [4343,12663,81,'fan'],
  // BB32_1000_0521
  [9708,12659,44,'plume'],
  // BB32_1000_0607
  [3080,13622,58,'fan'],
  // BB32_1000_0719
  [8805,13952,67,'palm'],
  // BB32_1000_0722
  [10481,14527,42,'plume'],
  // BB32_1000_0724
  [11223,14394,47,'plume'],
  // BB32_1000_0824
  [11416,15293,55,'plume'],
  [11423,15310,42,'plume'],
  [11426,15321,47,'plume'],
  // BB32_1000_0908
  [3659,15981,55,'fan'],
  // BB32_1000_1019
  [8696,16299,47,'plume'],
  [8705,16322,47,'plume'],
  [8710,16332,55,'plume'],
  // BB32_1000_1733
  [15400,21620,74,'plume'],
  [15455,21661,67,'fan'],
  // BB32_1000_2036
  [16915,23319,39,'palm'],
  // BB32_1000_4127
  [12912,38564,61,'plume'],
]

const tags=new Map(islandPalms.map(t=>[t[0]*262144+t[1],t]))
function palmRow(t){
  if(t.grove||t.h<4||t.h>16.41)return
  const row=tags.get((t.x-.5)*262144+t.z-.5)
  if(row&&row[2]===Math.round(t.h*5))return row
}

export function islandPalm(t){
  return palmRow(t)?.[3]
}

export function islandCrown(t){
  const row=palmRow(t)
  if(!row)return
  const [,,,form,rx=t.rx,rz=t.rz,u=0,v=0,dx=t.dx,dz=t.dz]=row
  return {...t,x:t.x+u,z:t.z+v,dx,dz,kind:4,form,rx,rz,tagged:true}
}

// Waddon Place. Fit the shafts to the 2024 airborne laser returns
// 0.7–3.5 m above grade and the fronds to the upper returns. The
// original grid merges some kerbed islands with the surrounding seal.
// CL2_BB32_2024_1000_0509.laz and LINZ orthophoto BB32_1000_0509.
// Metres x,z,h,r, crown offset x,z and form. The optional last values
// identify the old pixel and height byte. For three low plume palms
// the ortho and crown centre set the foot where shaft returns are sparse.
export const raisedPalms=[
  [4100.338,12743.051,11,1.66,-0.05,-0.18,'fan'],
  [4133.718,12747.764,7.2,1.68,0.27,-0.06,'fan'],
  [4166.849,12752.26,9.4,1.91,0.12,-0.09,'fan',4168,12752,8],
  [4199.933,12756.766,8.4,1.94,0,-0.11,'fan',4199,12756,39],
  [4242.859,12762.819,12.5,2.04,0.24,-0.15,'fan',4242,12762,61],
  [4276.027,12767.405,13.2,1.92,0.2,-0.12,'fan',4276,12766,61],
  [4098.981,12752.21,10,1.91,0.12,-0.15,'fan',4098,12752,47],
  [4132.24,12756.871,8.5,1.89,0.08,-0.14,'fan',4133,12757,39],
  [4165.258,12761.464,8,1.88,-0.09,-0.1,'fan',4166,12761,37],
  [4241.689,12772.156,10,2.01,-0.24,-0.37,'fan',4241,12772,47],
  [4275,12776.556,12.6,2.02,0.01,-0.21,'fan',4275,12776,61],
  [4013.09,12750.157,7.4,2.18,-0.1,-0.33,'plume'],
  [4016.856,12752.712,6.8,2.07,0.01,-0.06,'plume'],
  [4028.653,12756.38,8.1,2.24,-0.03,-0.13,'plume'],
  [4033.204,12757.181,8.2,2.21,0.13,-0.34,'plume'],
  [4049.585,12759.406,7.6,2.25,0.2,-0.2,'plume'],
  [4061.863,12761.156,6.8,2.13,0.22,-0.04,'plume'],
  [4066.141,12761.452,8.1,2.23,-0.04,0.13,'plume',4067,12760,39],
  [4078.68,12763.76,6.6,2.22,0.01,0,'plume',4079,12764,32],
  [4082.24,12764.33,7.1,2.19,-0.36,0.14,'plume'],
  [4096.075,12772.146,4.9,1.92,0.15,0.08,'plume',4097,12771,8],
  [4129.122,12778.752,6.9,2.11,0.28,-0.44,'plume',4130,12778,8],
  [4162.501,12783.38,6.4,2.21,-0.19,0.04,'plume'],
  [4197.95,12787.77,3.5,1.83,0.19,-0.01,'plume'],
  [4238.66,12793.76,3.4,1.42,0,0,'plume'],
  [4255.42,12796.26,3.6,1.7,0,0,'plume'],
  [4271.86,12798.62,7.3,2.31,-0.19,-0.24,'plume'],
]
const oldPeaks=new Map()
for(const [,,,,,,,x,z,h] of raisedPalms)if(h)oldPeaks.set(x*262144+z,h)

export function raisedPalmReturn(t){
  return t.x>4012&&t.x<4278&&t.z>12740&&t.z<12800&&
    oldPeaks.get((t.x-.5)*262144+t.z-.5)===Math.round(t.h*5)
}

export function* planterPalms(site,r){
  const b=site.block
  if(Math.abs(b.cx-4145)>r+134||Math.abs(b.cz-12770)>r+30)return
  for(const [x,z,h,spread,dx,dz,form] of raisedPalms){
    if(x<b.cx-r||x>=b.cx+r||z<b.cz-r||z>=b.cz+r||!site.world.at(x,z))continue
    const t={x,z,y:b.ground(x,z)+.138-.055,h,rx:spread,rz:spread,
      dx,dz,key:hash(x,z),form,kind:4,beside:true,light:11,
      reference:true,tagged:true,deck:true,grate:true}
    site.reserve(t)
    yield t
  }
}
