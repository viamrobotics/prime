---
'@viamrobotics/prime-controls': patch
---

Fix `NumberField` arrow keys stepping an off-grid value, such as 7.5 at step 1, past the point the stepper buttons reach. Both now snap to the next step.
