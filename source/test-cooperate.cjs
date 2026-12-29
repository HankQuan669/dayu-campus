'use strict'
const { chromium } = require('playwright-core')
const path = require('node:path')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const root = path.resolve(__dirname,'../docs')
const artifacts = path.resolve(__dirname, 'test-images')
const online = process.argv.includes('--live')
const realData = process.argv.includes('--check-api')
const channel = require('./release/channel.json')
const owner = channel.siteOwner || channel.owner
const home = 'https://' + owner.toLowerCase() + '.github.io/dayu-campus/'
const address = home + 'cooperate.html'
const url = 'https://api.github.com/repositories/1513808898/branches?per_page=100'
const fixture = (name,digit) => ({name,commit:{sha:digit.repeat(40),
  url:'https://api.github.com/repos/' + owner + '/dayu-campus/commits/' + digit.repeat(40)}})
async function test() {
  fs.mkdirSync(artifacts,{recursive:true})
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome',
    args:process.argv.includes('--direct')?['--no-proxy-server']:[]})
  try {
    for (const width of realData?[1440]:[1440,390,320]) {
      const ctx=await browser.newContext({viewport:{width,height:925},serviceWorkers:'block'})
      await ctx.addInitScript(()=>{
        let text=''
        Object.defineProperty(navigator,'clipboard',{value:{
          writeText:async value=>{text=value.replace(/\r?\n/g,'\r\n')},
          readText:async()=>text
        }})
      })
      const p=await ctx.newPage()
      const err=[]
      p.on('pageerror',e=>err.push(e.message))
      let sha='a', denied=false,queries=0
      await ctx.route('**/*',async route=>{
        const r=route.request(), href=r.url()
        if (r.method()!=='GET') {err.push('Unexpected request');return route.abort()}
        if(href.startsWith(url+'&refresh=') || online && href===url) {
          queries++
          assert(!r.headers().authorization && !r.headers().cookie)
          if (realData) return route.continue()
          return route.fulfill({status:denied?403:200,headers:{'access-control-allow-origin':'*'},json:denied?{}:[
            fixture('Simuluv','c'),fixture('main',sha),fixture('work/JelsonWang/old-library','b')
          ]})
        }
        if(href.startsWith(home) && ['cooperate.html','film/badge.png','film/atgate.webp'].includes(href.slice(home.length))) {
          return online?route.continue():route.fulfill({path:path.resolve(root,href.slice(home.length))})
        }
        return route.abort()
      })
      await p.goto(address,{waitUntil:'load'})
      if (realData) {
        await p.locator('#status').filter({hasText:/已核对主线|暂时/}).waitFor({timeout:16000})
        const status=await p.locator('#status').innerText()
        assert.match(status,/已核对主线/)
        const tip=await p.locator('.row small').first().textContent()
        assert.match(tip,/^[0-9a-f]{8}$/)
        assert.equal(await p.locator('.row a').first().innerText(),'main')
        assert.equal(await p.locator('.row a').first().getAttribute('href'),'https://github.com/'+owner+'/dayu-campus/tree/main')
        assert.deepEqual(err,[])
        await p.screenshot({path:path.join(artifacts,'cooperate-real.png'),fullPage:true})
        console.log('OK',online?'published':'local','anonymous GitHub response',status,'main',tip,'branches',await p.locator('.row').count())
        await ctx.close()
        continue
      }
      await p.locator('#status[data-ok=true]').waitFor({timeout:10000})
      assert.equal(await p.locator('.row').count(),3)
      assert.equal(await p.locator('.row a').first().innerText(),'main')
      assert((await p.locator('.row a').last().getAttribute('href')).endsWith('/compare/main...work/JelsonWang/old-library'))
      assert.equal(await p.locator('.row small').first().textContent(),'aaaaaaaa')
      if (width!==320) await p.screenshot({path:path.join(artifacts,'cooperate-'+width+'.png'),fullPage:true})
      await p.locator('details summary').last().click()
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await p.locator('ol button').first().click()
      assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),'node source/mainline.cjs --login')
      await p.locator('#prompt').click()
      await p.locator('#prompt-status').filter({hasText:'已复制'}).waitFor()
      const prompt=await p.evaluate(()=>navigator.clipboard.readText())
      assert(prompt.includes('https://github.com/'+owner+'/dayu-campus#workflow'))
      assert(prompt.includes('1513808898')&&prompt.includes('--sync'))
      await p.evaluate(()=>Object.defineProperty(navigator.clipboard,'writeText',{value:async()=>{throw Error('blocked')}}))
      await p.locator('#prompt').click()
      assert.equal(await p.locator('#prompt-text:visible').inputValue(),prompt.replace(/\r\n/g,'\n'))
      sha='d'
      await p.evaluate(()=>window.dispatchEvent(new Event('pageshow')))
      await p.getByText('dddddddd',{exact:true}).waitFor({timeout:5000})
      assert((await p.locator('#status').innerText()).includes('有新提交'))
      denied=true
      await p.click('#refresh')
      await p.getByText(/暂时限制了查询次数/).waitFor({timeout:5000})
      assert.equal(await p.locator('.row').count(),0)
      assert((await p.locator('.links a').first().getAttribute('href')).endsWith('/tree/main'))
      denied=false
      await p.click('#refresh')
      await p.locator('#status[data-ok=true]').waitFor({timeout:5000})
      assert(queries>=4)
      assert.deepEqual(err,[])
      console.log('OK',width,online?'published page':'local page','select branch, copy, return, newer main, rate limit, recovery')
      await ctx.close()
    }
  } finally {await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
