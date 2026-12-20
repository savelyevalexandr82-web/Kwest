# Сборка лендинга: python3 landing/build.py <sha> — подставляет адрес картинок на jsDelivr.
import sys, pathlib
d = pathlib.Path(__file__).parent
src = (d / 'source.html').read_text()
sha = sys.argv[1] if len(sys.argv) > 1 else 'detective'
(d / 'tilda-block.html').write_text(src.replace('__CDN__', f'https://cdn.jsdelivr.net/gh/savelyevalexandr82-web/Kwest@{sha}'))
(d / 'preview.html').write_text('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><body style="margin:0">' + src.replace('__CDN__', 'file:///home/user/kwest'))
