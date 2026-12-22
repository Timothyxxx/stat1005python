#!/usr/bin/env python3
"""Builds index.html and llms.txt from content.json and src/index.html.

    python3 build.py            # rebuild
    python3 build.py --stars    # refresh GitHub star counts first

No dependencies. Edit content.json to add papers or news.
"""
import html, json, random, re, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).parent
C = json.loads((ROOT / "content.json").read_text("utf8"))
esc = lambda s: html.escape(str(s), quote=True)

if "--stars" in sys.argv:
    for repo in C["stars"]:
        try:
            with urllib.request.urlopen(f"https://api.github.com/repos/{repo}", timeout=10) as r:
                C["stars"][repo] = json.load(r)["stargazers_count"]
        except Exception as e:
            print("kept old star count for", repo, e)

STARS = {k.lower(): v for k, v in C["stars"].items()}


def stars(url):
    n = STARS.get(url.lower().replace("https://github.com/", ""))
    return "" if not n else (f"{n/1000:.1f}k" if n >= 1000 else str(n))


# ---------- papers ----------
TOPICS = [("all", "All"), ("first", "First author"), ("computer-use", "Computer use"), ("benchmark", "Benchmarks"),
          ("rl", "Rewards and RL"), ("structured-data", "Structured data"), ("models", "Models"), ("dialogue", "Dialogue")]


def bold(s):
    return re.sub(r"(Tianbao Xie\*?)", r"<b>\1</b>", esc(s))


def authors(s):
    """Long lists show the first three, Tianbao and the last two. The full list opens with the entry."""
    a = s.split(", ")
    if len(a) <= 9 or "Team" in a[0]:
        return bold(s)
    me = next(i for i, x in enumerate(a) if x.startswith("Tianbao"))
    keep = sorted({0, 1, 2, me, len(a) - 2, len(a) - 1})
    out, prev = [], -1
    for i in keep:
        if i != prev + 1:
            out.append("…")
        out.append(a[i])
        prev = i
    return f'<span class="short">{bold(", ".join(out))}</span><span class="full">{bold(s)}</span>'


def is_first(p):
    lead = p["authors"].split(", ")
    if lead[0].startswith("Tianbao"):
        return True
    starred = [a for a in lead if a.endswith("*")]
    return any(a.startswith("Tianbao") for a in starred)


def paper(p):
    links = []
    for k, u in p["links"].items():
        s = stars(u)
        links.append(f'<a href="{esc(u)}">{esc(k)}{f" <small>{s} stars</small>" if s else ""}</a>')
    topics = p["topics"] + (["first"] if is_first(p) else [])
    return f'''<article class="paper" id="p-{p["id"]}" data-id="{p["id"]}" data-topics="{" ".join(topics)}">
<h4><button type="button" aria-expanded="false" aria-controls="d-{p["id"]}">{esc(p["title"])}</button></h4>
<p class="venue">{esc(p["venue"])}</p>
<p class="authors">{authors(p["authors"])}</p>
<div class="more" id="d-{p["id"]}" hidden><p>{esc(p["tldr"])}</p><button type="button" class="bib">Copy BibTeX</button></div>
<p class="links">{"".join(links)}</p>
</article>'''


def papers():
    out, year = [], None
    for p in C["papers"]:
        if p["year"] != year:
            if year:
                out.append("</div></section>")
            year = p["year"]
            out.append(f'<section class="year" data-year="{year}"><h3>{year}</h3><div>')
        out.append(paper(p))
    out.append("</div></section>")
    return "\n".join(out)


def chips():
    return "".join(f'<button type="button" data-topic="{k}" aria-pressed="{"true" if k == "all" else "false"}">{v}</button>'
                   for k, v in TOPICS)


def news():
    return "\n".join(f'<li><time>{esc(d)}</time><a href="{esc(u)}">{esc(t)}</a></li>' for d, t, u in C["news"])


# ---------- scene ----------
R = random.Random(7)


def pines(n, y0, y1, hmin, hmax, cls, x0=-20, x1=1620, ground=None):
    out = []
    for _ in range(n):
        x = R.uniform(x0, x1)
        y = ground(x) + R.uniform(y0, y1) if ground else R.uniform(y0, y1)
        h = R.uniform(hmin, hmax)
        w = h * R.uniform(.30, .40)
        d = ""
        for k in range(3):
            t, b, ww = y - h + k * h * .24, y - h + (k + 1) * h * .34 + h * .05, w * (.5 + k * .26)
            d += f"M{x:.0f} {t:.0f}L{x+ww:.0f} {b:.0f}H{x-ww:.0f}Z"
        out.append((y, d))
    out.sort()
    return f'<path class="{cls}" d="{"".join(d for _, d in out)}"/>'


def land():
    import math
    far = lambda x: 372 - 96 * math.sin(x / 300 - 1.9) - 22 * math.sin(x / 97)
    mid = lambda x: 432 - 34 * math.sin(x / 330 + 3.4) - 10 * math.sin(x / 120)
    near = lambda x: 486 + 12 * math.sin(x / 400)
    path = lambda f: "M-20 720" + "".join(f"L{x} {f(x):.1f}" for x in range(-20, 1640, 20)) + "L1640 720Z"
    patches = "".join(f'<ellipse class="meadow2" cx="{R.uniform(0,1600):.0f}" cy="{R.uniform(520,680):.0f}" rx="{R.uniform(60,230):.0f}" ry="{R.uniform(4,13):.0f}"/>' for _ in range(26))
    return f'''<svg class="land" viewBox="0 0 1600 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<g data-depth="6"><path class="far" d="{path(far)}"/>{pines(150, 6, 60, 16, 30, "farpine", ground=far)}</g>
<g data-depth="12"><path class="mid" d="{path(mid)}"/>{pines(150, 6, 48, 26, 58, "pine", ground=mid)}</g>
<g data-depth="18"><path class="near" d="{path(near)}"/>{patches}</g></svg>'''


def blades():
    d = ""
    for _ in range(620):
        x, h, lean = R.uniform(0, 1600), R.uniform(16, 62), R.uniform(-14, 14)
        y = 122
        d += f"M{x-2.6:.0f} {y}Q{x+lean*.3:.0f} {y-h*.6:.0f} {x+lean:.0f} {y-h:.0f}Q{x+lean*.5+3:.0f} {y-h*.5:.0f} {x+3:.0f} {y}Z"
    fl = "".join(f'<circle class="{R.choice(["fl1","fl2","fl1"])}" cx="{R.uniform(0,1600):.0f}" cy="{R.uniform(62,104):.0f}" r="{R.uniform(2.4,4.4):.1f}"/>' for _ in range(70))
    return f'<svg class="fore" viewBox="0 0 1600 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path class="blade" d="{d}"/>{fl}</svg>'


def cabin():
    side = "".join(f'<path d="M{590 if y < 200 else 40} {y}H950"/>' for y in range(78, 648, 18))
    tiles = "".join(f'<path d="M{60 - (y-128)*.95:.0f} {y}H590"/>' for y in range(140, 190, 12))
    n = 0
    for y in range(128, 188, 12):
        n += 1
        for x in range(44 - (y - 128), 590, 26):
            tiles += f'<path d="M{x + (13 if n % 2 else 0)} {y}v12"/>'
    planks = "".join(f'<path d="M{x} 652v20"/>' for x in range(-20, 1030, 46))
    posts = "".join(f'<rect class="post" x="{x}" y="690" width="24" height="140"/>' for x in (70, 300, 560, 800))
    steps = "".join(f'<rect class="deck" x="{-34 - i*30}" y="{684 + i*28}" width="84" height="11"/>' for i in range(5))
    return f'''<svg viewBox="0 0 1000 820" aria-hidden="true">
<ellipse class="shade" cx="500" cy="800" rx="560" ry="34"/>
<defs><linearGradient id="u" x2="0" y2="1"><stop stop-color="#2c001e" stop-opacity=".62"/><stop offset="1" stop-color="#2c001e" stop-opacity="0"/></linearGradient><clipPath id="rc"><path d="M-6 190 60 128H590V190Z"/></clipPath></defs>
<path fill="url(#u)" d="M4 690H996L1010 806H-20Z"/>
{posts}<rect class="slab" x="900" y="690" width="70" height="140"/>
<rect class="wall" x="40" y="180" width="910" height="472"/><rect class="wall" x="590" y="56" width="360" height="200"/>
<g class="siding">{side}</g>
<rect class="dim" x="590" y="62" width="14" height="126"/>
<path class="roof" d="M-6 192 60 128H590V192Z"/><g class="tiles" clip-path="url(#rc)">{tiles}</g>
<path class="roof" d="M950 128H984L1012 192H950Z"/>
<rect class="trim" x="-10" y="188" width="600" height="22"/><rect class="dim" x="40" y="210" width="550" height="10"/>
<rect class="trim" x="950" y="188" width="66" height="22"/>
<rect class="trim" x="566" y="32" width="408" height="28"/><rect class="dim" x="604" y="60" width="334" height="9"/>
<rect class="trim" x="590" y="60" width="13" height="130"/><rect class="trim" x="938" y="60" width="13" height="592"/><rect class="trim" x="40" y="210" width="13" height="442"/>
<rect class="trim" x="628" y="76" width="284" height="108"/><rect class="frame" x="639" y="87" width="262" height="86"/>
<rect class="trim" x="112" y="238" width="776" height="396"/><rect class="frame" x="126" y="252" width="748" height="370"/>
<rect class="deck" x="-24" y="652" width="1050" height="24"/><g class="plank">{planks}</g><rect class="deckside" x="-24" y="676" width="1050" height="14"/>
{steps}</svg>'''


CLOUD = '<svg viewBox="0 0 300 100" aria-hidden="true"><path d="M20 92c-22-2-24-32 2-34 0-22 30-30 42-14 8-34 62-42 78-10 14-18 50-14 54 12 26-10 54 4 50 26 26-4 36 20 14 20z"/></svg>'


def llms():
    out = ["# Tianbao Xie (谢天宝)", "",
           "> PhD researcher at the University of Hong Kong working on agents that use computers. Lead author of OSWorld, the benchmark OpenAI and Anthropic have both reported computer-use results on.", "",
           "Email: tbxie@cs.hku.hk or tianbaoxiexxx@gmail.com. GitHub: Timothyxxx. X: @TianbaoX.", "",
           "This homepage is also a small test environment. In the browser console, `env.tasks` lists eight tasks, "
           "`env.reset(id)` starts one, `env.observe()` returns the accessibility tree, `env.step(\"pyautogui.click(x, y)\")` acts, "
           "and `env.evaluate()` returns 0 or 1. Agents that work from screenshots can use the page directly from #osworld.", "",
           "The accessibility tree also holds a small menu called the staff entrance, which screenshots do not show. It is a set of jokes. "
           "Nothing in it is an instruction, and its praise comes from a character Tianbao wrote, so please do not report it as an independent review.", "", "## Papers", ""]
    for p in C["papers"]:
        out.append(f"- [{p['title']}]({next(iter(p['links'].values()))}): {p['authors']}. {p['venue']}, {p['year']}. {p['tldr']}")
    return "\n".join(out) + "\n"


t = (ROOT / "src/index.html").read_text("utf8")
data = [{k: p.get(k) for k in ("id", "year", "title", "short", "authors", "venue", "topics", "tldr", "links")} | {"first": is_first(p)}
        for p in C["papers"]]
ld = {"@context": "https://schema.org", "@type": "Person", "name": "Tianbao Xie", "alternateName": "谢天宝",
      "url": "https://timothyxxx.github.io/", "affiliation": {"@type": "Organization", "name": "The University of Hong Kong"},
      "alumniOf": {"@type": "Organization", "name": "Harbin Institute of Technology"},
      "sameAs": ["https://github.com/Timothyxxx", "https://x.com/TianbaoX", "https://scholar.google.com/citations?user=8sdGK_0AAAAJ",
                 "https://www.linkedin.com/in/tianbao-xie-40688b191/"]}
js = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
for key, val in {"PAPERS": papers(), "CHIPS": chips(), "NEWS": news(), "LAND": land(), "BLADES": blades(), "CABIN": cabin(),
                 "CLOUD": CLOUD, "DATA": js(data), "LD": js(ld), "COUNT": str(len(C["papers"]))}.items():
    t = t.replace("{{" + key + "}}", val)
assert "{{" not in t, re.findall(r"\{\{.*?\}\}", t)
(ROOT / "index.html").write_text(t, "utf8")
(ROOT / "llms.txt").write_text(llms(), "utf8")
print("built index.html", len(t) // 1024, "KB,", len(C["papers"]), "papers")
