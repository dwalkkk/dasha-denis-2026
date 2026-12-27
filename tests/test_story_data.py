"""Regression test for the published story schema, media, and real loopback launcher.

Run: python -B tests/test_story_data.py
Requires Node, Cargo with the project's offline cache, Pillow and either FFmpeg
in PATH or imageio-ffmpeg. Only the local worktree is served or contacted.
"""
from __future__ import annotations

from array import array
from collections import Counter
from contextlib import contextmanager
import json
import math
from pathlib import Path
import re
import shutil
import socket
import subprocess
import sys
import time
from urllib.request import build_opener, ProxyHandler

from PIL import Image, ImageStat

ROOT = Path(__file__).resolve().parents[1]
NO_PROXY = build_opener(ProxyHandler({}))
PREFIX = "/dasha-denis-2026/"
PICTO = re.compile(r"[\U0001f000-\U0001faff\u2600-\u26ff\u2700-\u27bf\ufe0e\ufe0f\u200d\u20e3]")
LEGACY = re.compile(r"Миш[аиыеу]|Медведево|Астрон|Корол[её]в|Красное|(?<![a-z])audi(?![a-z])|misha-dasha|md2026_|(?<![a-z])misha(?![a-z])", re.I)
BANNED = re.compile(
    r"(?<![а-яa-z])(?:[бп]ля(?:д|т|х|ха|дин|ть)?|су[кч][аиу]|мудак|гандон)\b"
    r"|(?:хуй|хуйн|пизд|ху[её][вт]|[её]бан|ебать|ебал|заеб|поеб|наеб|уёб|долбо[её]б|сран[ыь]|говн|мудил)"
    r"|(?<![a-z])(?:fuck\w*|shit\w*|bitch\w*)\b"
    r"|(?:банк(?:овск|омат)|кредит|ипотек|зарплат|квитанц|плат[её]ж|чек из|порно|интим|секс|обнаж[её]н|поссор|скандал|ненавиж)",
    re.I,
)
PHOTO = re.compile(r"media/photos/m(0[1-9]|1[0-2])_([0-9]{2})\.jpg")
VOICE = re.compile(r"media/audio/voice_([0-9]{2})\.(?:m4a|mp3)")


def require(ok, message):
    if not ok:
        raise AssertionError(message)


def exported():
    script = (
        "global.window={};require('./data.js');"
        "if(window.GAME_DATA.chapters!==window.CHAPTERS || "
        "window.GAME_DATA.memories!==window.MEMORIES)process.exit(2);"
        "process.stdout.write(JSON.stringify(window.GAME_DATA));"
    )
    out = subprocess.check_output(["node", "-e", script], cwd=ROOT)
    return json.loads(out.decode("utf-8"))


def ffmpeg():
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        from imageio_ffmpeg import get_ffmpeg_exe
        return get_ffmpeg_exe()
    except ImportError as exc:
        raise RuntimeError("Audio validation needs FFmpeg or imageio-ffmpeg.") from exc


def photo_check(rel):
    p = ROOT / rel
    with Image.open(p) as im:
        require(im.format == "JPEG" and im.mode == "RGB", f"Not RGB JPEG: {rel}")
        require(0 < min(im.size) <= max(im.size) <= 1200, f"Bad dimensions: {rel}")
        require(not im.getexif(), f"Embedded EXIF (privacy/orientation): {rel}")
        im.verify()
    with Image.open(p) as im:
        im.load()  # A valid JPEG header alone cannot establish that the pixels decode.
        require(max(ImageStat.Stat(im.convert("RGB").resize((48, 48))).stddev) > 2, f"Blank: {rel}")


def audio_check(rel, exe):
    p = ROOT / rel
    require(p.stat().st_size > 1000, f"Empty or implausibly short file: {rel}")
    proc = subprocess.run(
        [exe, "-hide_banner", "-nostdin", "-nostats", "-xerror", "-i", str(p),
         "-map", "0:a:0", "-vn", "-ac", "1", "-ar", "16000", "-f", "s16le", "pipe:1"],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True,
    )
    info = proc.stderr.decode("utf-8", "replace")
    profile = r"Audio: aac \(LC\)" if p.suffix == ".m4a" else r"Audio: mp3"
    require(re.search(profile + r"[^\n]*\bmono\b", info), f"Wrong codec/channel layout: {rel}")
    if p.suffix == ".m4a":
        b = p.read_bytes()
        require(b[4:8] == b"ftyp" and 0 < b.find(b"moov") < b.find(b"mdat"), f"Not fast-start MP4: {rel}")
    pcm = array("h")
    pcm.frombytes(proc.stdout)
    if sys.byteorder == "big":
        pcm.byteswap()
    require(4 <= len(pcm) / 16000 <= 24.06, f"Voice outside 4–24 seconds: {rel}")
    rms = math.sqrt(sum(v * v for v in pcm) / max(1, len(pcm)))
    require(rms > 35 and max(abs(x) for x in pcm) > 500, f"Empty or inaudible waveform: {rel}")


@contextmanager
def launcher():
    cmd = ["cargo", "build", "--manifest-path", "tools/Cargo.toml",
           "--offline", "--locked", "--bin", "md-game", "--message-format=json"]
    messages = subprocess.check_output(cmd, cwd=ROOT).decode("utf-8")
    exe = next(j["executable"] for line in messages.splitlines() if line.startswith("{")
               for j in [json.loads(line)] if j.get("executable") and j["target"]["name"] == "md-game")
    # Use an isolated loopback port, never the owner's usual 8105 instance.
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", 0))
        port = probe.getsockname()[1]
    url = f"http://127.0.0.1:{port}"
    proc = subprocess.Popen([exe, "--no-browser", "--port", str(port)], cwd=ROOT,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    try:
        for _ in range(120):
            require(proc.poll() is None, "Test launcher exited before readiness")
            try:
                with NO_PROXY.open(url + "/__dot_build__", timeout=0.5) as res:
                    served_root = Path(json.load(res)["root"])
                    require(served_root.resolve() == ROOT.resolve(), "Unexpected server checkout")
                    break
            except OSError:
                time.sleep(0.05)
        else:
            raise TimeoutError("Loopback launcher did not become ready")
        yield url
    finally:
        if proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait()


def check():
    data = exported()
    sections, memories = data["chapters"], data["memories"]
    require(len(sections) == 12 and 48 <= len(memories) <= 60, "Unexpected album counts")
    require([c["month"] for c in sections] == list(range(1, 13)), "Months out of order")
    require({c["year"] for c in sections} == {2026}, "Not a single 2026 season")
    ep = data["epilogue"]
    require(ep["date"] == "2027-01-02" and "6 лет вместе" in ep["title"]
            and ep["heading"] == "Крепкая семья" and ep.get("letter"), "Separate anniversary missing")
    text = (ROOT / "data.js").read_text("utf-8")
    for pattern in (PICTO, LEGACY, BANNED):
        require(not pattern.search(text), f"Disallowed text near {pattern.search(text)}")
    for obj in [*sections, *memories, ep]:
        require(isinstance(obj.get("videoSlots"), list), f"Missing video slots: {obj.get('id')}")
        for slot in obj["videoSlots"]:
            require(isinstance(slot, dict) and isinstance(slot.get("src"), str)
                    and re.fullmatch(r"media/videos/[a-z0-9_-]+\.mp4", slot["src"])
                    and isinstance(slot.get("title"), str) and slot["title"].strip()
                    and (ROOT / slot["src"]).is_file(), "Invalid or dangling authored video slot")
    ids = {x["id"]: x for x in memories}
    require(len(ids) == len(memories), "Duplicate memory ID")
    pts, clips, linked = [], [], []
    for c in sections:
        m = c["month"]
        names = c["memoryIds"]
        require(c["id"] == m and 4 <= len(names) <= 5 and names[0] == f"leaf-{m:02}", f"Chapter {m}: IDs")
        for i, key in enumerate(names, 1):
            linked.append(key)
            x = ids[key]
            require(x["chapterId"] == m and x["title"].strip() and x["body"].strip(), f"Empty/mislinked: {key}")
            require(len(x["photos"]) == 1, f"Curated memory should have exactly one photo: {key}")
            photo = x["photos"][0]
            match = PHOTO.fullmatch(photo)
            require(match and int(match[1]) == m and int(match[2]) == i, f"Bad photo path/order: {photo}")
            pts.append(photo)
            if "audio" in x:
                require(isinstance(x["audio"], str) and VOICE.fullmatch(x["audio"])
                        and x.get("audioLabel", "").strip(), f"Bad voice attachment: {key}")
                clips.append((m, x["audio"]))
    require(Counter(linked) == Counter(ids.keys()), "Orphan or duplicate chapter link")
    all_audio = [p for _, p in clips]
    require(48 <= len(pts) <= 56 and len(pts) == len(set(pts)), "Duplicate or missing JPEGs")
    require(10 <= len(clips) <= 12 and len(set(m for m, _ in clips)) == len(clips), "Voices must span distinct months")
    require(len(all_audio) == len(set(all_audio)), "Duplicate voice")
    require(sorted(int(VOICE.fullmatch(p)[1]) for p in all_audio) == list(range(1, len(clips) + 1)), "Voice sequence")
    for directory, expected in (("photos", pts), ("audio", all_audio)):
        actual = {f.relative_to(ROOT).as_posix() for f in (ROOT / "media" / directory).rglob("*") if f.is_file()}
        if directory == "photos":
            actual -= {"media/photos/proposal_1.jpg", "media/photos/proposal_2.jpg"}
        require(actual == set(expected), f"Unreferenced/missing files in media/{directory}")
    for p in pts:
        photo_check(p)
    exe = ffmpeg()
    for p in all_audio:
        audio_check(p, exe)
    with launcher() as base:
        for prefix in ("/", PREFIX):
            for rel in pts + all_audio:
                mime = "image/jpeg" if rel.endswith(".jpg") else "audio/mp4" if rel.endswith(".m4a") else "audio/mpeg"
                with NO_PROXY.open(base + prefix + rel, timeout=5) as res:
                    require(res.status == 200 and res.headers.get_content_type() == mime, f"HTTP/MIME for {rel}")
                    require(res.read() == (ROOT / rel).read_bytes(), f"Server returned different bytes: {rel}")
    print(f"PASS: 12 chapters; {len(memories)} linked memories, {len(pts)} JPEGs, {len(clips)} decoded mono voices; "
          f"{2*(len(pts)+len(clips))} HTTP 200 byte/MIME checks from md-game; valid video-slot arrays; separate 2027 anniversary.")


if __name__ == "__main__":
    check()
