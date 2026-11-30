#!/usr/bin/env python3
"""Refait un tirage Dip Duck de façon indépendante (même règle que public/tirage.js).

Usage :
    python tools/verifier-tirage.py dipduckinleonida
    python tools/verifier-tirage.py public/tirages/dipduckinleonida.json

Règle :
  1. participants triés par pseudo en minuscules (ordre des caractères), numérotés à partir de 0 ;
  2. B = premier bloc de Robinhood Chain dont l'horodatage est >= drawAt ;
  3. gagnant i : bloc B + i, numéro = int(empreinte) % (participants restants), puis on retire le gagnant.

Lecture seule (aucune clé, aucun portefeuille), bibliothèque standard uniquement.
"""
import json
import sys
import urllib.request
from datetime import datetime
from pathlib import Path

RPC = "https://rpc.mainnet.chain.robinhood.com"
ROOT = Path(__file__).resolve().parent.parent


def rpc(method, params):
    body = json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params}).encode()
    req = urllib.request.Request(RPC, data=body, headers={"content-type": "application/json", "user-agent": "dipduck-verifier"})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.load(r)
    if "error" in data:
        raise RuntimeError(data["error"])
    return data["result"]


_cache = {}


def block(n):
    if n != "latest" and n in _cache:
        return _cache[n]
    b = rpc("eth_getBlockByNumber", ["latest" if n == "latest" else hex(n), False])
    if b is None:
        return None
    out = {"number": int(b["number"], 16), "timestamp": int(b["timestamp"], 16), "hash": b["hash"]}
    if n != "latest":
        _cache[n] = out
    return out


def first_block_at_or_after(ts):
    latest = block("latest")
    if latest["timestamp"] < ts:
        return None
    hi, step = latest["number"], 1024
    lo = max(0, hi - step)
    while lo > 0 and block(lo)["timestamp"] >= ts:
        hi, step = lo, step * 2
        lo = max(0, hi - step)
    if block(lo)["timestamp"] >= ts:
        return lo
    while hi - lo > 1:
        mid = (lo + hi) // 2
        if block(mid)["timestamp"] >= ts:
            hi = mid
        else:
            lo = mid
    return hi


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    arg = sys.argv[1]
    path = Path(arg) if arg.endswith(".json") else ROOT / "public" / "tirages" / f"{arg}.json"
    draw = json.loads(path.read_text(encoding="utf-8"))
    people = sorted(draw["participants"], key=lambda p: p["handle"].lower())
    ts = int(datetime.fromisoformat(draw["drawAt"].replace("Z", "+00:00")).timestamp())
    print(f"Tirage : {draw['id']}  |  heure : {draw['drawAt']}  |  gagnants : {draw['winners']}")
    print("Liste triée :")
    for i, p in enumerate(people):
        print(f"  #{i}  @{p['handle']}")
    b0 = first_block_at_or_after(ts)
    if b0 is None:
        print("\nL'heure du tirage n'est pas encore passée : aucun bloc à lire pour l'instant.")
        return
    remaining = list(people)
    for i in range(min(draw["winners"], len(remaining))):
        b = block(b0 + i)
        n = len(remaining)
        r = int(b["hash"], 16) % n
        w = remaining.pop(r)
        print(f"\nGagnant {i + 1} : bloc {b['number']}  empreinte {b['hash']}")
        print(f"  {n} participants restants -> empreinte mod {n} = {r} -> @{w['handle']}")


if __name__ == "__main__":
    main()
