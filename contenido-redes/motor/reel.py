"""Monta un reel 3D: python motor/reel.py <carpeta> tiempos | muestras t1 t2 … | video   (desde contenido-redes/)

Cada carpeta trae guion.json, escena.js (imagen), sonidos.py (efectos) y voz/ (MP3 de Tony + palabras.json).
Sin MP3 anima con tiempos estimados y saca el vídeo sin voz. Ver motor/README.md.
"""
import fcntl, functools, http.server, importlib.util, json, os, subprocess, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent                 # contenido-redes/
REPO = RAIZ.parent
sys.path.insert(0, str(AQUI))
import sonido as S  # noqa: E402

FPS, SR = 30, S.SR
CPR = 15.5  # caracteres por segundo si aún no hay voz


def ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def leer_mp3(p):
    b = subprocess.run([ffmpeg(), "-loglevel", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], stdout=subprocess.PIPE, check=True).stdout
    return np.frombuffer(b, dtype=np.float32).copy()


def tiempos(d):
    """Corta la toma por frases, la vuelve a pegar con los «hueco» del guion y da el instante de cada palabra."""
    g = json.loads((d / "guion.json").read_text("utf-8"))
    frs, mp3 = g["fragmentos"], d / "voz/elevenlabs-tony-v3.mp3"
    t, trozos, frases, i = 0.12, [], [], 0
    if mp3.exists():
        x = leer_mp3(mp3); P = json.loads((d / "voz/palabras.json").read_text("utf-8")); ini = P["inicios"] + [P["fin"]]
        hop = SR // 100
        rms = np.sqrt(np.convolve(x ** 2, np.ones(hop) / hop, "same")[::hop]); umbral = max(.008, .05 * np.percentile(rms, 95)); voz = rms > umbral
        def suena(a, b): return voz[int(a * 100): int(b * 100)]
    for k, f in enumerate(frs):
        pal = f["texto"].split()
        if mp3.exists():
            a, sig = ini[i], ini[i + len(pal)] if k < len(frs) - 1 else len(x) / SR
            # principio y final reales: la zona con sonido entre el silencio anterior y el siguiente
            j = int((a + .06) * 100)
            while j < len(voz) and not voz[j]: j += 1
            while j > 0 and voz[max(0, j - 6): j].any(): j -= 1
            fin = int(sig * 100) if k < len(frs) - 1 else len(voz) - 1
            m = min(fin + 6, len(voz) - 1) if k < len(frs) - 1 else fin
            m = min(m, int((sig - .02) * 100)) if k < len(frs) - 1 else m
            while m > j and voz[max(0, m - 4): m + 1].any() and k < len(frs) - 1: m -= 1   # sale de la frase siguiente
            while m > j and not voz[m]: m -= 1
            A, B = max(0, j / 100 - .03), min(len(x) / SR, m / 100 + .09)
            clip = x[int(A * SR): int(B * SR)].copy(); r = int(.012 * SR); clip[:r] *= np.linspace(0, 1, r); clip[-r:] *= np.linspace(1, 0, r)
            trozos.append((t, clip)); w = [max(t, t + s - A) for s in ini[i:i + len(pal)]]; w[0] = t + .03; dur = B - A
        else:
            pesos = [len(p) + 2 for p in pal]; dur = max(.45, len(f["texto"]) / CPR); ac = np.cumsum([0] + pesos[:-1]) / sum(pesos); w = [t + dur * q for q in ac]
        frases.append({"n": f["n"], "escena": f["escena"], "texto": f["texto"], "ini": round(t, 3), "fin": round(t + dur, 3), "palabras": [{"w": p, "t": round(float(q), 3)} for p, q in zip(pal, w)]})
        t += dur + f["hueco"]; i += len(pal)
    tl = {"titulo": g["titulo"], "duracion": round(t, 2), "voz": mp3.exists(), "frases": frases}
    (d / "timeline.json").write_text(json.dumps(tl, ensure_ascii=False, indent=1), "utf-8")
    return tl, trozos


# ---------- imagen ----------
def servidor():
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
        def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()
    H.extensions_map = {**H.extensions_map, ".js": "text/javascript", ".glb": "model/gltf-binary", ".woff2": "font/woff2"}
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=str(REPO)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s.server_address[1]


def capturar(d, tl, instantes, destino, puerto):
    """Un navegador que dibuja una lista de (nombre, t)."""
    from playwright.sync_api import sync_playwright
    exe = "/opt/pw-browsers/chromium"
    with sync_playwright() as p:
        nav = p.chromium.launch(**({"executable_path": exe} if os.path.exists(exe) else {}),
                                args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] if sys.platform == "linux" else ["--ignore-gpu-blocklist"])
        pg = nav.new_page(viewport={"width": 540, "height": 960}, device_scale_factor=2); err = []
        pg.on("pageerror", lambda e: err.append(str(e)))
        pg.on("console", lambda m: err.append(m.text) if m.type == "error" and "404" not in m.text else (print("  [js]", m.text) if m.text.startswith("!") else None))
        pg.goto(f"http://127.0.0.1:{puerto}/contenido-redes/motor/index.html"); pg.wait_for_function("!!window.arrancar", timeout=60000)
        pg.evaluate("([tl,e,v]) => window.arrancar(tl,e,v)", [tl, f"/contenido-redes/{d.name}/escena.js", "/public/models/villa.glb"])
        for nombre, t in instantes:
            pg.evaluate(f"dibujar({t})"); pg.screenshot(path=str(destino / nombre), type="jpeg", quality=95)
            if err: raise SystemExit("Error en la escena: " + " | ".join(err[:4]))
        nav.close()


def muestras(d, tl, ts):
    from PIL import Image, ImageDraw
    m = d / "salida/muestras"; m.mkdir(parents=True, exist_ok=True)
    for f in m.glob("*.jpg"): f.unlink()
    capturar(d, tl, [(f"t{t:06.2f}.jpg", t) for t in ts], m, servidor())
    fs = sorted(m.glob("t*.jpg")); col = min(6, len(fs)); an, al = 300, 533
    h = Image.new("RGB", (col * an, -(-len(fs) // col) * al), "white")
    for i, f in enumerate(fs):
        im = Image.open(f).resize((an, al)); ImageDraw.Draw(im).text((6, al - 16), f.stem, fill="red"); h.paste(im, (i % col * an, i // col * al))
    h.save(m / "_hoja.jpg", quality=88); print("hoja:", m / "_hoja.jpg")


def video(d, tl, trozos, procesos=3):
    with open("/tmp/render-reels.lock", "w") as turno:  # un render completo cada vez: comparten procesador
        fcntl.flock(turno, fcntl.LOCK_EX)
        fr = d / "salida/_fotogramas"; fr.mkdir(parents=True, exist_ok=True)
        for f in fr.glob("*"): f.unlink()
        n, t0, puerto = int(round(tl["duracion"] * FPS)), time.time(), servidor()
        todos = [(f"{i:05d}.jpg", i / FPS) for i in range(n)]
        ps = [subprocess.Popen([sys.executable, __file__, str(d), "_parte", str(k), str(procesos), str(puerto)]) for k in range(procesos)]
        while any(p.poll() is None for p in ps): time.sleep(5)
        if any(p.returncode for p in ps) or len(list(fr.glob("*.jpg"))) != len(todos): raise SystemExit("Falló el render")
        print(f"{n} fotogramas en {time.time() - t0:.0f} s", flush=True)
        montar(d, tl, trozos, fr)
        for f in fr.glob("*"): f.unlink()
        fr.rmdir()


def pista(d, tl, trozos):
    n = int((tl["duracion"] + .3) * SR); x = np.zeros(n, np.float32)
    def poner(y, t, vol=1.0):
        i = int(max(0, t) * SR)
        if i < n: y = y[: n - i]; x[i:i + len(y)] += (y * vol).astype(np.float32)
    sp = importlib.util.spec_from_file_location("sonidos", d / "sonidos.py"); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
    m.sonidos(tl, {f["n"]: f for f in tl["frases"]}, poner, S)
    v = np.zeros(n, np.float32); pico = max([np.abs(c).max() for _, c in trozos] or [1])
    for t, c in trozos: i = int(t * SR); c = c[: n - i]; v[i:i + len(c)] += c / pico * .8
    # los efectos se apartan cuando habla Tony
    e = np.abs(v); k = int(.12 * SR); e = np.convolve(e, np.ones(k) / k, "same"); x *= 1 - .45 * np.clip(e / .06, 0, 1)
    x = np.tanh(x * 1.1) / 1.1
    # ningún golpe suena más fuerte que la voz: nivel de los efectos (30 ms) limitado a la mitad del de la voz alta
    if trozos:
        k = int(.03 * SR); niv = lambda y: np.sqrt(np.convolve(y.astype(np.float64) ** 2, np.ones(k) / k, "same").clip(0))
        nv = niv(v); techo = .5 * np.percentile(nv[nv > .02], 95); g = np.minimum(1, techo / np.maximum(niv(x), 1e-6))
        a = int(.02 * SR); g = -np.array([(-g[max(0, i - a):i + a + 64]).max() for i in range(0, n, 64)])  # se adelanta al golpe
        x *= np.convolve(np.interp(np.arange(n), np.arange(len(g)) * 64, g), np.ones(k) / k, "same").astype(np.float32)
    return v + x


def nivel(f):
    """Filtro que deja el sonido en -14 LUFS con ganancia fija (sin bombeo) y picos por debajo de -1,9 dB."""
    g = 0.0
    for _ in range(3):
        af = f"volume={g:.2f}dB,alimiter=limit=0.8:level=false"
        r = subprocess.run([ffmpeg(), "-hide_banner", "-nostats", "-i", str(f), "-af", af + ",ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
        g += -14 - float(r[r.rindex("Integrated loudness"):].split("I:")[1].split("LUFS")[0])
    return f"volume={g:.2f}dB,alimiter=limit=0.8:level=false"


def montar(d, tl, trozos, fr):
    wav, sal = d / "salida/_audio.wav", d / f"salida/{d.name}-1080{'' if tl['voz'] else '-SIN-VOZ'}.mp4"
    S.escribir(wav, pista(d, tl, trozos))
    subprocess.run([ffmpeg(), "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", str(fr / "%05d.jpg"), "-i", str(wav), "-vf", "scale=in_range=pc:out_range=tv,format=yuv420p",
                    "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-maxrate", "9M", "-bufsize", "14M", "-color_range", "tv", "-af", nivel(wav), "-ar", "48000", "-ac", "2", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(sal)], check=True)
    subprocess.run([ffmpeg(), "-y", "-loglevel", "error", "-i", str(sal), "-vf", "scale=540:960", "-crf", "28", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", str(d / f"salida/{d.name}-ligero.mp4")], check=True)
    wav.unlink(); print("listo:", sal, f"{sal.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    d, acc = Path(sys.argv[1]).resolve(), sys.argv[2]
    if acc == "_parte":
        k, m, puerto = map(int, sys.argv[3:6]); tl = json.loads((d / "timeline.json").read_text("utf-8")); n = int(round(tl["duracion"] * FPS))
        capturar(d, tl, [(f"{i:05d}.jpg", i / FPS) for i in range(k, n, m)], d / "salida/_fotogramas", puerto); sys.exit()
    tl, trozos = tiempos(d)
    if acc == "tiempos":
        for f in tl["frases"]: print(f"{f['n']:2d} {f['ini']:6.2f}-{f['fin']:6.2f}  {f['texto']}")
        print("duración", tl["duracion"], "· voz" if tl["voz"] else "· SIN VOZ (estimado)")
    elif acc == "muestras": muestras(d, tl, [float(x) for x in sys.argv[3:]])
    elif acc == "audio": S.escribir(d / "salida/_prueba.wav", pista(d, tl, trozos))
    elif acc == "video": video(d, tl, trozos)
