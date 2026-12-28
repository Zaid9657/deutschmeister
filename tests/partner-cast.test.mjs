import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { bremenPortraits, bremenSituations } from '../src/data/bremenCast.js'

test('Bremen presents adults in story scenes, portraits and sales copy',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
 for(const entry of Object.values({...bremenPortraits,...bremenSituations})){
   if(!entry.src)continue
   assert.match(entry.src,/^\/bremen\/journey\/\d\.webp$/)
   assert.ok(existsSync(new URL('../public'+entry.src,import.meta.url)))
 }
 for(const entry of Object.values(bremenSituations)){
   assert.ok(entry.ar&&entry.alt)
   if(!entry.src)continue
   assert.match(entry.ar,/آنا/)
   assert.match(entry.alt,/Ana/)
 }
 assert.match(bremenSituations['a1.1-l01'].alt,/Frau Kaya/)
 assert.match(bremenSituations['a1.1-l02'].alt,/Herr Weber/)
 for(const path of ['src/components/illustrations/SituationScene.jsx','src/components/illustrations/CharacterAvatar.jsx','src/components/course/PlayerGuide.jsx','src/data/bremenCast.js','astro-site/src/data/salesCurriculum.js']){
   assert.doesNotMatch(read(path),/\/art\/a11\/|drawn as an? |an otter|a badger|القُضاعة|A11_ART/)
 }
 assert.match(read('src/components/course/PlayerGuide.jsx'),/CharacterAvatar name="Ana"/)
 assert.match(read('src/components/illustrations/SituationScene.jsx'),/bremenSituations\[lektionId\]/)
})
