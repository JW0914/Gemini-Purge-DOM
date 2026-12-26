### Information Directory ###
---
###### [AI-Chat-Starter-Overview-Template.txt](AI-Chat-Starter-Overview-Template.txt) ######
- **Project-agnostic AI Starter Overview template:**
  - Standardized 2-space / hanging-indent comment formatting
  - Mandatory Overview updates inside every patch script
  - Enforces top-of-reply compaction checks
  - All-at-once recommendations
  - Explicit file re-upload gates
  - Strict Python alignment<br><br>

- **Applicable to any chat with an AI:**
  - Compaction will always occur when a chat reaches an arbitrary size on a server—this is how to protect against it to ensure everything stays as it was. <br><br>

- **AI platforms compact earlier [turns][1] into a _lossy_ summary, resulting in** _(coding example)_**:**
  - Hard technical rules being stripped
  - Exact patch anchors breaking
  - Re-introduced fixed bugs
  - Formatting drift <br><br>

- **Without a continually updated Overview file before compactions occur:**
  - The AI **_will_** forget substantial details about info previously covered
  - Work **_will_** be lost
  - Code **_will_** get screwed up
  - Scripts **_will_** be buggy and break <br><br>


###### [patch-scripts_template.py](patch-scripts_template.py) ######
- **Atomic Python patch script template**
  - Validates every replacement in memory (`count == 1`) before writing to disk:
    - Enforces an anti-compaction guard on Overview files
    - Bumps version headers automatically
    - Records a local `--no-gpg-sign` Git snapshot


  [1]: https://fin.ai/glossary/multi-turn-conversation
