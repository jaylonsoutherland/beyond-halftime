"""Member-owned ranking publications and Kyle account recovery."""
import json
from datetime import datetime, timezone
from secrets import token_urlsafe
from statistics import mean
from time import time
from typing import Annotated

from fastapi import Cookie, HTTPException
from sqlalchemy.dialects.sqlite import insert
from sqlalchemy import delete

from . import db as store, schemas
from .privacy import COOKIE, LoginThrottle
from .security import DUMMY_HASH, LOCAL_OWNER, MEMBERS, actor, hash_token, password_hash

SessionCookie = Annotated[str | None, Cookie(alias=COOKIE)]


def list_owner(db, username, preset=None):
    if preset is None:
        return personal_owner(db, username, store.personal_lists)
    table = store.personal_presets
    return personal_owner(db, username, table, table.c.preset == preset)


def personal_owner(db, username, table, *conditions):
    """Keep Jaylon’s earlier laptop drafts available under his member account."""
    if username not in ("jaylon", LOCAL_OWNER):
        return username
    if store.one(db, table, table.c.user == "jaylon", *conditions):
        return "jaylon"
    if store.one(db, store.users, store.users.c.id == LOCAL_OWNER):
        return LOCAL_OWNER
    return username


def require_member(db, token):
    user = actor(db, token)
    if user is None:
        raise HTTPException(401, "Sign in to continue.")
    if user["id"] not in (*MEMBERS, LOCAL_OWNER):
        raise HTTPException(403, "Members only.")
    return user


def member_name(db, user):
    if user["id"] != LOCAL_OWNER:
        return user["id"]
    if not store.one(db, store.users, store.users.c.id == "jaylon"):
        db.execute(store.users.insert().values(id="jaylon", role="analyst", password=DUMMY_HASH))
    return "jaylon"


def score_entries(entries, phases):
    def average(marks):
        values = [value for value in marks.values() if value is not None]
        return mean(values) if values else None

    scored = []
    for entry in entries:
        if phases:
            segments = [average(entry.get("phase_scores", {}).get(phase["id"], {})) for phase in phases]
            score = (sum(value * phase["weight"] for value, phase in zip(segments, phases)) / 100
                     if all(value is not None for value in segments) else None)
        else:
            score = average(entry["scores"])
        scored.append({**entry, "average": score})
    return scored


def add_member_routes(app, engine, *, members_only, local_member_login, format_details):
    reset_throttle = LoginThrottle()
    clips = {clip["youtube"]: clip for clip in json.loads((store.ROOT / "data/film-clips.json").read_text("utf-8"))}
    notes = store.member_clip_notes

    def verify_clip(clip_id):
        if clip_id not in clips:
            raise HTTPException(404, "Film Room clip not found.")

    @app.get("/api/members/clip-notes/{clip_id}")
    def read_clip_notes(clip_id: str, token: SessionCookie = None):
        with engine.connect() as db:
            user = require_member(db, token)
            verify_clip(clip_id)
            owner = "jaylon" if user["id"] == LOCAL_OWNER else user["id"]
            rows = store.records(db, notes, notes.c.clip == clip_id)
            own = next((row for row in rows if row["member"] == owner), None)
            draft = {**own["draft"], "revision": own["revision"]} if own else schemas.ClipNote().model_dump()
            return {"draft": draft, "published": {row["member"]: row["published"] for row in rows if row["published"]}}

    @app.put("/api/members/clip-notes/{clip_id}")
    def write_clip_note(clip_id: str, body: schemas.ClipNote, token: SessionCookie = None):
        with store.transaction(engine) as db:
            user = require_member(db, token)
            verify_clip(clip_id)
            owner = member_name(db, user)
            current = store.one(db, notes, notes.c.member == owner, notes.c.clip == clip_id)
            revision = current["revision"] if current else 0
            if body.revision != revision:
                raise HTTPException(409, "This note changed in another tab. Reload before saving.")
            if body.publish and not body.text.strip():
                raise HTTPException(422, "Write a listening note before publishing.")
            draft = {**body.model_dump(exclude={"revision", "publish"}), "text": body.text.strip()}
            published = draft if body.publish else current["published"] if current else None
            store.save(db, notes, {"member": owner, "clip": clip_id},
                       {"revision": revision + 1, "draft": draft, "published": published})
            return {**draft, "revision": revision + 1}

    def require_rankings_member(db, token):
        user = require_member(db, token)
        if local_member_login and user["id"] == LOCAL_OWNER:
            raise HTTPException(403, "Sign in to your member account to open the rankings.")
        return user

    @app.get("/api/members/rankings/{format_id}")
    def shared_rankings(format_id: str, token: SessionCookie = None):
        with engine.connect() as db:
            require_rankings_member(db, token)
            if format_id != "custom":
                format_details(db, format_id)
            records = store.records(db, store.member_rankings, store.member_rankings.c.format == format_id)
            return {record["member"]: record["data"] for record in records}

    @app.post("/api/members/rankings/{format_id}")
    def publish_rankings(format_id: str, revision: int, token: SessionCookie = None):
        with store.transaction(engine) as db:
            user = require_rankings_member(db, token)
            member = member_name(db, user)
            owner = list_owner(db, user["id"], None if format_id == "custom" else format_id)
            if format_id == "custom":
                phases = []
                draft = store.one(db, store.personal_lists, store.personal_lists.c.user == owner)
            else:
                phases = format_details(db, format_id)["phases"]
                draft = store.one(db, store.personal_presets, store.personal_presets.c.user == owner,
                                  store.personal_presets.c.preset == format_id)
            if draft is None or not draft["data"]["entries"]:
                raise HTTPException(422, "Save a list with at least one band before publishing.")
            if draft["revision"] != revision:
                raise HTTPException(409, "This list changed in another tab. Reload before publishing.")
            # Copy the saved revision into the publication so later draft edits stay private.
            data = draft["data"]
            publication = {
                **data,
                "entries": score_entries(data["entries"], phases),
                "phases": phases,
                "published_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            }
            store.save(db, store.member_rankings, {"member": member, "format": format_id}, {"data": publication})
            return publication

    @app.get("/api/auth/profiles")
    def profile_tiles():
        with engine.connect() as db:
            return {row["member"]: row["initials"] for row in store.records(db, store.member_appearances)}

    @app.put("/api/members/appearance")
    def save_appearance(body: schemas.MemberAppearance, token: SessionCookie = None):
        with store.transaction(engine) as db:
            user = require_rankings_member(db, token)
            if user["id"] not in MEMBERS:
                raise HTTPException(403, "Sign in to your member profile.")
            initials = body.initials.upper() if body.initials else None
            store.save(db, store.member_appearances, {"member": user["id"]}, {"initials": initials})
            return {"initials": initials}

    @app.get("/api/members/dashboard")
    def dashboard(token: SessionCookie = None):
        with engine.connect() as db:
            user = require_rankings_member(db, token)
            member = user["id"]
            evaluations = store.records(db, store.evaluations, store.evaluations.c.analyst == member)
            draft_rows = [row for row in evaluations if not row["published"]]
            latest = db.execute(store.audit.select().where(
                store.audit.c.actor == member, store.audit.c.action == "evaluation.publish"
            ).order_by(store.audit.c.id.desc()).limit(1)).mappings().first()
            draft = store.one(db, store.personal_lists, store.personal_lists.c.user == list_owner(db, member))
            appearance = store.one(db, store.member_appearances, store.member_appearances.c.member == member)
            return {
                "drafts": [row["performance"] for row in draft_rows],
                "published_count": len(evaluations) - len(draft_rows),
                "latest_publish": latest["date"] if latest else None,
                "ranked_bands": len(draft["data"]["entries"]) if draft else 0,
                "initials": appearance["initials"] if appearance else None,
            }

    @app.post("/api/members/evaluations/from-film")
    def open_film_evaluation(body: schemas.FilmEvaluation, token: SessionCookie = None):
        with store.transaction(engine) as db:
            require_rankings_member(db, token)
            clip = clips.get(body.youtube)
            if not clip or body.band not in clip["bands"]:
                raise HTTPException(422, "Choose a band featured in this Film Room clip.")
            date = clip["performedOn"]
            event = clip.get("event") or clip["title"]
            keys = {"band": body.band, "date": date, "kind": clip["kind"], "event": event.casefold()}
            opponent = next((band for band in clip["bands"] if band != body.band), "")
            # Both analysts can open the same clip without creating duplicate performances.
            db.execute(insert(store.performances).values(**keys, season=int(date[:4]),
                       data={"event": event, "opponent": opponent, "song": ""}).on_conflict_do_nothing())
            performance = store.one(db, store.performances, *(store.performances.c[key] == value for key, value in keys.items()))
            db.execute(insert(store.videos).values(performance=performance["id"], youtube=body.youtube, verified=True,
                       data={"title": clip["title"], "url": "https://www.youtube.com/watch?v=" + body.youtube,
                             "embeddable": False}).on_conflict_do_nothing())
            return {"id": performance["id"]}

    @app.post("/api/members/{member}/reset")
    def issue_member_reset(member: str, token: SessionCookie = None):
        with store.transaction(engine) as db:
            user = require_member(db, token)
            can_issue = (
                (local_member_login and member == "jaylon" and user["id"] == LOCAL_OWNER)
                or ((members_only or local_member_login) and member == "kyle"
                    and user["id"] == "jaylon" and user["role"] == "admin")
            )
            if not can_issue:
                raise HTTPException(403, "This profile cannot issue that passcode.")
            if not store.one(db, store.users, store.users.c.id == member):
                db.execute(store.users.insert().values(id=member, role="analyst", password=DUMMY_HASH))
            code = token_urlsafe(32)
            expires = int(time()) + 15 * 60
            store.save(db, store.member_resets, {"member": member}, {"digest": hash_token(code), "expires": expires})
            return {"code": "BH-" + code, "expires": expires}

    @app.post("/api/auth/reset")
    def reset_member_password(body: schemas.MemberPasswordReset):
        if not (members_only or local_member_login):
            raise HTTPException(404, "Not found.")
        if not reset_throttle.reserve():
            raise HTTPException(429, "Too many attempts. Try again in one minute.")
        with store.transaction(engine) as db:
            reset = store.one(db, store.member_resets, store.member_resets.c.digest == hash_token(body.code.removeprefix("BH-")),
                              store.member_resets.c.expires > int(time()))
            if reset is None or (body.member and reset["member"] != body.member):
                raise HTTPException(400, "This passcode is invalid or expired for the selected profile.")
            member = reset["member"]
            role = "admin" if member == "jaylon" else "analyst"
            db.execute(store.users.update().where(store.users.c.id == member).values(password=password_hash(body.password), role=role))
            db.execute(delete(store.sessions).where(store.sessions.c.user == member))
            db.execute(delete(store.member_resets).where(store.member_resets.c.member == member))
            return {"status": "ok", "member": member}
