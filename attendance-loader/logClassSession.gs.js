function getOrCreateClassSessionsSheet() {
  const ss = getSpreadsheet();
  let sheet = ss.getSheetByName(SHEETS.classSessions);

  if (!sheet) {
    sheet = ss.insertSheet(SHEETS.classSessions);

    const headers = [
      "SessionId",
      "Class Name",
      "Class Date",
      "Uploaded By",
      "Upload Timestamp",
      "CSV File ID"
    ];

    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }

  return sheet;
}

function logClassSession(classDetails, classDate, uploadedBy, fileId) {
  const sheet = getOrCreateClassSessionsSheet();
  const timestamp = new Date();

  // Generate unique sessionId
  const sessionId = `${classDetails.className}-${classDate}-${timestamp.getTime()}`;

  const row = [
    sessionId,
    classDetails.className,
    classDate,
    uploadedBy,
    timestamp,
    fileId
  ];

  sheet.appendRow(row);

  return sessionId;
}

