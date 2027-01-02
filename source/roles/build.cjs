'use strict'
const fs=require('node:fs'),path=require('node:path'),es=require('esbuild')
process.chdir(__dirname)
const dir=path.resolve('../../outputs')
fs.mkdirSync(dir,{recursive:true})
const read=n=>fs.readFileSync(n,'utf8')
const scripts=es.buildSync({absWorkingDir:__dirname,entryPoints:['main.js'],bundle:true,write:false,loader:{'.txt':'text'},minify:true,charset:'utf8',legalComments:'none',target:'es2020'}).outputFiles[0].text
const html=read('card.html').replace('/*STYLE*/',()=>read('card.css')+'\n'+read('../people/fitting.css')).replace('/*LICENSE*/',()=>read('../node_modules/three/LICENSE')+'\n'+read('../node_modules/fflate/LICENSE')).replace('/*SCRIPT*/',()=>scripts.replace(/<\/script/gi,'<\\/script'))
fs.writeFileSync(path.join(dir,'大余中学·校园角色卡.html'),require('../art/brand.cjs')(html))
for(let [n,to] of [['访谈提示词','AI 访谈提示词'],['简短提示词','简短提示词']])fs.copyFileSync(n+'.txt',path.join(dir,'校园角色·'+to+'.txt'))
console.log('角色卡',Buffer.byteLength(html))
