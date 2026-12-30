

# ---------------------------------------------------------------------------------------------------------------------
# Solo per la prova: queste righe vengono aggiunte in coda al plugin vero. Aspettano che OrcaSlicer sia pronto, mandano
# dei pezzi con "Aggiungi al piatto" e contano gli oggetti nel progetto. L'esito va in esito.jsonl, che legge prova.py.
import ctypes as _c
import struct as _struct
import threading as _threading
import time as _time
import traceback as _traceback

_keep = []  # le funzioni date al sistema devono restare in memoria
_opened = []
_WAIT = float(os.environ.get("NUT_MATE_WAIT", 60))


def show_folder(folder):  # al posto di quella vera: qui basta sapere che è stata chiamata
    _opened.append(folder)


if sys.platform == "darwin":  # sul Mac si collauda solo la prova: niente deve arrivare all'OrcaSlicer già aperto
    def add_to_plate(path):
        return False


def _every(ms, work):
    """Chiama work ogni ms millisecondi nel filo principale di OrcaSlicer, come fanno i messaggi della pagina."""
    if sys.platform == "win32":
        kind = _c.WINFUNCTYPE(None, _c.c_void_p, _c.c_uint32, _c.c_size_t, _c.c_uint32)
        call = kind(lambda *_: work())
        timer = _c.WinDLL("user32").SetTimer
        timer.argtypes, timer.restype = (_c.c_void_p, _c.c_size_t, _c.c_uint32, kind), _c.c_size_t
        ok = timer(None, 0, ms, call)
    elif sys.platform == "darwin":
        cf = _c.CDLL("/System/Library/Frameworks/CoreFoundation.framework/CoreFoundation")
        kind = _c.CFUNCTYPE(None, _c.c_void_p, _c.c_void_p)
        call = kind(lambda *_: work())
        cf.CFAbsoluteTimeGetCurrent.restype = _c.c_double
        cf.CFRunLoopTimerCreate.argtypes = (_c.c_void_p, _c.c_double, _c.c_double, _c.c_ulong, _c.c_long, kind, _c.c_void_p)
        cf.CFRunLoopTimerCreate.restype = cf.CFRunLoopGetMain.restype = _c.c_void_p
        cf.CFRunLoopAddTimer.argtypes = (_c.c_void_p, _c.c_void_p, _c.c_void_p)
        ok = cf.CFRunLoopTimerCreate(None, cf.CFAbsoluteTimeGetCurrent() + 1, ms / 1000, 0, 0, call, None)
        cf.CFRunLoopAddTimer(cf.CFRunLoopGetMain(), ok, _c.c_void_p.in_dll(cf, "kCFRunLoopCommonModes"))
    else:
        kind = _c.CFUNCTYPE(_c.c_int, _c.c_void_p)
        call = kind(lambda *_: (work(), 1)[1])
        add = _c.CDLL("libglib-2.0.so.0").g_timeout_add
        add.argtypes, add.restype = (_c.c_uint, kind, _c.c_void_p), _c.c_uint
        ok = add(ms, call, None)
    _keep.append(call)
    return bool(ok)


def _cube(side):
    """STL binario di un cubo."""
    p = [(x * side, y * side, z * side) for x in (0, 1) for y in (0, 1) for z in (0, 1)]
    quads = ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))
    tris = [t for a, b, c, d in quads for t in ((a, b, c), (a, c, d))]
    return bytes(80) + _struct.pack("<I", 12) + b"".join(_struct.pack("<12fH", 0, 0, 0, *p[a], *p[b], *p[c], 0) for a, b, c in tris)


# Nella pagina: segnala gli errori e preme "Aggiungi al piatto" finché il pezzo è pronto, una volta sola.
_CLICK = """<script>
(function () {
  function say(o) { if (window.orca) window.orca.postMessage(Object.assign({ type: 'prova' }, o)); }
  window.addEventListener('error', function (e) { say({ error: String(e.message) + ' ' + (e.lineno || '') }); });
  window.addEventListener('unhandledrejection', function (e) { say({ error: String(e.reason) }); });
  window.addEventListener('load', function () {
    var c = document.createElement('canvas');
    say({ ready: navigator.userAgent, webgl: !!(c.getContext('webgl2') || c.getContext('webgl')) });
  });
  var tries = 0, timer = setInterval(function () {
    var b = document.getElementById('plate'), m = document.getElementById('msg');
    if (!b || !m) return;
    if (m.textContent) { clearInterval(timer); say({ clicked: tries, text: m.textContent }); return; }
    tries++; b.click();
  }, 1500);
})();
</script>"""


class _Prova:
    def __init__(self, page, root):
        self.page, self.root, self.posted, self.window = page, root, [], None
        page.post_message = self.answer
        self.steps = self.run()

    def say(self, step, **data):
        with open(os.path.join(self.root, "esito.jsonl"), "a", encoding="utf-8") as f:
            f.write(json.dumps({"step": step, **data}, ensure_ascii=False) + "\n")

    def answer(self, message):
        self.posted.append(message)
        if self.window:
            self.window.post(message)

    def tick(self):
        if not self.steps:
            return
        steps, self.steps = self.steps, None  # niente rientri se OrcaSlicer apre una finestra mentre lavoriamo
        try:
            next(steps)
            self.steps = steps
        except StopIteration:
            pass
        except Exception:
            self.say("guasto", ok=False, text=_traceback.format_exc()[-1500:])

    def objects(self):
        out = []
        for o in orca.host.model().objects():
            out.append({"name": o.name, "facets": o.facets_count()})
        return out

    def until(self, check, seconds):
        end = _time.monotonic() + seconds
        while _time.monotonic() < end:
            if check():
                return True
            yield
        return False

    def pause(self, seconds):
        yield from self.until(lambda: False, seconds)

    def expect(self, step, before, facets, sent):
        """Un oggetto in più, uno solo, con i triangoli giusti; nessuna cartella aperta."""
        arrived = yield from self.until(lambda: len(self.objects()) > before, _WAIT)
        yield from self.pause(4)
        now = self.objects()
        ok = bool(sent and arrived and len(now) == before + 1 and now[-1]["facets"] == facets and not _opened)
        self.say(step, ok=ok, sent=sent, before=before, now=now, facets=facets, folder=len(_opened))
        _opened.clear()

    def run(self):
        ready = yield from self.until(self.is_ready, 180)
        yield from self.pause(8)
        info = {k: v for k, v in orca.host.app_info().items() if k in ("version", "mode", "language")}
        self.say("pronto", ok=ready, info=info, gl=orca.host.gl_info(), objects=self.objects(), thread=_threading.get_native_id())

        # 1: un cubo, con gli stessi messaggi che manda la pagina
        before = len(self.objects())
        data = base64.b64encode(_cube(20)).decode()
        self.page.on_message({"type": "chunk", "index": 0, "last": True, "target": "plate", "name": "nut-mate.stl", "data": data})
        yield from self.expect("consegna", before, 12, self.posted[-1:] == [{"type": "added", "name": "nut-mate.stl"}])

        # 2: un percorso con spazi, accenti e altri alfabeti, come il nome utente di molte persone
        before = len(self.objects())
        path = os.path.join(self.page.folder("plate", "José è 日本"), "nut-mate.stl")
        with open(path, "wb") as f:
            f.write(_cube(15))
        yield from self.expect("accenti", before, 12, add_to_plate(path))

        # 3: la pagina vera, che genera il pezzo e preme il pulsante
        before, self.posted, seen = len(self.objects()), [], []

        def on_message(message):
            if isinstance(message, dict) and message.get("type") == "prova":
                seen.append(message)
            else:
                self.page.on_message(message)

        html = self.page.get_ui()
        head = html.index("<head>") + 6
        self.window = orca.host.ui.create_window(html[:head] + _CLICK + html[head:], "nut-mate", 1100, 760, on_message=on_message)
        yield from self.until(lambda: any(m.get("type") in ("added", "saved", "error") for m in self.posted), 120)
        path = os.path.join(self.page.folder("plate"), "nut-mate.stl")
        facets = (os.path.getsize(path) - 84) // 50 if self.posted else 0
        yield from self.expect("pagina", before, facets, self.posted[-1:] == [{"type": "added", "name": "nut-mate.stl"}])
        self.say("nella pagina", ok=True, seen=seen, posted=self.posted)

        yield from self.pause(10)  # OrcaSlicer deve restare aperto e rispondere
        self.say("fine", ok=True, objects=len(self.objects()))

    def is_ready(self):
        try:
            self.objects()
            return orca.host.gl_info() is not None
        except RuntimeError:
            return False


_get_icon = NutMatePage.get_icon


def _start(self):
    """OrcaSlicer chiede l'icona quando crea la scheda: è il primo momento in cui il plugin è attivo."""
    icon = _get_icon(self)
    if not _keep:
        root = orca.host.plugin.storage()

        def folder(self, *sub):
            path = os.path.join(root, *sub)
            os.makedirs(path, exist_ok=True)
            return path

        NutMatePage.folder = folder
        prova = _Prova(self, root)
        # qui valgono i permessi dei plugin: la consegna non deve farli scattare (il file non esiste, OrcaSlicer lo ignora)
        try:
            text = {"win32": send_windows, "linux": send_linux}.get(sys.platform, add_to_plate)(os.path.join(root, "non-esiste.stl"))
            prova.say("permessi", ok=True, text=repr(text))
        except Exception as exc:
            prova.say("permessi", ok=False, text=repr(exc))
        prova.say("timer", ok=_every(500, prova.tick), thread=_threading.get_native_id())
    return icon


NutMatePage.get_icon = _start
