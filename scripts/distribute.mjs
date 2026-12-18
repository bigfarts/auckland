// Keep the browser build self-contained. APFS can share unchanged
// survey data blocks between builds without a second physical copy.
import {cp,stat} from 'node:fs/promises'
import {constants} from 'node:fs'
if(!(await stat('Auckland-data/guide.js')).size)throw Error('Missing Auckland survey')
await cp('Auckland-data','dist/Auckland-data',{recursive:true,mode:constants.COPYFILE_FICLONE})
console.log('Auckland survey ready in dist/')
