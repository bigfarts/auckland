// Surveyed footprints use IDs. The lighter horizon archive carries only the
// centre of the oriented footprint, rounded to half metres, so index both.
// Palettes, bay spacing and floor intervals are visual estimates; actual
// extents and steps are always taken from the elevation survey.
//
// Architectural reference, no photography or third-party meshes embedded:
// https://www.pacifica.nz/design
// https://www.mottmac.com/en-us/projects/seascape-auckland-new-zealand/
// https://www.woodsbagot.com/projects/commercial-bay-tower/
// https://www.thermosash.co.nz/project-gallery/office/191-queen-street/
// https://ahi.auckland.ac.nz/2025/04/23/205-225-queen-street/
// https://peddlethorp.co.nz/projects/vero-centre/
// https://peddlethorp.co.nz/projects/metropolis/
// https://assets.precinct.co.nz/files/documents/asset-bible-2020-final.pdf
// https://studiosc.com.au/projects/hotel-indigo-51-albert-street
// https://nzgbc.org.nz/case-studies/135-albert-street
// https://www.rlb.com/wp-content/uploads/sites/1/2025/09/Perspective-Oceania-2025-V1.pdf#page=10
// https://promising-sparkle-d7f0c0cfc9.media.strapiapp.com/app_n_built_heritage_assessment_issue_v3_05_jul_23_pdf_e2bdddaa43.pdf#page=23
// https://britomart.org/building/britomart-building/
// https://www.heritage.org.nz/list-details/102/Ferry%20Building
// https://www.heritage.org.nz/list-details/549/Listing
// https://www.heritage.org.nz/list-details/4601/Listing
// https://www.heritage.org.nz/list-details/122/Listing
// https://www.aucklandmuseum.com/about-us/history-of-auckland-museum
// https://peddlethorp.co.nz/projects/auckland-war-memorial-museum/
// https://jasmax.com/projects/eden-park
// https://culham.co.nz/project/eden-park/
const schedule=[
  [3920630,2081,-831.5,'The Statesman',5,0x93897b,0x646563,0x3c4646,3.11,'statesman'],
  [3920636,2060,-850,'Quest on Eden',5,0x706f6a,0x636867,0x343b42,3.413,'questEden'],
  [3920640,2024.5,-898,'32 Eden',6,0xd5d8d3,0xaac1bf,0x4a605e,3.197],
  [3920642,2041,-883,'Eden Crescent',6,0xd0d3d1,0x767e81,0x50575d,3.213],
  [3972721,1899,-869,'The Connaught',5,0x968576,0x7c6c61,0x475458,3.34],
  [3972994,1784,-964,'The International',6,0xd7dcd9,0xa5aead,0x536664,3.837],
  [3920963,2168,-864.5,'Jade House',6,0x3c4145,0x313438,0x26333c,3.107,'jade'],
  [3920983,2095.5,-939,'80 Anzac',6,0xe1e2db,0xb9c0be,0x425057,3.189,'eighty'],
  [-147112324,2068.5,-972.5,'Connect Apartments',5,0xbfc3c2,0x878d8d,0x49585d,3.15,'connect'],
  [3920971,2105.5,-977.5,'Beach Road',5,0xd2d6cd,0x889b94,0x45625a,3.18,'parkside'],
  [-494051518,2046.5,-1074.5,'The Antipodean',5,0xcabfaa,0x9e9381,0x36494b,3.203,'antipodean'],
  [3920598,2266,-796.5,'The Landings',6,0xc3c0b6,0x989c9e,0x45494d,2.86,'landings'],
  [3920606,2314.5,-836,'The Landings courtyard',6,0xcac9c4,0x8e918c,0x4f5960,2.93,'courtyard'],
  [3919684,2129.5,-738,'Copthorne Hotel Auckland City',2,0xbdbbb2,0x3a4144,0x333c40,3.042,'copthorne'],
  [3919653,2162,-779.5,'UniLodge Anzac',6,0xb4b4ad,0x818887,0x363f40,3.001,'unilodge'],
  [3919876,2183,-803,'Te Tirohanga o te Tōangaroa',1,0x555858,0x868989,0x2e4148,3.084,'tiro'],
  [3920967,2136.5,-872.5,'Centur on Anzac',5,0xb2b1a8,0x303235,0x324347,3.108,'centur'],
  // id, oriented centre, identity, form, wall, trim, glass, storey, special detail
  [3819391,-202.5,-3353.5,'The Wharf, Northcote',10,0x414548,0xe1e3e1,0x67979a,3.58,'northcote'],
  [3954590,411,-1850,'Silo 6',10,0x999b96,0x6e7475,0x51585b,6.3,'siloSix'],
  [3954627,436,-1894,'Golden Bay Cement Silo',10,0xb3b1a9,0x787c7b,0x535757,6.5,'siloSeven'],
  [3954672,704,-1657,'ASB North Wharf',0,0x3d4648,0xe1a729,0x304043,4.04,'northWharf'],
  [3954594,880,-1768,'Viaduct Events Centre',1,0x506374,0xdde0d9,0x395765,4.68,'viaduct'],
  [3955086,642,-1766,'North Wharf west',10,0x696f6c,0x808684,0x314248,4.31,'northWest'],
  [3955090,705,-1747,'Wynyard Pavilion',4,0xb24838,0xeee9db,0x3c505d,4.02,'pavilion'],
  [3955058,753,-1726,'North Wharf east',10,0x787c78,0x818588,0x344648,4.26,'northEast'],
  [4034195,1247,-1651,'New Zealand Maritime Museum',2,0xbbc1bd,0x727a7d,0x293b43,4.37,'maritime'],
  [4033592,1399,-1747,'Princes Wharf',5,0xe3e3dc,0xe7e4dc,0x586978,3.33,'princes'],
  [4034123,1519,-1544,'Downtown ferry terminal west',7,0xbfc2ba,0x52616a,0x475861,4.69,'ferryWest'],
  [4034125,1580,-1542,'Downtown ferry terminal east',7,0xbfc2ba,0x52616a,0x475861,4.69,'ferryEast'],
  [4034127,1647,-1713,'The Cloud',10,0xe4e5df,0xe1e4e4,0x415055,5.4,'cloud'],
  [4034133,1667,-1642,'Shed 10',7,0xb7bcba,0xb36455,0x455056,5.23,'shedTen'],
  [3973470,1155,-1283,'One Hobson Street',5,0xbdbbb4,0x797979,0x536574,3.08,'chancellor'],
  [3973246,1384,-1198,'JW Marriott',0,0x393f44,0x504e4d,0x364f58,3.31,'marriott'],
  [3973439,1156,-1056,'Chorus House',2,0xb7a499,0xb69080,0x56575e,3.77,'chorus'],
  [3973258,1340,-1301,'West Plaza',3,0xbfb4a7,0x665e56,0x473e38,3.48,'plaza'],
  [3972652,1144,-783,'The Grand',1,0x716057,0x605047,0x715c51,3.61,'grand'],
  [3973434,1022,-1039,'Heritage Tower',5,0xe7dfd2,0xb09d8f,0x717773,3.18],
  [3972823,1052,-1108,'Heritage Hotel',4,0xddd9c8,0xc8bfad,0x695950,3.9],
  [4034181,1203,-1486,'The Quays',5,0xdcd9cb,0x595e5e,0x616c6d,3.49,'theQuays'],
  [4033596,1313,-1443,'Downtown parking buildings',9,0xd3d1c8,0x29333a,0x353941,2.89,'downtownPark'],
  [4034187,1353,-1566,'Harbour Board Building',2,0xe4dfd4,0x686566,0x434753,3.81,'board'],
  [-818647084,794,-1623,'Park Hyatt',1,0x504743,0x8a664c,0x463c37,4.04,'hyatt'],
  [3954668,616,-1581,'GridAKL',0,0x414343,0x46403d,0x303e42,4.36,'grid'],
  [3954593,694,-1551,'Madden Street',5,0x8b8276,0x503b32,0x3e3f43,3.33],
  [-1028595472,472,-1626,'30 Madden',5,0xd5d1c1,0xb59f89,0x53646a,3.263,'madden'],
  [-959902366,649,-1560,'10 Madden',0,0x494944,0x373738,0x454542,4.28],
  [-1382247135,621,-1482,'117 Pakenham',1,0x3e4241,0x242829,0x374346,4.29],
  [3919312,481,-1314,'58 Gaunt Street',0,0x505960,0x82868a,0x476369,4.18,'gaunt'],
  [3919313,357,-1299,'Air New Zealand House',1,0x475960,0xbfc4bd,0x405a5e,4.04,'airNZ'],
  [3919429,444,-901,'Victoria Park Market',8,0xa65e46,0x393533,0x4a4745,4.33,'victoriaPark'],
  [3919046,861,-612,'Aura and Zest',5,0xe1e0d9,0x9d938a,0x42555b,3.031],
  [3973441,1216,-1113.5,"Saint Patrick's Cathedral",10,0xeae5d9,0xc3bcae,0x374447,8.1,'patrick'],
  [3928810,2997,365,'Holy Trinity Cathedral',10,0x9b5c42,0xbdbeb0,0x354b59,7.6,'trinity'],
  [3928808,2969.5,434.5,"Saint Mary's-in-Holy Trinity",10,0xefe7d5,0xebe7d8,0x384952,6.2,'mary'],
  [3969914,2876,4874,'Maungakiekie / One Tree Hill',10,0xc9c6bd,0x70716f,0x606565,7.6,'obelisk'],
  [4015017,2477.5,498.5,'Tāmaki Paenga Hira',4,0xddd8c9,0x9c988e,0x444a47,4.9,'museum'],
  [3951360,-517.5,2099.5,'Eden Park',10,0xebebe8,0x8b9495,0x52666e,5.7,'stadium'],
  [-810720945,1749,-1187.5,'Seascape',0,0x475765,0xbfcbd1,0x314247,3.31,'diamond'],
  [-810172303,1635,-1194,'The Pacifica',0,0x3b4f56,0x8e9a9e,0x414e4f,3.09,'ribbon'],
  [-1486395920,1482.5,-1399,'Commercial Bay',0,0x445962,0xced0cd,0x496d83,4.11,'diagrid'],
  [3973360,1667.5,-1080.5,'Vero Centre',2,0xabafb1,0x919799,0x38555e,3.78,'halo'],
  [3972827,1517,-900,'Metropolis',3,0xd3cdc0,0xafaa9d,0x55636b,3.12,'ziggurat'],
  [3973406,1279.5,-1113.5,'51 Albert',0,0x686f77,0xb6a179,0x485d6a,3.38,'gilt'],
  [3972817,1308,-1222.5,'ANZ Centre',2,0xa48773,0x697077,0x404f5a,3.95,'anz'],
  [3972888,1343,-1060.5,'voco and Holiday Inn Express',0,0x405762,0x858b8b,0x457593,3.49,'voco'],
  [3973400,1320,-1076,'Albert Street return',4,0xc9c0b5,0x9b9086,0x354453,3.63,'vocoAnnex'],
  [3973126,1722,-1155.5,'Auckland Harbour Suites',6,0xe1ded6,0xcac7c3,0x415764,3.41,'oaks'],
  [3973324,1175,-930,'Victoria Residences',0,0x394451,0x969da0,0x284c67,3.137,'victoria'],
  [3973252,1419,-1281,'Quay West',6,0xdbd3c4,0xd1cbbe,0x526269,3.52,'quayWest'],
  [3972819,1300,-1152,'Park Residences',5,0xbfc0b6,0x7e8489,0x5b7d80,3.17,'parkResidences'],
  [3973081,1788,-1094,'Shortland & Fort',0,0x313e49,0x7d8d94,0x29393e,4.07,'shortland'],
  [3972662,1123.5,-732,'Auckland House',1,0x373942,0x6a6666,0x2e343f,3.73,'house'],
  [4034177,1400.5,-1452,'188 Quay Street',2,0xc9ccc5,0xbac1c3,0x384d5f,3.86,'quay'],
  [4034179,1371,-1395.5,'Aon Centre',1,0x20252a,0x393c40,0x212b32,3.91,'aon'],
  [-355454860,1494,-1452,'One Queen Street return',0,0x526b78,0xb29b77,0x49657b,3.55,'queenReturn'],
  [4034173,1504,-1442.5,'One Queen Street',0,0x526b78,0xb29b77,0x49657b,3.55,'bronze'],
  [3972678,1334,-796.5,'205 Queen',1,0x34494f,0x202b31,0x38546a,3.69,'twins'],
  [3972704,1369,-869,'191 Queen',1,0x59626b,0x444b51,0x455d76,3.82,'tinted'],
  [3972712,1423.5,-836.5,'John Courts Building',4,0xe1d9c9,0x6b5d4b,0x474a49,4.17,'court'],
  [3972644,1308,-735.5,'The Strand',4,0xe5d8bf,0x304a43,0x454b48,4.41,'strand'],
  [4034159,1584.5,-1366,'Chief Post Office',4,0xe0ddcd,0x817e74,0x465052,4.77,'post'],
  [4034169,1539.5,-1485.5,'Ferry Building',4,0xcd8d55,0xa06e4f,0x4b4e48,5.46,'ferry'],
  [3972986,1187,-388,'Auckland Town Hall',4,0xddd6bf,0x93928b,0x4e5654,4.77,'town']
]
const byId=new Map(),byCentre=new Map()
for(const [id,x,z,name,form,body,trim,tint,storey,special] of schedule){
  const item={id,x,z,name,form,body,trim,tint,storey,special}
  byId.set(id,item)
  byCentre.set(x*16384+z,item)
}
export function landmark(x,z,id){
  if(id!=null)return byId.get(id)||null
  if(x< -520||x>3000||z>4875||z< -3400)return null
  if(z>0&&x>0&&x<2477)return null
  return byCentre.get(Math.round(x*2)*8192+Math.round(z*2)*.5)||null
}
