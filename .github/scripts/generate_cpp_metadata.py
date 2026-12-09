import json
import re
import subprocess
import sys
from html import unescape
from pathlib import Path


def read_value(page, pattern, name):
	match = re.search(pattern, page)
	if match is None:
		raise SystemExit(f"Could not extract {name} from the English Doxygen homepage.")

	return unescape(match[1]).strip()


def main():
	doxygen_root = Path(sys.argv[1])
	page = (doxygen_root / "en" / "index.html").read_text(encoding="utf-8")
	last_modified = subprocess.check_output(
		["git", "log", "-1", "--format=%cs", "HEAD", "--", "cpp/doxygen/"], text=True
	).strip()
	if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", last_modified):
		raise SystemExit("Could not determine the C++ documentation update date from Git history.")

	metadata = {
		"reference_version": read_value(page, r'id="projectnumber"[^>]*>([^<]+)<', "the reference version"),
		"minimum_cpp_standard": read_value(page, r"\bThis API requires\s+(?:<[^>]+>\s*)*(C\+\+\d+)\b", "the minimum C++ standard"),
		"last_modified": last_modified,
	}
	(doxygen_root / "metadata.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
	main()
