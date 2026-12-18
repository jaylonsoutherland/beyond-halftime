"""Validate incoming writes before they reach the database or scoring code."""

from datetime import date as Date
from typing import Annotated, Literal

from pydantic import BaseModel, Field, HttpUrl, StringConstraints, model_validator

Short = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=180)]
# A missing mark is represented by None on fields that accept it.
Score = Annotated[float, Field(ge=1, le=10, multiple_of=0.1)]
Kinds = Literal["zero", "halftime", "fifth", "battle", "stand"]

class Launch(BaseModel):
    code: Annotated[str, StringConstraints(pattern=r"^[A-Za-z0-9_-]{43}$")]

class Login(BaseModel):
    username: Short
    password: Annotated[str, Field(min_length=1, max_length=256)]
    remember: bool = False

class MemberAppearance(BaseModel):
    initials: Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^[A-Za-z0-9]{1,3}$")] | None = None

class MemberPasswordReset(BaseModel):
    code: Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^(?:BH-)?[A-Za-z0-9_-]{43}$")]
    password: Annotated[str, Field(min_length=12, max_length=256)]
    member: Literal["jaylon", "kyle"] | None = None

class FilmEvaluation(BaseModel):
    youtube: Annotated[str, StringConstraints(pattern=r"^[A-Za-z0-9_-]{11}$")]
    band: Short

class Performance(BaseModel):
    band: Short
    kind: Kinds
    event: Short
    date: Date
    opponent: str = Field("", max_length=180)
    song: str = Field("", max_length=180)

class Video(BaseModel):
    url: HttpUrl
    title: Short
    verified: bool = False
    embeddable: bool = True

class Observation(BaseModel):
    seconds: int = Field(ge=0, le=43200)
    text: Short

class Evaluation(BaseModel):
    scores: dict[str, Score | None] = Field(max_length=12)
    notes: str = Field("", max_length=5000)
    observations: list[Observation] = Field(default_factory=list, max_length=100)
    published: bool = False

class ClipNote(BaseModel):
    text: str = Field("", max_length=2000)
    score: Score | None = None
    seconds: int | None = Field(None, ge=0, le=21600)
    revision: int = Field(0, ge=0)
    publish: bool = False

class PersonalRankingEntry(BaseModel):
    band: Short
    scores: dict[str, Score | None] = Field(default_factory=dict, max_length=10)
    reasoning: str = Field("", max_length=3000)

class PersonalRanking(BaseModel):
    title: Short = "My band rankings"
    rubric: Literal["stands", "halftime"] = "stands"
    entries: list[PersonalRankingEntry] = Field(default_factory=list, max_length=100)
    revision: int = Field(0, ge=0)

    @model_validator(mode="after")
    def unique_bands(self):
        if len({entry.band for entry in self.entries}) != len(self.entries):
            raise ValueError("A band can appear only once in your list.")
        return self

class PresetRankingEntry(PersonalRankingEntry):
    phase_scores: dict[str, Annotated[dict[str, Score | None], Field(max_length=10)]] = Field(default_factory=dict, max_length=3)

class PresetRanking(PersonalRanking):
    entries: list[PresetRankingEntry] = Field(default_factory=list, max_length=100)

class DreamBattle(BaseModel):
    kind: Literal["band", "percussion", "brass", "woodwinds"]
    first: Short
    second: Short
    notes: str = Field("", max_length=3000)

    @model_validator(mode="after")
    def distinct_bands(self):
        if self.first == self.second:
            raise ValueError("Choose two different bands.")
        return self

class BattleWishlist(BaseModel):
    entries: list[DreamBattle] = Field(default_factory=list, max_length=100)
    revision: int = Field(0, ge=0)

    @model_validator(mode="after")
    def distinct_battles(self):
        if len({(item.kind, *sorted((item.first, item.second))) for item in self.entries}) != len(self.entries):
            raise ValueError("That matchup is already on your list for this battle type.")
        return self

class Settings(BaseModel):
    minimum_categories: int = Field(ge=1, le=10)
    minimum_performances: int = Field(ge=1, le=100)
    missing: Literal["provisional", "ineligible"]
    weights: dict[str, dict[str, int]]
    analysts: dict[str, int]

    @model_validator(mode="after")
    def check_weights(self):
        expected = {"quarters": {"zero", "fifth"}, "gameday": {"zero", "halftime", "fifth"}}
        if self.weights.keys() != expected.keys() or any(
            weights.keys() != expected[model] or sum(weights.values()) != 100 or min(weights.values()) < 1
            for model, weights in self.weights.items()
        ):
            raise ValueError("Every model requires its component weights to be positive and total 100.")
        if self.analysts.keys() != {"jaylon", "kyle"} or min(self.analysts.values()) < 0 or not sum(self.analysts.values()):
            raise ValueError("Provide nonnegative Jaylon and Kyle weights with a positive total.")
        return self

class Band(BaseModel):
    id: Annotated[str, StringConstraints(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$", max_length=60)]
    name: Short
    abbreviation: Annotated[str, StringConstraints(min_length=1, max_length=12)]
    location: Short
    conference: Short
    division: Short
    band: Short | None = None
    status: Literal["active", "inactive", "unknown"]
    hbcu: bool = True
    source: HttpUrl
    band_source: HttpUrl | None = None
    verified: Date
    website: HttpUrl | None = None
    logo: HttpUrl | None = None
    director: Short | None = None
    description: str | None = Field(None, max_length=5000)

class Entry(BaseModel):
    band: Short
    rank: int = Field(ge=1)
    previous_rank: int | None = Field(None, ge=1)
    score: float | None = Field(None, allow_inf_nan=False)

class External(BaseModel):
    publisher: Short
    season: int = Field(ge=1900, le=2200)
    division: Short
    period: Short
    date: Date | None = None
    url: HttpUrl
    methodology: str = Field("", max_length=2000)
    entries: list[Entry] = Field(min_length=1, max_length=250)

    @model_validator(mode="after")
    def check_entries(self):
        if len({row.band for row in self.entries}) != len(self.entries):
            raise ValueError("An institution can appear only once in each publication.")
        return self

