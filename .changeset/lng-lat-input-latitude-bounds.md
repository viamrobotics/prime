---
'@viamrobotics/prime-map': patch
---

Fix `LngLatInput` throwing when a latitude outside -90 to 90 is typed. It ignores the entry, and the latitude keys and scrub stop at the bounds.
