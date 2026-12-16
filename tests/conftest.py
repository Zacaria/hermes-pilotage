"""Make the Hermes runtime importable when tests run from the plugin root."""
import os
import sys
from pathlib import Path

sys.path.insert(0, os.environ.get('HERMES_AGENT_DIR', str(Path.home() / '.hermes' / 'hermes-agent')))
