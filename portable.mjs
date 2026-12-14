import fs from 'node:fs'
const html=fs.readFileSync('dist/index.html','utf8')
fs.writeFileSync('SpaceTwin.html',html.replace(/<link [^>]*href="([^"]+.css)"[^>]*>/,(_,p)=>'<style>'+fs.readFileSync('dist'+p)+'</style>').replace(/<script [^>]*src="([^"]+.js)"[^>]*><\/script>/,(_,p)=>'<script type="module">'+fs.readFileSync('dist'+p,'utf8').replaceAll('</script','<\\/script')+'</script>'))
