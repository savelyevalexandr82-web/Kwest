# Тайна 64 клеток · Нулевая минута

Новогодний шахматный квест для детей. Школа мужского воспитания «Наследие», автор — Александр Савельев.

14 дней (31.12–13.01), 210 заданий, сюжет с выбором, пять добрых концовок, финальная партия и именной диплом.
Методика и программа описаны в [DESIGN.md](DESIGN.md).

## Сборка

```
npm install
python3 build.py        # → dist/Minute.html и dist/Minute-T123.txt (блок для Tilda T123)
node tests/validate.mjs # проверка всех заданий
```

- `src/` — код игры, `src/lessons1.js` и `src/lessons2.js` — задания, `src/story.js` — сюжет.
- `engine/` — Stockfish 19 lite (GPLv3). Игра загружает его через jsDelivr из ветки `main`; без сети играет встроенный бот.
- `src/puzzles.json` — задачи из базы Lichess (CC0), отобраны `tools/puzzles.py` и проверены Stockfish.
- `src/sound/` — звуки Lichess (AGPL-3.0), `src/os.woff` — шрифт Oswald (OFL).
- `zero/` — первая версия квеста.
