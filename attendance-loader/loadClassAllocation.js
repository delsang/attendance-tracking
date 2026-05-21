function getAllClassAllocations() {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(SHEETS.classDetails);
  const data = sheet.getDataRange().getValues();

  const classes = [];

  for (let i = 1; i < data.length; i++) {
    const row = data[i];

    classes.push({
      className: row[0],
      instructorNames: row[1],
      coreTeacherEmail: row[2],
      siEmail: row[3],
      level: row[4]
    });
  }

  return classes;
}
