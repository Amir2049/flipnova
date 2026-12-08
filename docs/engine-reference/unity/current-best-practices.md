# Unity — Current Best Practices (post-cutoff)

Last verified: 2026-12-08

- **Arabic / RTL text:** UI Toolkit's basic RTL only reverses text; for shaping, line breaking and
  wrapping enable the Advanced Text Generator (USS `-unity-text-generator: advanced`, or from C#)
  and use a *dynamic* font asset that covers Arabic. A bug where Arabic did not render with ATG
  (UUM-72549) is marked fixed in 6.0.x. Per-element `languageDirection` exists from 6.5 only, not
  in the pinned 6.3. Sources: https://docs.unity3d.com/Manual/ui-systems/language-direction.html ,
  https://docs.unity3d.com/Manual/ui-systems/enable-and-use-atg.html ,
  https://issuetracker.unity.com/issues/2552/arabic-font-is-not-rendered-in-game-view-when-advanced-text-generator-is-used
- **Rendering:** write any custom URP pass against the render graph; there is no fallback path in 6.3.
- **Camera:** Cinemachine 3 — one CinemachineCamera with its components on the same GameObject.
- **Input:** Input System package with an Input Actions asset; confirm Player Settings →
  Active Input Handling on first open.
- **Accessibility:** 6.3 extends screen-reader APIs to Windows (Narrator) and macOS (VoiceOver).
  Source: https://docs.unity.com/en-us/engine/current/manual/whats-new/unity63
