#!/usr/bin/env python3
"""Tabulate load times from the instance's launch logs.

Reads logs/latest.log and every rotated logs/YYYY-MM-DD-N.log.gz (not the debug
logs) and prints one row per launch, oldest first:

  startup   ModernFix's "Game took N seconds to start", from launch to title screen.
  datapack  ModernFix's "Initial datapack load took N s", the first world's reload.
  join      "Starting integrated minecraft server" to "<player> joined the game".
  spawn     Vanilla's "Time elapsed: N ms" for preparing the spawn area. This mostly
            depends on whether the chunks are already generated, so it is not a
            fair comparison between a new world and an old one.
  emi       The first EMI reload after joining, from EMI Accelerator's
            "ReloadWorker.run() RETURN: ... totalTime=Nms". A cache hit is much
            faster than a miss, so the cache column says which one it was. Any mod
            list change invalidates the cache, so compare a miss with a miss.
  mods      Number of "Found mod file" lines.

Columns are blank when a launch never reached that point (crashed, or quit at the
title screen). Pass mod ids to flag their presence per launch, for example
`python chunkbound_info/tools/load_times.py jei` adds a "jei" column. The summary
at the end gives medians for launches with and without the first flagged mod.
"""
import glob
import gzip
import os
import re
import statistics
import sys

LOG_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "logs")

STARTUP = re.compile(r"Game took ([\d.]+) seconds to start")
DATAPACK = re.compile(r"Initial datapack load took ([\d.]+) s")
SPAWN = re.compile(r"Time elapsed: (\d+) ms")
EMI = re.compile(r"ReloadWorker\.run\(\) RETURN: cacheHit=(\w+), totalTime=(\d+)ms")
SERVER_START = re.compile(r"Starting integrated minecraft server")
JOINED = re.compile(r"\w+ joined the game")
STAMP = re.compile(r"^\[(\d{2}\w{3}\d{4}) (\d{2}):(\d{2}):(\d{2})\.(\d{3})\]")
MOD_FILE = re.compile(r'Found mod file "([^"]+)"')


def seconds(line):
    m = STAMP.match(line)
    if not m:
        return None, None
    h, mi, s, ms = (int(x) for x in m.groups()[1:])
    return m.group(1), h * 3600 + mi * 60 + s + ms / 1000


def read_lines(path):
    opener = gzip.open if path.endswith(".gz") else open
    with opener(path, "rt", encoding="utf-8", errors="replace") as f:
        return f.readlines()


def parse(path, flags):
    row = {"log": os.path.basename(path), "mods": 0, "files": []}
    server_start = None
    for line in read_lines(path):
        if "started" not in row:
            day, t = seconds(line)
            if day:
                row["started"] = "%s %02d:%02d" % (day, t // 3600, t % 3600 // 60)
        m = MOD_FILE.search(line)
        if m:
            row["mods"] += 1
            row["files"].append(m.group(1).lower())
            continue
        if "startup" not in row and (m := STARTUP.search(line)):
            row["startup"] = float(m.group(1))
        elif "datapack" not in row and (m := DATAPACK.search(line)):
            row["datapack"] = float(m.group(1))
        elif "spawn" not in row and (m := SPAWN.search(line)):
            row["spawn"] = int(m.group(1)) / 1000
        elif "emi" not in row and (m := EMI.search(line)):
            row["emi"] = int(m.group(2)) / 1000
            row["cache"] = "hit" if m.group(1) == "true" else "miss"
        elif server_start is None and SERVER_START.search(line):
            server_start = seconds(line)[1]
        elif server_start is not None and "join" not in row and JOINED.search(line):
            end = seconds(line)[1]
            if end is not None:
                row["join"] = round((end - server_start) % 86400, 1)
    for flag in flags:
        row[flag] = "yes" if any(f.startswith(flag) for f in row["files"]) else ""
    return row


def launch_order(path):
    name = os.path.basename(path)
    if name == "latest.log":
        return ("9999", 0)
    m = re.match(r"(\d{4}-\d{2}-\d{2})-(\d+)\.log\.gz$", name)
    return (m.group(1), int(m.group(2))) if m else ("0000", 0)


def main():
    flags = [a.lower() for a in sys.argv[1:]]
    paths = [p for p in glob.glob(os.path.join(LOG_DIR, "*.log.gz")) if not os.path.basename(p).startswith("debug")]
    paths.append(os.path.join(LOG_DIR, "latest.log"))
    rows = [parse(p, flags) for p in sorted(paths, key=launch_order) if os.path.exists(p)]

    cols = ["log", "started", "mods", "startup", "datapack", "join", "spawn", "emi", "cache"] + flags
    print("  ".join("%-17s" % c if c == "log" else "%-15s" % c if c == "started" else "%8s" % c for c in cols))
    for r in rows:
        cells = []
        for c in cols:
            v = r.get(c, "")
            if isinstance(v, float):
                v = "%.1f" % v
            cells.append("%-17s" % v if c == "log" else "%-15s" % v if c == "started" else "%8s" % v)
        print("  ".join(cells))

    if flags:
        flag = flags[0]
        print("\nMedians (seconds), launches that reached each point:")
        for label, group in (("with " + flag, [r for r in rows if r[flag]]), ("without " + flag, [r for r in rows if not r[flag]])):
            parts = []
            for c in ("startup", "datapack", "join"):
                vals = [r[c] for r in group if c in r]
                parts.append("%s %s (n=%d)" % (c, "%.1f" % statistics.median(vals) if vals else "-", len(vals)))
            misses = [r["emi"] for r in group if r.get("cache") == "miss"]
            parts.append("emi(cache miss) %s (n=%d)" % ("%.1f" % statistics.median(misses) if misses else "-", len(misses)))
            print("  %-14s %s" % (label, ", ".join(parts)))


if __name__ == "__main__":
    main()
