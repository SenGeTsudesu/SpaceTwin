const {chromium}=require('playwright')
const {zipSync,strToU8}=require('fflate')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'msedge'})
 try{
  const p=await browser.newPage()
  p.setDefaultTimeout(4000)
  await p.goto(require('node:url').pathToFileURL(__dirname+'/SpaceTwin.html').href)
  const load=(name,buffer)=>p.setInputFiles('input[type=file]',{name,buffer,mimeType:'application/octet-stream'})
  const xml='<kml><LineString><coordinates>0,0,10 0.01,0,15</coordinates></LineString></kml>'
  await load('demo.kml',Buffer.from(xml))
  await p.getByText(/1.112 km/).waitFor()
  await load('pack.kmz',Buffer.from(zipSync({'wpmz/waylines.wpml':strToU8('<kml><Point><coordinates>12,32</coordinates></Point></kml>')})))
  await p.getByText(/0.000 km/).waitFor()
  assert.equal(await p.locator('.map circle').count(),1)
  let message=''
  p.on('dialog',d=>{message=d.message();d.dismiss()})
  await load('bad.kml',Buffer.from(xml.replace('0,0,10','999,0,10')))
  await p.waitForTimeout(300)
  assert.match(message,/无效经纬度/)
  console.log('Route checks passed')
 }finally{await browser.close()}
})()
