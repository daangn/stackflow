---
"@stackflow/core": patch
---

Resume the transition clock when initializing a snapshot that was restored mid-transition, so the navigation stack settles even if no new action is dispatched.
