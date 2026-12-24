import {defineConfig} from 'vite'
import {devModules} from './scripts/dev-modules.mjs'
import {surveyFiles} from './scripts/dev-survey.mjs'
import {fileURLToPath} from 'node:url'

const regionData={
  name:'auckland-survey',
  // Vite serves public at its web root. Plain static servers use the
  // directory exactly as checked in, including its relative asset URLs.
  transformIndexHtml:{order:'pre',handler:html=>html.replaceAll('./public/','./')
    .replace('src="./src/launch.js"','src="./src/main.js"')},
  configureServer(server){
    server.middlewares.use(surveyFiles(server.config.root))
  }
}

// The viewer refreshes its module graph on reload. Vite 8 still embeds
// its development client with HMR off, which tries to open a socket.
const staticViewer={
  name:'auckland-static-viewer',apply:'serve',
  transformIndexHtml:{order:'post',handler:html=>html.replace(
    /<script type="module" src="\/@vite\/client"><\/script>/g,'')}
}

export default defineConfig({
  plugins:[devModules(),regionData,staticViewer],
  base:'./',
  // Vite prepends URL revocation to classic blob workers. That statement
  // ends the script's directive prologue. Scope strict mode inside a
  // function so a loop-local function cannot overwrite a minified helper.
  worker:{format:'iife',rolldownOptions:{output:{
    banner:'(function(){"use strict";',footer:'})();'
  }}},
  server:{hmr:false,ws:false,host:'127.0.0.1',strictPort:true,watch:{ignored:['**/Auckland-data/**','**/screens/**','**/stills/**']}},
  resolve:{alias:[{find:/^\.\/workers\.js$/,replacement:fileURLToPath(new URL('./scripts/inline-workers.js',import.meta.url))}]},
  optimizeDeps:{noDiscovery:true,include:['three','three/addons/postprocessing/Pass.js','three/addons/libs/fflate.module.js']},
  // The standalone reader consumes one script. The five local survey
  // datasets embedded in it account for about 1.4 MB before compression.
  build:{modulePreload:false,chunkSizeWarningLimit:2250}
})
