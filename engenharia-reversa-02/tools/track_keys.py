# tools/track_keys.py: the runner's position in the supplied gameplay clip, hand-annotated every 8 frames from
# out/check/track.jpg (the automatic tools/track.py loses him on white train roofs), interpolated to every frame
# -> assets/track.json [[x, y], ...] in 0..1 source coordinates.
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K = [(.48,.74),(.46,.41),(.48,.41),(.44,.54),(.5,.36),(.46,.75),(.5,.75),(.5,.40),(.49,.52),(.5,.91),(.48,.82),(.49,.74),(.48,.5),(.49,.53),(.48,.74),(.49,.74),
     (.5,.44),(.46,.44),(.48,.76),(.44,.37),(.72,.56),(.69,.79),(.51,.33),(.48,.59),(.49,.62),(.5,.29),(.48,.76),(.47,.76),(.49,.76),(.5,.35),(.48,.59),(.49,.76),
     (.48,.74),(.72,.71),(.69,.74),(.67,.74),(.69,.59),(.71,.35),(.70,.74),(.71,.5),(.48,.38),(.5,.74),(.67,.76),(.67,.74),(.67,.6),(.59,.5),(.44,.74),(.47,.74)]
out = []
for f in range(382):
    i = min(f // 8, len(K) - 2); u = (f - i * 8) / 8
    u = u * u * (3 - 2 * u)
    a, b = K[i], K[i + 1] if f < len(K) * 8 - 8 else K[-1]
    out.append([round(a[0] + (b[0] - a[0]) * u, 4), round(a[1] + (b[1] - a[1]) * u, 4)])
json.dump(out, open(os.path.join(ROOT, 'assets', 'track.json'), 'w'))
print(len(out), 'frames')
