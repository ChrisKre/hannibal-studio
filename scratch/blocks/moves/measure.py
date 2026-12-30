"""How far blocks really move, in pixels of a 1920 film 4 km wide: python3 -I scratch/blocks/moves/measure.py BAKED_DIR"""
import json, sys, math
PX = 1920 / (4000 / 3.3); F = 13
for n in ["march-today", "march", "march-large", "today", "fight", "fight-large", "ring", "gauls", "horse", "numidians", "elephants"]:
    d = json.load(open(f"{sys.argv[1]}/{n}.json"))["frames"]; k = len(d[0]) // F
    P = [[f[i * F:i * F + F] for i in range(k)] for f in d]
    step = max(math.dist(a[i][:2], b[i][:2]) for a, b in zip(P, P[1:]) for i in range(k)) * PX
    turn = max(abs((b[i][3] - a[i][3] + math.pi) % (2 * math.pi) - math.pi) for a, b in zip(P, P[1:]) for i in range(k)) * 57.3
    up = max(f[i][2] - f[i][8] / 2 for f in P for i in range(k) if f[i][10] < .01) * PX * math.cos(math.radians(60))
    lean = max(max(abs(f[i][4]), abs(f[i][5])) for f in P for i in range(k) if f[i][10] < .01) * 57.3
    gap = ""
    if n.startswith("march"):
        r = 3 if "large" in n else 5; mid = [[sum(f[a * r + j][0] for j in range(r)) / r for a in range(r)] for f in P[60:210]]
        g = [m[a] - m[a + 1] for m in mid for a in range(r - 1)]; gap = f" | room between ranks changes by {(max(g) - min(g)) * PX:.1f} px"
    print(f"{n:12} block {P[0][0][6] * PX:.0f} px | farthest in one picture {step:.1f} px, turn {turn:.0f} deg | lift {up:.1f} px, lean {lean:.0f} deg{gap}")
