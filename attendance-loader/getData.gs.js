function getData(fileId, className, classDate) {
  var file = DriveApp.getFileById(fileId);
  var csvContent = file.getBlob().getDataAsString();
  var rawData = Utilities.parseCsv(csvContent);
  const data = rawData.slice(1);

   const filtered = rawData.slice(1).filter(row =>
    row.some(cell => String(cell).trim() !== "")
  );

  return filtered.map(row => [...row, className, classDate]);
}
