const RN = {
  issue:               0,
  status:              1,
  notes:               2,
  resolvedAt:          3,
  resolvedBy:          4,
  participantName:     5,
  matchedStudentName:  6,
  matchedStudentEmail: 7,
  className:           8,
  classDate:           9,
  fileId:              14
};

/**
 * Adds the VA Tools custom menu to the spreadsheet.
 * Called via an installable trigger — run setupOnOpenTrigger() once to register it.
 */
function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu("VA Tools")
      .addItem("Resolve pending by alias", "runFullAliasBackfill")
      .addToUi();
  } catch (e) {
    // Not in a UI context (e.g. called from editor during trigger setup) — safe to ignore
  }
}

/**
 * Registers an installable onOpen trigger so the VA Tools menu appears when the spreadsheet opens.
 * Run this once manually from the Apps Script editor after each new deployment environment.
 */
function setupOnOpenTrigger() {
  const ss = getSpreadsheet();
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === "onOpen")
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("onOpen")
    .forSpreadsheet(ss)
    .onOpen()
    .create();
  Logger.log("✅ onOpen trigger registered.");
}

/**
 * Scans all unresolved "Not registered" rows in Review Needed and resolves any that now
 * match a student alias. Loads sheet data once and caches rosters per class for performance.
 * Entry point for the "VA Tools → Resolve pending by alias" menu item.
 */
function runFullAliasBackfill() {
  try {
    const studentMap  = loadStudentInfoMap();
    const ss          = getSpreadsheet();
    const reviewSheet = ss.getSheetByName(SHEETS.reviewNeeded);

    if (!reviewSheet) {
      SpreadsheetApp.getUi().alert("No Review Needed sheet found.");
      return;
    }

    // Load review data once — avoid repeated sheet reads inside the loop
    const reviewData  = reviewSheet.getDataRange().getValues();
    const rosterCache = {};

    for (const email of Object.keys(studentMap)) {
      const student = studentMap[email];
      const aliases  = student.participantNames.map(normalizeName);
      if (aliases.length === 0) continue;

      for (let i = reviewData.length - 1; i >= 1; i--) {
        const row = reviewData[i];
        if (row[RN.issue] !== "Not registered" || row[RN.status] !== "Pending") continue;

        const participantNorm = normalizeName(row[RN.participantName]);
        if (!aliases.includes(participantNorm)) continue;

        const className = row[RN.className];
        if (!rosterCache[className]) {
          rosterCache[className] = loadClassRoster(className);
        }

        resolveNotRegisteredRow(reviewSheet, i + 1, row, student, rosterCache[className]);

        // Update in-memory status so this row is skipped for subsequent students
        reviewData[i][RN.status] = "Resolved";
      }
    }

    SpreadsheetApp.flush();
    SpreadsheetApp.getUi().alert("Alias backfill complete.");
  } catch (err) {
    Logger.log(`❌ runFullAliasBackfill failed: ${err.message}`);
    throw err;
  }
}

/**
 * Re-reads the original CSV for a Review Needed row, finds the participant's record,
 * writes it to Attendance_Data, and marks the Review Needed row as resolved.
 * If the student is inactive in that class, reclassifies the issue instead.
 * @param {Sheet} reviewSheet - The Review Needed sheet object.
 * @param {number} sheetRowIndex - 1-based row number in the sheet.
 * @param {Array} reviewRow - The row values from Review Needed.
 * @param {Object} student - Student object from loadStudentInfoMap.
 * @param {Object[]} roster - Pre-loaded roster for the class (from rosterCache).
 */
function resolveNotRegisteredRow(reviewSheet, sheetRowIndex, reviewRow, student, roster) {
  const fileId          = reviewRow[RN.fileId];
  const className       = reviewRow[RN.className];
  const classDate       = reviewRow[RN.classDate];
  const participantName = reviewRow[RN.participantName];

  let csvRows;
  try {
    csvRows = getData(fileId, className, classDate);
  } catch (err) {
    Logger.log(`⚠️ aliasBackfill: could not read file ${fileId} — ${err.message}`);
    return;
  }

  const participantNorm = normalizeName(participantName);
  const csvRow = csvRows.find(r => normalizeName(r[1]) === participantNorm);
  if (!csvRow) {
    Logger.log(`⚠️ aliasBackfill: "${participantName}" not found in CSV ${fileId}`);
    return;
  }

  const enrollment = roster.find(s => s.emailAddress === student.emailAddress);

  if (!enrollment || enrollment.classStatus !== "ACTIVE") {
    // Reclassify — still needs admin attention but for the correct reason
    reviewSheet.getRange(sheetRowIndex, RN.issue + 1).setValue("Inactive student");
    Logger.log(`ℹ️ aliasBackfill: "${participantName}" matched but inactive in ${className}`);
    return;
  }

  const attendanceRow = [
    csvRow[0], csvRow[1], csvRow[2], csvRow[3], csvRow[4],
    csvRow[5], csvRow[6], className, classDate, student.emailAddress
  ];
  copyToAttendanceDataTab([attendanceRow]);

  reviewSheet.getRange(sheetRowIndex, RN.status     + 1).setValue("Resolved");
  reviewSheet.getRange(sheetRowIndex, RN.notes      + 1).setValue("Resolved by alias update");
  reviewSheet.getRange(sheetRowIndex, RN.resolvedAt + 1).setValue(new Date());
  reviewSheet.getRange(sheetRowIndex, RN.resolvedBy + 1).setValue("Alias Backfill");
}
