function loadClassRoster(className) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(SHEETS.classAllocation);
  const data = sheet.getDataRange().getValues();

  const HEADER = {
    className: 0,
    studentEmail: 1,
    classStatus: 2
  };

  // Load student info map (keyed by email)
  const studentInfo = loadStudentInfoMap();

  const roster = [];

  for (let i = 1; i < data.length; i++) {
    const row = data[i];

    // Match by className instead of classId
    if (row[HEADER.className] === className) {
      const email = row[HEADER.studentEmail];
      const classStatus = row[HEADER.classStatus];

      const info = studentInfo[email];

      if (!info) {
        Logger.log("Warning: Email " + email + " not found in Student Information");
        continue;
      }

      roster.push({
        emailAddress: email,
        classStatus: classStatus,
        studentName: info.studentName,
        participantNames: info.participantNames,
        level: info.level,
        instructor: info.instructor,
        globalStatus: info.globalStatus
      });
    }
  }

  return roster;
}
