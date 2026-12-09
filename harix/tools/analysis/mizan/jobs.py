"""MIZAN's per-match work: measure one source match, cache the result, and run many matches in parallel.
Kept out of __main__ so spawned worker processes can import it."""
import glob
import hashlib
import json
import os
import traceback

import numpy as np

from mizan import harix_loader, idsse_loader, metrics, skillcorner_loader


def _code_version():
    """hash of MIZAN's and SCOUT's code: a cached result is stale as soon as a definition changes"""
    h = hashlib.sha1()
    here = os.path.dirname(os.path.abspath(__file__))
    for f in sorted(glob.glob(os.path.join(here, "*.py"))) + [os.path.join(os.path.dirname(here), "scout.py")]:
        h.update(open(f, "rb").read())
    return h.hexdigest()[:12]


CODE_VERSION = _code_version()


def _key(paths):
    h = hashlib.sha1((CODE_VERSION + metrics.grade_key()).encode())
    for p in paths:
        st = os.stat(p)
        h.update(f"{os.path.abspath(p)}:{st.st_size}:{st.st_mtime_ns}".encode())
    return h.hexdigest()[:16]


def cached(cache, paths, compute):
    """compute() -> {"metrics": {...}, "dist": {name: list}}; stored per source files + code version"""
    f = os.path.join(cache, _key(paths) + ".json") if cache else None
    if f and os.path.exists(f):
        return json.load(open(f))
    r = compute()
    if f:
        os.makedirs(cache, exist_ok=True)
        tmp = f + ".tmp"
        json.dump(r, open(tmp, "w"))
        os.replace(tmp, f)       # a killed run never leaves a half-written cache entry
    return r


def measure(load):
    """load() -> Match; returns the cacheable metrics + distributions"""
    m = load()
    kin = metrics.kinematics(m)
    d = metrics.distributions(m, kin)
    return {"metrics": metrics.compute(m, kin), "dist": {k: np.round(v, 3).tolist() for k, v in d.items()}}


def _job(args):
    """one source match -> (group, name, result or None, error); runs in a worker process"""
    group, name, paths, kind, extra, cache, grade = args
    try:
        metrics.set_grade(grade)
        if kind == "skc":
            load = lambda: skillcorner_loader.load(extra, paths[0])
        elif kind == "idsse":
            load = lambda: idsse_loader.load(extra[0], extra[1])
        else:
            load = lambda: harix_loader.load(paths[0], paths[1] if len(paths) > 1 else None)
        return group, name, cached(cache, paths, lambda: measure(load)), None
    except Exception:
        return group, name, None, traceback.format_exc(limit=3)


def _child(fn, job, q):
    q.put(fn(job))


def run_jobs(fn, jobs, n, timeout):
    """fn(job) -> (group, name, result, error) for every job, n at a time, each in its own freshly spawned process
    (a forked worker can inherit a lock held by a library thread and hang forever). A job still running after
    `timeout` seconds is killed and reported as failed; the others carry on. Yields results as they finish."""
    import multiprocessing as mp
    import queue
    import time
    ctx = mp.get_context("spawn")
    pending, running = list(jobs), []
    while pending or running:
        while pending and len(running) < n:
            job = pending.pop(0)
            q = ctx.Queue()
            p = ctx.Process(target=_child, args=(fn, job, q), daemon=True)
            p.start()
            running.append((p, q, job, time.time()))
        time.sleep(0.05)
        for item in list(running):
            p, q, job, t0 = item
            try:
                res = q.get(timeout=0.05)
            except queue.Empty:
                res = None
            if res is not None:
                p.join(5)
                running.remove(item)
                yield res
            elif not p.is_alive():
                running.remove(item)
                yield job[0], job[1], None, f"worker died (exit code {p.exitcode})"
            elif time.time() - t0 > timeout:
                p.kill()
                p.join(5)
                running.remove(item)
                yield job[0], job[1], None, f"timeout after {timeout:.0f} s, killed"
