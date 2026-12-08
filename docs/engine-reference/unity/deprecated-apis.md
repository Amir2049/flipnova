# Unity — Deprecated APIs

Last verified: 2026-12-08

| Don't use | Use | Since | Source |
|-----------|-----|-------|--------|
| Rigidbody.velocity | Rigidbody.linearVelocity | 6000.0 | https://docs.unity3d.com/ScriptReference/Rigidbody-linearVelocity.html |
| Rigidbody.drag | Rigidbody.linearDamping | 6000.0 | tutorial source only — verify in the Scripting API |
| Rigidbody2D.velocity / velocityX / velocityY | linearVelocity / linearVelocityX / linearVelocityY | 6000.0.11f1 | https://unity.com/ja/releases/editor/whats-new/6000.0.11f1 |
| Rigidbody2D.isKinematic | Rigidbody2D.bodyType | 6000.0.11f1 | same |
| namespace Cinemachine | namespace Unity.Cinemachine | Cinemachine 3.0 | https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineUpgradeFrom2.html |
| CinemachineVirtualCamera, CinemachineFreeLook | CinemachineCamera (reference CinemachineVirtualCameraBase where possible) | Cinemachine 3.0 | same |
| URP Compatibility Mode, non-render-graph passes | Render graph API | removed in 6000.3 | https://docs.unity.com/en-us/engine/current/manual/whats-new/unity63 |
| ScriptableRendererFeature.SetupRenderPasses | AddRenderPasses + render graph | 6000.2 | https://docs.unity.com/en-us/engine/6000.3/manual/upgrade-guides/upgrade-guide-unity62 |
| UnityEngine.Input (Input Manager) | Input System package (UnityEngine.InputSystem) | legacy in 6.x | https://docs.unity3d.com/Manual/InputLegacy.html |
| AccessibilityNode.selected | AccessibilityNode.invoked | 6000.3 | https://docs.unity.com/en-us/engine/current/manual/whats-new/unity63 |
