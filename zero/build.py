from pathlib import Path as P
import base64,subprocess
def uri(f,t):return 'data:'+t+';base64,'+base64.b64encode(P(f).read_bytes()).decode()
cg=P('../node_modules/@lichess-org/chessground/assets')
css=''.join((cg/('chessground.'+k+'.css')).read_text() for k in ['base','brown','cburnett'])+'@font-face{font-family:Ice;src:url('+uri('os.woff','font/woff')+')}'+P('style.css').read_text().replace('url(SCENE)','var(--scene)').replace('section{','section{--scene:url('+uri('scene.svg','image/svg+xml')+');')
P('ui.css').write_text(css)
subprocess.run(['../node_modules/.bin/esbuild','game.js','--bundle','--target=es2020','--charset=utf8','--minify','--loader:.css=text','--outfile=app.min.js'],check=True)
app='<div style="padding:25px;background:#10213d;color:white;font:18px Arial">Тайна 64 клеток · Нулевая минута<br>Для запуска игры откройте страницу в браузере с JavaScript.</div><div id="zero64"></div><script>/* GPL-3.0-or-later | Chessground 10.5.0 | Cburnett CC BY-SA 3.0 | Oswald OFL */'+P('app.min.js').read_text().replace('</script','<\\/script')+'</script>'
P('Minute.html').write_text('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Нулевая минута • Тайна 64 клеток</title><body style="margin:0">'+app+'</body></html>')
import gzip,re
js=P('app.min.js').read_text()
lic='/* '+P('../node_modules/chess.js/LICENSE').read_text()+' */'
full=P('Minute.html').read_text().replace('<script>/*','<script>'+lic+'/*')
P('Minute.html').write_text(full.replace('</body>','<!--'+P('OFL.txt').read_text().replace('--','—')+'--></body>'))
lic+='/*'+P('OFL.txt').read_text()+'*/'
payload=base64.b64encode(gzip.compress((lic+js).encode(),9)).decode()
P('Minute-T123.txt').write_text(app.split('<script>')[0]+'''<script>/* GPL-3.0-or-later | Chessground 10.5.0 | Cburnett CC BY-SA 3.0 | chess.js BSD-2 */(async()=>{let h=document.getElementById('zero64');try{let src=Uint8Array.from(atob("'''+payload+'''"),x=>x.charCodeAt(0)),s=document.createElement('script');s.textContent=await new Response(new Blob([src]).stream().pipeThrough(new DecompressionStream('gzip'))).text();h.after(s)}catch(e){h.previousElementSibling.textContent='Для запуска обновите браузер или откройте отдельный файл Minute.html.'}})()</script>''')
