import os, shutil, sqlite3, sys

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "harix", "tools", "data"))
import original_league as ol  # noqa: E402

DB_DIR = "/tmp/claude-0/-home-user-flipnova/9f0c370b-18f3-5259-afaa-b86d9ea1ddc1/scratchpad/backup_4chan/db"


@pytest.fixture
def db(tmp_path):
    if not os.path.exists(os.path.join(DB_DIR, "database.sqlite")):
        pytest.skip("engine database snapshot not present")
    shutil.copy(os.path.join(DB_DIR, "database.sqlite"), tmp_path / "database.sqlite")
    return tmp_path


def rows(path, sql):
    c = sqlite3.connect(os.path.join(path, "database.sqlite"))
    c.text_factory = bytes
    return c.execute(sql).fetchall()


def test_no_old_name_survives_and_play_data_is_untouched(db):
    before_names = {b" ".join(r).strip() for r in rows(db, "select firstname, lastname from players")}
    before_teams = {r[0] for r in rows(db, "select name from teams")}
    before_play = rows(db, "select id, team_id, role, age, base_stat, profile_xml, height from players order by id")
    tactics = rows(db, "select id, formation_xml, tactics_xml from teams order by id")
    ol.rewrite(str(db))
    after_names = [b" ".join(r).strip() for r in rows(db, "select firstname, lastname from players")]
    after_teams = {r[0] for r in rows(db, "select name from teams")}
    assert not (set(after_names) & before_names)
    assert not (after_teams & before_teams)
    assert len(set(after_names)) == len(after_names)  # every player distinct
    assert all(b"/" not in t for t in after_teams)
    assert rows(db, "select id, team_id, role, age, base_stat, profile_xml, height from players order by id") == before_play
    assert rows(db, "select id, formation_xml, tactics_xml from teams order by id") == tactics


def test_every_team_has_its_crest_file(db):
    ol.rewrite(str(db))
    for (url,) in rows(db, "select logo_url from teams"):
        assert os.path.exists(os.path.join(db, url.decode()))


def test_same_seed_same_squads(tmp_path, db):
    other = tmp_path / "again"
    other.mkdir()
    shutil.copy(os.path.join(db, "database.sqlite"), other / "database.sqlite")
    ol.rewrite(str(db))
    ol.rewrite(str(other))
    q = "select id, firstname, lastname from players order by id"
    assert rows(db, q) == rows(other, q)
