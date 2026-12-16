const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
 const p=await browser.newPage()
 p.setDefaultTimeout(4000)
 await p.goto(require('url').pathToFileURL(__dirname+'/SpaceTwin.html').href)
 for(const t of ['15T23:59:55','16T00:00:08','15T23:59:59']){
  await p.getByText('＋ 记录采集').click()
  await p.fill('[name=when]','2026-12-'+t)
  await p.getByText('保存记录').click()
 }
 assert.match(await p.locator('footer').innerText(),/距上次 4秒/)
 await p.reload()
 assert.match(await p.locator('footer').innerText(),/距上次 9秒/)
 await p.getByText('播放',{exact:true}).click()
 await p.waitForTimeout(1200)
 assert.equal(await p.locator('b').innerText(),'2026-12-01')
 console.log('Timeline PASS')
 }finally{await browser.close()}
})()
