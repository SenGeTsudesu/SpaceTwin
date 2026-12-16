import fs from 'node:fs'
const html=fs.readFileSync('dist/index.html','utf8').replace('<meta charset="utf-8">','').replace('<html lang="zh-CN">','<html lang="zh-CN"><meta charset="utf-8">')
fs.writeFileSync('SpaceTwin.html',html.replace(/<link [^>]*href="([^"]+.css)"[^>]*>/,(_,p)=>'<style>'+fs.readFileSync('dist'+p)+'</style>').replace(/<script [^>]*src="([^"]+.js)"[^>]*><\/script>/,(_,p)=>'<script type="module">'+fs.readFileSync('dist'+p,'utf8').replaceAll('</script','<\\/script')+'</script>'))
