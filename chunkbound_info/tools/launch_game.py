"""Launch this instance without the CurseForge app, for testing.

Builds the same java command the Minecraft launcher builds, from the version
JSONs in CurseForge's Install folder, and starts the game in OFFLINE mode under
a test name. No account, token or password is read or needed: singleplayer works
offline, multiplayer and skins do not.

    python -I chunkbound_info/tools/launch_game.py                 # title screen
    python -I chunkbound_info/tools/launch_game.py --world "New World"
    python -I chunkbound_info/tools/launch_game.py --dry-run       # print the command

--world joins that save straight away (vanilla's quick play). The offline player
has its own UUID, so in an existing world it arrives as a new player and leaves
the real player's inventory alone. Output goes to logs/latest.log as usual.

Refuses to start while another game is running from this folder, since both
would write the same logs, options and saves.
"""

import argparse
import hashlib
import json
import os
import subprocess
import sys
import uuid
import zipfile
from pathlib import Path

GAME_DIR = Path(__file__).resolve().parents[2]
INSTALL = GAME_DIR.parents[1] / "Install"
LIBS = INSTALL / "libraries"
JAVA = INSTALL / "java" / "java-runtime-delta" / "bin" / "javaw.exe"
NATIVES = GAME_DIR / "local" / "natives"


def latest_neoforge():
    """The NeoForge version the last real launch used, from logs/latest.log."""
    log = GAME_DIR / "logs" / "latest.log"
    if log.exists():
        head = log.open(encoding="utf-8", errors="replace").readline()
        if "--version, " in head:
            return head.split("--version, ", 1)[1].split(",", 1)[0]
    found = sorted(p.name for p in (INSTALL / "versions").glob("neoforge-21.1.*"))
    return found[-1]


def rule_ok(rules):
    """Mojang argument rules for Windows x64, with no launcher features on."""
    allowed = False
    for r in rules:
        if "features" in r:
            return False
        os_rule = r.get("os", {})
        match = os_rule.get("name", "windows") == "windows" and os_rule.get("arch", "x64") != "x86"
        if match:
            allowed = r["action"] == "allow"
    return allowed


def flatten(args):
    out = []
    for a in args:
        if isinstance(a, str):
            out.append(a)
        elif rule_ok(a.get("rules", [])):
            v = a["value"]
            out.extend(v if isinstance(v, list) else [v])
    return out


def lib_path(lib):
    art = lib.get("downloads", {}).get("artifact")
    if art and art.get("path"):
        return LIBS / art["path"]
    group, name, ver, *cls = lib["name"].split(":")
    file = f"{name}-{ver}" + (f"-{cls[0]}" if cls else "") + ".jar"
    return LIBS / group.replace(".", "/") / name / ver / file


def libraries(versions):
    """Child version's libraries win over the parent's, keyed on group:name[:classifier]."""
    seen, paths = set(), []
    for v in versions:
        for lib in v.get("libraries", []):
            if lib.get("rules") and not rule_ok(lib["rules"]):
                continue
            parts = lib["name"].split(":")
            key = ":".join(parts[:2] + parts[3:])
            if key in seen:
                continue
            seen.add(key)
            paths.append(lib_path(lib))
    return paths


def game_running():
    ps = ("Get-CimInstance Win32_Process -Filter \"Name='java.exe' OR Name='javaw.exe'\" "
          "| ForEach-Object { $_.CommandLine }")
    out = subprocess.run(["powershell", "-NoProfile", "-Command", ps],
                         capture_output=True, text=True).stdout
    return any("--gameDir" in line and str(GAME_DIR).lower() in line.lower() for line in out.splitlines())


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--world", help="save folder name to join on start")
    ap.add_argument("--name", default="ClaudeTest", help="offline player name")
    ap.add_argument("--version", help="NeoForge version folder (default: the last one used)")
    ap.add_argument("--memory", default="8992m", help="-Xmx, as CurseForge sets it")
    ap.add_argument("--width", type=int, default=1600)
    ap.add_argument("--height", type=int, default=900)
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()

    if a.world and not (GAME_DIR / "saves" / a.world).is_dir():
        sys.exit(f"No save named {a.world!r} in saves/")
    if not a.dry_run and game_running():
        sys.exit("A game is already running from this folder; close it first.")

    vname = a.version or latest_neoforge()
    child = json.load(open(INSTALL / "versions" / vname / f"{vname}.json", encoding="utf-8"))
    parent_id = child["inheritsFrom"]
    parent = json.load(open(INSTALL / "versions" / parent_id / f"{parent_id}.json", encoding="utf-8"))

    # The launcher adds the child version's own jar (a copy of the vanilla client),
    # which BootstrapLauncher then drops through -DignoreList; NeoForge loads the
    # patched game from libraries/. Adding the parent's 1.21.1.jar instead would
    # put a second, unignored copy of every vanilla class on the classpath.
    cp = libraries([child, parent]) + [INSTALL / "versions" / vname / f"{vname}.jar"]
    missing = [str(p) for p in cp if not p.exists()]
    if missing:
        sys.exit("Missing files, launch once from CurseForge to download them:\n  " + "\n  ".join(missing[:10]))

    # LWJGL can extract its own natives, but the launcher pre-extracts them; do the same.
    NATIVES.mkdir(parents=True, exist_ok=True)
    for p in cp:
        if "natives-windows" in p.name and "arm64" not in p.name and "x86" not in p.name:
            with zipfile.ZipFile(p) as z:
                for n in z.namelist():
                    if n.endswith(".dll") and not (NATIVES / Path(n).name).exists():
                        (NATIVES / Path(n).name).write_bytes(z.read(n))

    offline_uuid = uuid.UUID(bytes=hashlib.md5(f"OfflinePlayer:{a.name}".encode()).digest(), version=3)
    subs = {
        "${natives_directory}": str(NATIVES),
        "${launcher_name}": "chunkbound-test",
        "${launcher_version}": "1",
        "${classpath}": os.pathsep.join(str(p) for p in cp),
        "${classpath_separator}": os.pathsep,
        "${library_directory}": str(LIBS),
        "${version_name}": vname,
        "${auth_player_name}": a.name,
        "${game_directory}": str(GAME_DIR),
        "${assets_root}": str(INSTALL / "assets"),
        "${assets_index_name}": parent["assetIndex"]["id"],
        "${auth_uuid}": offline_uuid.hex,
        "${auth_access_token}": "0",
        "${clientid}": "0",
        "${auth_xuid}": "0",
        "${user_type}": "legacy",
        "${version_type}": "release",
    }

    def sub(s):
        for k, v in subs.items():
            s = s.replace(k, v)
        return s

    jvm = [f"-Xmx{a.memory}", "-Xms256m", "-Duser.language=en", "-Duser.country=US",
           "-Dfml.ignorePatchDiscrepancies=true", "-Dfml.ignoreInvalidMinecraftCertificates=true"]
    jvm += [sub(x) for x in flatten(parent["arguments"]["jvm"]) + flatten(child["arguments"]["jvm"])]
    game = [sub(x) for x in flatten(parent["arguments"]["game"]) + flatten(child["arguments"]["game"])]
    game += ["--width", str(a.width), "--height", str(a.height)]
    if a.world:
        game += ["--quickPlaySingleplayer", a.world]

    cmd = [str(JAVA)] + jvm + [child["mainClass"]] + game
    if a.dry_run:
        print(subprocess.list2cmdline(cmd).replace(subs["${classpath}"], "<classpath>"))
        return
    flags = subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP
    proc = subprocess.Popen(cmd, cwd=GAME_DIR, creationflags=flags,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, stdin=subprocess.DEVNULL)
    print(f"Started {vname} as {a.name} (pid {proc.pid}); watch logs/latest.log")


if __name__ == "__main__":
    main()
