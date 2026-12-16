import json, sys, chess, chess.engine
tasks = json.load(open(sys.argv[1]))
eng = chess.engine.SimpleEngine.popen_uci('stockfish')
eng.configure({'Threads': 4, 'Hash': 128})
M = 10000
def scores(b, depth=16):
    n = b.legal_moves.count()
    if n == 0: return {}
    info = eng.analyse(b, chess.engine.Limit(depth=depth), multipv=min(n, 60))
    return {i['pv'][0]: i['score'].relative.score(mate_score=M) for i in info}
def fmt(v): return ('мат' if v >= M - 100 else '−мат' if v <= -M + 100 else f'{v:+d}')
def san(b, m):
    try: return b.san(m)
    except Exception: return m.uci()
rep = []
for t in tasks:
    b = chess.Board(t['fen'])
    if not b.is_valid():
        continue
    issues = []
    def check_white(b, sols, label=''):
        sc = scores(b)
        if not sc: return
        best_all = max(sc.values())
        sv = {m: sc.get(m) for m in sols if m in sc}
        if not sv: issues.append(f'{label}решение не найдено среди ходов'); return
        best_sol = max(sv.values())
        top = max(sc, key=sc.get)
        if best_all - best_sol > 150 and not (best_sol >= M - 100):
            issues.append(f'{label}есть ход сильнее решения: {san(b, top)} ({fmt(best_all)}) против {fmt(best_sol)}')
        for m, v in sv.items():
            if v < -150: issues.append(f'{label}решение {san(b, m)} проигрывает: {fmt(v)}')
        if best_sol >= 200:
            alts = [m for m, v in sc.items() if m not in sols and v >= best_sol - 60 and v >= 200]
            if alts: issues.append(f'{label}второе решение такой же силы: ' + ', '.join(f'{san(b, m)} ({fmt(sc[m])})' for m in alts[:4]) + f'; решение {fmt(best_sol)}')
    if t['t'] == 'move':
        if t['sol'] == 'mate':
            sols = []
            for m in b.legal_moves:
                b.push(m); ok = b.is_checkmate(); b.pop()
                if ok: sols.append(m)
            if len(sols) > 1: pass
        else:
            sols = [chess.Move.from_uci(u) for u in t['sol'].split()]
        check_white(b, sols)
    else:
        line = t.get('line')
        if not line: continue
        for k, u in enumerate(line.split()):
            m = chess.Move.from_uci(u)
            if m not in b.legal_moves: issues.append(f'ход {u} невозможен'); break
            if b.turn == chess.Board(t['fen']).turn:
                check_white(b, [m], f'ход {k//2+1}: ')
            else:
                sc = scores(b, 14)
                if sc:
                    best = max(sc.values()); v = sc.get(m, -M)
                    if best - v > 200:
                        top = max(sc, key=sc.get)
                        issues.append(f'ответ соперника {san(b, m)} слабый: лучше {san(b, top)} ({fmt(best)} против {fmt(v)})')
            b.push(m)
    if issues: rep.append((t['id'], t['title'], issues))
    print('.', end='', flush=True, file=sys.stderr)
eng.quit()
for i, title, iss in rep:
    print(f'{i} «{title}»'); [print('   -', x) for x in iss]
print('всего с замечаниями:', len(rep), 'из', len(tasks))
