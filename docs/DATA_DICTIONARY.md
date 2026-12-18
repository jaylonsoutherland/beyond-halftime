# Data dictionary

| Table | Purpose |
| --- | --- |
| bands | Institution records and source-attributed marching program facts |
| rubrics | Published category definitions and fixed integer anchors |
| users / sessions | Local users, salted password hashes, expiring hashed session tokens |
| performances | One institution, normalized event, date, and performance type per row |
| videos | YouTube evidence, verification status and metadata for a performance |
| evaluations | One draft or publication per analyst and performance, storing category scores and timestamps |
| methodologies | Append-only ranking and evaluation threshold versions |
| external_rankings | Publication metadata and attributed ranks keyed by publisher, season, period and division |
| ranking_snapshots | Immutable copies of computed rankings and their methodology version |
| audit | Actor, action, timestamp and editorial or administrative change data |

The SQLite schema uses enforced foreign keys and uniqueness constraints. Flexible content and archive payloads use SQLite JSON columns through SQLAlchemy. Startup uses idempotent schema creation and insert-if-absent seeds. Existing databases should be backed up before future schema migrations.


The personal_lists table stores one private list per user. It holds the title, rubric, ordered schools, category scores, and written explanations. Revisions prevent one tab from overwriting a newer saved list.

The personal_presets table stores one rankings list per user and format, with segment scores, order, explanation, and revision. The battle_wishlists table stores one private wishlist per user with matchup type, both band IDs, notes, and revision. Both use optimistic revision checks.
