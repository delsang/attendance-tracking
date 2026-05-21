function getFileId(sheet, row) {
  var fileUrl = sheet.getRange(row, 5).getDisplayValue();
  var fileId = fileUrl.match(/[-\w]{25,}/)[0];  

  sheet.getRange(row, 6).setValue(fileId);

  return fileId;
}
