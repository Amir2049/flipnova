import glob
import os

import pytest

from mizan import idsse_loader

ROOT = os.environ.get("IDSSE_DIR", "/tmp/claude-0/-home-user-flipnova/9f0c370b-18f3-5259-afaa-b86d9ea1ddc1/scratchpad/idsse")
HAVE = bool(glob.glob(os.path.join(ROOT, "DFL_04_03_positions_raw_observed_*J03WMX.xml")))


@pytest.mark.skipif(not HAVE, reason="IDSSE data not downloaded (mizan/fetch_data.sh)")
def test_idsse_one_match():
    m = idsse_loader.load("J03WMX", ROOT)
    assert m.hz == 25.0
    assert set(m.period[m.period > 0]) == {1, 2}
    assert len(m.pos) >= 22
    kinds = [e.kind for e in m.events]
    assert kinds.count("pass") >= 500 and kinds.count("shot") >= 10
    assert "foul" in kinds and "corner" in kinds and "aerial" in kinds
    assert 85 < m.minutes < 100
    assert len(m.passes) >= 400
    # positions are metres on the centred pitch
    import numpy as np
    xs = np.concatenate([a[:, 0] for a in m.pos.values()])
    assert np.nanmax(np.abs(xs)) < 60
