const REVIEW_NEEDED_HEADERS = [
  "Issue",
  "Status",
  "Notes",
  "ResolvedAt",
  "ResolvedBy",
  "Name or Email",
  "Matched Student Name",
  "Matched Student Email",
  "Class Name",
  "Class Date",
  "Instructor Names",
  "Core Teacher Email",
  "SI Email",
  "SessionId",
  "FileId",
  "UploadedBy",
  "UploadTimestamp"
];

function formatFlaggedRows(flaggedRows) {
  return flaggedRows.map((item) => {
    return [
      item.issue,
      "Pending",                       // Status
      "",                              // Notes
      "",                              // ResolvedAt
      "",                              // ResolvedBy
      item.participantName,            // Name or Email
      item.student?.studentName || "",
      item.student?.emailAddress || "",
      item.classDetails.className,
      item.classDate,
      item.classDetails.instructorNames,
      item.classDetails.coreTeacherEmail,
      item.classDetails.siEmail,
      item.sessionId || "",
      item.fileId || "",
      item.uploadedBy || "",
      item.uploadTimestamp || ""
    ];
  });
}

function copyToReviewNeededTab(flaggedRows) {
  const ss = getSpreadsheet();
  let sheet = ss.getSheetByName(SHEETS.reviewNeeded);

  if (!sheet) {
    sheet = ss.insertSheet(SHEETS.reviewNeeded);
    sheet.getRange(1, 1, 1, REVIEW_NEEDED_HEADERS.length)
         .setValues([REVIEW_NEEDED_HEADERS]);
  }

  const rows = formatFlaggedRows(flaggedRows);

  const startRow = sheet.getLastRow() + 1;
  sheet.getRange(startRow, 1, rows.length, rows[0].length).setValues(rows);
}

