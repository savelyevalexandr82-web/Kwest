#!/usr/bin/env python3
"""Задачи для квеста из открытой базы Lichess (CC0) с проверкой Stockfish.

  curl -o lichess_db_puzzle.csv.zst https://database.lichess.org/lichess_db_puzzle.csv.zst
  python3 tools/puzzles.py lichess_db_puzzle.csv.zst

Пишет src/puzzles.json: для каждой темы — список задач {id, fen, moves, rating}.
Первый ход в moves делает соперник, дальше ходы чередуются (как на Lichess).
Проверка: каждый ход решающей стороны — лучший по Stockfish, а второй по силе
ход заметно слабее (решение единственное). Подход взят из tools/make_puzzles.py
шахматного тренера.
"""
import csv
import io
import json
import os
import random
import shutil
import sys

import chess
import chess.engine
import zstandard

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "src", "puzzles.json")

# тема квеста: (тема Lichess, рейтинг от, до, макс. ходов в решении, сколько задач)
SETS = {
    "mate1": ("mateIn1", 400, 800, 2, 5),
    "hanging": ("hangingPiece", 400, 900, 2, 4),
    "fork": ("fork", 500, 1000, 4, 5),
    "pin": ("pin", 500, 1050, 4, 4),
    "discovered": ("discoveredAttack", 550, 1100, 4, 4),
    "backrank": ("backRankMate", 450, 1000, 4, 4),
    "mate2": ("mateIn2", 600, 1100, 4, 5),
    "endgame": ("pawnEndgame", 500, 1100, 4, 3),
    "promotion": ("promotion", 500, 1000, 4, 3),
}
POOL = 40  # кандидатов на тему до проверки


def engine():
    path = shutil.which("stockfish") or "/usr/local/bin/stockfish"
    eng = chess.engine.SimpleEngine.popen_uci(path)
    eng.configure({"Threads": 2, "Hash": 128})
    return eng


def score(s, color):
    return s.pov(color).score(mate_score=100000)


def verify(eng, fen, moves, depth=16):
    board = chess.Board(fen)
    board.push_uci(moves[0])
    solver = board.turn
    for i, u in enumerate(moves[1:]):
        mv = chess.Move.from_uci(u)
        if i % 2 == 0:
            infos = eng.analyse(board, chess.engine.Limit(depth=depth), multipv=2)
            board.push(mv)
            if board.is_checkmate():
                continue  # мат любым ходом засчитывается в квесте
            board.pop()
            if infos[0]["pv"][0] != mv:
                return False
            if len(infos) > 1:
                a, b = score(infos[0]["score"], solver), score(infos[1]["score"], solver)
                if a - b < 200 and a < 90000:
                    return False
        board.push(mv)
    return True


def main(path):
    want = {k: [] for k in SETS}
    with open(path, "rb") as fh:
        reader = csv.reader(io.TextIOWrapper(zstandard.ZstdDecompressor().stream_reader(fh), encoding="utf-8"))
        next(reader)
        for row in reader:
            pid, fen, moves, rating, _, pop, plays, themes = row[:8]
            rating, pop, plays = int(rating), int(pop), int(plays)
            if pop < 88 or plays < 400:
                continue
            th, mv = themes.split(), moves.split()
            for k, (theme, lo, hi, maxm, n) in SETS.items():
                if theme in th and lo <= rating <= hi and len(mv) - 1 <= maxm * 2 - 1 and len(want[k]) < POOL:
                    want[k].append({"id": pid, "fen": fen, "moves": mv, "rating": rating})
            if all(len(v) >= POOL for v in want.values()):
                break
    eng = engine()
    rnd = random.Random(64)
    out = {}
    for k, cands in want.items():
        n = SETS[k][4]
        rnd.shuffle(cands)
        ok = []
        for p in cands:
            if verify(eng, p["fen"], p["moves"]):
                ok.append(p)
            if len(ok) == n:
                break
        ok.sort(key=lambda p: p["rating"])
        out[k] = ok
        print(f"{k:12} {len(ok)}/{n} из {len(cands)} кандидатов, рейтинги {[p['rating'] for p in ok]}")
    eng.quit()
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("Записано", os.path.relpath(OUT, ROOT))


if __name__ == "__main__":
    main(sys.argv[1])
