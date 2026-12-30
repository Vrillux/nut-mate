#!/usr/bin/env python3
"""Avvia OrcaSlicer in una cartella dati nuova con il plugin già installato e controlla che i pezzi arrivino sul piatto.

Uso: python3 prova.py CARTELLA_DATI CARTELLA_RISULTATI comando di OrcaSlicer…
"""
import json
import os
import pathlib
import shutil
import subprocess
import sys
import time

HERE = pathlib.Path(__file__).resolve().parent
NEEDED = ("permessi", "pronto", "consegna", "accenti", "pagina", "fine")
LIMIT = int(os.environ.get("NUT_MATE_LIMIT", 540))  # secondi


def prepare(data):
    plugin = data / "orca_plugins" / "nut-mate"
    plugin.mkdir(parents=True)
    code = (HERE / "nut_mate_any.py").read_text(encoding="utf-8") + (HERE / "in_orca.py").read_text(encoding="utf-8")
    (plugin / "nut_mate_any.py").write_bytes(code.encode())
    none = {k: [] for k in ("fs_read", "fs_readwrite", "network_http", "network_socket", "process", "events")}
    (plugin / ".install_state.json").write_text(json.dumps({
        "installed_from": "local", "installed_version": "1.3.1", "plugin_name": "nut-mate", "enabled": True,
        "permissions": {**none, "threading": False, "full_access": False}, "capabilities": []}))
    # una stampante già scelta: così non compare la guida del primo avvio
    (data / "OrcaSlicer.conf").write_text(json.dumps({
        "app": {"language": "en_US", "region": "Others", "stealth_mode": "true", "show_splash_screen": "false",
                "show_daily_tips": "false", "show_hints": "false", "sync_user_preset": "false", "single_instance": "false",
                "version_check_url": "http://127.0.0.1:9/"},
        "models": [{"vendor": "Custom", "model": "Generic Klipper Printer", "nozzle_diameter": "\"0.4\""}],
        "presets": {"machine": "MyKlipper 0.4 nozzle", "process": "0.20mm Standard @MyKlipper", "filaments": ["Generic PLA @System"]}}))


def picture(path):
    """Una foto dello schermo, se si può: serve a capire cosa è successo."""
    if sys.platform == "win32":
        code = ("Add-Type -AssemblyName System.Windows.Forms,System.Drawing;$b=[Windows.Forms.Screen]::PrimaryScreen.Bounds;"
                "$i=New-Object Drawing.Bitmap $b.Width,$b.Height;[Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$i.Size);"
                f"$i.Save('{path}')")
        command = ["powershell", "-NoProfile", "-Command", code]
    elif sys.platform == "linux":
        command = ["import", "-window", "root", str(path)]
    else:
        return
    try:
        subprocess.run(command, timeout=40, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except (OSError, subprocess.TimeoutExpired):
        pass


def note(ok, title, text):
    """Una riga nella pagina dei risultati di GitHub."""
    text = text[:3000].replace("%", "%25").replace("\r", "").replace("\n", "%0A")
    print(f"::{'notice' if ok else 'error'} title={title}::{text}", flush=True)


def stop(process):
    if process.poll() is None:
        if sys.platform == "win32":  # anche i processi della pagina
            subprocess.run(["taskkill", "/T", "/F", "/PID", str(process.pid)], stdout=subprocess.DEVNULL)
        else:
            process.terminate()
        try:
            process.wait(20)
        except subprocess.TimeoutExpired:
            process.kill()


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    data, out, command = pathlib.Path(sys.argv[1]).resolve(), pathlib.Path(sys.argv[2]).resolve(), sys.argv[3:]
    if data.exists():
        sys.exit(f"{data} esiste già: serve una cartella nuova")
    out.mkdir(parents=True, exist_ok=True)
    prepare(data)
    results, log = {}, open(out / "orca.txt", "wb")
    start = shot = time.monotonic()
    env = {k: v for k, v in os.environ.items() if not k.upper().startswith("PYTHON")}  # OrcaSlicer ha il suo Python
    process = subprocess.Popen(command, stdout=log, stderr=subprocess.STDOUT, env=env)
    crashed = None
    while time.monotonic() - start < LIMIT and "fine" not in results and "guasto" not in results:
        time.sleep(2)
        for file in (data / "orca_plugins").rglob("esito.jsonl"):
            for line in file.read_text(encoding="utf-8").splitlines():
                item = json.loads(line)
                if item["step"] not in results:
                    results[item["step"]] = item
                    print(f"{time.monotonic() - start:4.0f} s", line, flush=True)
                    picture(out / f"{len(results)}-{item['step'].replace(' ', '-')}.png")
        if process.poll() is not None:
            crashed = process.returncode
            break
        if time.monotonic() - shot > 60:
            shot = time.monotonic()
            picture(out / f"secondo-{shot - start:.0f}.png")
    stop(process)
    log.close()
    for file in list((data / "log").glob("*")) if (data / "log").is_dir() else []:
        shutil.copy(file, out)

    for step in NEEDED:
        item = results.get(step)
        note(bool(item and item["ok"]), step, json.dumps(item, ensure_ascii=False) if item else "non arrivato")
    for step in ("guasto", "nella pagina", "timer"):
        if step in results:
            note(results[step]["ok"], step, json.dumps(results[step], ensure_ascii=False))
    if crashed is not None:
        note(False, "OrcaSlicer si è chiuso da solo", f"codice {crashed}")
    good = crashed is None and all(results.get(s, {}).get("ok") for s in NEEDED)
    if not good:
        lines = []
        for file in sorted(out.glob("*.log*")) + [out / "orca.txt"]:
            lines += [l for l in file.read_text(encoding="utf-8", errors="replace").splitlines()
                      if any(w in l.lower() for w in ("plugin", "python", "error", "other instance", "opengl", "glx"))]
        note(False, "ultime righe utili di OrcaSlicer", "\n".join(l[-300:] for l in lines[-25:]) or "nessuna")
    sys.exit(0 if good else 1)


if __name__ == "__main__":
    main()
