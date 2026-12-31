import {readFileSync} from 'node:fs'
const kv9Count=JSON.parse(readFileSync('src/hall.json','utf8')).names.length
import {chromium,webkit} from 'playwright'
import {preview} from 'vite'
import assert from 'node:assert/strict'

const local=process.env.SITE?null:await preview({preview:{port:4188,host:'127.0.0.1'}})
const site=process.env.SITE||local.resolvedUrls.local[0]
const engine=process.env.ENGINE==='webkit'?webkit:chromium
const browser=await engine.launch(engine===chromium?{args:process.platform==='darwin'?['--use-angle=metal','--enable-gpu']:['--enable-unsafe-swiftshader']}:{})
const errors=[]
try{
  for(const [width,height] of [[390,844],[844,390],[1280,760]]){
    const mobile=width<1000
    const p=await browser.newPage({hasTouch:mobile,isMobile:mobile,viewport:{width,height}})
    const click=s=>mobile?p.tap(s):p.click(s)
    const meaning=()=>p.innerText('#meaning')
    const expect=text=>p.waitForFunction(word=>document.querySelector('#english').dataset.kind&&document.querySelector('#meaning').textContent===word,text,{timeout:12000})
    const load=async hash=>{
      await p.goto(site+hash,{waitUntil:'domcontentloaded'})
      await p.waitForSelector('#load',{state:'hidden'})
    }
    const checkScreen=async()=>{
      const ok=await p.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect()
        const over=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
        const box=rect('#english')
        return box.left>=0&&box.right<=innerWidth+1&&box.top>=0&&box.bottom<=innerHeight+1&&
          !over(box,rect('#aim'))&&!over(box,rect('#eras'))&&!over(box,rect('#backToStory'))&&!over(box,rect('#reading .lens'))
      })
      assert(ok,'Overlay overlaps controls at '+width)
    }
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
    await load('#kv9/a-doctor-with-a-torch')
    await p.waitForSelector('aside h2')
    await click('#translate')
    await expect('Pamonthes')
    await click('#readingMore')
    await p.waitForSelector('#readingDetail')
    assert.match(await p.innerText('#readingNote'),/Greek/)
    assert.match(await p.getAttribute('#readingSource','href'),/^https:/)
    await checkScreen()
    if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE+'/ink'+width+'.jpg',quality:93})
    await click('#readingMore')
    await click('#nextPhrase')
    await expect('Of Pamonthes')
    await click('#prevPhrase')
    await expect('Pamonthes')
    for(const level of [4,8]){
      for(let i=0;i<9&&parseFloat(await p.innerText('#reframe'))<level;i++)await click('#zoomIn')
      assert.equal(await p.innerText('#reframe'),level+'.0×')
      await p.waitForSelector('#lettering:not(.in-motion)')
      await expect('Pamonthes')
      await checkScreen()
    }
    await click('#ancient')
    await p.waitForSelector('#world[data-lit="'+(kv9Count-2)+'/'+(kv9Count-2)+'"]')
    await p.waitForFunction(()=>!document.querySelector('#english').dataset.kind||!/Pamonthes|Januarius/.test(document.querySelector('#meaning').textContent))
    await click('#ancient')
    await expect('Pamonthes')
    await click('#backToStory')
    await p.waitForSelector('aside h2')
    assert.equal(await p.innerText('#reframe'),'8.0×')
    console.log(width,'two Greek lines, source, 4× / 8× and period check passed')
    if(width!==844){
      for(const [id,fields] of [['kv17',20],['kv62',18]]){
        await load('?translate=1#'+id)
        await p.waitForSelector('#nextPhrase')
        if(!await p.getAttribute('#english','data-kind'))await click('#nextPhrase')
        await p.waitForSelector('#english[data-kind]')
        const before=await meaning()
        const pin=p.locator('.phrase:visible').first()
        await pin.waitFor()
        await pin.click({timeout:6000})
        await p.waitForFunction(before=>document.querySelector('#meaning').textContent!==before,before)
        console.log(width,id,before,'→',await meaning())
        await click('#ancient')
        await p.waitForSelector('#world[data-lit="'+fields+'/'+fields+'"]')
        await p.keyboard.press('v')
        assert(await p.isHidden('#lettering'))
      }
    }
    await load('?translate=1#kv62/which-way-do-you-read')
    await p.waitForSelector('#english[data-plate="east"]')
    await click('#readingMore')
    await p.waitForSelector('#passage mark')
    assert.match(await p.innerText('#passage'),/Words of the courtiers.*Nebkheperure.*to the West/)
    await checkScreen()
    const before=await p.innerText('#passage mark')
    await click('#nextPhrase')
    await p.waitForFunction(s=>document.querySelector('#passage mark')?.textContent!==s,before)
    await p.waitForSelector('#passage mark')
    if(process.env.CAPTURE)await p.screenshot({path:process.env.CAPTURE+'/passage'+width+'.jpg',quality:92})
    console.log(width,'connected reading',before,'→',await p.innerText('#passage mark'))
    await p.close()
  }
  assert.deepEqual(errors,[])
}finally{
  await browser.close()
  await local?.close()
}
