# Crypt Redesign — Requirements

## Introduction

The first build of Codebase Crypt works end to end but looks like a generic dark-mode template, and its Ghost label does not mean what the pitch promises. This spec covers the redesign agreed in the Nov 29 design session: a cinematic gothic interface in which every spooky element encodes a real metric, trustworthy Ghost detection across languages, and the Kiro workflow and submission assets needed for Kiroween 2026 (Costume Contest).

Terms follow `GLOSSARY.md`. The Ghost rule is recorded in `docs/adr/0001-conservative-ghost-detection.md`. Each requirement maps to GitHub issues in `tasks.md`.

## Requirements

### Requirement 1: Kiro foundation

**User Story:** As a judge reviewing Kiro usage, I want steering, hooks, and specs that visibly drive the build, so that I can see how Kiro shaped the project.

#### Acceptance Criteria

1. THE repository SHALL contain steering files for product, tech, and design rules under `.kiro/steering/`.
2. WHEN the agent saves a component or global style file, THE design-system steering SHALL be included in the agent's context.
3. WHEN the agent saves the scoring module or its tests, THE scoring hook SHALL run the scoring test suite.
4. THE redesign SHALL be tracked by this spec, with every task linked to a GitHub issue.

### Requirement 2: Production deployment and Exorcise protection

**User Story:** As a judge, I want a live URL that keeps working all week, so that I can test the product whenever I review it.

#### Acceptance Criteria

1. THE app SHALL be deployed to a public production URL listed in the repository's About section.
2. THE GitHub token SHALL have public-repository read access only.
3. WHEN a visitor exceeds 10 Exorcises in one hour, THE system SHALL return the template spec bundle with a visible note instead of calling the LLM.
4. WHEN an Exorcise is requested for a file whose content hash was already exorcised, THE system SHALL return the cached spec bundle without calling the LLM.
5. THE rate limit SHALL hold across server instances.

### Requirement 3: Design system

**User Story:** As a visitor, I want a coherent cinematic gothic interface, so that the product feels intentional and memorable.

#### Acceptance Criteria

1. THE interface SHALL use only the theme tokens defined in the design-system steering.
2. THE interface SHALL meet WCAG AA contrast (4.5:1) for every text color on every surface.
3. THE interface SHALL render display text in Cormorant Garamond, UI text in Geist, and paths and metrics in JetBrains Mono.
4. WHILE a file is Healthy, THE Crypt SHALL render it without emitted light.
5. WHEN a glow animates, THE system SHALL animate opacity only.

### Requirement 4: Trustworthy Ghosts

**User Story:** As a developer who summons my own repository, I want a Ghost to mean code nothing uses, so that I can trust every label in the Crypt.

#### Acceptance Criteria

1. WHEN a repository is summoned, THE system SHALL scan up to 400 source files for imports and references.
2. THE system SHALL classify a file as a Ghost only WHEN no other scanned file imports or references it AND it has no recent commits AND it is not an entrypoint, test, migration, script, config file, or file named in a build or config file.
3. IF an unresolved import could point to a file, THEN THE system SHALL NOT classify that file as a Ghost.
4. IF the repository has more than 400 source files, THEN THE system SHALL NOT classify any file as a Ghost AND THE HUD SHALL state that Ghost detection was limited.
5. THE system SHALL resolve imports for JS/TS, Python, Go, Rust, PHP, Dart, Ruby, and C/C++ headers.
6. THE system SHALL use name search for Java, Kotlin, C#, Swift, Elixir, Scala, and Rails-style Ruby.
7. IF a repository's main language has no detector, THEN THE HUD SHALL state that Ghost detection is not available for that language.
8. THE Inspector SHALL show how many files import or reference the selected file.
9. FOR ALL generated file graphs, a file that another file imports or references SHALL NOT be a Ghost (property test).

### Requirement 5: Story repository

**User Story:** As the presenter, I want a real repository whose Crypt tells the video's story, so that every shot in the demo is live and repeatable.

#### Acceptance Criteria

1. THE demo repository `haunted-checkout` SHALL be public, MIT licensed, and labeled as a demo with scripted history.
2. THE haunted-checkout Crypt SHALL show 19 Hauntings out of 63 files with grade Haunted, including `legacy_sync.js` as a Ghost and `checkout.ts` as a Cursed Relic.
3. WHEN `legacy_sync.js` is deleted, THE haunted-checkout Crypt SHALL show grade Restless.
4. THE landing page SHALL offer haunted-checkout as a fourth demo crypt.

### Requirement 6: File nodes and chambers

**User Story:** As a developer scanning the map, I want each file's type, size, and risk visible at a glance, so that I can triage without opening anything.

#### Acceptance Criteria

1. THE Crypt SHALL show each Haunting type with a distinct shape cue that remains identifiable in grayscale.
2. THE Crypt SHALL scale each node with its lines of code between 1× and 1.6×.
3. THE Crypt SHALL set glow strength from the Haunting Score.
4. THE Crypt SHALL animate at most the 10 highest-scoring Hauntings.
5. WHILE `prefers-reduced-motion` is set, THE Crypt SHALL show no node movement.

### Requirement 7: Inspector

**User Story:** As a developer inspecting file after file, I want the details panel to stay out of the map's way, so that inspecting the next file takes one click.

#### Acceptance Criteria

1. WHILE the Inspector is open, THE Crypt SHALL remain visible and interactive.
2. WHEN another node is clicked, THE Inspector SHALL swap its content in place without replaying its open animation.
3. WHEN a node is selected, THE Crypt SHALL mark it and pan to keep it visible beside the Inspector.
4. WHEN Esc is pressed, THE Inspector SHALL close and return focus to the selected node.

### Requirement 8: Landing, loader, and reveal

**User Story:** As a first-time visitor, I want to see the product working before I read anything, so that I understand it within seconds.

#### Acceptance Criteria

1. THE landing page SHALL render a demo Crypt behind the hero, and clicking it SHALL open that demo.
2. THE landing page SHALL reach Largest Contentful Paint in under 2.5 s on a throttled mid-range laptop profile.
3. WHILE a live Summon is in progress, THE loader SHALL show the repository name and messages that make no false progress claims.
4. WHEN a Crypt appears, THE system SHALL reveal chambers first, then light Hauntings in ascending Haunting Score, within about 1.2 s.
5. WHILE the reveal plays, THE Crypt SHALL accept clicks.

### Requirement 9: Exorcise ritual

**User Story:** As a developer, I want Exorcise to feel like an event and cover the wait, so that a slow LLM response feels deliberate.

#### Acceptance Criteria

1. WHEN Exorcise is clicked, THE system SHALL play the ritual sequence and materialize the spec bundle modal from the node.
2. WHEN each spec file arrives, THE modal SHALL show its tab.
3. IF the LLM fails or the rate limit is reached, THEN THE system SHALL show the template spec bundle with a visible note.
4. WHEN an Exorcise completes, THE node SHALL show the Exorcised state for the rest of the session.

### Requirement 10: Fog

**User Story:** As a visitor, I want atmosphere that tells me how haunted a repository is without hiding data or slowing the app.

#### Acceptance Criteria

1. THE fog SHALL render with raw WebGL2 at 0.5× resolution and degrade to 0.35× and then 30 fps WHEN frames exceed 20 ms.
2. THE fog density SHALL follow the Haunting Grade.
3. THE fog SHALL thin toward the viewport center so file names stay readable.
4. WHILE the tab is hidden or the canvas is off screen, THE fog SHALL stop rendering.
5. IF WebGL2 is unavailable, THEN THE system SHALL show a static fog image.
6. WHILE fog is on and a 120-file Crypt is panned, THE app SHALL hold 60 fps (p95 frame under 16.7 ms).

### Requirement 11: Mobile

**User Story:** As a judge opening the link on a phone, I want a complete experience, so that the product never looks broken.

#### Acceptance Criteria

1. THE Crypt SHALL support touch pan and pinch zoom.
2. WHILE on a phone-width viewport, THE Inspector SHALL be a bottom sheet dismissible by swiping down.
3. THE inputs SHALL use at least a 16 px font, and THE layout SHALL respect safe areas.

### Requirement 12: The story loop

**User Story:** As a judge watching the video, I want to see the whole promise work, so that I believe the product solves the problem.

#### Acceptance Criteria

1. WHEN the `legacy_sync.js` spec bundle is executed by Kiro in haunted-checkout and pushed, THE next Summon SHALL reflect the new commit.
2. THE resulting Crypt SHALL show one file fewer, no `legacy_sync.js` Ghost, and grade Restless.

### Requirement 13: Sound (cut first if time runs short)

**User Story:** As a visitor who opts in, I want sound that carries meaning, so that the crypt feels alive without annoying me.

#### Acceptance Criteria

1. THE sound SHALL be muted by default, and THE toggle choice SHALL persist.
2. WHEN a node is inspected, THE bell pitch SHALL fall as the Haunting Score rises.
3. THE app SHALL ship no audio files.

### Requirement 14: Kiro proof and submission

**User Story:** As a judge, I want evidence for every claim, so that the submission is credible.

#### Acceptance Criteria

1. THE repository SHALL contain a `crypt-keeper` custom agent, a design-guard hook, and an MCP configuration used to record frame timings.
2. THE README SHALL contain the pitch, a live link, a 60-second judge path, scoring explanation, Kiro usage, and setup.
3. THE submission kit SHALL contain the narrator script, Kiro write-up, blog and social drafts, and a 3:2 thumbnail.
