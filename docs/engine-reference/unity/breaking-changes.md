# Unity — Breaking Changes

Last verified: 2026-12-08. Only what was sourced this run; gaps are written down, not filled.

## 2022.3 LTS → 6000.0 (Unity 6)

| Area | Change | Risk | Source |
|------|--------|------|--------|
| URP | URP 17 introduces the render graph; custom render passes must be rewritten to the render graph API | HIGH | https://docs.unity3d.com/Manual/urp/upgrade-guide-unity-6.html (via search summary) |
| URP | Rendering path without render graph kept as "Compatibility Mode", no longer developed | HIGH | same |
| Physics 2D | Rigidbody2D.velocity → linearVelocity (velocityX/Y → linearVelocityX/Y); isKinematic deprecated for bodyType (6000.0.11f1) | MEDIUM | https://unity.com/ja/releases/editor/whats-new/6000.0.11f1 |
| Physics 3D | Rigidbody.linearVelocity is the documented property; old velocity compiles with an obsolete warning; drag → linearDamping | MEDIUM | https://docs.unity3d.com/ScriptReference/Rigidbody-linearVelocity.html ; the drag rename is from a tutorial source (https://coddy.tech/learn/unity/physics_and_gameplay/velocity), unconfirmed in official notes |
| UI Toolkit | Event handling reorganised and simplified | MEDIUM | https://docs.unity.com/en-us/engine/6000.3/manual/upgrade-guides/upgrade-guide-unity6 (named in the guide's list; details NOT SOURCEABLE this run) |
| Cinemachine | 3.x: namespace Cinemachine → Unity.Cinemachine; CinemachineVirtualCamera and CinemachineFreeLook → CinemachineCamera; pipeline components sit on the camera GameObject | HIGH | https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineUpgradeFrom2.html |
| Input | Input System package is the recommended input for new projects; legacy Input Manager kept for old projects | MEDIUM | https://docs.unity3d.com/Manual/InputLegacy.html |

## 6000.0 → 6000.3

| Area | Change | Risk | Source |
|------|--------|------|--------|
| URP | Compatibility Mode (deprecated in 6.0) removed, stripped from builds by default | HIGH | https://docs.unity.com/en-us/engine/current/manual/whats-new/unity63 |
| URP | ScriptableRendererFeature.SetupRenderPasses deprecated (6.2); use render graph + AddRenderPasses | MEDIUM | https://docs.unity.com/en-us/engine/6000.3/manual/upgrade-guides/upgrade-guide-unity62 |
| Accessibility | AccessibilityNode.selected → invoked; AccessibilityRole no longer a flags enum | LOW | https://docs.unity.com/en-us/engine/current/manual/whats-new/unity63 |
| Netcode | Netcode for GameObjects 1.x deprecated for 2.x | LOW (no networking here) | same |

NOT SOURCEABLE this run — the full 6.3 release notes (not retrieved); 3D PhysX behaviour changes
beyond the renames above.
