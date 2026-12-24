"""Boots simulators, signs the app in, walks the screens, takes pictures."""
import json, os, queue, subprocess, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE = Path(os.environ.get("SHOTS_DIR", "/tmp/shots")); OUT = Path("shots-out"); OUT.mkdir(exist_ok=True)
APP, KIND = sys.argv[1], sys.argv[2]
IDS = json.loads((BASE / "ids.json").read_text()); BUNDLE = "science.vgood.streamyfin"
cmds, results = queue.Queue(), queue.Queue()

class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def send(self, o):
        b = json.dumps(o).encode(); self.send_response(200); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        try: self.send(cmds.get(timeout=5))
        except queue.Empty: self.send({})
    def do_POST(self):
        results.put(json.loads(self.rfile.read(int(self.headers["Content-Length"])))); self.send({})

threading.Thread(target=ThreadingHTTPServer(("127.0.0.1", 9911), H).serve_forever, daemon=True).start()

def sh(*a, check=True): return subprocess.run(a, check=check, capture_output=True, text=True).stdout
def do(type, timeout=60, **k):
    while not results.empty(): results.get()
    cmds.put({"type": type, **k})
    try: r = results.get(timeout=timeout)
    except queue.Empty: r = {"error": "timeout"}
    if "error" in r: print("!!", type, k, r, flush=True)
    return r.get("ok")

def pick(kind, *names):
    types = json.loads(sh("xcrun", "simctl", "list", "devicetypes", "-j"))["devicetypes"]
    for n in names:
        for t in reversed(types):
            if n in t["name"]: return t
    raise SystemExit(f"no device type for {names}: {[t['name'] for t in types]}")

def runtime(plat):
    r = [r for r in json.loads(sh("xcrun", "simctl", "list", "runtimes", "-j"))["runtimes"] if r["isAvailable"] and r["platform"] == plat]
    return sorted(r, key=lambda r: [int(v) for v in r["version"].split(".")])[-1]["identifier"]

def boot(name, plat, *types):
    t = pick(plat, *types); print("device", name, t["name"], flush=True)
    u = sh("xcrun", "simctl", "create", name, t["identifier"], runtime(plat)).strip()
    sh("xcrun", "simctl", "boot", u); sh("xcrun", "simctl", "bootstatus", u, "-b")
    sh("xcrun", "simctl", "install", u, APP); sh("xcrun", "simctl", "ui", u, "appearance", "dark", check=False)
    for p in ("location", "camera"): sh("xcrun", "simctl", "privacy", u, "grant", p, BUNDLE, check=False)
    sh("xcrun", "simctl", "launch", u, BUNDLE); return u

def keys(*codes):
    for c in codes:
        r = subprocess.run(["osascript", "-e", 'tell application "Simulator" to activate', "-e", f'tell application "System Events" to key code {c}'], capture_output=True, text=True)
        if r.returncode: print("!! key", c, r.stderr.strip(), flush=True)
        time.sleep(1.1)
LEFT, RIGHT, DOWN, UP, ENTER, ESC = 123, 124, 125, 126, 36, 53

G = "/(auth)/(tabs)/(home)"
class Dev:
    def __init__(s, u, prefix): s.u, s.p, s.n = u, prefix, 0
    def shot(s, name, settle=3.0):
        time.sleep(settle); f = OUT / f"{s.p}-{name}.png"
        sh("xcrun", "simctl", "io", s.u, "screenshot", str(f), check=False); print("shot", f, flush=True)
    def signin(s):
        time.sleep(12); s.shot("00-login")
        for _ in range(6):
            if do("state", 40): break
        do("settings", value={"followDeviceOrientation": True})
        do("server", url="http://127.0.0.1:8096"); time.sleep(4); s.shot("01-login-server"); do("login", user="derek", password="shots-local")
        time.sleep(14); print("state", do("state"), flush=True)

PAGES = [  # name, href, scroll offsets
 ("home", G, [0, 700, 1600]),
 ("movie", f"/items/page?id={IDS['Metropolis']}", [0, 500, 1200]),
 ("movie-long-title", f"/items/page?id={IDS['The Extraordinarily Long Adventures of Captain Nemo and the Mysterious Island']}", [0]),
 ("episode", f"/items/page?id={IDS['episode']}", [0, 600]),
 ("series", f"/series/{IDS['The Lone Ranger']}", [0, 600, 1300]),
 ("person", f"/persons/{IDS['person']}", [0]),
 ("collection", f"/collections/{IDS['collection']}", [0]),
 ("genre", f"/genres/{IDS['genre']}", [0]),
 ("studio", f"/studios/{IDS['studio']}", [0]),
]
TABS = [
 ("libraries", "/(auth)/(tabs)/(libraries)", [0]),
 ("library-movies", f"/(auth)/(tabs)/(libraries)/{IDS['view:Movies']}", [0, 900]),
 ("library-shows", f"/(auth)/(tabs)/(libraries)/{IDS['view:Shows']}", [0]),
 ("search", "/(auth)/(tabs)/(search)", [0]),
]
IPAD = [
 ("more", "/(auth)/(tabs)/(more)", [0]),
 ("settings", "/(auth)/(tabs)/(more)/settings", [0]),
 ("settings-appearance", "/(auth)/(tabs)/(more)/settings/appearance/page", [0]),
 ("settings-audio", "/(auth)/(tabs)/(more)/settings/audio-subtitles/page", [0]),
 ("settings-playback", "/(auth)/(tabs)/(more)/settings/playback-controls/page", [0]),
 ("favorites", "/(auth)/(tabs)/(more)/favorites", [0]),
 ("sessions", "/(auth)/(tabs)/(more)/sessions", [0]),
 ("downloads", "/(auth)/(tabs)/(home)/downloads", [0]),
]
TV = [("favorites", "/(auth)/(tabs)/(tv-favorites)", [0]), ("settings", "/(auth)/(tabs)/(tv-settings)", [0, 900])]

def walk(d, pages, only=None):
    for name, href, scrolls in pages:
        if only and not any(o in name for o in only): continue
        do("nav", href=href); time.sleep(4)
        for y in scrolls:
            if y: do("scroll", y=y)
            d.shot(f"{name}-{y}", 2.5)
            if y == 0 and len(scrolls) > 1: print("layout", f"{d.p}-{name}-top", json.dumps(do("boxes"), ensure_ascii=False, separators=(",", ":")), flush=True)
        print("layout", f"{d.p}-{name}", json.dumps(do("boxes"), ensure_ascii=False, separators=(",", ":")), flush=True)
        if name not in ("home",) and pages is PAGES: do("back"); time.sleep(1)

def player(d):
    do("nav", href=f"/items/page?id={IDS['Metropolis']}"); time.sleep(4)
    print("play", do("press", label="play-button"), flush=True); d.shot("player-a", 6); d.shot("player-b", 6)

only = [o for o in os.environ.get("SHOTS_ONLY", "").split(",") if o]
if KIND == "ipad":
    for prefix, types in (("ipad13", ("iPad Pro 13-inch", "iPad Pro (12.9")), ("ipad11", ("iPad Pro 11-inch", "iPad Pro (11"))):
        d = Dev(boot(prefix, "iOS", *types), prefix); d.signin()
        for land in (True, False):
            do("orient", landscape=land); time.sleep(3); d.p = f"{prefix}-{'land' if land else 'port'}"
            walk(d, PAGES, only); walk(d, TABS + IPAD, only)
        do("orient", landscape=True); d.p = f"{prefix}-land"; player(d)
        sh("xcrun", "simctl", "shutdown", d.u)
else:
    d = Dev(boot("tv", "tvOS", "Apple TV 4K (3rd generation)", "Apple TV 4K"), "tv")
    subprocess.run(["open", "-a", "Simulator"]); d.signin()
    walk(d, PAGES[:1]); keys(DOWN); d.shot("home-focus-1", 1); keys(DOWN); d.shot("home-focus-2", 1); keys(DOWN, RIGHT, RIGHT); d.shot("home-focus-3", 1); keys(ENTER); d.shot("home-open", 4)
    walk(d, PAGES[1:], only); walk(d, TABS + TV, only); player(d); keys(DOWN); d.shot("player-c", 1)
