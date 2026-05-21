/**
 * Returns a sorted, deduplicated list of class names from the Class Sessions sheet (column B).
 * A class appears as soon as its first upload is processed, even if all participants were flagged.
 * @returns {string[]} Array of class name strings.
 */
function getClassNames() {
  const sheet = getSpreadsheet().getSheetByName(SHEETS.classSessions);
  const data = sheet.getDataRange().getValues();
  return [...new Set(data.slice(1).map(row => row[1]).filter(Boolean))].sort();
}

/**
 * Returns the level for a given class from the Class Details sheet.
 * @param {string} className
 * @returns {string} Level string, or empty string if not found.
 */
function getClassLevel(className) {
  const sheet = getSpreadsheet().getSheetByName(SHEETS.classDetails);
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim() === String(className).trim()) return String(data[i][4]);
  }
  return "";
}

/**
 * Builds a per-class attendance summary: dates, participants, and attendance marks.
 * @param {string} className - The class name to summarise.
 * @returns {{ className: string, level: string, totalClasses: number, dates: string[], participants: Object }} Summary object.
 */
function getClassSummary(className) {
  const sheet = getSpreadsheet().getSheetByName(SHEETS.attendanceData);
  const data = sheet.getDataRange().getValues();

  const dates = [...new Set(data.filter(row => row[7] === className).map(row => row[8]))].sort();
  const participants = {};

  data.forEach(row => {
    const [name, classN, date] = [row[1], row[7], row[8]];
    if (classN !== className) return;
    if (!participants[name]) {
      participants[name] = { count: 0, dates: new Set() };
    }
    participants[name].count++;
    participants[name].dates.add(date);
  });

  const summary = {
    className,
    level: getClassLevel(className),
    totalClasses: dates.length,
    dates,
    participants: {}
  };

  for (const [name, info] of Object.entries(participants)) {
    summary.participants[name] = {
      count: info.count,
      attendanceMap: dates.map(d => info.dates.has(d) ? "x" : "")
    };
  }

  return summary;
}

/**
 * Returns all pending flagged issues for a given class from the Review Needed sheet.
 * "Not registered" rows are grouped by participant — one entry with all dates combined.
 * "missed 3 classes" rows already store dates as a comma-separated string in the classDate field.
 * @param {string} className - The class name to filter by.
 * @returns {{ issue: string, participantName: string, classDates: string }[]} Array of pending flags.
 */
function getClassErrors(className) {
  const sheet = getSpreadsheet().getSheetByName(SHEETS.reviewNeeded);
  if (!sheet) return [];

  const data = sheet.getDataRange().getValues();

  // Row layout: Issue(0), Status(1), Notes(2), ResolvedAt(3), ResolvedBy(4),
  // Name or Email(5), Matched Student Name(6), Matched Student Email(7),
  // Class Name(8), Class Date(9), ...
  const pendingRows = data.slice(1)
    .filter(row => row[8] === className && row[1] === "Pending");

  const notRegistered = {};
  const otherErrors = [];

  pendingRows.forEach(row => {
    const issue = row[0];
    const participantName = row[5];
    const classDate = String(row[9]);

    if (issue === "Not registered") {
      if (!notRegistered[participantName]) notRegistered[participantName] = [];
      notRegistered[participantName].push(classDate);
    } else {
      // "missed 3 classes" already stores dates as a comma-separated string
      otherErrors.push({ issue, participantName, classDates: classDate });
    }
  });

  const grouped = Object.entries(notRegistered).map(([name, dates]) => ({
    issue: "Not registered",
    participantName: name,
    classDates: dates.join(", ")
  }));

  return [...grouped, ...otherErrors];
}
