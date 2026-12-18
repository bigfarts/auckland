// AT supplies a row per blade rather than one per pole. Resolve duplicate
// and anonymous surveys against local street geometry before making a mast.
import {closest,bladeCode,stopCode} from './streetscape-survey.js'
import {clamp,nearSegment} from './world.js'
import {oldBlade} from './streetscape-eden.js'

const abbreviation={Arcade:'Arc',Avenue:'Ave',Boulevard:'Blvd',Brae:'Br',Chase:'Ch',Circuit:'Cct',
  Close:'Cl',Corner:'Cnr',Court:'Ct',Crescent:'Cr',Drive:'Dr',Esplanade:'Esp',Expressway:'Exp',
  Freeway:'Fwy',Gardens:'Gdn',Grove:'Gr',Heights:'Hts',Highway:'Hwy',Junction:'Jnc',
  Lane:'Ln',Motorway:'Mwy',Parade:'Pde',Place:'Pl',Plaza:'Plz',Promenade:'Prm',Road:'Rd',
  Square:'Sq',Street:'St',Terrace:'Tce',Walk:'Wk',Mount:'Mt',Saint:'St'}
const short=s=>s.replace(/\b[A-Z][a-z]+\b/g,w=>abbreviation[w]||w)
export const title=s=>s.toLowerCase().replace(/(^|[\s-])\p{L}/gu,l=>l.toUpperCase())
const canonical=s=>short(s).normalize('NFD').toLowerCase().replace(/\b(?:great|grt)\b/g,'gt')
  .replace(/\bnorth\b/g,'nth').replace(/\bsouth\b/g,'sth').replace(/\bcres\b/g,'cr')
  .replace(/\bpoint\b/g,'pt').replace(/\bdve\b/g,'dr')
  .replace(/\bter\b/g,'tce').replace(/\bcrt\b/g,'ct').replace(/\bbvd\b/g,'blvd').replace(/[^a-z0-9]/g,'')
const suffix=/^(.+\b(?:rd|road|street|st|pde|parade|circle|terrace|tce|ter|walk|grove|lane|ln|avenue|ave|place|pl|drive|dr|crescent|cres|cr|boulevard|blvd|court|crt|ct|way|close|cl|rise|hwy|highway|esplanade|mews|gr|square|sq)\b)(?:\s+(east|west|north|south|nth|sth|extension|extn|[ewns])\b)?(?:\s+.*)?$/i

function streetNote(raw){
  // Malformed notes include "RdNo Exit", stacked supplementary plates,
  // house numbers and both suffix and prefix forms of "private road".
  if(/non exis|do not use|\btbc\b|n\/a|disused/i.test(raw))return
  let note=raw.replace(/no\s*exit|private(?:\s*(?:road|rd|way|access))?|\bpvt\b|\brural\b(?! view)|slide on|supp\s*-?/ig,' ')
    .replace(/\s*\+?\s*\bpoppy(?:\s+sign)?\b|\b(?:street name|mame)\b/ig,' ')
    .replace(/^\s*(?:snb\b|(?:street|pl(?:ace)?)\s+name)\s*[-:]?\s*(?:no\.\s*)?/i,'')
    .replace(/\bstname\b/ig,'St').replace(/\bceescent\b/ig,'Crescent')
    .replace(/\b(?:was|or road name|part state highway|nos\.?)\b.*/i,'')
    .replace(/^\s*[@([]*\s*(?:\d+[a-z]?(?:[-/]\d+[a-z]?)?\s+)?/i,'')
    .replace(/\s+\d[\d \-/]*\s*$/,'').replace(/[()[\]@]/g,' ').replace(/\s+/g,' ').trim()
  // Inventory notes can append administrative areas or asset codes
  // after the street suffix, e.g. "Queen St CBDHO" or "Gordon Rd MA".
  const ending=note.match(suffix)
  if(ending)note=ending[1]+(ending[2]?' '+ending[2]:'')
  note=note.replace(/[ .+\-/]+$/,'')
  if(!note||note.length>32||!/^(\p{L}[\p{L} .’'/-]+)$/u.test(note)||
    /^(?:blade|for|nth|sth|access|to|road|rd|walkway|waklway)$|street name|signage|unknown|default|symbol|arrow|please|supplement|\b(?:right|left|entry|exit|parking|blank|give way|access to)\b/i.test(note))return
  return title(note)
}

// Permit one missing, additional or substituted letter when the street
// is named on a nearby arm. Keep short or ambiguous names as surveyed.
function closeSpelling(a,b){
  if(a.length<8||Math.abs(a.length-b.length)>1)return false
  let i=0
  while(i<a.length&&a[i]===b[i])i++
  return a.slice(i+(a.length>=b.length?1:0))===b.slice(i+(b.length>=a.length?1:0))
}
function importance(p){
  let score=0
  for(const a of p.boards){
    if(stopCode(a.code))score+=50
    if(bladeCode(a.code))score+=streetNote(a.note)?16:6
    if(a.code==='PW 65')score+=18
    if(a.code.startsWith('RG 1-'))score+=19
  }
  return score+p.boards.length
}

// Merging uses the higher priority observation as a stable key, even if
// its final position moves to the other side of a 60 m block boundary.
export function surveyGroups(posts){
  const rows=posts.map(p=>({...p,source:p,score:importance(p)}))
  rows.sort((a,b)=>b.score-a.score||a.x-b.x||a.z-b.z)
  const groups=[]
  for(const p of rows){
    const name=p.boards.some(a=>bladeCode(a.code))
    const stop=p.boards.some(a=>stopCode(a.code))
    const near=closest(groups,p.x,p.z,name?3.831:.914,a=>{
      if(stop&&a.stop)return p.boards.some(v=>stopCode(v.code)&&a.boards.some(q=>q.code===v.code))
      if(a.name&&name)return true
      return (p.x-a.x)**2+(p.z-a.z)**2<.883**2
    })
    if(!near){
      groups.push({...p,name,stop,boards:[...p.boards],sources:[p.source]})
      continue
    }
    near.sources.push(p.source)
    near.name||=name
    near.stop||=stop
    for(const row of p.boards)if(!near.boards.some(q=>q.code===row.code&&q.note===row.note))near.boards.push(row)
  }
  return groups
}

function roadsAt(b,p,j){
  const names=[]
  function add(r,d,branch){
    if(!r.name||r.k<3||r.k>9||r.flags&6)return
    const name=short(r.name)
    const found=names.find(n=>n.name===name)
    if(found){
      if(branch)found.arms++
      if(found.d<=d)return
      found.d=d
      found.tx=r.tx
      found.tz=r.tz
      return
    }
    names.push({name,key:canonical(name),tx:r.tx,tz:r.tz,k:r.k,arms:branch?1:0,d})
  }
  if(j)for(const e of j.arms.values())add(e,Math.hypot(p.x-j.x,p.z-j.z),true)
  for(const r of b.region.segments(p.x,p.z,16)){
    if(r.name&&r.k>2&&r.k<=9&&!(r.flags&6)){
      const d=nearSegment(p.x,p.z,r.ax,r.az,r.bx,r.bz)
      if(d<22**2)add(r,Math.sqrt(d),false)
    }
  }
  names.sort((a,c)=>(a.arms||3)-(c.arms||3)||a.d-c.d||c.k-a.k)
  return names
}

// Some AT records combine two blades in a single note, including
// "Snowden Rd-Maurice Kelly Rd" and "Kaititiko Rd Park Estate Rd".
// Require both halves to agree with local names to avoid breaking a
// single hyphenated name such as "Kohekohe - Karioitahi Rd".
function streetNames(note,names){
  const parts=note.split(/\s*[-/]\s*|(?<=\b(?:rd|pl|dr|dve|ave|st|ln|way|road|lane|street))\s+/i)
  if(parts.length>1)for(let i=1;i<parts.length;i++){
    const left=streetNote(parts.slice(0,i).join(' ')),right=streetNote(parts.slice(i).join(' '))
    if(!left||!right)continue
    const keys=[canonical(left),canonical(right)]
    if(keys.every(key=>names.some(n=>n.key===key||closeSpelling(key,n.key))))return [left,right]
  }
  const single=streetNote(note)
  return single?[single]:[]
}

// ATCOP `10. Major above minor, blades parallel to their own street,
// 250 mm on principal roads and 225 mm on local streets. A No Exit slide
// belongs to the named arm rather than every other blade on its pole.
export function bladeChoices(b,p,nodes){
  const j=closest(nodes,p.x,p.z,24,n=>n.branch)
  const names=roadsAt(b,p,j)
  const choices=[]
  const rows=[]
  let noExit=false
  for(const a of p.boards){
    if(!bladeCode(a.code))continue
    const dead=a.code==='G-SNBNE'||a.code==='G-SNBSL'||/no\s*exit/i.test(a.note)
    noExit||=dead
    for(const label of streetNames(a.note,names)){
      let key=canonical(label)
      let match=names.find(r=>r.key===key)
      if(!match){
        const variants=names.filter(r=>closeSpelling(key,r.key))
        if(variants.length===1){match=variants[0];key=match.key}
      }
      const repeated=rows.find(r=>r.key===key)
      const poppy=a.code==='G-SNBP'||/\bpoppy\b/i.test(a.note)
      if(repeated){repeated.dead||=dead;repeated.poppy||=poppy}
      else rows.push({key,match,msg:match?.name||short(label),dead,poppy})
    }
  }
  rows.sort((a,c)=>(a.match?.k??11)-(c.match?.k??11))
  for(const row of rows){
    // An explicit name may denote the other half of a divided crossing,
    // an unmapped private lane, or a road just outside this survey cell.
    const direction=/^to /i.test(row.msg)&&choices.at(-1)?.r
    const r=row.match||direction||names.find(n=>!choices.some(a=>a.r===n))||names[0]
    if(!r||choices.some(a=>a.msg===row.msg))continue
    choices.push({...row,r})
    if(choices.length===3)break
  }
  if(!choices.length&&names[0])choices.push({r:names[0],key:names[0].key,msg:names[0].name,dead:noExit})
  if(choices.length&&p.boards.some(a=>a.code==='G-SNBP')&&!choices.some(a=>a.poppy))choices[0].poppy=true
  choices.sort((a,c)=>a.r.k-c.r.k||c.r.arms-a.r.arms||Number(a.dead)-Number(c.dead))
  if(noExit&&choices.length&&!choices.some(q=>q.dead))choices.at(-1).dead=true
  const legacy=oldBlade(p.x,p.z)
  for(const q of choices){
    const {r,msg}=q
    const units=msg.split('').reduce((n,c)=>n+(' ijltI.'.includes(c)?.47:'MWmw'.includes(c)?1.26:1),0)
    const h=q.h=r.k<=4||j?.priority<=4?.25:.225
    q.length=clamp(.185+units*h*(legacy?.46:.383)+(q.poppy?h*.86:0),.69,legacy?1.83:1.56)
    q.legacy=legacy
    const sign=j&&(p.x-j.x)*r.tx+(p.z-j.z)*r.tz<0?-1:1
    q.tx=r.tx*sign
    q.tz=r.tz*sign
  }
  return choices
}
