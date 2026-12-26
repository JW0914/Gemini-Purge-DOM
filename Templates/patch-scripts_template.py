#===========================================================
#      Generic Atomic Patch Script Template (v2.0.0)       #
#===========================================================


# Imports:
#-----------------------------------------------------------

# Load standard library modules for atomic I/O, ANSI TTY detection, and Git CLI:
import os
import subprocess
import sys
import tempfile
from pathlib import Path


# Path & Behavior Configuration:
#-----------------------------------------------------------

# Auto-detect project root whether executed from root or Scripts\:
SCRIPT_DIR = Path(__file__).resolve().parent
BASE_DIR = SCRIPT_DIR if (SCRIPT_DIR / "Overview").is_dir() else SCRIPT_DIR.parent

# Point to target source and Overview directories:
SRC_DIR = BASE_DIR / "Scripts"
OVERVIEW_DIR = BASE_DIR / "Overview"
OVERVIEW_FILE = OVERVIEW_DIR / "AI-Chat-Starter-Overview.txt"

# Toggle local --no-gpg-sign Git commit after all files are patched:
ENABLE_GIT_SNAPSHOT = True
COMMIT_MSG = "Describe patched files and bump Overview to vX.Y"


# Material Dark ANSI Palette:
#-----------------------------------------------------------

# Enable 24-bit ANSI TrueColor only when writing to an interactive TTY:
USE_COLOR = sys.stdout.isatty() and ("NO_COLOR" not in os.environ)
if USE_COLOR and os.name == "nt":
  os.system("")

def c(code: str, text: str) -> str:

  # Wrap text in an ANSI TrueColor sequence when color output is active:
  if not USE_COLOR:
    return text
  return f"\x1b[{code}m{text}\x1b[0m"

# Locked Material Dark RGB foreground codes with 3-tier Rose-Red skip hierarchy:
C_OK = "38;2;45;212;191"
C_DONE = "38;2;196;181;253"
C_PATCHED = "38;2;74;222;128"
C_SKIP_TAG = "38;2;225;29;72"
C_SKIPPED = "38;2;251;113;133"
C_SKIP_FILE = "38;2;254;205;211"
C_GOLD = "38;2;243;213;141"
C_SKY = "38;2;125;211;252"
C_CORAL = "38;2;251;113;133"
C_TEXT = "38;2;169;183;208"
C_MUTED = "38;2;148;163;184"
C_DIV_EQ = "38;2;71;85;105"
C_DIV_DASH = "38;2;100;116;139"

RULE_EQ = c(C_DIV_EQ, "=" * 80)
RULE_DASH = c(C_DIV_DASH, "-" * 80)


# Patch Definitions (Target Files & Exact Replacements):
#-----------------------------------------------------------

# Define per-file patch lists as 3-tuples of (label, old_str, new_str):
# Rules: old_str must match verbatim (count == 1), zero regex, LF newlines:
EXAMPLE_SCRIPT_PATCHES: list[tuple[str, str, str]] = [
  # (
  #   "example-script.ps1: describe exact change",
  #   r'''exact original line or multi-line block''',
  #   r'''exact replacement line or multi-line block''',
  # ),
]

OVERVIEW_PATCHES: list[tuple[str, str, str]] = [
  # (
  #   "Overview: Header version bump (v1.0 -> v1.1)",
  #   r'''(v1.0 | YYYY-MM-DD)''',
  #   r'''(v1.1 | YYYY-MM-DD)''',
  # ),
]

# Register target files in execution order (source/script edits first, Overview last):
# Each entry: (target_path, patches_list, enforce_no_shrink, skip_marker):
TARGETS: list[tuple[Path, list[tuple[str, str, str]], bool, str | None]] = [
  # (SRC_DIR / "example-script.ps1", EXAMPLE_SCRIPT_PATCHES, False, None),
  # (OVERVIEW_FILE, OVERVIEW_PATCHES, True, "(v1.1 | YYYY-MM-DD)"),
]


# Git Snapshot Helper:
#-----------------------------------------------------------

# Stage only modified files and commit locally without GPG signing:
def git_snapshot(modified_paths: list[Path], commit_msg: str) -> bool:

  # Skip cleanly when disabled or no files were modified:
  if not ENABLE_GIT_SNAPSHOT or not modified_paths:
    return False

  # Walk up from BASE_DIR to locate the enclosing Git repository root:
  repo_root = next((p for p in [BASE_DIR, *BASE_DIR.parents] if (p / ".git").exists()), None)

  # Skip Git snapshot cleanly if no enclosing .git repository was found:
  if repo_root is None:
    print(f"{c(C_MUTED, '[GIT] Skipped snapshot (no .git directory found in parent tree).')}\n")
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
  print("")
  return True


# Atomic Patch Execution & Summary Formatting:
#-----------------------------------------------------------

# Apply verified patches to a single target file and return a structured result dict:
def apply_patches(
  target_path: Path,
  patches: list[tuple[str, str, str]],
  enforce_no_shrink: bool = False,
  skip_marker: str | None = None,
  is_first: bool = False,
) -> dict:

  # Ensure the target file exists before reading:
  if not target_path.is_file():
    print(f"{c(C_CORAL, '[ERROR]')} Target file not found: {target_path}")
    sys.exit(1)

  # Read raw bytes to preserve exact line endings (CRLF vs LF):
  raw_bytes = target_path.read_bytes()
  newline_style = "\r\n" if b"\r\n" in raw_bytes else "\n"
  original_text = raw_bytes.decode("utf-8-sig").replace("\r\n", "\n")

  # Print opening divider before the first file block:
  if is_first:
    print(f"\n{RULE_EQ}\n")

  # Skip cleanly when the target file already contains the expected post-patch marker:
  if skip_marker and skip_marker in original_text:
    print(
      f"{c(C_SKIP_TAG, '[SKIP]')} {c(C_SKIP_FILE, target_path.name)} "
      f"{c(C_TEXT, 'is already up to date.')}\n"
    )
    print(RULE_DASH)
    print(
      f"{c(C_SKIP_TAG, '[SKIP]')} {c(C_SKIPPED, 'Skipped')} {c(C_SKY, str(target_path))} "
      f"{c(C_MUTED, f'({len(original_text)} -> {len(original_text)} chars).')}"
    )
    print(f"{RULE_EQ}\n\n")
    return {
      "status": "skipped",
      "path": target_path,
      "old_len": len(original_text),
      "new_len": len(original_text),
    }

  updated_text = original_text

  # Pre-flight verify every anchor matches exactly once before writing anything:
  for label, old_str, _ in patches:
    match_count = updated_text.count(old_str)

    # Abort immediately if any anchor is missing (0) or ambiguous (> 1):
    if match_count != 1:
      print(f"{c(C_CORAL, '[PRE-FLIGHT FAIL]')} '{label}' matched {match_count} times (expected 1).")
      sys.exit(1)

  # Apply all verified replacements sequentially in memory:
  for label, old_str, new_str in patches:
    updated_text = updated_text.replace(old_str, new_str, 1)
    print(f"{c(C_OK, '[OK]')} {c(C_TEXT, label)}")

  # Enforce anti-compaction guard on Overview files so no prior content is ever lost:
  if enforce_no_shrink and len(updated_text) < len(original_text):
    print(f"{c(C_CORAL, '[ERROR]')} Anti-compaction guard tripped on {target_path.name}.")
    sys.exit(1)

  # Write atomically as UTF-8 to a temp file in the same directory and swap:
  final_bytes = updated_text.replace("\n", newline_style).encode("utf-8")
  fd, tmp_name = tempfile.mkstemp(dir=target_path.parent, suffix=".tmp")
  try:
    with os.fdopen(fd, "wb") as handle:
      handle.write(final_bytes)
    os.replace(tmp_name, target_path)
  except Exception:

    # Remove orphaned temp file on write failure:
    if os.path.exists(tmp_name):
      os.unlink(tmp_name)
    raise

  print(f"\n{RULE_DASH}")
  print(
    f"{c(C_DONE, '[DONE]')} {c(C_PATCHED, 'Patched')} {c(C_SKY, str(target_path))} "
    f"{c(C_MUTED, f'({len(original_text)} -> {len(updated_text)} chars).')}"
  )
  print(f"{RULE_EQ}\n\n")

  return {
    "status": "patched",
    "path": target_path,
    "old_len": len(original_text),
    "new_len": len(updated_text),
  }

# Print bottom full-path summary of all patched and skipped files in execution order:
def print_summary(results: list[dict]) -> None:
  patched = [r for r in results if r["status"] == "patched"]
  skipped = [r for r in results if r["status"] == "skipped"]

  for idx, item in enumerate(patched, start=1):
    prefix_plain = f"{idx}. Patched: "
    indent = " " * len(prefix_plain)
    parent_dir = f"{item['path'].parent}\\"
    delta = f"({item['old_len']} -> {item['new_len']} chars)"
    print(f"{c(C_MUTED, f'{idx}.')} {c(C_PATCHED, 'Patched:')} {c(C_GOLD, item['path'].name)}")
    print(f"{indent}{c(C_SKY, f'[{parent_dir}]')} {c(C_MUTED, delta)}\n")

  if skipped:
    print(c(C_SKIP_TAG, "Already Patched:"))
    for item in skipped:
      prefix_plain = "   Skipped: "
      indent = " " * len(prefix_plain)
      parent_dir = f"{item['path'].parent}\\"
      delta = f"({item['old_len']} -> {item['new_len']} chars)"
      print(f"   {c(C_SKIPPED, 'Skipped:')} {c(C_SKIP_FILE, item['path'].name)}")
      print(f"{indent}{c(C_SKY, f'[{parent_dir}]')} {c(C_MUTED, delta)}\n")


# Entrypoint:
#-----------------------------------------------------------

# Run the atomic patch pipeline, optional Git snapshot, and bottom summary:
if __name__ == "__main__":

  # Exit cleanly if the template is run with an empty TARGETS list:
  if not TARGETS:
    print(f"{c(C_SKIPPED, '[INFO]')} {c(C_TEXT, 'No targets defined. Populate TARGETS before running.')}")
    sys.exit(0)

  run_results: list[dict] = []
  for idx, (target_path, patches, enforce_no_shrink, skip_marker) in enumerate(TARGETS):
    run_results.append(
      apply_patches(
        target_path,
        patches,
        enforce_no_shrink=enforce_no_shrink,
        skip_marker=skip_marker,
        is_first=(idx == 0),
      )
    )

  # Commit modified files before printing the summary so recap stays at the bottom:
  modified_paths = [r["path"] for r in run_results if r["status"] == "patched"]
  git_snapshot(modified_paths, COMMIT_MSG)
  print_summary(run_results)
