from pathlib import Path
import shutil
import subprocess

import pytest


def test_description_is_expanded_before_latest_update_and_still_editable():
    js = (Path(__file__).resolve().parents[1] / 'desktop/plugin.js').read_text()
    sheet = js.split('function CardSheet(', 1)[1].split('\n  function ', 1)[0]
    assert sheet.count("h(SheetFold,{...foldProps('description')") == 1
    assert sheet.index("h(SheetFold,{...foldProps('description')") < sheet.index("className:'sheet-update'")
    assert sheet.count('comments:true,description:true,result:false') == 2  # mount and card switch
    assert "richBody(card.body || '')" in sheet
    assert "setEditing(true)" in sheet
    assert "write('card/edit',{body})" in sheet
    assert "clearBody();setEditing(false)" in sheet


def test_description_edit_save_and_collapse():
    if not shutil.which('node'):
        pytest.skip('node unavailable')
    root = Path(__file__).resolve().parents[1]
    subprocess.run(['node', str(root / 'tests/card_sheet_description.cjs'), str(root / 'desktop/plugin.js')], check=True)
