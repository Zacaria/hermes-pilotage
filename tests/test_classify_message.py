"""Classification of owner follow-up messages in indicator turn extraction."""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'dashboard'))
import pilotage_indicators as pi


@pytest.mark.parametrize(('content', 'expected'), [
    ('', 'continue'),
    (None, 'continue'),
    ('ok', 'continue'),
    ('   Yes!  ', 'continue'),
    ('no problem, go ahead', 'new'),
    ('No worries, thanks!', 'new'),
    ('no need to add a flag', 'new'),
    ('no rush, whenever you can', 'new'),
    ('non merci', 'new'),
    ('bug report template: please add one', 'new'),
    ('no, that is wrong', 'correction'),
    ('non, plutôt comme ça', 'correction'),
    ('bug: the button does nothing', 'correction'),
    ('no problem, au lieu de ça garde le titre', 'correction'),
    ('<tag>no problem</tag> no, wrong', 'correction'),
    ('Add a filter to the table', 'new'),
])
def test_classify_message(content, expected):
    assert pi.classify_message(content) == expected


def test_turns_version_bumped():
    assert pi.TURNS_VERSION >= 2
