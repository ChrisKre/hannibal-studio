"""One clip from Google's video model, with a ledger so that the sum stays under the owner's $5.
python video_model.py OUT.mp4 PROMPT.txt [PICTURE]   (720p, $0.07 a second as listed on 30 Dec 2026)"""
import sys, json, base64, urllib.request, pathlib, subprocess
out, prompt = sys.argv[1], open(sys.argv[2]).read(); pic = sys.argv[3] if len(sys.argv) > 3 else None
led = pathlib.Path('/mnt/project-files/lab/2026-12-30/animation/spend.json'); led.parent.mkdir(parents=True, exist_ok=True)
L = json.loads(led.read_text()) if led.exists() else []
assert sum(x['usd'] for x in L)+.75 <= 5, 'the limit of $5 is reached'
inp = []
if pic: inp.append({'type': 'image', 'data': base64.b64encode(open(pic, 'rb').read()).decode(), 'mime_type': 'image/png'})
inp.append({'type': 'text', 'text': prompt})
body = {'model': 'gemini-omni-1.2-flash', 'input': inp, 'response_format': {'type': 'video', 'resolution': '720p', 'aspect_ratio': '16:9'}}
r = urllib.request.Request('https://generativelanguage.googleapis.com/v1beta/interactions', json.dumps(body).encode(), {'Content-Type': 'application/json', 'x-goog-api-key': 'dummy'})
try: d = json.load(urllib.request.urlopen(r, timeout=580))
except urllib.error.HTTPError as e: print(e.code, e.read().decode()[:1500]); sys.exit(1)
vid = None
for s in d.get('steps', []):
    for c in s.get('content', []) or []:
        if c.get('type') == 'video': vid = c
        elif c.get('type') == 'text': print(c.get('text', '')[:400])
if not vid or 'data' not in vid: print(json.dumps(d)[:1500]); L.append({'clip': out, 'usd': .70, 'note': 'no film came back; counted in full to be safe'})
else:
    open(out, 'wb').write(base64.b64decode(vid['data']))
    sec = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]))
    L.append({'clip': pathlib.Path(out).name, 'seconds': sec, 'usd': round(sec*.07+.01, 3), 'usage': d.get('usage')})
led.write_text(json.dumps(L, indent=1)); print('spent so far', sum(x['usd'] for x in L), L[-1])
