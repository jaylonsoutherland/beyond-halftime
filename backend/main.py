"""Application routes for the directory, evaluations, rankings, and member workspace."""

import os
import re
from collections import defaultdict
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Annotated, Literal
from urllib.parse import parse_qs, urlsplit

from dotenv import load_dotenv
from fastapi import Cookie, FastAPI, HTTPException, Request, Response
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError

from . import db as store, schemas
from .privacy import COOKIE, SESSION_SECONDS, REMEMBER_SECONDS, LaunchAccess, LoginThrottle, private_boundary, serve_application
from .ranking import performance_score, rank
from .rubrics import CLASSIFICATIONS, SECTIONS, TYPES
from .members import add_member_routes, list_owner, personal_owner
from .security import LOCAL_OWNER, MEMBERS, actor, hash_token, local_owner_session, login

load_dotenv()
SEASON = int(os.getenv("BH_SEASON", "2026"))
MODELS = {"all", "quarters", "gameday", "consistency", "improved", *TYPES}
Perspective = Literal["consensus", "jaylon", "kyle"]

PERSONAL_FORMATS = {
    "swac-top-three": {"title": "SWAC Top 3", "conference": "SWAC", "limit": 3},
    "swac-top-five": {"title": "SWAC Top 5", "conference": "SWAC", "limit": 5},
    "quarters": {"title": "Zero + Fifth Quarter", "model": "quarters"},
    "gameday": {"title": "Full Game Experience", "model": "gameday"},
}

def personal_format(db, slug):
    settings = PERSONAL_FORMATS.get(slug)
    if settings is None:
        raise HTTPException(404, "Ranking format not found.")
    # Preset lists use the same phase weights as the current ranking methodology.
    weights = method(db)["data"]["weights"].get(settings.get("model"), {})
    return {
        "id": slug, "title": settings["title"], "limit": settings.get("limit"),
        "conference": settings.get("conference"),
        "phases": [{"id": kind, "name": TYPES[kind], "weight": weight,
                    "rubric": "halftime" if kind == "halftime" else "stands"} for kind, weight in weights.items()],
    }

def personal_record(db, table, scope, default):
    row = store.one(db, table, *(table.c[key] == value for key, value in scope.items()))
    return {**row["data"], "revision": row["revision"]} if row else default.model_dump()

def save_rankings_record(db, table, scope, body):
    """Save a draft only when its revision still matches the saved copy."""
    current = personal_record(db, table, scope, body.__class__())
    revision = current["revision"]
    if body.revision != revision:
        raise HTTPException(409, "This saved list changed in another tab. Reload before saving again.")
    payload = body.model_dump(exclude={"revision"})
    store.save(db, table, scope, {"revision": revision + 1, "data": payload})
    return {**payload, "revision": revision + 1}

def utc():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")

def unpack(row):
    return {**{k: v for k, v in row.items() if k != "data"}, **row["data"]}

def require(db, auth, roles=()):
    user = actor(db, auth)
    if not user:
        raise HTTPException(401, "Sign in to continue.")
    if roles and user["role"] not in roles:
        raise HTTPException(403, "This account lacks the required permission.")
    return user

def audit(db, user, action, data):
    db.execute(store.audit.insert().values(actor=user["id"], action=action, date=utc(), data=data))

def get(db, table, key):
    row = store.one(db, table, table.c.id == key)
    if row is None:
        raise HTTPException(404, "Record was not found.")
    return row

def method(db):
    return dict(db.execute(select(store.versions).order_by(store.versions.c.id.desc()).limit(1)).mappings().one())

def rubric(db, kind):
    return get(db, store.rubrics, "halftime" if kind == "halftime" else "stands")["data"]

def youtube_id(url):
    parts = urlsplit(url)
    if parts.username or parts.password or parts.port not in (None, 80, 443):
        return None
    host = parts.hostname or ""
    pieces = parts.path.strip("/").split("/")
    if host == "youtu.be":
        candidate = pieces[0] if len(pieces) == 1 else ""
    elif host in {"youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com"}:
        candidate = (parse_qs(parts.query).get("v", [""])[0] if parts.path == "/watch"
                     else pieces[1] if len(pieces) == 2 and pieces[0] in {"shorts", "live", "embed"} else "")
    else:
        return None
    return candidate if re.fullmatch(r"[A-Za-z0-9_-]{11}", candidate) else None

def performance_data(db, season=None, admin=False):
    """Build the library from published evaluations and the clips visible to the caller."""
    filters = (store.performances.c.season == season,) if season else ()
    evaluations = defaultdict(list)
    for row in store.records(db, store.evaluations, store.evaluations.c.published.is_(True)):
        evaluations[row["performance"]].append(unpack(row))
    videos = defaultdict(list)
    filters_video = () if admin else (store.videos.c.verified.is_(True),)
    for row in store.records(db, store.videos, *filters_video):
        videos[row["performance"]].append(unpack(row))
    result = []
    for row in store.records(db, store.performances, *filters):
        clips = videos[row["id"]]
        public = evaluations[row["id"]]
        if admin or clips or public:
            result.append({**unpack(row), "videos": clips, "evaluations": public})
    return sorted(result, key=lambda p: (p["date"], p["id"]), reverse=True)

def ranking_data(db, season, model, perspective, conference=None, division=None, prior=True):
    selected = [b["data"] for b in store.records(db, store.bands)
                if (not conference or b["data"]["conference"] == conference) and
                   (not division or b["data"]["division"] == division)]
    current = method(db)
    keys = {r["key"] for kind in ("stands", "halftime") for r in rubric(db, kind)} | set(SECTIONS)
    if model not in MODELS and not (model.startswith("category:") and model[9:] in keys):
        raise HTTPException(422, "Unknown ranking model.")
    samples = defaultdict(list)
    for performance in performance_data(db, season):
        samples[performance["band"]].append(performance)
    previous = {}
    if prior:
        history_model = "all" if model == "improved" else model
        snapshot = db.execute(select(store.snapshots).where(store.snapshots.c.season == season - 1,
                              store.snapshots.c.model == history_model, store.snapshots.c.perspective == perspective)
                              .order_by(store.snapshots.c.id.desc()).limit(1)).mappings().first()
        # A national snapshot has national positions. Recalculate prior positions for a filtered field.
        if snapshot and not conference and not division:
            history = snapshot["data"]["rows"]
        else:
            history = ranking_data(db, season - 1, history_model, perspective, conference, division, False)["rows"]
        previous = {row["band"]["id"]: row for row in history}
    return {"version": current["id"], "season": season, "model": model, "perspective": perspective,
            "rows": rank(selected, samples, model, perspective, current["data"], previous)}

def create_app(engine=None, *, allowed_hosts=("127.0.0.1", "localhost"), launch: LaunchAccess | None = None, members_only=False):
    if launch is not None and members_only:
        raise ValueError("Choose local launch or member passwords.")
    engine = engine or store.connect()

    @asynccontextmanager
    async def lifespan(_):
        store.seed(engine)
        yield

    app = FastAPI(title="Beyond Halftime", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
    throttle = LoginThrottle()
    local_member_login = launch is not None
    member_accounts = members_only or local_member_login
    private_boundary(app, engine, list(allowed_hosts), members_only=members_only, local_member_login=local_member_login)
    add_member_routes(app, engine, members_only=members_only, local_member_login=local_member_login, format_details=personal_format)

    @app.exception_handler(IntegrityError)
    async def constraint_error(_, exc):
        from fastapi.responses import JSONResponse
        return JSONResponse({"detail": "An equivalent record already exists or references an unknown record."}, 409)

    @app.get("/api/health")
    def health():
        return {"status": "ok", "password_sign_in": members_only, "local_member_login": local_member_login}

    @app.get("/api/bands")
    def bands():
        with engine.connect() as db:
            return sorted((row["data"] for row in store.records(db, store.bands)), key=lambda b: b["name"])

    @app.get("/api/bands/{band}")
    def band_detail(band: str, season: int = SEASON, model: str = "all", perspective: Perspective = "consensus"):
        with engine.connect() as db:
            item = get(db, store.bands, band)["data"]
            national = ranking_data(db, season, model, perspective)["rows"]
            regional = ranking_data(db, season, model, perspective, item["conference"])["rows"]
            history = [{"season": s["season"], "rank": row["rank"], "score": row["score"], "snapshot": s["id"]}
                       for s in store.records(db, store.snapshots, store.snapshots.c.model == model,
                                             store.snapshots.c.perspective == perspective)
                       for row in s["data"]["rows"] if row["band"]["id"] == band and row["rank"] is not None]
            publications = [{**unpack(s), "entries": [r for r in s["data"]["entries"] if r["band"] == band]}
                            for s in store.records(db, store.external)
                            if any(r["band"] == band for r in s["data"]["entries"])]
            return {"band": item, "national": next((r for r in national if r["band"]["id"] == band), None),
                    "conference": next((r for r in regional if r["band"]["id"] == band), None),
                    "performances": [p for p in performance_data(db, season) if p["band"] == band],
                    "external": publications, "history": history}

    @app.get("/api/methodology")
    def methodology():
        with engine.connect() as db:
            return {"settings": method(db), "rubrics": {r["id"]: r["data"] for r in store.records(db, store.rubrics)},
                    "types": TYPES, "classifications": CLASSIFICATIONS, "sections": SECTIONS}

    @app.get("/api/seasons")
    def seasons():
        with engine.connect() as db:
            years = {SEASON}
            for table in (store.performances, store.external, store.snapshots):
                years.update(db.execute(select(table.c.season).distinct()).scalars())
            return sorted(years, reverse=True)

    @app.get("/api/rankings")
    def rankings(season: int = SEASON, model: str = "all", perspective: Perspective = "consensus",
                 conference: str | None = None, division: str | None = None):
        with engine.connect() as db:
            return ranking_data(db, season, model, perspective, conference, division)

    @app.get("/api/my-list")
    def read_personal_list(authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        with engine.connect() as db:
            user = require(db, authorization)
            row = store.one(db, store.personal_lists, store.personal_lists.c.user == list_owner(db, user["id"]))
            return {**row["data"], "revision": row["revision"]} if row else schemas.PersonalRanking()

    @app.put("/api/my-list")
    def save_personal_list(body: schemas.PersonalRanking, authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        with store.transaction(engine) as db:
            user = require(db, authorization)
            current = store.one(db, store.personal_lists, store.personal_lists.c.user == list_owner(db, user["id"]))
            revision = current["revision"] if current else 0
            if body.revision != revision:
                raise HTTPException(409, "This list changed in another tab. Reload before saving again.")
            categories = {category["key"] for category in get(db, store.rubrics, body.rubric)["data"]}
            band_ids = {row["id"] for row in store.records(db, store.bands)}
            if any(entry.band not in band_ids or entry.scores.keys() - categories for entry in body.entries):
                raise HTTPException(422, "Each entry needs a known band and scores from the selected rubric.")
            payload = body.model_dump(exclude={"revision"})
            store.save(db, store.personal_lists, {"user": list_owner(db, user["id"])},
                       {"revision": revision + 1, "data": payload})
            return {**payload, "revision": revision + 1}

    @app.get("/api/my-list-formats")
    def read_list_formats():
        with engine.connect() as db:
            return [personal_format(db, key) for key in PERSONAL_FORMATS]

    @app.get("/api/my-lists/{preset}")
    def read_preset_list(preset: str, authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        with engine.connect() as db:
            user = require(db, authorization)
            spec = personal_format(db, preset)
            return personal_record(db, store.personal_presets, {"user": list_owner(db, user["id"], preset), "preset": preset},
                                   schemas.PresetRanking(title=spec["title"]))

    @app.put("/api/my-lists/{preset}")
    def save_preset_list(preset: str, body: schemas.PresetRanking,
                         authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        with store.transaction(engine) as db:
            user = require(db, authorization)
            spec = personal_format(db, preset)
            if spec["limit"] and len(body.entries) > spec["limit"]:
                raise HTTPException(422, f'{spec["title"]} allows up to {spec["limit"]} bands.')
            schools = {row["id"]: row["data"] for row in store.records(db, store.bands)}
            rubrics = {row["id"]: {category["key"] for category in row["data"]}
                       for row in store.records(db, store.rubrics)}
            phases = {phase["id"]: rubrics[phase["rubric"]] for phase in spec["phases"]}
            for entry in body.entries:
                school = schools.get(entry.band)
                if not school or (spec["conference"] and school["conference"] != spec["conference"]):
                    raise HTTPException(422, "Choose a band in this ranking format.")
                if phases:
                    valid = not entry.scores and all(
                        phase in phases and set(scores) <= phases[phase] for phase, scores in entry.phase_scores.items()
                    )
                else:
                    valid = not entry.phase_scores and set(entry.scores) <= rubrics[body.rubric]
                if not valid:
                    raise HTTPException(422, "Use the scoring categories for the selected rubric or game segment.")
            return save_rankings_record(db, store.personal_presets, {"user": list_owner(db, user["id"], preset), "preset": preset}, body)

    @app.get("/api/my-battles")
    def read_battles(authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        with engine.connect() as db:
            user = require(db, authorization)
            return personal_record(db, store.battle_wishlists, {"user": personal_owner(db, user["id"], store.battle_wishlists)}, schemas.BattleWishlist())

    @app.put("/api/my-battles")
    def save_battles(body: schemas.BattleWishlist, authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        with store.transaction(engine) as db:
            user = require(db, authorization)
            band_ids = {row["id"] for row in store.records(db, store.bands)}
            if any(entry.first not in band_ids or entry.second not in band_ids for entry in body.entries):
                raise HTTPException(422, "Choose two known bands for each matchup.")
            return save_rankings_record(db, store.battle_wishlists, {"user": personal_owner(db, user["id"], store.battle_wishlists)}, body)

    @app.get("/api/snapshots")
    def snapshots():
        with engine.connect() as db:
            return list(reversed([unpack(r) for r in store.records(db, store.snapshots)]))

    @app.get("/api/performances")
    def performances(season: int | None = None):
        with engine.connect() as db:
            return performance_data(db, season)

    @app.get("/api/external")
    def external():
        with engine.connect() as db:
            return sorted((unpack(r) for r in store.records(db, store.external)),
                          key=lambda r: (r["season"], r["date"] or "", r["period"]), reverse=True)

    def session_payload(db, user):
        profiles = store.records(db, store.member_profiles) if user["id"] in MEMBERS else []
        return {"user": user["id"], "role": user["role"], "season": SEASON,
                "member_names": {profile["member"]: profile["display_name"] for profile in profiles}}

    def set_member_cookie(db, request, response, token, seconds):
        # Rotate the browser session when the user signs in or finishes setup.
        current = request.cookies.get(COOKIE)
        if current and len(current) <= 128:
            db.execute(delete(store.sessions).where(store.sessions.c.id == hash_token(current)))
        response.set_cookie(COOKIE, token, max_age=seconds, httponly=True, samesite="strict",
                            secure=request.url.scheme == "https")

    @app.post("/api/auth/login")
    def sign_in(body: schemas.Login, request: Request, response: Response):
        if not throttle.reserve():
            raise HTTPException(429, "Too many sign-in attempts. Wait one minute and try again.", headers={"Retry-After": "60"})
        seconds = REMEMBER_SECONDS if member_accounts and body.remember else SESSION_SECONDS
        with store.transaction(engine) as db:
            result = login(db, body.username.casefold(), body.password, seconds=seconds,
                           allowed_users=MEMBERS if member_accounts else None)
            if result is None:
                raise HTTPException(401, "The password didn’t match this profile.")
            token, user = result
            set_member_cookie(db, request, response, token, seconds)
            return session_payload(db, user)

    @app.post("/api/auth/launch")
    def open_local_workspace(body: schemas.Launch, request: Request, response: Response):
        if launch is None:
            raise HTTPException(404, "Not found.")

        def issue_session():
            with store.transaction(engine) as db:
                current = request.cookies.get(COOKIE)
                if current and len(current) <= 128:
                    db.execute(delete(store.sessions).where(store.sessions.c.id == hash_token(current)))
                return local_owner_session(db, SESSION_SECONDS)

        token = launch.exchange(body.code, issue_session)
        if token is None:
            raise HTTPException(401, "This launch link has expired or has already been used.")
        response.set_cookie(COOKIE, token, max_age=SESSION_SECONDS, httponly=True, samesite="strict")
        return {"user": LOCAL_OWNER, "role": "admin", "season": SEASON}

    @app.get("/api/auth/session")
    def session_info(authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        with engine.connect() as db:
            user = require(db, authorization)
            return session_payload(db, user)

    @app.delete("/api/auth/session")
    def logout(response: Response, authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        with engine.begin() as db:
            require(db, authorization)
            db.execute(delete(store.sessions).where(store.sessions.c.id == hash_token(authorization)))
            response.delete_cookie(COOKIE, httponly=True, samesite="strict")
            return {"ok": True}

    @app.get("/api/admin/performances")
    def admin_performances(authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        with engine.connect() as db:
            require(db, authorization)
            return performance_data(db, admin=True)

    @app.post("/api/admin/performances", status_code=201)
    def create_performance(body: schemas.Performance, authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        with engine.begin() as db:
            user = require(db, authorization)
            get(db, store.bands, body.band)
            result = db.execute(store.performances.insert().values(band=body.band, date=body.date.isoformat(),
                                event=body.event.casefold(), kind=body.kind, season=body.date.year,
                                data={"event": body.event, "opponent": body.opponent, "song": body.song}))
            identifier = result.inserted_primary_key[0]
            audit(db, user, "performance.create", {"id": identifier})
            return {"id": identifier}

    @app.post("/api/admin/performances/{performance}/videos")
    def create_video(performance: int, body: schemas.Video, authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        identifier = youtube_id(str(body.url))
        if identifier is None:
            raise HTTPException(422, "Enter a supported YouTube video URL.")
        with engine.begin() as db:
            user = require(db, authorization)
            get(db, store.performances, performance)
            save_data = {"title": body.title, "embeddable": body.embeddable,
                         "url": "https://www.youtube.com/watch?v=" + identifier}
            store.save(db, store.videos, {"performance": performance, "youtube": identifier},
                       {"verified": body.verified, "data": save_data})
            audit(db, user, "video.save", {"performance": performance, "youtube": identifier, "verified": body.verified})
            return {"youtube": identifier}

    def evaluation_actor(db, authorization, request):
        user = require(db, authorization)
        if request.url.path.startswith("/api/members/") and user["id"] not in MEMBERS:
            raise HTTPException(403, "Sign in to an analyst profile to score performances.")
        return user

    @app.get("/api/members/evaluations/{performance}")
    @app.get("/api/admin/performances/{performance}/evaluation")
    def get_evaluation(performance: int, request: Request, authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        with engine.connect() as db:
            user = evaluation_actor(db, authorization, request)
            analyst = "jaylon" if user["id"] == LOCAL_OWNER else user["id"]
            row = store.one(db, store.evaluations, store.evaluations.c.performance == performance,
                            store.evaluations.c.analyst == analyst)
            return unpack(row) if row else None

    @app.put("/api/members/evaluations/{performance}")
    @app.put("/api/admin/performances/{performance}/evaluation")
    def save_evaluation(performance: int, body: schemas.Evaluation, request: Request, authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        with store.transaction(engine) as db:
            user = evaluation_actor(db, authorization, request)
            analyst = "jaylon" if user["id"] == LOCAL_OWNER else user["id"]
            if analyst not in {"jaylon", "kyle"}:
                raise HTTPException(403, "Use Jaylon's or Kyle's analyst account to evaluate.")
            show = get(db, store.performances, performance)
            current = method(db)
            keys = [category["key"] for category in rubric(db, show["kind"])]
            if body.scores.keys() - set(keys) - set(SECTIONS):
                raise HTTPException(422, "One or more score categories do not belong to this rubric.")
            normalized, count = performance_score(body.scores, keys, current["data"]["minimum_categories"])
            if body.published:
                if normalized is None:
                    raise HTTPException(422, "This evaluation has too few scored categories to publish.")
                if not store.one(db, store.videos, store.videos.c.performance == performance, store.videos.c.verified.is_(True)):
                    raise HTTPException(422, "Verify at least one supporting video before publication.")
            payload = {**body.model_dump(exclude={"published"}), "normalized": normalized, "evaluated_categories": count}
            old = store.one(db, store.evaluations, store.evaluations.c.performance == performance,
                            store.evaluations.c.analyst == analyst)
            store.save(db, store.evaluations, {"performance": performance, "analyst": analyst},
                       {"published": body.published, "version": current["id"], "data": payload})
            audit(db, user, "evaluation.publish" if body.published else "evaluation.draft",
                  {"performance": performance, "previous": old, "version": current["id"], "evaluation": payload})
            return payload

    @app.put("/api/admin/bands/{band}")
    def save_band(band: str, body: schemas.Band, authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        if band != body.id:
            raise HTTPException(422, "Band ID must match the route.")
        if body.status == "active" and (not body.band or not body.band_source):
            raise HTTPException(422, "Active programs require a band name and evidence source.")
        with engine.begin() as db:
            user = require(db, authorization, ("admin",))
            prev = store.one(db, store.bands, store.bands.c.id == band)
            record = body.model_dump(mode="json")
            store.save(db, store.bands, {"id": band}, {"data": {**(prev["data"] if prev else {}), **record}})
            audit(db, user, "band.save", {"band": band, "previous": prev, "record": record})
            return {"id": band}

    @app.put("/api/admin/settings")
    def settings(body: schemas.Settings, authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        with store.transaction(engine) as db:
            user = require(db, authorization, ("admin",))
            result = db.execute(store.versions.insert().values(data=body.model_dump()))
            identifier = result.inserted_primary_key[0]
            audit(db, user, "methodology.create", {"version": identifier})
            return {"version": identifier}

    @app.post("/api/admin/external", status_code=201)
    def import_external(body: schemas.External, authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        with engine.begin() as db:
            user = require(db, authorization, ("admin",))
            for entry in body.entries:
                get(db, store.bands, entry.band)
            data = body.model_dump(mode="json")
            keys = {k: data[k] for k in ("publisher", "season", "division", "period")}
            old = store.one(db, store.external, *(store.external.c[k] == v for k, v in keys.items()))
            store.save(db, store.external, keys, {"data": data})
            audit(db, user, "external.import", {**keys, "previous": old, "publication": data})
            return {"entries": len(body.entries)}

    @app.post("/api/admin/snapshots", status_code=201)
    def snapshot(season: int = SEASON, model: str = "all", perspective: Perspective = "consensus",
                 authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        with store.transaction(engine) as db:
            user = require(db, authorization, ("admin",))
            data = ranking_data(db, season, model, perspective)
            result = db.execute(store.snapshots.insert().values(season=season, model=model, perspective=perspective,
                                version=data["version"], data={"date": utc(), "rows": data["rows"]}))
            identifier = result.inserted_primary_key[0]
            audit(db, user, "snapshot.create", {"id": identifier})
            return {"id": identifier}

    @app.get("/api/admin/audit")
    def audit_history(authorization: Annotated[str | None, Cookie(alias=COOKIE)] = None):
        with engine.connect() as db:
            require(db, authorization, ("admin",))
            query = select(store.audit).order_by(store.audit.c.id.desc()).limit(100)
            return [dict(row) for row in db.execute(query).mappings()]

    serve_application(app)
    return app

app = create_app()

