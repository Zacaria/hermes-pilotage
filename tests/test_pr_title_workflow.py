import os
import subprocess
import textwrap
from pathlib import Path

import pytest

WORKFLOW = Path(__file__).resolve().parents[1] / ".github/workflows/pr-title.yml"


@pytest.mark.parametrize(
    ("title", "valid"),
    [
        ("feat: add a dashboard", True),
        ("fix(api): handle errors", True),
        ("feat!: remove legacy support", True),
        ("refactor(api)!: simplify responses", True),
        ("build(deps): update dependencies", True),
        ("Update dashboard", False),
        ("feat:", False),
        ("feat:   ", False),
        ("feat(): missing scope", False),
        ("feat: missing description\nextra line", False),
        ("feat: $(exit 42)", True),
        ("$(exit 0): injected", False),
    ],
)
def test_pr_title_validation(title, valid):
    workflow = WORKFLOW.read_text()
    script = textwrap.dedent(workflow.split("        run: |\n", 1)[1])
    result = subprocess.run(
        ["bash", "-e", "-o", "pipefail", "-c", script],
        env={**os.environ, "PR_TITLE": title},
        capture_output=True,
        text=True,
        check=False,
    )
    assert (result.returncode == 0) is valid, result.stderr
