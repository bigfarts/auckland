import {dugout} from './architecture-dugout.js'
import {ostendClub} from './architecture-ostend.js'
import {parkStage} from './architecture-bandstands.js'
import {northcoteID} from './monument-sites.js'
import {savageMemorial} from './savage-memorial.js'
import {newLynn} from './streetscape-lynn-station.js'
import {winterGarden} from './vegetation-glasshouse.js'
import {rotundaID} from './vegetation-rotunda-plan.js'
import {bandstand} from './vegetation-rotunda.js'
import {stationRoof} from './station-plans.js'
import {portStructure} from './architecture-port.js'
import {airportBuilding} from './airport-build.js'
import {kohimaramaClub} from './coastal-kohi-club.js'
import {boatshed} from './coastal-boatsheds.js'
import {ferryBuilding} from './ferry-architecture.js'
import {universityBuilding} from './university.js'
import {publicBuilding} from './architecture-public.js'
import {fickling} from './architecture-link-fickling.js'
import {glenfield} from './architecture-glenfield.js'
import {westernShops} from './architecture-kroad-west.js'
import {easternShops} from './architecture-kroad-east.js'
import {saintMary} from './architecture-mary.js'
import {holyTrinity,selwynChapel,chapterHall} from './architecture-trinity.js'
import {churchSite} from './architecture-cathedral-shell.js'
import {saintPatrick} from './architecture-patrick.js'
import {edenPark} from './architecture-eden.js'
import {dominion} from './architecture-dominion.js'
import {museum} from './architecture-museum.js'
import {landmark} from './architecture-landmarks.js'
import {monumentTerrace} from './maungakiekie-terrace.js'
import {signature} from './architecture-signature.js'
import {monumentStone} from './maungakiekie-stone.js'

function obelisk(b,m,base){
  monumentTerrace(b)
  signature(b,landmark(m.x,m.z,m.id),base)
  monumentStone(b)
}
export function civic(b,m,outline,lines,base){
  if(m.id===northcoteID)return true // owned by streetMonuments
  if(savageMemorial(b,m.id)||fickling(b,m.id))return true
  if(stationRoof(m.id))return true
  if(winterGarden(b,m))return true
  if(ostendClub(b,m.r)||m.r[6]===11&&dugout(b,m.r))return true
  if(parkStage(b,m.r))return true
  if(m.id===rotundaID){bandstand(b);return true}
  if(newLynn(b,m))return true
  if(portStructure(b,m,base))return true
  if(airportBuilding(b,m))return true
  if(ferryBuilding(b,m))return true
  if(m.id===3948189){kohimaramaClub(b);return true}
  if(boatshed(b,m,lines))return true
  if(universityBuilding(b,m))return true
  if(glenfield(b,m))return true
  if(m.id===3973441||m.id===3928810||m.id===3928808){
    const mark=landmark(m.x,m.z,m.id)
    const [x,z,angle]=churchSite[mark.special]
    signature(b,mark,base,[],true)
    b.at(x,base,z,-angle,()=>{
      if(mark.special==='patrick')saintPatrick(b)
      if(mark.special==='trinity')holyTrinity(b)
      if(mark.special==='mary')saintMary(b)
    })
  }
  else if(m.id===3928809)selwynChapel(b,base)
  else if(m.id===-166256927287)chapterHall(b,base)
  else if(m.id===3969914)obelisk(b,m,base)
  else if(m.id===4015017||m.id===4014979||m.id===4014975) museum(b,m,outline,lines,base)
  else if(m.id===3951360||m.id===3951925||m.id===3951926) edenPark(b,m)
  else if(m.x>341&&m.x<528&&m.z>136&&m.z<298)return westernShops(b,m,lines,base)
  else if(m.x>560&&m.x<675&&m.z>78&&m.z<244)return easternShops(b,m,lines,base)
  else if(m.id!==3967772&&m.x> -310&&m.x< -70&&m.z>2700&&m.z<3250)return dominion(b,m,outline,lines,base)
  else return publicBuilding(b,m,outline,lines,base)
  return true
}
