"""A throwaway Jellyfin with a library that looks like a real one: posters,
backdrops, logos, casts, seasons, resume points. Everything is generated."""
import colorsys, hashlib, json, os, random, subprocess, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

BASE = Path(os.environ.get("SHOTS_DIR", "/tmp/shots"))
MEDIA = BASE / "library"
URL = "http://127.0.0.1:8096"
USER, PW = "derek", "shots-local"
AUTH = 'MediaBrowser Client="shots", Device="ci", DeviceId="shots-seed", Version="1.0"'

MOVIES = ["The Blacksmith", "Metropolis", "Nosferatu", "The General", "Sherlock Jr.", "The Kid",
 "Safety Last!", "The Phantom of the Opera", "A Trip to the Moon", "The Cabinet of Dr. Caligari",
 "Night of the Living Dead", "His Girl Friday", "Charade", "The Lost World", "Wings", "Sunrise: A Song of Two Humans",
 "The Gold Rush", "Battleship Potemkin", "Steamboat Bill, Jr.", "The Last Man on Earth", "Carnival of Souls",
 "House on Haunted Hill", "The Man Who Knew Too Much", "D.O.A.", "Detour", "The Hitch-Hiker", "Scarlet Street",
 "Meet John Doe", "My Man Godfrey", "The Stranger", "Plan 9 from Outer Space", "The Little Shop of Horrors",
 "Royal Wedding", "Father's Little Dividend", "The Snows of Kilimanjaro", "A Star Is Born", "Suddenly", "Gulliver's Travels",
 "The Extraordinarily Long Adventures of Captain Nemo and the Mysterious Island", "Pandora's Box"]
SHOWS = [("Lights Out", 3, 12), ("Captain Midnight", 2, 10), ("The Lone Ranger", 5, 22), ("Sherlock Holmes", 1, 39),
 ("Flash Gordon Conquers the Universe", 1, 12), ("One Step Beyond", 3, 14), ("Dragnet", 8, 8), ("The Beverly Hillbillies", 2, 18)]
GENRES = ["Comedy", "Drama", "Horror", "Science Fiction", "Adventure", "Mystery", "Romance", "Thriller"]
STUDIOS = ["Keaton Pictures", "Universal", "UFA", "United Artists"]
PEOPLE = ["Buster Keaton", "Virginia Fox", "Joe Roberts", "Lon Chaney", "Mary Philbin", "Greta Schröder", "Max Schreck",
 "Cary Grant", "Audrey Hepburn", "Charlie Chaplin", "Edna Purviance", "Vincent Price", "Rosalind Russell", "Brigitte Helm"]
PLOT = ("When the village blacksmith is jailed, his hapless assistant is left in charge of the shop, a string of "
 "impatient customers, two horses that need new shoes, and a spotless white limousine that does not stay white for long. "
 "What follows is an afternoon of balloons, hammers and hot iron, and a romance that nobody in town saw coming. "
 "It ends, as these things tend to, with a train.")

def font(size):
    for p in ("/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"):
        if os.path.exists(p): return ImageFont.truetype(p, size)
    return ImageFont.load_default()

def rgb(h, s, v): return tuple(int(c * 255) for c in colorsys.hsv_to_rgb(h % 1, s, v))

def art(name, w, h, title=None, path=None, seed=""):
    rnd = random.Random(hashlib.md5((name + seed).encode()).digest())
    hue = rnd.random()
    small = Image.new("RGB", (w // 8, h // 8)); d = ImageDraw.Draw(small); W, H = small.size
    for y in range(H): d.line([(0, y), (W, y)], fill=rgb(hue + y / H * .15, .65, .55 - .35 * y / H))
    for _ in range(7):
        r = rnd.randint(W // 10, W // 3); x, y = rnd.randint(0, W), rnd.randint(0, H)
        d.ellipse([x - r, y - r, x + r, y + r], fill=rgb(hue + rnd.uniform(-.2, .3), rnd.uniform(.3, .8), rnd.uniform(.3, .95)))
    im = small.filter(ImageFilter.GaussianBlur(max(2, W // 40))).resize((w, h), Image.BICUBIC); d = ImageDraw.Draw(im)
    if title:
        size = max(18, w // 9); f = font(size); lines, cur = [], ""
        for word in title.split():
            t = (cur + " " + word).strip()
            if d.textlength(t, font=f) > w * .86 and cur: lines.append(cur); cur = word
            else: cur = t
        lines.append(cur); y = h - int(size * 1.15) * len(lines) - w // 14
        for l in lines: d.text((w * .07, y), l, font=f, fill="white"); y += int(size * 1.15)
    path.parent.mkdir(parents=True, exist_ok=True); im.save(path, quality=85)

def logo(title, path):
    f = font(110); im = Image.new("RGBA", (10, 10)); w = int(ImageDraw.Draw(im).textlength(title, font=f))
    im = Image.new("RGBA", (w + 20, 150)); ImageDraw.Draw(im).text((10, 8), title, font=f, fill="white"); im.save(path)

def x(s): return str(s).replace("&", "&amp;").replace("<", "&lt;")

def nfo(path, tag, title, rnd, extra="", people=True):
    cast = "".join(f"<actor><name>{x(p)}</name><role>{x(r)}</role><type>Actor</type></actor>" for p, r in
        zip(rnd.sample(PEOPLE, 9), ["The assistant", "The horsewoman", "The blacksmith", "Himself", "Christine Daaé", "Ellen", "Count Orlok", "Peter", "Regina"])) if people else ""
    genres = "".join(f"<genre>{g}</genre>" for g in rnd.sample(GENRES, 3))
    path.write_text(f"<{tag}><title>{x(title)}</title><plot>{x(PLOT)}</plot><rating>{rnd.uniform(5.5, 8.9):.1f}</rating>"
        f"<criticrating>{rnd.randint(40, 99)}</criticrating><mpaa>{rnd.choice(['PG', 'PG-13', 'R', 'TV-14'])}</mpaa>"
        f"<studio>{rnd.choice(STUDIOS)}</studio>{genres}<director>Malcolm St. Clair</director>{cast}{extra}</{tag}>")

def template(path, minutes):
    if path.exists(): return
    path.parent.mkdir(parents=True, exist_ok=True)
    clip = path.with_name("clip-" + path.name)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=1280x720:rate=12:duration=60",
        "-f", "lavfi", "-i", "sine=frequency=220:duration=60", "-c:v", "libx264", "-preset", "veryfast", "-crf", "36", "-g", "24", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "48k", str(clip)], check=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-stream_loop", str(minutes - 1), "-i", str(clip), "-c", "copy", str(path)], check=True)

def link(src, dst):
    dst.parent.mkdir(parents=True, exist_ok=True)
    if not dst.exists(): os.link(src, dst)

def files():
    mv, ep = BASE / "tpl/movie.mp4", BASE / "tpl/episode.mp4"
    template(mv, 95); template(ep, 47)
    for i, t in enumerate(MOVIES):
        rnd = random.Random(t); year = 1902 + rnd.randint(0, 65); safe = t.replace(":", " -").replace("/", "-"); d = MEDIA / "movies" / f"{safe} ({year})"
        link(mv, d / f"{safe} ({year}).mp4")
        nfo(d / "movie.nfo", "movie", t, rnd, f"<year>{year}</year><tagline>He never saw the horses coming.</tagline>")
        art(t, 600, 900, t, d / "poster.jpg"); art(t, 1920, 1080, None, d / "fanart.jpg", "bg"); art(t, 1000, 562, t, d / "landscape.jpg", "bg")
        if i % 3: logo(t, d / "logo.png")
    for t, seasons, eps in SHOWS:
        rnd = random.Random(t); d = MEDIA / "shows" / t
        d.mkdir(parents=True, exist_ok=True); nfo(d / "tvshow.nfo", "tvshow", t, rnd, "<year>1955</year>")
        art(t, 600, 900, t, d / "poster.jpg"); art(t, 1920, 1080, None, d / "fanart.jpg", "bg"); logo(t, d / "logo.png"); art(t, 1000, 562, t, d / "landscape.jpg", "bg")
        for s in range(1, seasons + 1):
            art(f"{t}{s}", 600, 900, f"{t} Season {s}", d / f"season{s:02d}-poster.jpg")
            for e in range(1, eps + 1):
                f = d / f"Season {s:02d}" / f"{t} S{s:02d}E{e:02d}.mp4"; link(ep, f)
                name = ["The Coming of the Stranger", "Edna Warren", "The Promise", "A Very Long Episode Title That Keeps Going Past the Edge", "Dead Man's Coat"][e % 5]
                nfo(f.with_suffix(".nfo"), "episodedetails", name, rnd, f"<season>{s}</season><episode>{e}</episode><aired>19{54 + s}-0{e % 9 + 1}-11</aired>", people=e == 1)
                art(f"{t}{s}{e}", 640, 360, None, f.with_name(f.stem + "-thumb.jpg"))

def api(path, method="GET", data=None, token=None, raw=None, ctype="application/json"):
    h = {"Authorization": AUTH + (f', Token="{token}"' if token else ""), "Content-Type": ctype}
    body = raw if raw is not None else json.dumps(data).encode() if data is not None else (b"" if method == "POST" else None)
    with urllib.request.urlopen(urllib.request.Request(URL + path, body, h, method=method), timeout=60) as r:
        b = r.read(); return json.loads(b) if b and b[:1] in b"[{" else None

def server():
    for _ in range(120):
        try:
            if urllib.request.urlopen(URL + "/health", timeout=5).read() == b"Healthy": break
        except OSError: pass
        time.sleep(2)
    for _ in range(30):
        try:
            info = api("/System/Info/Public"); break
        except OSError: time.sleep(2)
    if not info.get("StartupWizardCompleted"):
        api("/Startup/Configuration", "POST", {"ServerName": "Lucas Home", "UICulture": "en-US", "MetadataCountryCode": "US", "PreferredMetadataLanguage": "en"})
        api("/Startup/User"); api("/Startup/User", "POST", {"Name": USER, "Password": PW})
        api("/Startup/RemoteAccess", "POST", {"EnableRemoteAccess": True, "EnableAutomaticPortMapping": False}); api("/Startup/Complete", "POST")
    a = api("/Users/AuthenticateByName", "POST", {"Username": USER, "Pw": PW}); tok, uid = a["AccessToken"], a["User"]["Id"]
    for name, kind, folder, types in (("Movies", "movies", "movies", ["Movie"]), ("Shows", "tvshows", "shows", ["Series", "Season", "Episode"])):
        api("/Library/VirtualFolders?" + urllib.parse.urlencode({"name": name, "collectionType": kind, "refreshLibrary": "false"}), "POST",
            {"LibraryOptions": {"PathInfos": [{"Path": str(MEDIA / folder)}], "EnableRealtimeMonitor": False, "EnableInternetProviders": False,
             "TypeOptions": [{"Type": t, "MetadataFetchers": [], "ImageFetchers": []} for t in types]}}, tok)
    api("/Library/Refresh", "POST", token=tok)
    want = sum(s * e for _, s, e in SHOWS)
    get = lambda q: api(f"/Users/{uid}/Items?Recursive=true&{q}", token=tok)
    for _ in range(150):
        n = get("IncludeItemTypes=Episode&Limit=1")["TotalRecordCount"]; m = get("IncludeItemTypes=Movie&Limit=1")["TotalRecordCount"]
        print("scan", m, n, flush=True)
        if n >= want and m >= len(MOVIES): break
        time.sleep(4)
    time.sleep(20)
    movies = get("IncludeItemTypes=Movie&SortBy=SortName")["Items"]; series = get("IncludeItemTypes=Series&SortBy=SortName")["Items"]
    def data(i, **k): api(f"/UserItems/{i}/UserData?userId={uid}", "POST", k, tok)
    M = 600_000_000
    for i, mv in enumerate(movies):
        if i % 7 == 2: data(mv["Id"], PlaybackPositionTicks=(10 + i) * M, LastPlayedDate=f"2026-12-{10 + i % 12:02d}T01:00:00Z")
        if i % 5 == 0: data(mv["Id"], Played=True, PlayCount=1, LastPlayedDate="2026-12-01T01:00:00Z")
        if i % 6 == 1: api(f"/UserFavoriteItems/{mv['Id']}?userId={uid}", "POST", token=tok)
    for j, s in enumerate(series):
        eps = api(f"/Shows/{s['Id']}/Episodes?userId={uid}", token=tok)["Items"]
        for e in eps[: 3 + j]: data(e["Id"], Played=True, PlayCount=1, LastPlayedDate=f"2026-12-{8 + j:02d}T02:00:00Z")
        if j % 2: data(eps[3 + j]["Id"], PlaybackPositionTicks=17 * M, LastPlayedDate=f"2026-12-{12 + j:02d}T03:00:00Z")
        if j % 3 == 0: api(f"/UserFavoriteItems/{s['Id']}?userId={uid}", "POST", token=tok)
    api("/Collections?" + urllib.parse.urlencode({"name": "Silent Comedies", "ids": ",".join(m["Id"] for m in movies[:9])}), "POST", token=tok)
    people = api("/Persons?limit=30", token=tok)["Items"]
    import base64
    for p in people:
        f = BASE / "p.jpg"; art(p["Name"], 500, 750, None, f); api(f"/Items/{p['Id']}/Images/Primary", "POST", token=tok, raw=base64.b64encode(f.read_bytes()), ctype="image/jpeg")
    views = api(f"/UserViews?userId={uid}", token=tok)["Items"]
    for v in views:
        f = BASE / "v.jpg"; art(v["Name"], 960, 540, v["Name"], f)
        try: api(f"/Items/{v['Id']}/Images/Primary", "POST", token=tok, raw=base64.b64encode(f.read_bytes()), ctype="image/jpeg")
        except OSError as e: print("view art", e)
    ids = {m["Name"]: m["Id"] for m in movies + series}
    ids.update({"view:" + v["Name"]: v["Id"] for v in views}); ids["person"] = people[0]["Id"]
    ids["genre"] = api("/Genres?limit=1", token=tok)["Items"][0]["Id"]; ids["studio"] = api("/Studios?limit=1", token=tok)["Items"][0]["Id"]
    ids["collection"] = get("IncludeItemTypes=BoxSet")["Items"][0]["Id"]
    ids["episode"] = api(f"/Shows/{ids['The Lone Ranger']}/Episodes?userId={uid}&season=2", token=tok)["Items"][3]["Id"]
    (BASE / "ids.json").write_text(json.dumps(ids, indent=1)); print("seeded", len(ids))

if __name__ == "__main__":
    import sys
    files() if sys.argv[1] == "files" else server()
