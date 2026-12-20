import {readFileSync as read,writeFileSync} from 'node:fs'
writeFileSync('index.html',read('template','utf8').replace('/*ENGINE*/',read('engine.mjs','utf8').replaceAll('export ','')))
writeFileSync('docs/index.html',read('index.html'))
// Offline package follows the first-party game import format used by Subsocial.
const html=read('index.html','utf8').replace('<meta charset="utf-8">', `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'">`)
writeFileSync('4ball.json',JSON.stringify({html})+'\n')
