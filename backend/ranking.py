"""Performance-level consensus and season aggregation, without imputed scores."""
from collections import defaultdict
from statistics import mean, pstdev

DEFAULT = {
    "minimum_categories": 8, "minimum_performances": 2, "missing": "provisional",
    "weights": {"quarters": {"zero": 50, "fifth": 50},
                "gameday": {"zero": 25, "halftime": 50, "fifth": 25}},
    "analysts": {"jaylon": 1, "kyle": 1},
}

def performance_score(scores, keys, minimum):
    """Return a score out of 100 once enough rubric categories have evidence."""
    evidence = [scores[k] for k in keys if scores.get(k) is not None]
    return (mean(evidence) * 10 if len(evidence) >= minimum else None, len(evidence))

def weighted(items):
    count = sum(w for _, w in items)
    return sum(v * w for v, w in items) / count if count else None

def performance_consensus(evaluations, perspective, settings):
    selected = [e for e in evaluations if e["normalized"] is not None and
                (perspective == "consensus" or e["analyst"] == perspective)]
    weights = settings["analysts"]
    selected = [e for e in selected if weights.get(e["analyst"], 0) > 0 or perspective != "consensus"]
    weight = lambda e: weights.get(e["analyst"], 0) if perspective == "consensus" else 1
    result = weighted([(e["normalized"], weight(e)) for e in selected])
    if result is None:
        return None
    categories = defaultdict(list)
    for evaluation in selected:
        for key, value in evaluation["scores"].items():
            if value is not None:
                categories[key].append((value, weight(evaluation)))
    # Disagreement is meaningful only where both analysts scored the same category.
    disagreement = {}
    if len(selected) == 2:
        left, right = (e["scores"] for e in selected)
        disagreement = {k: round(abs(v - right[k]), 2) for k, v in left.items()
                        if v is not None and right.get(k) is not None}
    return {"score": result, "categories": {k: weighted(v) for k, v in categories.items()},
            "disagreement": disagreement, "notes": [e["notes"] for e in selected if e["notes"]]}

def rank(bands, samples, model, perspective, settings, previous=None):
    previous = previous or {}
    rows = []
    for band in bands:
        if band["status"] != "active":
            continue
        scores, categories, disagreements, notes = defaultdict(list), defaultdict(list), [], []
        composite = settings["weights"].get(model)
        selected = []
        for performance in samples.get(band["id"], []):
            kind = performance["kind"]
            if (composite and kind not in composite) or (model in ("zero", "halftime", "fifth", "stand", "battle") and model != kind):
                continue
            evaluation = performance_consensus(performance["evaluations"], perspective, settings)
            if evaluation is None:
                continue
            if model.startswith("category:") and model.split(":", 1)[1] not in evaluation["categories"]:
                continue
            selected.append(evaluation["score"])
            scores[kind].append(evaluation["score"])
            for key, score in evaluation["categories"].items():
                categories[key].append(score)
            disagreements.extend(evaluation["disagreement"].values())
            notes.extend(evaluation["notes"])
        count = len(selected)
        if not count:
            continue
        missing = list(set(composite or {}) - set(scores))
        deviation = pstdev(selected) if count >= 2 else None
        prior = previous.get(band["id"], {})
        average = mean(selected)
        change = average - prior["average"] if prior.get("average") is not None else None
        if composite:
            # Wait for evidence in every weighted phase before assigning a composite score.
            score = None if missing else sum(mean(scores[k]) * w for k, w in composite.items()) / 100
        elif model.startswith("category:"):
            score = mean(categories[model.split(":", 1)[1]]) * 10
        elif model == "consistency":
            score = 100 - deviation if deviation is not None else None
        elif model == "improved":
            score = change
        else:
            score = average
        eligibility = "official" if count >= settings["minimum_performances"] and score is not None else "provisional"
        if missing and settings["missing"] == "ineligible":
            eligibility = "ineligible"
        rows.append(dict(band=band, score=round(score, 4) if score is not None else None,
                         average=round(average, 4), sample=count, eligibility=eligibility, missing=sorted(missing),
                         deviation=round(deviation, 2) if deviation is not None else None,
                         improvement=round(change, 2) if change is not None else None,
                         disagreement=round(mean(disagreements), 2) if disagreements else None,
                         categories={k: round(mean(v), 2) for k, v in categories.items()}, notes=notes))
    # Keep provisional rows visible and use sample size and band ID to break score ties.
    rows.sort(key=lambda row: (row["eligibility"] != "official", row["score"] is None,
                               -(row["score"] or 0), -row["sample"], row["band"]["id"]))
    position = 0
    for row in rows:
        old = previous.get(row["band"]["id"], {}).get("rank")
        official = row["eligibility"] == "official"
        position += official
        row.update(rank=position if official else None, previous_rank=old,
                   movement=old - position if official and old is not None else None)
    return rows

