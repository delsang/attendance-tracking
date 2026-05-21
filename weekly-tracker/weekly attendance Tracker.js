function checkMissedThreeClasses() {
  const ss = getSpreadsheet();

  const allocSheet = ss.getSheetByName(SHEETS.classAllocation);
  const sessionsSheet = ss.getSheetByName(SHEETS.classSessions);
  const attendanceSheet = ss.getSheetByName(SHEETS.attendanceData);
  const reviewSheet = ss.getSheetByName(SHEETS.reviewNeeded);

  // --- Helper to find header index, trying multiple options ---
  function getHeaderIndex(headers, options, context) {
    for (let i = 0; i < options.length; i++) {
      const idx = headers.indexOf(options[i]);
      if (idx !== -1) return idx;
    }
    Logger.log("❌ Missing header in " + context + ": " + options.join(" / "));
    return -1;
  }

  // --- Load Class Allocation ---
  const alloc = allocSheet.getDataRange().getValues();
  const allocHeaders = alloc.shift();
  const idxStudentEmail = getHeaderIndex(allocHeaders, ["Student email", "Student Email"], "Class Allocation");
  const idxStatus = getHeaderIndex(allocHeaders, ["Current Status"], "Class Allocation");
  const idxClassNameAlloc = getHeaderIndex(allocHeaders, ["className", "Class Name"], "Class Allocation");

  if (idxStudentEmail === -1 || idxStatus === -1 || idxClassNameAlloc === -1) {
    Logger.log("Stopping: allocation headers not found correctly.");
    return;
  }

  // Map: className → { studentEmail → {className, status} }
  const classAllocMap = {};
  alloc.forEach(row => {
    const className = row[idxClassNameAlloc];
    const email = row[idxStudentEmail];
    const status = row[idxStatus];

    if (!className || !email) return;

    if (!classAllocMap[className]) classAllocMap[className] = {};
    classAllocMap[className][email] = { className, status };
  });

  Logger.log("Class Allocation map built for classNames: " + Object.keys(classAllocMap).join(", "));

  // --- Load Class Sessions ---
  const sessions = sessionsSheet.getDataRange().getValues();
  const sessionsHeaders = sessions.shift();
  const idxSessId = getHeaderIndex(sessionsHeaders, ["SessionId", "Session ID"], "Class Sessions");
  const idxSessClassName = getHeaderIndex(sessionsHeaders, ["className", "Class Name"], "Class Sessions");
  const idxSessDate = getHeaderIndex(sessionsHeaders, ["Class Date"], "Class Sessions");

  if (idxSessClassName === -1 || idxSessDate === -1) {
    Logger.log("Stopping: sessions headers not found correctly.");
    return;
  }

  // Map: className → array of session objects
  const sessionsMap = {};
  sessions.forEach(row => {
    const className = row[idxSessClassName];
    const classDate = row[idxSessDate];
    const sessionId = idxSessId === -1 ? null : row[idxSessId];

    if (!className || !classDate) return;

    if (!sessionsMap[className]) sessionsMap[className] = [];
    sessionsMap[className].push({ classDate, sessionId });
  });

  Logger.log("Sessions map built for classNames: " + Object.keys(sessionsMap).join(", "));

  // --- Load Attendance Data ---
  const attendance = attendanceSheet.getDataRange().getValues();
  const attHeaders = attendance.shift();
  const idxAttClassName = getHeaderIndex(attHeaders, ["className", "Class Name"], "Attendance_Data");
  const idxAttDate = getHeaderIndex(attHeaders, ["classDate", "Class Date"], "Attendance_Data");
  const idxAttEmail = getHeaderIndex(attHeaders, ["Student's email", "Student email", "Student Email"], "Attendance_Data");

  if (idxAttClassName === -1 || idxAttDate === -1 || idxAttEmail === -1) {
    Logger.log("Stopping: attendance headers not found correctly.");
    return;
  }

  // Map: className → { classDate → Set(emails present) }
  const attendanceMap = {};
  attendance.forEach(row => {
    const className = row[idxAttClassName];
    const classDate = row[idxAttDate];
    const email = row[idxAttEmail];

    if (!className || !classDate || !email) return;

    if (!attendanceMap[className]) attendanceMap[className] = {};
    if (!attendanceMap[className][classDate]) attendanceMap[className][classDate] = new Set();
    attendanceMap[className][classDate].add(email);
  });

  Logger.log("Attendance map built for classNames: " + Object.keys(attendanceMap).join(", "));

  // --- Load existing Review Needed flags ---
  const review = reviewSheet.getDataRange().getValues();
  const reviewHeaders = review.shift();
  const idxIssue = getHeaderIndex(reviewHeaders, ["Issue"], "Review Needed");
  const idxStatusRev = getHeaderIndex(reviewHeaders, ["Status"], "Review Needed");
  const idxRevClassName = getHeaderIndex(reviewHeaders, ["Class Name", "className"], "Review Needed");
  const idxRevEmail = getHeaderIndex(reviewHeaders, ["Name or Email"], "Review Needed");

  if (idxIssue === -1 || idxStatusRev === -1 || idxRevClassName === -1 || idxRevEmail === -1) {
    Logger.log("Stopping: review headers not found correctly.");
    return;
  }

  // Set of existing pending flags: key = className + "|" + email
  const existingFlags = new Set();
  review.forEach(row => {
    if (row[idxIssue] === "missed 3 classes" && row[idxStatusRev] === "Pending") {
      const key = row[idxRevClassName] + "|" + row[idxRevEmail];
      existingFlags.add(key);
    }
  });

  Logger.log("Existing pending flags: " + Array.from(existingFlags).join(", "));

  // --- Build new flags ---
  const newFlags = [];

  Object.keys(classAllocMap).forEach(className => {
    const students = classAllocMap[className];
    const classSessions = sessionsMap[className] || [];

    Object.keys(students).forEach(email => {
      const student = students[email];

      if (student.status !== "ACTIVE") return;

      const missedDates = [];

      classSessions.forEach(sess => {
        const present =
          attendanceMap[className] &&
          attendanceMap[className][sess.classDate] &&
          attendanceMap[className][sess.classDate].has(email);

        if (!present) missedDates.push(sess.classDate);
      });

      if (missedDates.length >= 3) {
        const key = className + "|" + email;
        if (!existingFlags.has(key)) {
          const flagId = `MISSED-${className}`;

          newFlags.push([
            "missed 3 classes",         // Issue
            "Pending",                  // Status
            "",                         // Notes
            "",                         // ResolvedAt
            "",                         // ResolvedBy
            email,                      // Name or email
            "",                         // Matched Student Name
            "",                         // Matched Student Email
            className,                  // Class Name
            missedDates.join(", "),     // Class Date(s)
            "", "", "", "", "", ""      // Remaining blanks
          ]);
        }
      }
    });
  });

  Logger.log("New flags to write: " + newFlags.length);

  // --- Write new flags ---
  if (newFlags.length > 0) {
    reviewSheet
      .getRange(reviewSheet.getLastRow() + 1, 1, newFlags.length, newFlags[0].length)
      .setValues(newFlags);
    Logger.log("✅ Wrote " + newFlags.length + " new flags to Review Needed.");
  } else {
    Logger.log("ℹ️ No new flags to write.");
  }
}