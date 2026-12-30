---
"@viamrobotics/prime-controls": patch
---

A focused `NumberField` holds its number when `value` changes from outside, so a live value no longer drops the selection before the first key. It shows the latest `value` again on blur. `Point` and the `Slider` readout do the same.
