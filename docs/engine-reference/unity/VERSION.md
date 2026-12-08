# Unity — Version Reference

Last verified: 2026-12-08

| Field | Value |
|-------|-------|
| **Engine Version** | Unity 6.3 LTS — 6000.3.29f1 |
| **Project Pinned** | 2026-12-08 |
| **Last Docs Verified** | 2026-12-08 |
| **Installed at pin time** | NOT DETERMINED — the probe ran in a cloud container with no Unity Hub; the editor lives on the developer's machine |
| **LLM Knowledge Cutoff** | May 2025 (the setup table's floor); training covers up to ~2022.3 LTS |
| **Risk Level** | HIGH — Unity 6.x is past the training baseline |

## Post-cutoff timeline

| Version | Status | Note | Source |
|---------|--------|------|--------|
| 6000.0 (Unity 6.0 LTS) | support ended October 2026 | render graph, Cinemachine 3, linearVelocity renames | https://unity.com/releases/unity-6/support |
| 6000.3 (Unity 6.3 LTS) | **pinned**; supported to December 2027 | URP Compatibility Mode removed | https://unity.com/blog/unity-6-3-lts-is-now-available |
| 6000.6 | newest mainline (6000.6.11f1, 2026-11-26) | not LTS | https://en.wikipedia.org/wiki/Unity_(game_engine) |
| 6000.7 | LTS in beta | no release date | https://devforgeunity.com/which-unity-version-should-you-use/ |

Patch level: Wikipedia lists 6000.3.29f1; another tracker lists 6000.3.26f1 (older snapshot,
https://latestat.com/unity). Use the newest 6000.3.x the Hub offers.

## Agents
Read `breaking-changes.md` and `deprecated-apis.md` before writing Unity code. Anything not in these
files is unverified: check https://docs.unity3d.com/6000.3/Documentation/ before relying on it.
