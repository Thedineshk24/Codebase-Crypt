# Codebase Crypt

Codebase Crypt shows a GitHub repository as a haunted crypt, where each spooky element stands for a real maintenance problem, and turns any flagged file into a ready-to-run Kiro spec.

## Places

**Crypt**:
The explorable map of one analyzed repository.
_Avoid_: Graph, dashboard, board

**Chamber**:
A group of files on the Crypt that share a directory.
_Avoid_: Folder group, cluster, room

## Files

**Haunting**:
A file flagged as a Ghost, Cursed Relic, or Tombstone.
_Avoid_: Haunted file, haunted node, issue

**Ghost**:
A Haunting that no other file in the repository imports or references and that nobody has changed recently: likely dead code. Entrypoints, tests, migrations, scripts, and files named in build or config files are never Ghosts.
_Avoid_: Orphan, dead file, forgotten file

**Cursed Relic**:
A Haunting that changes often and carries a high Haunting Score: the file most likely to break next.
_Avoid_: Hotspot, cursed file

**Tombstone**:
A Haunting that is going stale or holds unresolved TODO/FIXME debt, without being severe enough to be a Cursed Relic.
_Avoid_: Stale file, grave

**Healthy**:
A file that is not a Haunting.
_Avoid_: Sanctified file, clean, at rest

**Exorcised**:
The state of a Haunting once a spec bundle has been generated for it in the current session.
_Avoid_: Sanctified, fixed, cleansed

## Measures

**Haunting Score**:
A number from 0 to 100 for how much maintenance risk a single file carries.
_Avoid_: Risk score, health score

**Haunting Grade**:
The verdict on a whole repository, one of Sanctified, Restless, Haunted, or Cursed, based on the share of its files that are Hauntings. Grades only ever describe a repository, never a file.
_Avoid_: Repo score, health grade

## Actions

**Summon**:
To analyze a repository and open its Crypt.
_Avoid_: Scan, import, load

**Séance**:
To replay how a Crypt's Hauntings changed across sampled moments (commit heat, or a labeled story arc on a fixture).
_Avoid_: Timeline, history mode, playback, time travel

**Exorcise**:
To generate a spec bundle (requirements.md, design.md, tasks.md) that refactors one Haunting.
_Avoid_: Fix, cleanse, generate spec

**Spec bundle**:
The three Kiro spec files that Exorcise produces, ready to drop into `.kiro/specs/`.
_Avoid_: Exorcism spec, ZIP, report
