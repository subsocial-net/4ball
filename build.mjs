import {readFileSync as read,writeFileSync} from 'node:fs'
import {compileSettings} from './settings.mjs'
const render=compileSettings(JSON.parse(read('settings.json','utf8')))
const engine=render(read('engine.template','utf8'))
const page=render(read('template','utf8')).replace('/*ENGINE*/',()=>engine.replaceAll('export ',''))
writeFileSync('engine.mjs',engine)
writeFileSync('index.html',page)
writeFileSync('docs/index.html',read('index.html'))
// Offline package follows the first-party game import format used by Subsocial.
const html=read('index.html','utf8').replace('<meta charset="utf-8">', `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'">`)
writeFileSync('4ball.json',JSON.stringify({html})+'\n')
