# Project Overview

Attendance tracking system for VA (an NGO). Teachers hold classes over Google Meet and record attendance via a browser plugin. After each class, the teacher submits a Google Form with the class name, date, and a CSV file exported from the attendance plugin.

## The Three Apps Script Projects

| Project | Trigger | Purpose |
|---|---|---|
| `attendance-loader` | Google Form submit | Parses the CSV, matches participant names against the class roster (Levenshtein), writes accepted records to `Attendance_Data` and flags issues to `Review Needed`. Also exposes a **VA Tools** spreadsheet menu for admin actions (e.g. alias backfill). |
| `weekly-tracker` | Time-based (weekly) | Scans all active students and flags anyone who has missed 3 or more sessions without an existing pending flag |
| `attendance-viewer` | HTTP (web app) | Read-only admin UI — shows an attendance table per class and lists pending issues (unregistered participants, missed-class flags) |

## Data Store

One Google Spreadsheet acts as the central data store for all three projects.

| Sheet | Purpose |
|---|---|
| `Form Responses 1` | Raw Google Form submissions |
| `Attendance_Data` | Processed and accepted attendance records |
| `Review Needed` | Flagged issues for admin review |
| `Class Details` | Class metadata (name, teacher, level) |
| `Class Allocation` | Student-to-class enrollment mappings |
| `Student Information` | Student master data (name, email, status). Column A holds comma-separated name aliases used for participant matching. |
| `Class Sessions` | Log of every processed upload session |

## Environments

Two environments — **staging** and **prod** — each backed by their own Google Spreadsheet. The `SPREADSHEET_ID` for each environment is stored in Script Properties (never hardcoded). Deploy scripts (`deploy-staging.sh`, `deploy-prod.sh`) handle switching the active clasp config automatically.

> Never push directly to staging or prod. Always run the deploy scripts manually.
