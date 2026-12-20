import {readFileSync as read,writeFileSync} from 'node:fs'
writeFileSync('index.html',read('template','utf8').replace('/*ENGINE*/',read('engine.mjs','utf8').replaceAll('export ','')))
writeFileSync('docs/index.html',read('index.html'))
