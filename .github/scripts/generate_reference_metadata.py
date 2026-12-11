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


def write_metadata(site, reference):
	reference_path = f"api_reference/{reference}/doxygen/"
	doxygen_root = site / reference_path
	page = (doxygen_root / "en" / "index.html").read_text(encoding="utf-8")
	last_modified = subprocess.check_output(
		["git", "log", "-1", "--format=%cs", "HEAD", "--", reference_path], text=True
	).strip()
	if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", last_modified):
		raise SystemExit(f"Could not determine the documentation update date for {reference_path} from Git history.")

	metadata = {
		"reference_version": read_value(page, r'id="projectnumber"[^>]*>([^<]+)<', "the reference version"),
		"last_modified": last_modified,
	}
	if reference == "cpp":
		metadata["minimum_cpp_standard"] = read_value(
			page, r"\bThis API requires\s+(?:<[^>]+>\s*)*(C\+\+\d+)\b", "the minimum C++ standard"
		)

	(doxygen_root / "metadata.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")


def main():
	site = Path(sys.argv[1])
	for reference in ("c", "cpp"):
		write_metadata(site, reference)


if __name__ == "__main__":
	main()
