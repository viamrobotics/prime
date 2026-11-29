---
'@viamrobotics/prime-controls': minor
---

Add an opt-in `clearable` prop to `NumberField` and a per-axis `clearable` option to `Point`. An emptied field writes `undefined`, and a lone `-` does not count as empty.
