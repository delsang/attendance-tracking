function normalizeName(name) {
  if (!name) return "";
  return name
    .toString()
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a) return b.length;
  if (!b) return a.length;

  const matrix = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j - 1] + 1
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

function similarityScore(a, b) {
  a = normalizeName(a);
  b = normalizeName(b);
  if (!a && !b) return 1;
  if (!a || !b) return 0;

  const dist = levenshtein(a, b);
  const maxLen = Math.max(a.length, b.length);
  return 1 - dist / maxLen;
}

function matchParticipantToStudent(participantNameRaw, roster, fuzzyThreshold) {
  const participantNorm = normalizeName(participantNameRaw);

  for (const student of roster) {
  const status = student.classStatus;
  const normalizedVariants = (student.participantNames || [])
    .map(v => normalizeName(v));

  if (normalizedVariants.includes(participantNorm)){
    if (status === "ACTIVE") {
      return {
        type: "EXACT_ACTIVE",
        student,
        rawName: participantNameRaw
      }
    }
    else {
      return {
        type: "EXACT_INACTIVE",
        student,
        rawName: participantNameRaw
      };
    }
    }
  }

  return {
  type: "NO_MATCH",
  rawName: participantNameRaw
  };

}







