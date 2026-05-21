function loadStudentInfoMap() {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(SHEETS.studentInfo);
  const data = sheet.getDataRange().getValues();

  const HEADER = {
    emailId: 0,
    emailAddress: 1,
    studentName: 2,
    level: 3,
    instructor: 4,
    currentStatus: 5
  };

  const map = {};

  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    const email = row[HEADER.emailAddress];

    if (!email) continue; // skip rows without an email

    map[email] = {
      participantNames: String(row[HEADER.emailId] || "")
        .split(",")
        .map(s => s.trim())
        .filter(s => s.length > 0),
      emailAddress: email,
      studentName: row[HEADER.studentName],
      level: row[HEADER.level],
      instructor: row[HEADER.instructor],
      globalStatus: row[HEADER.currentStatus]
    };
  }

  return map;
}