import os, sys
import numpy as np
import pytest
cv2 = pytest.importorskip("cv2")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "harix", "tools", "look"))
import grassfeel  # noqa: E402


def frame(bands, noise, seed=0):
    h, w = 720, 1280
    x = np.arange(w, dtype=np.float32)
    base = np.array([60, 140, 110], np.float32)  # BGR grass
    k = 1 + bands * np.sin(2 * np.pi * x / 120.0)
    im = base[None, None, :] * k[None, :, None] * np.ones((h, 1, 1), np.float32)
    im += np.random.default_rng(seed).normal(0, noise, (h, w, 1))
    return np.clip(im, 0, 255).astype(np.uint8)


def test_clean_bands_are_coherent_and_noise_is_grain():
    banded = grassfeel.stats(frame(0.06, 0.0))
    noisy = grassfeel.stats(frame(0.0, 8.0))
    assert banded is not None and noisy is not None
    assert banded["coh"] > 0.9
    assert banded["broad"] > 5 * noisy["broad"]
    assert noisy["grain"] > 5 * banded["grain"]
    assert abs(banded["rgb"][1] - 140) < 6
