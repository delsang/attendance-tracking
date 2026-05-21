# VA Attendance Tracking

Automated attendance pipeline for Victory Afghanistan, an NGO providing underground education to girls and women in Afghanistan.

## The problem

Teachers hold classes over Google Meet and use a browser plugin to record who attended. After each class, they export a CSV and email it to an admin. The admin then manually cross-references each CSV against the student roster, flags issues, and updates a master spreadsheet.

At scale: **900+ CSV files per semester**, processed entirely by hand.

The failure modes were predictable, missed uploads, inconsistent name spellings across CSV exports, issues buried and actioned late. Admins were spending significant time on data entry instead of supporting teachers and students.

## What I built

A three-component Google Apps Script pipeline that eliminates the manual work entirely.

```
Teacher submits Google Form
        │
        ▼
┌─────────────────────────────────────────────────────┐
│  attendance-loader  (form submit trigger)            │
│                                                     │
│  1. Read form metadata (class, date, uploaded by)   │
│  2. Fetch uploaded CSV from Google Drive            │
│  3. Parse and clean rows                            │
│  4. Load class roster from spreadsheet              │
│  5. Match each participant against roster           │
│  6. Write accepted records → Attendance_Data        │
│  7. Write flagged issues  → Review Needed           │
└─────────────────────────────────────────────────────┘
        │
        │  (runs weekly, independently)
        ▼
┌─────────────────────────────────────────────────────┐
│  weekly-tracker  (time-based trigger)               │
│                                                     │
│  Scan all active students across all classes        │
│  Flag anyone missing 3+ sessions with no            │
│  existing pending flag                              │
└─────────────────────────────────────────────────────┘
        │
        │  (on demand)
        ▼
┌─────────────────────────────────────────────────────┐
│  attendance-viewer  (read-only web app)             │
│                                                     │
│  Admin selects a class → sees:                      │
│  - Attendance grid (student × session)              │
│  - Unregistered participants grouped by name        │
│  - Missed-session flags with dates listed           │
└─────────────────────────────────────────────────────┘
        │
        │  (admin-triggered via spreadsheet menu)
        ▼
┌─────────────────────────────────────────────────────┐
│  alias backfill  (VA Tools → Resolve pending)       │
│                                                     │
│  When admin adds a new name alias to a student,     │
│  retroactively resolves matching "Not registered"   │
│  rows in Review Needed without re-uploading CSVs    │
└─────────────────────────────────────────────────────┘
```

**Data store:** a single Google Spreadsheet with seven sheets — `Form Responses 1`, `Attendance_Data`, `Review Needed`, `Class Details`, `Class Allocation`, `Student Information`, `Class Sessions`.

## Key decisions

### Name matching
Teacher-exported CSVs contain participant display names, which don't always match the name on the roster; typos, nicknames, different transliterations. 
The pipeline will eventually use a Levenshtein distance matching engine to catch near-matches and route them to the `Review Needed` sheet for admin confirmation rather than silently dropping them or accepting incorrect matches.

### Privacy-first credential handling
No resource IDs (spreadsheet IDs, Drive folder IDs, script project IDs) are stored in the codebase. They live exclusively in **Google Apps Script Script Properties**, set manually per environment via the Apps Script UI. This keeps credentials out of git entirely, even if the repo were accidentally made public, there is nothing that would grant access to the underlying data.

### Staging / prod separation
The pipeline has a proper staging environment. Each of the three Apps Script projects has separate staging and prod script project IDs, managed via `clasp` with per-environment config files. `deploy-staging.sh` and `deploy-prod.sh` handle the pointer switching.

### Alias backfill
When a teacher submits a CSV, any participant name that doesn't match the roster exactly goes to `Review Needed` as "Not registered". The typical cause is a name variant; a nickname or a different transliteration.

The fix is for an admin to add the variant to the student's alias list in the `Student Information` sheet. But that alone doesn't resolve the existing flagged rows; those were already written and would stay unresolved until the next upload.

The alias backfill handles this retroactively. After updating the alias list, the admin clicks **VA Tools → Resolve pending by alias** from the spreadsheet menu. The script:

1. Loads all student aliases and all unresolved `Review Needed` rows in a single read each
2. Matches "Not registered" rows against the updated aliases
3. Re-fetches the original CSV from Drive using the stored file ID
4. Writes the resolved record to `Attendance_Data` with the correct student email
5. Marks the `Review Needed` row as Resolved in place

### Constraints
The entire system runs on free Google Workspace tooling. No paid services, no external APIs, no infrastructure to maintain. This was a hard requirement: budget needs to be allocated to helping the girls have access to education and tools as much as possible. Everything is self-contained within the Google ecosystem.

## Repository structure

```
VA-attendance-tracking/
├── attendance-loader/          ← form submit pipeline
│   ├── handleNewUpload.js      ← entry point
│   ├── participantMatchingEngine.js
│   ├── getData.gs.js
│   ├── getFileId.js
│   ├── loadClassRoster.js
│   ├── loadClassAllocation.js
│   ├── loadStudentInfoMap.js
│   ├── copyToAttendanceDataTab.gs.js
│   ├── copyToReviewNeededTab.gs.js
│   ├── logClassSession.gs.js
│   ├── renameUploadedFiles.gs.js
│   └── aliasBackfill.js            ← admin-triggered alias resolution
├── weekly-tracker/             ← missed session detection
│   └── weekly attendance Tracker.js
└── attendance-viewer/          ← admin read-only web app
    ├── doGet.gs.js
    ├── attendanceProcessor-frontEnd.gs.js
    └── Index.html.html
```

## Tech

- **Google Apps Script** (JavaScript, V8 runtime) — form triggers, time-based triggers, Drive API, Sheets API
- **clasp** — local development and deployment
- **Google Forms / Drive / Sheets** — intake, storage, data layer

## Running it

This is deployed as a Google Apps Script project, not a Node.js app. To run it you need access to the VA Google Workspace. See `README.md` for collaborator setup instructions.

---

*Built with AI-assisted development (Claude) as a volunteer project. October 2025 – present.*
