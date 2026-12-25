import {lloydID} from './architecture-lloyd-plan.js'
import {lloydStadium} from './architecture-lloyd-stadium.js'
import {loadingID} from './architecture-loading-plan.js'
import {loadingYard} from './architecture-loading-yard.js'
import {hockeyShedID} from './architecture-hockey-shed-plan.js'
import {hockeyShed} from './architecture-hockey-shed.js'
import {hockeyCentreID} from './architecture-hockey-centre-plan.js'
import {fishMarket} from './architecture-fish.js'
import {portWorkshop} from './architecture-port-workshop.js'
import {serviceVault} from './architecture-maintenance.js'
import {portOffice} from './architecture-port-office.js'
import {straddleBay} from './architecture-straddle.js'
import {forkWarehouse} from './architecture-forklifts.js'
import {hamer} from './architecture-hamer.js'
import {karanga} from './architecture-karanga.js'
import {tankPark,teNukuao} from './architecture-tank-park.js'
import {siloStructure} from './architecture-silos.js'
import {terminalStructure} from './architecture-loader.js'
import {terminalAnnex} from './architecture-annex.js'
import {eastport} from './architecture-eastport.js'
import {tankStructure} from './architecture-tanks.js'
import {gantry} from './architecture-gantry.js'
import {asb,siloSix,siloSeven,viaductEvents,northShops} from './architecture-wynyard.js'
import {princesWharf} from './architecture-princes.js'
import {theCloud,shedTen} from './architecture-cloud.js'
import {ferryAccess,ferryPier} from './architecture-berths.js'
import {portService} from './architecture-port-service.js'
import {orams,yardClearance} from './architecture-orams.js'
import {northcote} from './architecture-wharf.js'
import {shelter} from './quay-pavilions.js'
import {ferryBuilding} from './quay-ferry-building.js'
import {pierOffice} from './quay-ticket-office.js'
import {hockeyCentre} from './architecture-hockey-centre.js'

export function portStructure(b,m,y){
  const {id}=m
  if(id===loadingID&&loadingYard(b,m.r))return true
  if(id===hockeyShedID&&hockeyShed(b,m.r))return true
  if(id===lloydID&&lloydStadium(b,m.r))return true
  if(id===hockeyCentreID&&hockeyCentre(b,m.r))return true
  if((id===3920715||id===3920717)&&terminalStructure(b,m))return true
  if((id===-165253605588||id===-165253725987)&&terminalAnnex(b,m))return true
  if(id===3920719&&eastport(b,m.r))return true
  if(id===3920705&&portWorkshop(b,m.r))return true
  if(id===-1050249811&&serviceVault(b,m.r))return true
  if(id===3920709&&portOffice(b,m.r))return true
  if(id===3920703&&straddleBay(b,m.r))return true
  if(id===3920707&&forkWarehouse(b,m.r))return true
  if(siloStructure(b,m)||tankStructure(b,m))return true
  // Earlier skyline archives included the Fergusson crane feet as tall
  // apartment towers. The pier machinery owns those four footprints.
  if(id>=3923914&&id<=3923921||yardClearance(id))return true
  if(m.x>2800&&m.x<3450&&m.z< -905&&m.z> -1690&&portService(b,m))return true
  if(m.x>425&&m.x<706&&m.z< -1870&&m.z> -2121&&hamer(b,id))return true
  if(id===3918952)return true // chimney shares the Victoria Park Market shell
  if(id===4034169)ferryBuilding(b)
  else if(id===4033606||id===4033608)shelter(b,id)
  else if(id===4034119||id===-1105429432||id===-1105429433)pierOffice(b,id)
  else if(id===3819391)northcote(b,y)
  else if(id===-1022714326)orams(b)
  else if(id===-766847904)karanga(b)
  else if(id===3955033)gantry(b)
  else if(id===3955034)teNukuao(b)
  else if(id===3954674)tankPark(b)
  else if(id===3954591||id===3954592||id===3954652||id===3955030)return true
  else if(id===3954590)siloSix(b,y)
  else if(id===3954627)siloSeven(b,y)
  else if(id===3954594)viaductEvents(b,y)
  else if(id===3954700)fishMarket(b)
  else if(id===3954672)asb(b,y)
  else if(id>=3955087&&id<=3955089)return true // beneath pavilion garden canopy
  else if(id===3955086||id===3955090||id===3955058)northShops(b,id,y)
  else if(id===4034123||id===4034125)ferryPier(b,id)
  else if(id===4034127){ferryPier(b,id);theCloud(b,y)}
  else if(id===4034133)shedTen(b,y)
  else if(id===4033592)princesWharf(b,y)
  else if(!ferryAccess(id))return false
  return true
}
