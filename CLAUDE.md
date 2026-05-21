# VA Attendance Tracking

## Project Overview

Attendance tracking system for VA (an NGO). Teachers hold classes over Google Meet and record attendance via a browser plugin. After each class, the teacher submits a Google Form with:
- The class name and date
- A CSV file exported from the attendance plugin

The system processes these uploads, matches participants against registered student rosters, applies business logic, and flags issues for admin review.

### attendance-loader
Triggered on Google Form submit. Orchestrates the full upload processing pipeline:
1. Reads form response metadata (class name, date, uploaded by)
2. Loads the class roster
3. Parses the CSV attendance file from Google Drive
4. Matches each participant to the roster by name
5. Writes accepted records to `Attendance_Data` sheet
6. Writes flagged issues to `Review Needed` sheet

### weekly-tracker
Runs on a time-based trigger (weekly). Scans all active students across all classes and flags anyone who has missed 3 or more sessions without an existing pending flag.

### attendance-viewer
A separate read-only GAS web app. Lets admins select a class from a dropdown and view:
- Attendance table: one row per participant, one column per session date, with presence marked
- Pending issues: "Not registered" participants (grouped by name across dates) and "missed 3 classes" flags (with missed dates listed)

## Project Structure

```
VA-attendance-tracking/
├── CLAUDE.md                               ← you are here
├── .claude/
│   └── commands/                           ← custom slash commands (add as needed)
├── .gitignore
├── README.md
├── deploy-staging.sh                       ← push all three projects to staging
├── deploy-prod.sh                          ← push all three projects to prod
├── attendance-loader/                      ← GAS project
│   ├── appsscript.json                     ← GAS manifest (no webapp — UI moved to attendance-viewer)
│   ├── .clasp.staging.json                 ← clasp config (gitignored)
│   ├── .clasp.prod.json                    ← clasp config (gitignored)
│   ├── config.js                           ← environment config (staging/prod IDs)
│   ├── handleNewUpload.js                  ← main pipeline entry point
│   ├── participantMatchingEngine.js        ← name matching (Levenshtein)
│   ├── getData.gs.js                       ← CSV parsing from Drive
│   ├── getFileId.js                        ← Drive file ID extraction from URL
│   ├── getClassDetailsByName.gs.js         ← class metadata lookup
│   ├── loadClassAllocation.js              ← load all class-student mappings
│   ├── loadClassRoster.js                  ← build roster for a specific class
│   ├── loadStudentInfoMap.js               ← build email-indexed student lookup map
│   ├── logClassSession.gs.js               ← log each processed session
│   ├── copyToAttendanceDataTab.gs.js       ← write accepted records to sheet
│   ├── copyToReviewNeededTab.gs.js         ← write flagged issues to sheet
│   ├── renameUploadedFiles.gs.js           ← rename uploaded CSV in Drive
│   └── testlevensteindistance.js           ← unit tests for name matching
├── weekly-tracker/                         ← GAS project
│   ├── appsscript.json                     ← GAS manifest
│   ├── .clasp.staging.json                 ← clasp config (gitignored)
│   ├── .clasp.prod.json                    ← clasp config (gitignored)
│   ├── config.js                           ← environment config (staging/prod IDs)
│   └── weekly attendance Tracker.js        ← missed class detection logic
└── attendance-viewer/                      ← GAS project (read-only web app)
    ├── appsscript.json                     ← GAS manifest
    ├── .clasp.staging.json                 ← clasp config (gitignored)
    ├── .clasp.prod.json                    ← clasp config (gitignored)
    ├── config.js                           ← environment config (same SHEETS as other projects)
    ├── doGet.gs.js                         ← web app entry point
    ├── attendanceProcessor-frontEnd.gs.js  ← query functions (getClassNames, getClassSummary, getClassErrors)
    └── Index.html.html                     ← frontend UI
```

## Spreadsheet Structure

One Google Spreadsheet acts as the data store for both projects. Sheet names and column positions are the source of truth — do not rename sheets or reorder columns without updating all references in the code.

| Sheet | Purpose |
|---|---|
| `Form Responses 1` | Raw Google Form submissions (intake) |
| `Attendance_Data` | Processed and accepted attendance records |
| `Review Needed` | Flagged issues for admin to review and action |
| `Class Details` | Class metadata (name, teacher, level) |
| `Class Allocation` | Student-to-class enrollment mappings |
| `Student Information` | Student master data (name, email, status) |
| `Class Sessions` | Log of every processed upload session |

## Environment Config

Each project has a `config.js` at its root. It exposes:
- `getSpreadsheet()` — reads `SPREADSHEET_ID` from Script Properties at runtime (never hardcoded)
- `SHEETS` — static sheet name constants
- `FUZZY_THRESHOLD` — name-matching threshold (attendance-loader only)

Resource IDs (spreadsheet IDs, Drive folder IDs) **must never be hardcoded in source files**. They live exclusively in Script Properties, set manually per environment via the Apps Script UI.

## Script Properties

Each of the six Apps Script projects (attendance-loader, weekly-tracker, and attendance-viewer — each with staging and prod) requires the following property to be set manually after the first deploy:

**Apps Script editor > Project Settings > Script Properties > Add property**

| Property key | Value |
|---|---|
| `SPREADSHEET_ID` | The spreadsheet ID for that environment |

This is intentionally manual — it keeps credentials out of git and out of the deploy scripts. Any new script project (staging or prod) must have this property set before it will run.

## Coding Standards

### Language and Runtime
- This project is written in **JavaScript** targeting the Google Apps Script **V8 runtime**.
- No npm packages — Apps Script does not support external modules. All code must be self-contained.
- ES modules (`import`/`export`) are not supported. All functions are globally scoped within their project.

### Variables
- Use `const` by default.
- Use `let` only when a variable must be reassigned.
- Never use `var`.

### Functions
- Use named function declarations for all top-level functions (required for GAS trigger binding).
- Use arrow functions (`=>`) only for short inline callbacks and array transformations.
- One function, one responsibility. If a function does two things, split it.
- Use early returns to handle edge cases at the top of functions — avoid deep nesting.

```javascript
// preferred
function processRow(row) {
  if (!row) return null;
  if (row.length === 0) return null;
  // main logic here
}

// avoid
function processRow(row) {
  if (row) {
    if (row.length > 0) {
      // main logic buried in nesting
    }
  }
}
```

### Naming
- Variables and functions: `camelCase`
- True constants (fixed values, not config): `UPPER_SNAKE_CASE`
- Files: `camelCase.js` for new files — existing `.gs.js` files keep their extension

### Documentation
- Add a JSDoc comment to every function: what it does, parameters, and return value.

```javascript
/**
 * Loads the roster for a given class from the Class Allocation sheet.
 * @param {string} className - The name of the class to load.
 * @returns {Object[]} Array of student objects with email, name, and status.
 */
function loadClassRoster(className) { ... }
```

- Comments inside functions explain *why*, not *what*. The code explains what.

### Error Handling
- Wrap all entry point functions (form submit handlers, time-based triggers) in `try/catch`.
- Log errors with `Logger.log()` before rethrowing or returning.
- Do not silently swallow errors.

```javascript
function onFormSubmit(e) {
  try {
    handleNewUpload(e);
  } catch (err) {
    Logger.log(`❌ onFormSubmit failed: ${err.message}`);
    throw err;
  }
}
```

### Apps Script Performance
- Load sheet data **once** into a variable, then process in memory. Never read from a sheet inside a loop.
- Call `SpreadsheetApp.flush()` after bulk writes to commit changes before reading back.
- Be mindful of the **6-minute execution limit** — keep processing loops efficient.

```javascript
// preferred — one read, process in memory
const rows = sheet.getDataRange().getValues();
rows.forEach(row => process(row));

// avoid — reads sheet on every iteration
for (let i = 0; i < sheet.getLastRow(); i++) {
  const row = sheet.getRange(i, 1, 1, 10).getValues(); // slow
}
```

### Data Security
- **Never write any value from a CSV file or Google Form response into the code.** Column names and indices are the only acceptable constants.
- All spreadsheet IDs, folder IDs, and form IDs live in `config.js` only. No exceptions.
- Do not log personally identifiable information (student names, emails). If considered necessary for active debugging, ask for approval first. Remove debug logging before deploying and confirm explicitly.

## Collaborator Setup

New collaborators need to complete these steps once before they can deploy. See `README.md` for the full walkthrough.

1. Install Node.js and clasp (`npm install -g @google/clasp`)
2. Run `clasp login` with the VA Google account
3. Create `.clasp.staging.json` and `.clasp.prod.json` in each of the three project folders: `attendance-loader/`, `weekly-tracker/`, `attendance-viewer/` (gitignored — get script IDs from the repo owner)
4. Set the `SPREADSHEET_ID` Script Property in each Apps Script project via **Project Settings → Script Properties** in the Apps Script UI (get values from the repo owner)

The `.clasp.*.json` files and all resource IDs are intentionally excluded from git. They must be configured locally per collaborator.

## Deployment

**Never push to staging or prod directly.** Always provide the commands below and let a human execute them.

```bash
# deploy to staging and test
bash deploy-staging.sh

# only after staging is verified
bash deploy-prod.sh
```

The deploy scripts handle switching the `.clasp.json` pointer automatically. Do not manually edit `.clasp.json`.

## Next Steps

- **Column alias handling** — find a way to automatically update processed data when a new alias is added for a column (e.g. header name changes in the CSV or spreadsheet sheets), without requiring a full re-upload.
- **Missing upload tracker** — set up a tracker that flags when a teacher has not submitted an attendance upload for a class within the expected window, so admins are alerted to missing sessions proactively.
