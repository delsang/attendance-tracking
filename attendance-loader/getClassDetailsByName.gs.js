function getClassDetailsByName(className) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(SHEETS.classDetails);
  const data = sheet.getDataRange().getValues();

  const HEADER = {
    className: 0,
    instructorNames: 1,
    coreTeacherEmail: 2,
    siEmail: 3,
    level: 4
  };

  for (let i = 1; i < data.length; i++){
    const row = data[i];
    const name = row[HEADER.className]

    if (String(name).trim() == String(className).trim()){
      return {
        className: row[HEADER.className],
        instructorNames: row[HEADER.instructorNames],
        coreTeacherEmail: row[HEADER.coreTeacherEmail],
        siEmail: row[HEADER.siEmail],
        level: row[HEADER.level]
      };
    }
  }

  throw new Error("Class not found in Class Details: " + className);
}
