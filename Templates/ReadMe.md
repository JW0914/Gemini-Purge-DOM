### Information Directory ###
---
###### [AI-Chat-Starter-Overview-Template.txt](AI-Chat-Starter-Overview-Template.txt) ######
- Project-agnostic AI Starter Overview template designed for long, heavy coding sessions
  - Enforces top-of-reply compaction checks, explicit file re-upload gates, mandatory Overview updates inside every patch script, all-at-once recommendations, strict Python alignment, and standardized 2-space / hanging-indent comment formatting

###### [patch-scripts_template.py](patch-scripts_template.py) ######
- Atomic Python patch script template
  - Validates every replacement in memory (`count == 1`) before writing to disk, enforces an anti-compaction guard on Overview files, bumps version headers automatically, and records a local `--no-gpg-sign` Git snapshot