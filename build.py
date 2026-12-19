#!/usr/bin/env python3
"""Сборка квеста: dist/Minute.html (один файл) и dist/Minute-T123.txt (код для блока T123 на Тильде).
Перед сборкой: npm ci. Запуск: python3 build.py"""
from pathlib import Path as P
import base64, gzip, subprocess

R = P(__file__).parent
S, D = R / 'src', R / 'dist'
D.mkdir(exist_ok=True)
uri = lambda f, t: 'data:' + t + ';base64,' + base64.b64encode(P(f).read_bytes()).decode()
cg = R / 'node_modules/@lichess-org/chessground/assets'
css = ''.join((cg / f'chessground.{k}.css').read_text() for k in ['base', 'brown', 'cburnett'])
css += '@font-face{font-family:Ice;src:url(' + uri(S / 'os.woff', 'font/woff') + ')}@font-face{font-family:Story;src:url(' + uri(S / 'story.woff', 'font/woff') + ');font-weight:700;font-display:swap}' + (S / 'style.css').read_text() + (S / 'winter.css').read_text()
(S / 'ui.css').write_text(css)
subprocess.run([str(R / 'node_modules/.bin/esbuild'), str(S / 'main.js'), '--bundle', '--target=es2020', '--charset=utf8', '--minify',
                '--loader:.css=text', '--loader:.mp3=dataurl', '--loader:.gz=binary', '--loader:.webp=dataurl', '--outfile=' + str(D / 'app.min.js')], check=True)
js = (D / 'app.min.js').read_text().replace('</script', '<\\/script')
lic = ('/* Тайна 64 клеток. GPL-3.0-or-later (с AGPL-3.0-or-later частями). Chessground 10.5.0 (GPL-3.0-or-later), chess.js 1.4.0 (BSD-2), '
       'фигуры Cburnett (CC BY-SA 3.0), звуки lila (AGPL-3.0-or-later), шрифты Playfair Display, Oswald (OFL), задачи Lichess (CC0), Stockfish (GPL-3.0). Исходники: https://github.com/savelyevalexandr82-web/Kwest */')
stub = '<div style="padding:25px;background:#10213d;color:white;font:18px Arial">Тайна 64 клеток · Дело нулевой минуты<br>Для запуска откройте страницу в браузере с JavaScript.</div><div id="zero64"></div>'
(D / 'Minute.html').write_text('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Дело нулевой минуты • Тайна 64 клеток</title><body style="margin:0">'
                               + stub + '<script>' + lic + js + '</script></body></html>')
payload = base64.b64encode(gzip.compress((lic + js).encode(), 9, mtime=0)).decode()
(D / 'Minute-T123.txt').write_text(stub + '<script>' + lic + '(async()=>{let h=document.getElementById("zero64");try{let src=Uint8Array.from(atob("' + payload
                                   + '"),x=>x.charCodeAt(0)),s=document.createElement("script");s.textContent=await new Response(new Blob([src]).stream().pipeThrough(new DecompressionStream("gzip"))).text();h.after(s)}catch(e){h.previousElementSibling.textContent="Для запуска обновите браузер или откройте файл Minute.html."}})()</script>')
(D / 'kwest.js').write_text(lic + '\n' + (D / 'app.min.js').read_text())  # для блока Тильды через jsDelivr
(D / 'app.min.js').unlink()
import shutil
(D / 'art').mkdir(exist_ok=True)
for f in sorted((S / 'artwork').glob('*.webp')):
    if f.stem.startswith('day') or f.stem == 'midnight':
        shutil.copyfile(f, D / 'art' / f.name)
for f in ['Minute.html', 'Minute-T123.txt', 'kwest.js']:
    print(f, round((D / f).stat().st_size / 1024), 'КБ')
