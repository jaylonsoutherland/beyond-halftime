"""SQLite schema, seed data, and shared persistence helpers."""

import json
import os
from contextlib import contextmanager
from pathlib import Path

from sqlalchemy import JSON, Boolean, Column, ForeignKey, Integer, MetaData, String, Table, UniqueConstraint, create_engine, event, select
from sqlalchemy.dialects.sqlite import insert

from .ranking import DEFAULT
from .rubrics import HALFTIME, STANDS

ROOT = Path(__file__).resolve().parents[1]
metadata = MetaData()
bands = Table("bands", metadata, Column("id", String, primary_key=True), Column("data", JSON, nullable=False))
rubrics = Table("rubrics", metadata, Column("id", String, primary_key=True), Column("data", JSON, nullable=False))
users = Table("users", metadata, Column("id", String, primary_key=True), Column("role", String, nullable=False), Column("password", String, nullable=False))
member_profiles = Table("member_profiles", metadata,
                        Column("member", ForeignKey("users.id"), primary_key=True),
                        Column("username", String, nullable=False, unique=True),
                        Column("display_name", String, nullable=False))
member_appearances = Table("member_appearances", metadata,
                           Column("member", ForeignKey("users.id"), primary_key=True),
                           Column("initials", String, nullable=True))
sessions = Table("sessions", metadata, Column("id", String, primary_key=True), Column("user", ForeignKey("users.id"), nullable=False), Column("expires", Integer, nullable=False))
performances = Table("performances", metadata, Column("id", Integer, primary_key=True), Column("band", ForeignKey("bands.id"), nullable=False),
                     Column("season", Integer, nullable=False, index=True), Column("date", String, nullable=False),
                     Column("kind", String, nullable=False), Column("event", String, nullable=False), Column("data", JSON, nullable=False),
                     UniqueConstraint("band", "date", "kind", "event"))
videos = Table("videos", metadata, Column("id", Integer, primary_key=True), Column("performance", ForeignKey("performances.id"), nullable=False),
               Column("youtube", String, nullable=False), Column("verified", Boolean, nullable=False), Column("data", JSON, nullable=False),
               UniqueConstraint("performance", "youtube"))
versions = Table("methodologies", metadata, Column("id", Integer, primary_key=True), Column("data", JSON, nullable=False))
evaluations = Table("evaluations", metadata, Column("id", Integer, primary_key=True), Column("performance", ForeignKey("performances.id"), nullable=False),
                    Column("analyst", ForeignKey("users.id"), nullable=False), Column("version", ForeignKey("methodologies.id"), nullable=False),
                    Column("published", Boolean, nullable=False), Column("data", JSON, nullable=False),
                    UniqueConstraint("performance", "analyst"))
external = Table("external_rankings", metadata, Column("id", Integer, primary_key=True), Column("publisher", String, nullable=False),
                 Column("season", Integer, nullable=False), Column("division", String, nullable=False), Column("period", String, nullable=False),
                 Column("data", JSON, nullable=False), UniqueConstraint("publisher", "season", "division", "period"))
snapshots = Table("ranking_snapshots", metadata, Column("id", Integer, primary_key=True),
                  Column("version", ForeignKey("methodologies.id"), nullable=False), Column("season", Integer, nullable=False),
                  Column("model", String, nullable=False), Column("perspective", String, nullable=False), Column("data", JSON, nullable=False))
audit = Table("audit", metadata, Column("id", Integer, primary_key=True), Column("actor", String, nullable=False),
             Column("action", String, nullable=False), Column("date", String, nullable=False), Column("data", JSON, nullable=False))

personal_lists = Table("personal_lists", metadata,
                       Column("user", ForeignKey("users.id"), primary_key=True),
                       Column("revision", Integer, nullable=False),
                       Column("data", JSON, nullable=False))

personal_presets = Table("personal_presets", metadata,
                         Column("user", ForeignKey("users.id"), primary_key=True),
                         Column("preset", String, primary_key=True),
                         Column("revision", Integer, nullable=False),
                         Column("data", JSON, nullable=False))
member_rankings = Table("member_rankings", metadata,
                        Column("member", ForeignKey("users.id"), primary_key=True),
                        Column("format", String, primary_key=True),
                        Column("data", JSON, nullable=False))
member_clip_notes = Table("member_clip_notes", metadata,
                          Column("member", ForeignKey("users.id"), primary_key=True),
                          Column("clip", String, primary_key=True),
                          Column("revision", Integer, nullable=False),
                          Column("draft", JSON, nullable=False),
                          Column("published", JSON, nullable=True))
member_resets = Table("member_resets", metadata,
                      Column("member", ForeignKey("users.id"), primary_key=True),
                      Column("digest", String, nullable=False, unique=True),
                      Column("expires", Integer, nullable=False))

battle_wishlists = Table("battle_wishlists", metadata,
                         Column("user", ForeignKey("users.id"), primary_key=True),
                         Column("revision", Integer, nullable=False),
                         Column("data", JSON, nullable=False))

def connect(path=None):
    engine = create_engine("sqlite:///" + str(path or os.getenv("BH_DATABASE") or ROOT / "data" / "beyond-halftime.sqlite"),
                           connect_args={"timeout": 15})
    @event.listens_for(engine, "connect")
    def enforce_foreign_keys(connection, _):
        connection.execute("PRAGMA foreign_keys=ON")
    return engine

def seed(engine):
    """Fill in missing reference records and refresh the sourced school marks."""
    metadata.create_all(engine)
    with engine.begin() as db:
        for name, data in (("stands", STANDS), ("halftime", HALFTIME)):
            db.execute(insert(rubrics).values(id=name, data=data).on_conflict_do_nothing())
        db.execute(insert(versions).values(id=1, data=DEFAULT).on_conflict_do_nothing())
        logo_sources = json.loads((ROOT / "data/school-logos.json").read_text("utf8"))
        for row in json.loads((ROOT / "data/bands.json").read_text("utf8")):
            source = logo_sources.get(row["id"])
            if source:
                row.update(official_logo="/school-logos/" + row["id"] + ".png", logo_source=source["source"])
            db.execute(insert(bands).values(id=row["id"], data=row).on_conflict_do_nothing())
        for school, source in logo_sources.items():
            saved = one(db, bands, bands.c.id == school)
            if saved:
                marks = {"official_logo": "/school-logos/" + school + ".png", "logo_source": source["source"]}
                if any(saved["data"].get(key) != value for key, value in marks.items()):
                    db.execute(bands.update().where(bands.c.id == school).values(data={**saved["data"], **marks}))
        for row in json.loads((ROOT / "data/external.json").read_text("utf8")):
            db.execute(insert(external).values(**{k: row[k] for k in ("publisher", "season", "division", "period")},
                                               data=row).on_conflict_do_nothing())

def records(db, table, *conditions):
    return [dict(row) for row in db.execute(select(table).where(*conditions)).mappings()]

def one(db, table, *conditions):
    row = db.execute(select(table).where(*conditions)).mappings().first()
    return dict(row) if row else None

def save(db, table, keys, values):
    statement = insert(table).values(**keys, **values)
    db.execute(statement.on_conflict_do_update(index_elements=list(keys), set_=values))

@contextmanager
def transaction(engine):
    with engine.begin() as db:
        # Reserve the SQLite write lock before reading the revision or one-time code.
        db.exec_driver_sql("BEGIN IMMEDIATE")
        yield db

