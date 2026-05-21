function copyToAttendanceDataTab(data) {
  const ss = getSpreadsheet();
  let masterSheet = ss.getSheetByName(SHEETS.attendanceData);

  Logger.log(data)

  if (!masterSheet){
    masterSheet = ss.insertSheet(SHEETS.attendanceData);
    
    var headers = [
    "SNo",
    "Participant Name",
    "Attendance Started at",
    "Joined at(beta)",
    "Attendance Stopped at",
    "Attended Duration",
    "Meeting code",
    "className",
    "classDate",
    "Student's email"
  ];

    masterSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }

    const lastRow = masterSheet.getLastRow();
    const startRow = lastRow + 1;
    masterSheet.getRange(startRow, 1, data.length, data[0].length).setValues(data);  
}