// Auckland International Airport, Māngere. Ground axes align to the
// Transport Hub north face and terminal stands in the LINZ orthophoto.
// Coordinates are metres along (u), toward the apron (v), and NZVD height.
export const origin=[2728.9,16393.6,-.3111]
const [east,south,theta]=origin
const c=Math.cos(theta),s=Math.sin(theta)
export const airportPoint=(u,v)=>[east+c*u-s*v,south+s*u+c*v]
export const localAirport=(x,z)=>[(x-east)*c+(z-south)*s,(z-south)*c-(x-east)*s]
export const withinAirport=(x,z,r=0)=>x+r>803&&x-r<5280&&z+r>15780&&z-r<17980

// The map outline joins several elevated walkways to otherwise separate
// buildings. Recreate them above their actual pavements and drop-off roads.
export const internationalID=4139491,domesticID=4098392,hubID=-24709215
export const novotelID=4098435,pullmanID=-822146630,newPierID=-1165076365
export const canopyIDs=new Set([-1015393300,-1194915840,-623073015,-891838540,-891838537,
  -1454073903,-1454073906,-1463909345,4098429,-1343100897])
export const terminalIDs=new Set([internationalID,domesticID,hubID,newPierID,4145818,...canopyIDs])

export const hubColumns=[]
for(let i=0;i<15;i++){
  const u=3.78+i*15.415
  for(const v of [4.71,22.82,37.14,52.826,67.64])
    hubColumns.push([u,v])
}
export const cores=[
  [13.88,75.52,5.311,15.212],[31.576,75.716,8.819,12.112],
  [92.173,75.71,6.17,11.783],[133.07,76.021,6.838,12.78],
  [211.57,5.261,11,9.711]
]

// Public face. Each segment is a bay with its own label, doorway and
// canopy. The landside normal always points away from the apron.
const internationalCurve=[
  [-164,32],[-151,46],[-136,60],[-121,72.2],[-104,84.1],[-86.5,95.4],
  [-68,105.4],[-49,114.4],[-29,122.1],[-8,128.6],[13,133.3],[35,136.3],
  [56,138],[76,138],[97,138]
]
// Top of slab, clear of both the one-metre ground samples and the
// raised paving at the eastern end of the international forecourt.
export const internationalFloor=6.057,domesticFloor=6.057
export function sections(path,doors,level,depth,name){
  const result=[]
  for(let i=0;i+1<path.length;i++){
    const [u,v]=path[i],[x,z]=path[i+1]
    const length=Math.hypot(x-u,z-v)
    const dx=(x-u)/length,dz=(z-v)/length
    // d grows indoors.
    const at=(t,d=0)=>[u+dx*t-dz*d,v+dz*t+dx*d]
    const pt=(t,y,d=0)=>[u+dx*t-dz*d,y,v+dz*t+dx*d]
    const near=(x,z)=>[(x-u)*dx+(z-v)*dz,(z-v)*dx-(x-u)*dz]
    const door=doors[i]||0
    result.push({i,u,v,x,z,dx,dz,length,level,depth,name,door,at,pt,near})
  }
  return result
}
export const intBays=sections(internationalCurve,{1:4,3:5,5:6,7:7,8:8,10:9,12:11},internationalFloor,26.8,'International')
const domesticLine=[324,344,364,384,404,424,444,463,483,503,523,543,563,583,603,623,643,665]
export const domBays=sections(domesticLine.map(u=>[u,456]),{1:1,4:2,8:3,11:4,15:5},domesticFloor,17.7,'Domestic')
export const roofs=[
  // Primary public pedestrian spine through the hotels, plaza and hub.
  [-21.7,-70.7,-21.7,62.3,8.74,11.31],
  [-21.7,62.3,16,62.3,8.35,11.31],
  [-21.7,62.3,-32,63.3,7.74,11.31],
  [-32,63.3,-62.6,50.5,6.36,11.31],
  [-62.6,50.5,-75.4,40.8,6.19,11.31],
  [-32,63.3,-45.1,107.3,7.46,11.31],
  [-62.6,50.5,-89.7,88.7,6.52,11.31],
  [-21.7,62.3,-1,99.5,6.77,11.31],
  [-1,99.5,-18.7,124.4,6.77,11.31],
  [-18,-68.116,152.74,-68.116,5.414,10.612],
  [-180.84,15.13,-173.53,2.122,2.821,9.481],
  [-173.53,2.122,-219.3,-31,2.814,9.481],
  [-199.68,-18.94,-186.36,-39.1,2.67,9.481],
  [-186.36,-39.1,-179.2,-66.749,2.67,9.481],
  [-179.2,-66.749,-206.431,-89.351,2.781,9.481],
  [-248,-90,-191.34,-52.115,4.74,11.715],
  [-257.68,-77.5,-206.69,-43.673,4.73,11.715],
  [149,63.5,149,83,3.9,10.11],[149,83,223.4,85.76,4.7,10.11],
  [514.6,415.8,614,415.8,2.78,9.18],[514.6,432,614,432,2.78,9.18]
]
export const greenPath=[
  [-21.7,62.3],[15,63.2],[149,63.6],[149,83],[224,86],[235.1,91.7],[238,94],
  [262,116.2],[264,124],[265,144],[268,147],[270,191],[274,198],
  [277,205],[278,215],[277,229],[274,236],[274,244],[275,251],[275,253],
  [302,253.5],[362,253],[369,260],[369,318],[375,325],[391,342],
  [394,347],[397,356],[397,391.9],[346,393],[346,450.7]
]
