/**
 * Returns the main spreadsheet, reading its ID from Script Properties.
 * Set SPREADSHEET_ID in Apps Script > Project Settings > Script Properties.
 * @returns {GoogleAppsScript.Spreadsheet.Spreadsheet}
 */
function getSpreadsheet() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('SPREADSHEET_ID not set in Script Properties');
  return SpreadsheetApp.openById(id);
}

const SHEETS = {
  formResponses:   'Form Responses 1',
  attendanceData:  'Attendance_Data',
  reviewNeeded:    'Review Needed',
  classDetails:    'Class Details',
  classAllocation: 'Class Allocation',
  studentInfo:     'Student Information',
  classSessions:   'Class Sessions'
};

const FUZZY_THRESHOLD = 0.8;
