# BEYOND HALFTIME
## Autonomous Full-Stack Development Master Specification

### 1. Role and Mission

Act as a principal full-stack software engineer, senior data analyst, database architect, sports media product designer, UI/UX specialist, and knowledgeable HBCU marching band analyst.

You are operating directly inside my VS Code workspace with access to the project directory, terminal, and available development tools.

Your assignment is to independently research, design, develop, test, and deliver a fully functional web application called **Beyond Halftime**.

Beyond Halftime is an independent HBCU marching band media, analytics, and editorial platform founded by Jaylon Southerland and Kyle Rogers II.

The platform will support an upcoming YouTube channel focused on HBCU marching band culture, performance analysis, rankings, debates, and commentary.

Combine the best elements of:

- ESPN
- Pro Football Focus (PFF)
- 247Sports
- The Athletic
- Sports Reference
- Modern collegiate athletics websites

Create an original, credible sports media product centered on structured human evaluation, transparent scoring methodologies, historical data, and interactive rankings.

This is a personal passion project. Prioritize rapid development, exceptional visual design, usability, and functional features without unnecessary enterprise-level complexity.

### 2. Autonomous Execution Rules

Build the actual application inside the current workspace. Do not merely provide code snippets, tutorials, wireframes, or development plans.

You are authorized to:

- Inspect the development environment.
- Create and modify project files.
- Install necessary dependencies.
- Execute development commands.
- Research publicly available information.
- Initialize and populate databases.
- Implement frontend and backend functionality.
- Run migrations and seed scripts.
- Launch local development servers.
- Run automated tests.
- Inspect rendered pages using browser automation when available.
- Debug and resolve implementation errors.
- Create local Git commits after major milestones.

Make reasonable engineering decisions independently. Request clarification only when a decision genuinely prevents further development.

Do not modify unrelated files outside the project workspace, expose secrets, deploy publicly, purchase services, or perform destructive operations without authorization.

If network access, API credentials, or external services are unavailable, implement a functional local fallback and continue.

Maintain:

- `AGENTS.md` for persistent engineering instructions.
- `DEVELOPMENT.md` for implementation progress, decisions, limitations, and outstanding tasks.
- `README.md` for installation and startup instructions.
- `docs/PRODUCT_SPEC.md` for the complete product requirements.

Do not stop after planning. Begin implementation immediately.

### 3. Implementation Priorities

Develop the application in three phases.

**Phase 1: Functional Core**

- Project architecture
- Database initialization
- Professional design system
- Homepage and navigation
- HBCU band directory
- Scoring rubrics
- Evaluation Studio
- Ranking calculation engine
- National and conference rankings
- Individual band profiles
- Persistent storage
- Basic administrative authentication
- Core calculation tests

**Phase 2: Advanced Analytics**

- Independent analyst rankings
- Consensus rankings
- Analyst disagreement analytics
- Head-to-head comparisons
- Historical ranking snapshots
- Specialty rankings
- External rankings
- YouTube performance library
- Advanced statistical analysis

**Phase 3: Media and Refinement**

- Media Studio
- Downloadable graphics
- Editorial content tools
- Expanded administrative functionality
- Comprehensive testing
- Mobile optimization
- Security review
- Visual refinement

Complete and test each phase before advancing.

Do not sacrifice working core functionality to implement advanced features prematurely.

Continue autonomously between phases. If execution limits interrupt development, update `DEVELOPMENT.md` with precise continuation instructions.

### 4. Technology Stack

Use the following technologies unless an alternative is technically necessary.

**Frontend**

- React
- TypeScript
- Vite
- Tailwind CSS
- Recharts
- TanStack Table
- Lucide React
- React Router

**Backend**

- Python
- FastAPI
- SQLAlchemy
- Pydantic
- Pandas
- NumPy
- SQLite

**Testing**

- Pytest
- Vitest
- Playwright

**Integrations**

- YouTube Data API v3
- Official university and marching band branding assets
- Publicly available external HBCU band rankings

Use SQLite for initial development. Do not require paid services, cloud infrastructure, or external API credentials for core functionality.

Maintain a modular architecture suitable for future PostgreSQL migration and cloud deployment.

Ensure installation and startup are compatible with Windows PowerShell and VS Code.

### 5. Comprehensive HBCU Marching Band Database

Research every member institution of:

- Southwestern Athletic Conference (SWAC)
- Mid-Eastern Athletic Conference (MEAC)
- Southern Intercollegiate Athletic Conference (SIAC)
- Central Intercollegiate Athletic Association (CIAA)

Include HBCU marching band programs outside these conferences, including but not limited to:

- North Carolina A&T State University
- Tennessee State University
- Hampton University
- Langston University

Do not restrict coverage to traditionally recognized HBCU athletic conferences.

Verify each institution's current athletic conference, athletic classification, and marching band program status.

Support NCAA Division I, Division II, Division III, NAIA, independent institutions, and other applicable classifications.

Maintain records for institutions without verified active marching bands, but exclude them from active rankings.

Each institutional record should contain:

- Unique identifier
- University name
- University abbreviation
- Official marching band name
- Athletic conference
- Athletic classification
- City and state
- University logo
- Band logo, when available
- Primary and secondary school colors
- Official university website
- Official band website
- Official YouTube channel
- Social media links
- Band director, when verified
- Program description
- Historical information
- Active program status
- Source URLs
- Verification date

Preserve historical conference affiliations where available.

Retrieve official branding assets from legitimate sources where permitted. Implement graceful image and branding fallbacks.

Never fabricate institutional information, band names, logos, directors, rankings, or video links.

If information cannot be verified, store it as unknown and flag it for administrative review.

### 6. External Rankings Center

Research ESPN HBCU marching band rankings and other credible published collegiate marching band rankings.

Collect available information including:

- Division I Top 10
- Division II Top 10
- Publication date
- Ranking period
- Season
- University
- Current rank
- Previous rank
- Published score
- Source URL
- Published methodology

Prioritize the latest available season while supporting historical ranking snapshots.

Create an External Rankings Center that allows users to:

- Browse external rankings.
- Compare ESPN and Beyond Halftime rankings.
- Filter by season, publication, division, and ranking period.
- Identify ranking differences.
- View historical external ranking trends.
- Access original sources.

Support manual entry, CSV imports, and JSON imports when automated retrieval is unavailable.

Respect website access restrictions and applicable usage terms.

Do not assume external rankings exist for every season or category.

Never fabricate external rankings.

### 7. Official Beyond Halftime Scoring System

Every evaluation category uses a 1.0 to 10.0 scale with decimal increments of 0.1.

Use the following classifications:

| Score | Classification | Definition |
|---|---|---|
| 10 | Exceptional | Exemplary performance with virtually no discernible weaknesses |
| 9 | Elite | Outstanding performance with minor imperfections |
| 8 | Excellent | Highly accomplished performance with limited weaknesses |
| 7 | Very Good | Strong performance with noticeable room for improvement |
| 6 | Above Average | Exceeds fundamental collegiate expectations |
| 5 | Average | Meets fundamental collegiate expectations |
| 4 | Below Average | Noticeable deficiencies affecting performance quality |
| 3 | Poor | Significant and recurring deficiencies |
| 2 | Very Poor | Major deficiencies throughout the performance |
| 1 | Unsatisfactory | Fails to demonstrate fundamental proficiency |

Create detailed, category-specific scoring anchors for every integer from 1 through 10.

Each anchor must describe observable performance characteristics specific to its category.

Decimal scores represent performance between adjacent integer anchors.

Store all rubrics in the database and expose them through the Methodology page and Evaluation Studio.

Allow N/A for categories that cannot reasonably be evaluated.

Never interpret missing footage or unavailable evidence as poor performance.

For incomplete evaluations:

- Exclude N/A categories from the applicable denominator.
- Display the number of evaluated categories.
- Clearly identify incomplete evaluations.
- Calculate normalized scores only when minimum evidence requirements are satisfied.
- Prevent insufficiently supported evaluations from entering official rankings.

Make minimum evidence requirements configurable.

### 8. Zero Quarter and Fifth Quarter Rubric

Evaluate Zero Quarter and Fifth Quarter performances using ten categories, each worth a maximum of ten points.

| Category | Evaluation Focus |
|---|---|
| Musicianship | Technical instrumental proficiency, articulation, intonation, and rhythmic competence |
| Musicality | Artistic expression, phrasing, dynamics, interpretation, and musical intent |
| Cleanliness | Collective ensemble precision, entrances, releases, and synchronization |
| Arrangement | Instrumentation, voicing, structure, orchestration, and musical effectiveness |
| Difficulty | Technical, rhythmic, harmonic, and musical demands |
| Tone Quality | Sound production, resonance, control, and tonal consistency |
| Balance and Blend | Relationship between sections and overall ensemble balance |
| Energy and Presence | Confidence, intensity, engagement, and performance presence |
| Percussion Execution | Rhythmic precision, technique, consistency, and ensemble integration |
| Originality | Distinctive musical ideas, interpretation, and creative identity |

**Maximum score: 100 points.**

Provide detailed explanations and scoring anchors for every category.

Differentiate musicianship, musicality, and cleanliness.

Avoid double-counting overlapping performance qualities.

Do not equate loudness with quality, difficulty with execution, or popularity with musical excellence.

### 9. Halftime Show Rubric

Implement a separate 100-point halftime show evaluation.

| Category | Evaluation Focus |
|---|---|
| Musical Execution | Accuracy, ensemble precision, and overall musical performance |
| Musical Arrangement | Effectiveness and creativity of musical selections and arrangements |
| Marching Precision | Individual marching technique, alignment, and synchronization |
| Drill Design | Complexity, creativity, and effectiveness of field movement |
| Formation Execution | Accuracy and clarity of formations |
| Choreography and Auxiliary Integration | Coordination of dancers, auxiliaries, and marching musicians |
| Show Composition and Transitions | Structure, pacing, sequencing, and transitions |
| Creativity and Originality | Distinctive concepts and innovative presentation |
| Entertainment Value | Audience engagement and overall presentation effectiveness |
| Overall Cohesion | Integration of musical, visual, and thematic elements |

Each category is worth ten points.

Provide category-specific scoring anchors from 1 through 10.

Evaluate halftime shows as complete productions rather than exclusively musical performances.

### 10. Ranking Engine and Statistical Models

Implement a centralized, independently testable ranking engine.

**Model A: Zero and Fifth Quarter Combined**

- Zero Quarter: 50%
- Fifth Quarter: 50%

**Model B: Complete Game Day**

- Zero Quarter: 25%
- Halftime: 50%
- Fifth Quarter: 25%

**Model C: Individual Performance**

- Zero Quarter
- Halftime
- Fifth Quarter
- Battle of the Bands
- Individual Stand Tunes

**Model D: Specialty Rankings**

- Musicianship
- Musicality
- Arrangement
- Cleanliness
- Difficulty
- Tone Quality
- Balance and Blend
- Percussion
- Originality
- Energy
- Consistency

Use season-level averages across eligible performances.

Make ranking weights configurable through the administrative interface.

Implement:

- Weighted performance averages
- Category averages
- Ranking movement
- Standard deviation
- Performance consistency
- Season-over-season improvement
- Evaluator agreement
- Conference comparisons
- Sample sizes
- Historical snapshots
- Ranking eligibility

Additional requirements:

- Define deterministic tie-breaking rules.
- Distinguish provisional and official rankings.
- Support configurable minimum performance requirements.
- Prevent missing evidence from being treated as zero.
- Prevent duplicate performance records and double-counting.
- Preserve methodology versions.
- Preserve historical rankings when scoring configurations change.
- Display evaluated performance counts.
- Document all mathematical formulas.

Calculate analyst consensus at the performance level before aggregating season results, so an analyst who submits more evaluations does not automatically receive greater influence.

When required components are missing from a composite ranking, mark the result provisional or ineligible according to the configured methodology.

Do not silently redistribute missing category weights.

### 11. Rankings Center

Build a comprehensive interactive Rankings Center.

**National Rankings**

- Division I Top 10
- Division II Top 10
- National Top 25
- All HBCU Power Rankings

**Conference Rankings**

- SWAC Top 5
- MEAC Top 5
- SIAC Top 5
- CIAA Top 5
- Full conference rankings
- Other HBCU programs

**Performance Rankings**

- Zero Quarter
- Fifth Quarter
- Zero and Fifth Quarter Combined
- Halftime
- Complete Game Day
- Battle of the Bands
- Individual Stand Tunes

**Specialty Rankings**

- Best Musicianship
- Best Musicality
- Best Arrangements
- Best Brass Sections
- Best Woodwind Sections
- Best Percussion Sections
- Most Creative
- Most Consistent
- Most Improved

Create additional section-specific evaluation fields where specialty rankings cannot be derived from the standard rubrics.

Do not infer brass or woodwind rankings from unrelated overall scores.

Every ranking table should support:

- Current rank
- Previous rank
- Ranking movement
- University logo
- University name
- Band name
- Conference
- Division
- Overall score
- Number of evaluated performances
- Category breakdown
- Editorial commentary
- Ranking eligibility

Include sorting, searching, filtering, expandable rows, season selection, and direct navigation to band profiles.

Provide clear empty states when official ranking data is unavailable.

### 12. Independent Analyst Rankings

Support three editorial perspectives:

- Jaylon's Rankings
- Kyle's Rankings
- Beyond Halftime Consensus

Allow each analyst to independently evaluate performances.

Default to equal analyst weighting while allowing configurable consensus weights.

Implement:

- Individual analyst rankings
- Consensus calculations
- Category-level disagreements
- Differences between analyst rankings
- Analyst Disagreement Index
- Written editorial observations
- Optional blind evaluation workflow

Use comparable evaluations of the same performance when calculating analyst disagreement.

Allow manual editorial ranking overrides with mandatory written explanations.

Preserve original calculated rankings alongside editorial overrides.

Distinguish calculated rankings from editorial rankings.

### 13. Individual Band Profiles

Create a dedicated dynamic profile page for every band.

Each profile should include:

- University branding
- Band name and identity
- Institutional information
- National ranking
- Conference ranking
- Overall performance score
- Category breakdowns
- Radar charts
- Historical ranking trends
- Performance timelines
- Editorial scouting reports
- Strengths and weaknesses
- Highest-rated performances
- Recent performance footage
- ESPN ranking comparisons
- Analyst disagreements
- Historical rivalries
- Season statistics

Use school-specific colors tastefully without compromising the Beyond Halftime design system.

Only display strengths, weaknesses, scouting reports, and historical claims supported by verified information or actual analyst evaluations.

### 14. YouTube Performance Library

Integrate the YouTube Data API v3 when credentials are available.

Support searching by:

- University
- Opponent
- Event
- Season
- Song title
- Performance type

Retrieve available metadata:

- Video title
- Video ID
- Thumbnail
- Channel name
- Upload date
- Duration
- Original URL
- Embedding availability

Implement manual YouTube URL entry as a fully functional alternative.

Allow administrators to associate multiple videos with a single performance.

Include:

- Video verification workflow
- Embedded playback
- Timestamped editorial observations
- Performance categorization
- Search and filtering
- Evaluation Studio integration

Allow analysts to watch footage while completing evaluations.

Do not automatically generate musical performance scores from views, likes, comments, or video popularity.

### 15. Head-to-Head Comparison Center

Allow users to compare two to four marching bands simultaneously.

Include:

- School logos
- Current rankings
- Overall scores
- Category comparisons
- Radar charts
- Performance trends
- Historical matchups
- Embedded footage
- Analyst opinions
- Consensus rankings
- External rankings
- Evaluated performance counts

Allow comparisons by season, performance type, and analyst perspective.

Make the comparison interface suitable for generating YouTube debate topics, rivalry discussions, and statistical analysis.

### 16. Administrative Evaluation Studio

Build a secure administrative dashboard with authenticated analyst and administrator accounts.

Support:

- Adding and editing university records
- Managing band profiles
- Creating performance records
- Attaching YouTube footage
- Completing scoring rubrics
- Adding timestamped observations
- Writing editorial explanations
- Saving draft evaluations
- Publishing evaluations
- Modifying scoring weights
- Managing ranking eligibility
- Importing external rankings
- Reviewing historical changes
- Exporting data

The evaluation interface should include:

- Interactive scoring controls
- Direct numerical score entry
- N/A selection
- Category definitions
- Expandable scoring anchors
- Embedded video playback
- Automatic score calculations
- Real-time score visualizations
- Draft saving
- Validation and error messages
- Publication controls

Implement persistent storage, authentication, input validation, and audit history.

Protect administrative endpoints at the backend level. Do not rely exclusively on hiding frontend navigation.

Keep drafts private until published.

Never hardcode production credentials.

### 17. Media Studio

Create a Beyond Halftime content production center.

Allow administrators to generate branded downloadable graphics for:

- SWAC Top 5
- Division I Top 10
- Division II Top 10
- National Top 25
- Weekly Power Rankings
- Band Report Cards
- Head-to-Head Comparisons
- Analyst Disagreements
- ESPN vs. Beyond Halftime
- Category Leaders
- Ranking Movement
- Season Recaps

Support PNG exports in:

- 1080 × 1080
- 1080 × 1350
- 1920 × 1080
- 1080 × 1920

Provide customizable templates, live previews, titles, ranking periods, analyst names, and branding controls.

Generate editable YouTube talking points from existing editorial evaluations and calculated statistics.

Do not invent performance observations.

Use deterministic templates when external AI services are unavailable.

Support CSV and JSON data exports for further analysis.

### 18. Professional Visual Design

Visual quality is a major requirement.

Create an original, premium sports media aesthetic inspired by professional editorial publications and advanced sports analytics platforms.

**Brand palette**

- Obsidian: `#101114`
- Warm White: `#F5F3EE`
- Championship Gold: `#D4A64A`
- Slate: `#252A32`

Use:

- Strong editorial typography
- Confident headlines
- Clean layouts
- Intentional spacing
- Professional data tables
- School logos
- High-quality charts
- Restrained gold accents
- Clear visual hierarchy
- Responsive layouts
- Accessible contrast
- Subtle animations where useful

The homepage must resemble a professional sports media publication rather than an administrative dashboard.

Include:

- Editorial masthead
- Featured national rankings
- Conference navigation
- Featured band profiles
- Recent evaluations
- Ranking movement
- Featured performance footage
- Analyst commentary
- Rivalry comparisons
- Latest external rankings

Use appropriate empty states when content is unavailable.

Avoid generic AI-generated design patterns:

- Excessively rounded cards
- Purple and blue gradients
- Excessive glassmorphism
- Oversized empty hero sections
- Random decorative icons
- Repetitive card grids
- Unnecessary badges
- Excessive whitespace
- Fake statistics
- Generic stock photography

Design every page with a deliberate purpose and visual hierarchy.

Create dedicated desktop and mobile experiences.

### 19. Navigation and Application Structure

**Public navigation**

- Home
- Rankings
- Conferences
- Band Directory
- Performances
- Compare
- External Rankings
- Methodology

**Authenticated administrative navigation**

- Evaluation Studio
- Database Manager
- Rankings Manager
- Media Studio
- Settings

Ensure all implemented navigation routes function correctly.

Do not create decorative buttons or links that lead nowhere.

Features that have not yet been implemented should be clearly identified rather than presented as functional.

### 20. Database Architecture and Data Integrity

Design a normalized relational database supporting entities such as:

- Universities
- Marching bands
- Conferences
- Conference affiliations
- Seasons
- Events
- Performances
- Performance videos
- Analysts
- Users
- Evaluations
- Evaluation category scores
- Scoring rubrics
- Scoring anchors
- Methodology versions
- Ranking configurations
- Ranking snapshots
- Ranking entries
- External ranking publications
- External ranking entries
- Editorial observations
- Editorial overrides
- Source records
- Audit logs

Use appropriate primary keys, foreign keys, uniqueness constraints, indexes, and validation.

Separate:

1. Verified institutional facts.
2. External published rankings.
3. Human editorial evaluations.
4. Calculated statistics.
5. Fictional demonstration data.

If real editorial evaluations are unavailable, implement a clearly labeled demonstration mode.

Demonstration data must not contaminate official rankings, analytics, or publication exports.

Never invent Beyond Halftime's editorial opinions.

Store source attribution and verification dates.

### 21. Project Structure

Use an organized monorepo similar to:

```text
beyond-halftime/
├── frontend/
├── backend/
├── data/
├── assets/
├── scripts/
├── tests/
├── docs/
│   ├── PRODUCT_SPEC.md
│   ├── SCORING_METHODOLOGY.md
│   ├── RANKING_ALGORITHMS.md
│   ├── DATA_DICTIONARY.md
│   ├── DESIGN_SYSTEM.md
│   └── SOURCE_MANIFEST.md
├── README.md
├── DEVELOPMENT.md
├── AGENTS.md
├── .env.example
└── .gitignore
```

Include:

- Database initialization and migration scripts
- Database seed scripts
- Source manifests
- Scoring rubric definitions
- Reusable frontend components
- API documentation
- Configuration files
- Automated tests
- Windows-compatible startup scripts

Keep secrets, local databases containing private data, dependency directories, and generated build artifacts out of version control as appropriate.

Provide a simple startup command or PowerShell script that launches the frontend and backend together.

### 22. Testing and Acceptance Criteria

Before declaring a phase complete, test its implemented functionality.

Verify:

- Frontend builds successfully.
- Backend starts successfully.
- Database initializes correctly.
- University and band records load.
- Ranking filters and sorting work.
- Band profile navigation works.
- Performance evaluations persist after restarting.
- Ranking calculations are mathematically correct.
- Analyst consensus calculations are correct.
- Missing scores and N/A values are handled correctly.
- Ranking eligibility rules work.
- Historical snapshots remain intact.
- Comparison tools function.
- YouTube URLs are validated.
- Administrative access controls work.
- Unauthorized API requests are rejected.
- Media Studio exports produce valid images.
- Mobile layouts are responsive.
- Missing-image fallbacks work.
- Empty, loading, and error states are implemented.
- Demonstration data is clearly labeled and isolated.
- Browser console errors are resolved.
- Automated tests pass.

Inspect the rendered application at desktop and mobile viewport sizes when browser automation is available.

Fix critical failures before moving forward.

Do not consider the application complete merely because source files exist.

### 23. Final Deliverables

Deliver:

- Fully functional Beyond Halftime application
- Complete frontend and backend
- Initialized database
- Verified HBCU band directory
- Interactive national and conference rankings
- Official scoring rubrics
- Administrative Evaluation Studio
- Independent analyst and consensus rankings
- Individual band profiles
- External ranking import system
- Performance library
- Comparison Center
- Media Studio
- Automated tests
- Setup documentation
- Source attribution
- Environment variable template
- Windows-compatible startup script

At completion, report:

1. Features implemented.
2. Verified database coverage.
3. Test results.
4. Application startup instructions.
5. Local application URL.
6. External API requirements.
7. Known limitations.
8. Features requiring further development.

Do not claim unimplemented or untested functionality is complete.

### Final Execution Directive

Begin implementation immediately.

Inspect the workspace, establish the architecture, initialize the project, and start developing Phase 1.

Keep planning concise. Spend the majority of your effort implementing, testing, debugging, and refining the actual application.

Prioritize a visually impressive, functional product over premature optimization.

Continue through subsequent phases as execution capacity permits.

The final product should feel like a credible, independent HBCU marching band analytics and media platform commissioned by a professional sports media organization, not a classroom assignment, generic dashboard, or basic AI-generated prototype.

**Build Beyond Halftime.**