function handleNewUpload() {
  var sheet = getSpreadsheet().getSheetByName(SHEETS.formResponses);
  var lastRow = sheet.getLastRow();

  for (var row = 2; row <= lastRow; row ++){
    var isProcessed = sheet.getRange(row, 6).getValue();

    if (!isProcessed){
      var className = sheet.getRange(row, 3).getValue();
      var classDetails = getClassDetailsByName(className);
      var classDetails = getClassDetailsByName(className);
      var roster = loadClassRoster(classDetails.className);
      var uploadedBy = sheet.getRange(row, 2).getValue();
      var classDateRaw = sheet.getRange(row, 4).getValue();
      var classDate = Utilities.formatDate(classDateRaw, Session.getScriptTimeZone(), "MMddyy");      

      var acceptedRows = [];
      var flaggedRows = [];

      // get fileId
      var fileId = getFileId(sheet, row);

      // log the class session into the sheet
      var sessionId = logClassSession(classDetails, classDate, uploadedBy, fileId);

      // rename the file
      renameUploadedFiles(fileId, className, classDate);  

      // prepare data to upload
      var data = getData(fileId, className, classDate);
      
      data.forEach(function(row) {
        var participantName = row[1]; // first column in CSV
        var match = matchParticipantToStudent(participantName, roster, FUZZY_THRESHOLD);

        switch (match.type) {

          case "EXACT_ACTIVE":
            // Accept attendance
            acceptedRows.push({
              csv: row,
              student: match.student
            });
            break;

          case "EXACT_INACTIVE":
            flaggedRows.push({
              issue: "Inactive student",
              participantName: participantName,
              classDetails: classDetails,
              classDate: classDate,
              student: match.student,
              score: null,
              matchedVariant: null,
              sessionId: sessionId,
              fileId: fileId,
              uploadedBy: uploadedBy,
              uploadTimestamp: new Date()
            });

            break;

          // case "FUZZY":
          //  flaggedRows.push({
          //    issue: "Fuzzy match",
          //    participantName: participantName,
          //    classDetails: classDetails,
          //    classDate: classDate,
          //    student: match.student,
          //    score: match.score,
          //    matchedVariant: match.matchedVariant,
          //    sessionId: sessionId,
          //    fileId: fileId,
          //    uploadedBy: uploadedBy,
          //    uploadTimestamp: new Date()
          //  });
          //   break;

          case "NO_MATCH":
             flaggedRows.push({
              issue: "Not registered",
              participantName: participantName,
              classDetails: classDetails,
              classDate: classDate,
              student: null,
              score: null,
              matchedVariant: null,
              sessionId: sessionId,          // Add this if you have it
              fileId: fileId,
              uploadedBy: uploadedBy,
              uploadTimestamp: new Date()
            });

             break;
        }
      });

      if (acceptedRows.length > 0) {
        acceptedRows = acceptedRows.map(r => {
          const csv = r.csv;
          const student = r.student;
          return [
            csv[0],                     // SNo
            csv[1],                     // Participant Name            
            csv[2],                     // Attendance Started at
            csv[3],                     // Joined at(beta)
            csv[4],                     // Attendance Stopped at
            csv[5],                     // Attended Duration
            csv[6],                   // Meeting code
            classDetails.className,   // className
            classDate,                // classDate
            student.emailAddress      // student's email address
          ];
        });

        copyToAttendanceDataTab(acceptedRows);
      }

      if (flaggedRows.length > 0) {
        copyToReviewNeededTab(flaggedRows);
      }

      // Move file to the processed folder - TBD

      // record the process 
      sheet.getRange(row, 7).setValue("true");
    }
  }  
}
