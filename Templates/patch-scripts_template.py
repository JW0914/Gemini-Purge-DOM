#===========================================================
#       Generic Atomic Patch Script Template (v1.0.0)      #
#===========================================================


# Imports and Path Configuration:
#-----------------------------------------------------------

# Import Path for cross-platform file I/O and subprocess for Git CLI calls:
from pathlib import Path
import subprocess

# Resolve the project root two levels up from Scripts\patch-scripts.py:
BASE_DIR = Path(__file__).resolve().parent.parent

# Point to the target source folder and the Overview starter file:
SRC_DIR = BASE_DIR / "Scripts"
OVERVIEW_DIR = BASE_DIR / "Overview"
OVERVIEW_FILE = OVERVIEW_DIR / "AI-Chat-Starter-Overview.txt"


# Version Bump and Commit Configuration:
#-----------------------------------------------------------

# Set the current and new version stamps for the Overview header:
OLD_VERSION = "(v1.0 | YYYY-MM-DD)"
NEW_VERSION = "(v1.1 | YYYY-MM-DD)"

# Set the local Git commit message recorded in your repository history:
COMMIT_MSG = "Describe patched files and bump Overview to v1.1"


# Patch Definitions (Target Files & Exact Replacements):
#-----------------------------------------------------------

# Store all edits as 3-tuples of (file_path, old_str, new_str) in PATCHES:
# Rules: old_str must match verbatim (count == 1), zero regex, LF newlines:
# Order: put source/script edits first, and strictly additive Overview updates last:
PATCHES = [

  # Slot 1 - Target script or config edit (replace old_str with new_str):
  # (
  #   SRC_DIR / "example-script.ps1",
  #   "exact original line or multi-line block\n"
  #   "with exact indentation and newlines",
  #   "exact replacement line or multi-line block\n"
  #   "with updated logic",
  # ),

  # Slot 2 - Strictly additive Overview update (never shrink chars or lines):
  # (
  #   OVERVIEW_FILE,
  #   "exact anchor text at end of target section or table row",
  #   "exact anchor text at end of target section or table row\n"
  #   "  * **New Dated Entry (YYYY-MM-DD):** Description of change and verification.",
  # ),
]


# Git Snapshot Helper:
#-----------------------------------------------------------

# Stage only modified files and commit locally without GPG signing:
def git_snapshot(modified_paths, commit_msg):

  # Walk up from BASE_DIR to locate the enclosing Git repository root:
  repo_root = next((p for p in [BASE_DIR, *BASE_DIR.parents] if (p / ".git").exists()), None)

  # Skip Git snapshot cleanly if no enclosing .git repository was found:
  if repo_root is None:
    print("SKIPPED GIT SNAPSHOT (no .git directory found in parent tree).")
    return False

  # Convert absolute Paths to paths relative to repo_root for git add:
  rel_paths = [str(p.relative_to(repo_root)) for p in modified_paths]

  # Stage each modified file explicitly (leaves unrelated working files untouched):
  subprocess.run(
    ["git", "-C", str(repo_root), "add", "--", *rel_paths],
    check=False,
  )

  # Commit with --no-gpg-sign so local timeline logs work without touching global GPG:
  subprocess.run(
    [
      "git",
      "-C",
      str(repo_root),
      "commit",
      "--no-gpg-sign",
      "-m",
      commit_msg,
    ],
    check=False,
  )
  return True


# Atomic Pre-Flight and Patch Application:
#-----------------------------------------------------------

# Validate every patch in memory before writing any file to disk:
def apply_patches():

  # Exit cleanly if the template is run with an empty PATCHES list:
  if not PATCHES:
    print("NO PATCHES DEFINED. Populate PATCHES before running.")
    return

  # Hold in-memory patched file contents and original stats keyed by Path:
  file_texts = {}
  orig_stats = {}

  # Phase 1 - Load files once and apply all replacements strictly in memory:
  for file_path, old_str, new_str in PATCHES:

    # Read UTF-8 text on first encounter and normalize CRLF to LF:
    if file_path not in file_texts:
      raw_text = file_path.read_text(encoding="utf-8").replace("\r\n", "\n")
      file_texts[file_path] = raw_text
      orig_stats[file_path] = (len(raw_text), raw_text.count("\n"))

    # Count exact occurrences of old_str in the current in-memory text:
    current = file_texts[file_path]
    hits = current.count(old_str)

    # Abort immediately if old_str is missing (0) or ambiguous (> 1) before writing:
    if hits != 1:
      raise ValueError(
        f"Pre-flight failed in {file_path.name}: "
        f"expected 1 match, found {hits} for {old_str[:60]!r}"
      )

    # Apply single exact replacement in memory (original file on disk is still untouched):
    file_texts[file_path] = current.replace(old_str, new_str, 1)

  # Phase 2 - Bump the version header stamp on modified Overview starter files:
  for file_path in list(file_texts.keys()):

    # Restrict version bumping to OVERVIEW_DIR and swap OLD_VERSION -> NEW_VERSION once:
    if file_path.parent == OVERVIEW_DIR:
      txt = file_texts[file_path]
      if OLD_VERSION in txt:
        txt = txt.replace(OLD_VERSION, NEW_VERSION, 1)
      file_texts[file_path] = txt

  # Phase 3 - Enforce anti-compaction guard on Overview starter files:
  for file_path, new_text in file_texts.items():

    # Reject any Overview edit that reduces total character count or line count:
    if file_path.parent == OVERVIEW_DIR:
      orig_chars, orig_lines = orig_stats[file_path]
      if len(new_text) < orig_chars or new_text.count("\n") < orig_lines:
        raise ValueError(
          f"Anti-compaction guard tripped on {file_path.name}"
        )

  # Phase 4 - Write all pre-flight-verified files to disk and record Git snapshot:
  modified = []
  for file_path, new_text in file_texts.items():

    # Write UTF-8 text to disk and print immediate per-file confirmation:
    file_path.write_text(new_text, encoding="utf-8", newline="\n")
    modified.append(file_path)
    print(f"PATCHED: {file_path.name}")

  # Record all modified files in a single local Git commit if .git exists:
  committed = git_snapshot(modified, COMMIT_MSG)
  if committed:
    print("ALL PATCHES APPLIED AND COMMITTED.")
  else:
    print("ALL PATCHES APPLIED.")

  # Print blank line + bottom recap so filenames stay visible in small terminals:
  print("")
  for file_path in modified:

    # Reprint each modified filename below Git's CRLF warnings:
    print(f"PATCHED: {file_path.name}")


# Script Execution:
#-----------------------------------------------------------

# Run the atomic patch pipeline only when executed directly from the terminal:
if __name__ == "__main__":

  # Execute pre-flight checks, file writes, Git commit, and terminal recap:
  apply_patches()