// Aligned residential rows with exposed returns between adjacent homes.
// Keep every existing wall, roof survey, registered entry and setback
// available as an exclusion or a control during the offline fit.
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackSheet,bridgeClearances} from '../../src/auckland/archive.js'
import {recoverRoof} from '../../src/auckland/architecture-recovery.js'
import {tierRecord} from '../../src/auckland/architecture-tier-plan.js'
import {corners,edges} from '../../src/auckland/roofs.js'
import {dwelling} from '../../src/auckland/architecture-front.js'
import {terrace} from '../../src/auckland/architecture-terraces.js'
import {surveyFacets} from '../../src/auckland/architecture-roof-survey-data.js'
import {outlinePages} from '../../src/auckland/architecture-reconcile-data.js'
import {pitchStamp,hipEnds} from '../../src/auckland/architecture-hips.js'
import {setbackRecord} from '../../src/auckland/architecture-setback-plan.js'
import {surveyedEaves} from '../../src/auckland/architecture-eaves.js'
import {solarPage} from '../../src/auckland/architecture-solar.js'
import {crownProfiles} from '../../src/auckland/architecture-roof-crowns.js'
import {measuredSides} from '../../src/auckland/architecture-street-cladding.js'
import {appearanceFor} from '../../src/auckland/architecture-appearance.js'
import approaches from '../../src/auckland/architecture-entry-bays.js'
import {serviceRole} from '../../src/auckland/architecture-service-plan.js'
import {garageRow} from '../../src/auckland/architecture-garage-rows.js'
import {publicShell} from '../../src/auckland/architecture-public-data.js'
import {stationRoof} from '../../src/auckland/station-plans.js'
import {ridgeProfiles} from '../../src/auckland/architecture-fold-plan.js'
import {landmark} from '../../src/auckland/architecture-landmarks.js'
import {pathBounds} from '../../src/auckland/world.js'
import {primaryRoofs,monoRoofs} from '../../src/auckland/architecture-primary.js'
import {attachedCandidate} from '../../src/auckland/architecture-attached.js'
import {dripMask} from '../../src/auckland/architecture-dripline.js'
import {nativeRoofs} from '../../src/auckland/architecture-native.js'
import {hasEntry} from '../../src/auckland/architecture-entrances.js'
import {offsetPage} from '../../src/auckland/architecture-infill.js'
import {bandSurvey} from '../../src/auckland/architecture-band-plan.js'
import driveways from '../../src/auckland/architecture-driveway-data.js'
import widths from '../../src/auckland/architecture-width-data.js'
import gardens from '../../src/auckland/architecture-garden-data.js'
import omitted from '../../src/auckland/architecture-unserved-data.js'
import garages from '../../src/auckland/architecture-garage-data.js'
import projected from '../../src/auckland/architecture-projected-data.js'
import {dormerPages} from '../../src/auckland/architecture-dormer-data.js'
import {stackRecords} from '../../src/auckland/architecture-stack-survey.js'
import {crossPitches} from '../../src/auckland/architecture-terrace-pitches.js'
import {measuredRow} from '../../src/auckland/architecture-row-pitch.js'
import {stackSites} from '../../src/auckland/architecture-stack-covers.js'
import {mappedWall} from '../../src/auckland/architecture-house-wall.js'
import {partyPages} from '../../src/auckland/architecture-party-data.js'
import {linkedPages} from '../../src/auckland/architecture-link-roof-data.js'
import {straightPages} from '../../src/auckland/architecture-straight-roof-data.js'

const linked=process.argv.includes('--linked'),straight=process.argv.includes('--straight')
for(const key of Object.keys(straightPages))delete straightPages[key]
if(!straight)for(const key of Object.keys(linkedPages))delete linkedPages[key]
if(!straight&&!linked)for(const key of Object.keys(partyPages))delete partyPages[key]

const reserved=new Set(stackSites.map(q=>q[0]))
for(const page of Object.values(dormerPages))for(const [id] of page)reserved.add(id)
for(const table of [widths,driveways,gardens,omitted,garages,projected,approaches])
  for(const id of table.keys())reserved.add(id)
const data=new URL('../../Auckland-data/',import.meta.url)
function read(layer,key){
  const path=new URL(layer+'/'+key+'.js',data)
  if(existsSync(path))return gunzipSync(Buffer.from(readFileSync(path,'utf8').split('"')[3],'base64'))
}

const keys=process.argv.slice(2).filter(k=>k!=='--linked'&&k!=='--straight')
if(!keys.length)for(const f of readdirSync(new URL('sheets/',data)))
  if(f.endsWith('.js'))keys.push(f.slice(0,-3))

// There are two long end walls. Each of the opposite runs has one
// front edge per home with a much shorter return between each pair.
function ends(lines){
  const n=lines.length
  if(n<12||n>40||n%4)return
  const length=lines.map(e=>e.w)
  const options=[]
  for(let i=0;i<n/2;i++){
    const end=(i+n/2)%n
    if(length[i]<6.5||length[end]<6.5||Math.abs(length[i]-length[end])>1.41)continue
    if(lines[i].nx*lines[end].nx+lines[i].nz*lines[end].nz>-.995)continue
    let ok=true
    for(let j=0;j<n;j++){
      if(j===i||j===end)continue
      const face=(j+i)%2
      const alignment=Math.abs(lines[i].nx*lines[j].nx+lines[i].nz*lines[j].nz)
      if(face?(length[j]<3.14||length[j]>10||alignment>.129):
              (length[j]<.3||length[j]>3.1||alignment<.959)){ok=false;break}
    }
    if(ok)options.push(i)
  }
  if(options.length===1)return options[0]
}

// A different family has tall homes joined by lower, inset links.
// One whole elevation can run straight across the low roofs. Reserve
// this form for a separate survey with stricter height checks.
function linkEnds(lines){
  const n=lines.length,rows=[]
  if(n<8||n>40||n%4)return
  for(const back of [false,true]){
    const count=(n-4)/(back?8:4)
    if(!Number.isInteger(count)||count>5)continue
    for(let k=0;k<(back?n/2:n);k++){
      const first=lines[k],last=lines[(k+4*count+2)%n]
      const along=e=>first.nx*e.nx+first.nz*e.nz
      if(Math.min(first.w,last.w)<6.5||Math.abs(first.w-last.w)>1.25||along(last)>-.995)continue
      let valid=true
      for(let l=1;l<n;l++){
        if(l===4*count+2)continue
        const e=lines[(k+l)%n],dot=along(e)
        if(!back&&l===n-1){
          if(e.w<12||Math.abs(dot)>.122)valid=false
        }else if(l%2?e.w<3.35||e.w>15||Math.abs(dot)>.128:
            e.w<.48||e.w>3.9||Math.abs(dot)<.958){valid=false;break}
      }
      if(valid)rows.push([k,count,back])
    }
  }
  if(rows.length===1)return rows[0]
}

function uninterrupted(lines){
  if(lines.length!==4)return
  const i=lines[0].w<lines[1].w?0:1
  const [a,b,c,d]=[0,1,2,3].map(k=>lines[(i+k)%4])
  if(Math.min(a.w,c.w)<6.45||Math.max(a.w,c.w)>14.5||b.w<15||b.w>56||b.w<1.65*a.w||
     Math.abs(a.w-c.w)>.21||Math.abs(b.w-d.w)>.23||Math.abs(a.nx*b.nx+a.nz*b.nz)>.032)return
  return i
}

for(const key of keys.sort()){
  const s=unpackSheet(read('sheets',key),false,read('roofs',key))
  const adjusted=offsetPage(s.i,s.j)?.byId
  const solar=solarPage(s.x,s.z),stacks=stackRecords(s)
  const corrected=new Set(outlinePages[key]?.map(r=>r[0]))
  const hips=hipEnds(s.i,s.j),primary=primaryRoofs(s.i,s.j),mono=monoRoofs(s.i,s.j)
  for(const r of s.b){
    const [id,path,base,wall,peak,,kind,n,form]=r
    if(id<=0||path.length>82||!dwelling(r)||r[9]||wall>74||peak<48||peak>105||
       form>2||r[10]?.length||r[11]?.length||r[14]?.length)continue
    if(straight?path.length>10||n!==2||wall<39||peak<53||form!==2||peak-wall>76||r[13]?.length:
       linked?path.length<16||wall<23||peak-wall>76||n<1||n>2||r[13]?.length:
       path.length<24||wall<37||n!==2||r[13]?.length&&r[13].length!==6)continue
    const outline=corners(path,s),lines=edges(outline),end=straight?uninterrupted(lines):linked?linkEnds(lines):ends(lines)
    if(end==null||lines.length!==outline.length)continue
    const m={s,r,id,...pathBounds(path,.1,s.x,s.z)}
    if(reserved.has(id)||adjusted?.has(id)||corrected.has(id)||stacks?.has(id)||solar?.has(id)||
       hips?.has(id)||primary?.has(id)||mono?.has(id)||crossPitches[id]||surveyFacets[id]||
       bridgeClearances.has(id)||nativeRoofs[id]||publicShell(r)||serviceRole(id)||garageRow(r)||
       ridgeProfiles.has(id)||stationRoof(id)||attachedCandidate(r)||recoverRoof(r)!==r||
       measuredSides(m)||hasEntry(m)||dripMask(m)||mappedWall(m)||landmark(m.x,m.z,id)||
       crownProfiles(r)||appearanceFor(id)||terrace(m)||measuredRow(m)||bandSurvey(r)||
       tierRecord(m,outline)||setbackRecord(m,outline)||surveyedEaves(s,r)!==r)continue
    const ring=outline.flatMap(([x,z])=>[Math.round((x-s.x)*10),Math.round((z-s.z)*10)])
    console.log(JSON.stringify([key,id,pitchStamp(r),ring,[base,wall,peak,kind,n,form,!!r[12]?.length],end]))
  }
}
