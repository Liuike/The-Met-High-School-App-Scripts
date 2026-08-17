/**
 * Internship Status Tracker
 * 
 * This script reads compliance data and aggregates internship status
 * by advisor, then writes the data to the LTI Data sheet.
 * 
 * Runs automatically on the 1st of each month via trigger.
 */

/**
 * Main function to process internship status data
 * Reads from compliance sheet, aggregates by advisor, and writes to LTI Data sheet
 * @param {boolean} isTestMode - If true, uses fake date (13/1) for testing
 */
function processInternshipStatus(isTestMode) {
  try {
    // Read compliance data
    const complianceData = readComplianceData();
    
    // Aggregate data by advisor
    const advisorStats = aggregateByAdvisor(complianceData);
    
    // Write to LTI Data sheet
    writeToLTIDataSheet(advisorStats, isTestMode);
    
    // Write to Month summary sheet
    writeToMonthSheet(advisorStats, isTestMode);
    
    // Write to Percentage only Data sheet
    writeToPercentageSheet(advisorStats, isTestMode);
    
    Logger.log('Internship status processing completed successfully');
  } catch (error) {
    Logger.log('Error processing internship status: ' + error.message);
    throw error;
  }
}

/**
 * Reads data from the compliance spreadsheet
 * @returns {Array<Object>} Array of student records with advisor, status info
 */
function readComplianceData() {
  const ss = SpreadsheetApp.openById(getComplianceSpreadsheetId());
  const sheetName = getComplianceSheetName();
  const sheet = ss.getSheetByName(sheetName);
  
  if (!sheet) {
    throw new Error('Compliance sheet not found: ' + sheetName);
  }
  
  const data = sheet.getDataRange().getValues();
  const records = [];
  
  // Skip header rows (first 2 rows based on CSV structure)
  let currentAdvisor = '';
  
  for (let i = 2; i < data.length; i++) {
    const row = data[i];
    
    // Column structure: Advisor Name, Student Name, Internship Request Name, No Status, Completed, In Progress
    // Index:            0            1             2                        3          4          5
    const advisorName = row[0] ? row[0].toString().trim() : '';
    const studentName = row[1] ? row[1].toString().trim() : '';
    const noStatus = row[3] ? parseFloat(row[3]) : 0;
    const completed = row[4] ? parseFloat(row[4]) : 0;
    const inProgress = row[5] ? parseFloat(row[5]) : 0;
    
    // Update current advisor if a new one is specified
    if (advisorName) {
      currentAdvisor = advisorName;
    }
    
    // Skip empty rows or rows without student names
    if (!studentName || !currentAdvisor) {
      continue;
    }
    
    // Only count rows that have an internship (Completed or In Progress, NOT No Status)
    // No Status means the student doesn't have an internship placement
    if (noStatus > 0) {
      // Student has no internship, still track for enrollment but not for placement
      records.push({
        advisor: currentAdvisor,
        student: studentName,
        completed: 0,
        inProgress: 0
      });
    } else {
      records.push({
        advisor: currentAdvisor,
        student: studentName,
        completed: completed,
        inProgress: inProgress
      });
    }
  }
  
  Logger.log('Read ' + records.length + ' student records from compliance sheet');
  return records;
}

/**
 * Aggregates student data by advisor
 * @param {Array<Object>} records - Array of student records
 * @returns {Object} Object with advisor stats including counts and placements
 */
function aggregateByAdvisor(records) {
  const advisorStats = {};
  
  // Get advisor config from Script Properties or defaults
  const validAdvisors = getValidAdvisors();
  const advisorGrades = getAdvisorGrades();
  
  // Initialize stats for all known advisors (using full names)
  validAdvisors.forEach(advisorName => {
    advisorStats[advisorName] = {
      studentsEnrolled: 0,
      completedStudents: 0,    // Unique students with at least one Completed internship
      inProgressStudents: 0,   // Unique students with only In Progress internships (no Completed)
      studentsPlaced: 0,       // Completed + (InProgress * 0.5)
      grade: advisorGrades[advisorName] || 0
    };
  });
  
  // Track student status per advisor
  // For each student, track their "best" status: completed > inProgress > none
  const studentStatusByAdvisor = {};
  
  records.forEach(record => {
    const advisorName = record.advisor;
    
    // Check if this is a valid advisor
    if (!validAdvisors.includes(advisorName)) {
      Logger.log('Warning: Unknown advisor - ' + advisorName);
      return;
    }
    
    // Initialize tracking for this advisor if needed
    if (!studentStatusByAdvisor[advisorName]) {
      studentStatusByAdvisor[advisorName] = {};
    }
    
    const studentName = record.student;
    
    // Initialize student status if not seen before
    if (!studentStatusByAdvisor[advisorName][studentName]) {
      studentStatusByAdvisor[advisorName][studentName] = {
        hasCompleted: false,
        hasInProgress: false
      };
    }
    
    // Update student's status (a student can have multiple internship rows)
    if (record.completed > 0) {
      studentStatusByAdvisor[advisorName][studentName].hasCompleted = true;
    }
    if (record.inProgress > 0) {
      studentStatusByAdvisor[advisorName][studentName].hasInProgress = true;
    }
  });
  
  // Calculate final stats for each advisor
  Object.keys(studentStatusByAdvisor).forEach(advisorName => {
    const students = studentStatusByAdvisor[advisorName];
    const studentNames = Object.keys(students);
    
    advisorStats[advisorName].studentsEnrolled = studentNames.length;
    
    let placedCount = 0;
    
    studentNames.forEach(studentName => {
      const status = students[studentName];
      
      if (status.hasCompleted || status.hasInProgress) {
        // Student has at least one internship (completed or in progress) - counts as 1
        placedCount++;
      }
      // Students with neither (no status) don't count toward placement
    });
    
    advisorStats[advisorName].studentsPlaced = placedCount;
  });
  
  Logger.log('Aggregated stats for ' + Object.keys(advisorStats).length + ' advisors');
  return advisorStats;
}

/**
 * Calculates grade-level and building totals
 * @param {Object} advisorStats - Stats for each advisor
 * @returns {Object} Object containing grade and building aggregates
 */
function calculateGradeAndBuildingTotals(advisorStats) {
  const gradeTotals = {
    9: { studentsEnrolled: 0, studentsPlaced: 0 },
    10: { studentsEnrolled: 0, studentsPlaced: 0 },
    11: { studentsEnrolled: 0, studentsPlaced: 0 },
    12: { studentsEnrolled: 0, studentsPlaced: 0 }
  };
  
  const buildingTotal = { studentsEnrolled: 0, studentsPlaced: 0 };
  
  Object.entries(advisorStats).forEach(([advisor, stats]) => {
    const grade = stats.grade;
    if (gradeTotals[grade]) {
      gradeTotals[grade].studentsEnrolled += stats.studentsEnrolled;
      gradeTotals[grade].studentsPlaced += stats.studentsPlaced;
    }
    
    buildingTotal.studentsEnrolled += stats.studentsEnrolled;
    buildingTotal.studentsPlaced += stats.studentsPlaced;
  });
  
  return { gradeTotals, buildingTotal };
}

/**
 * Writes aggregated data to the LTI Data sheet
 * @param {Object} advisorStats - Aggregated advisor statistics
 * @param {boolean} isTestMode - If true, uses fake date (13/1) for testing
 */
function writeToLTIDataSheet(advisorStats, isTestMode) {
  const ss = SpreadsheetApp.openById(getLtiDataSpreadsheetId());
  const sheetName = getLtiDataSheetName();
  const sheet = ss.getSheetByName(sheetName);
  
  if (!sheet) {
    throw new Error('LTI Data sheet not found: ' + sheetName);
  }
  
  // Get date formatted as M/D/YYYY (first of the month)
  // Use fake date 13/1 for test mode
  const now = new Date();
  const dateStr = isTestMode ? '13/1/' + now.getFullYear() : (now.getMonth() + 1) + '/1/' + now.getFullYear();
  
  // Calculate grade and building totals
  const { gradeTotals, buildingTotal } = calculateGradeAndBuildingTotals(advisorStats);
  
  // Prepare rows to append
  const rows = [];
  
  // Add blank row separator
  rows.push(['', '', '', '', '', '']);
  
  // Add individual advisor rows (sorted by grade, then name)
  const sortedAdvisors = Object.entries(advisorStats)
    .filter(([name, stats]) => stats.studentsEnrolled > 0)
    .sort((a, b) => {
      if (a[1].grade !== b[1].grade) return a[1].grade - b[1].grade;
      return a[0].localeCompare(b[0]);
    });
  
  sortedAdvisors.forEach(([advisor, stats]) => {
    const percentPlaced = stats.studentsEnrolled > 0 
      ? Math.round((stats.studentsPlaced / stats.studentsEnrolled) * 100) + '%'
      : '0%';
    
    rows.push([
      dateStr,
      advisor,
      stats.grade,
      stats.studentsEnrolled,
      stats.studentsPlaced,
      percentPlaced
    ]);
  });
  
  // Add grade-level totals
  [9, 10, 11, 12].forEach(grade => {
    const total = gradeTotals[grade];
    if (total.studentsEnrolled > 0) {
      const percentPlaced = Math.round((total.studentsPlaced / total.studentsEnrolled) * 100) + '%';
      rows.push([
        dateStr,
        grade + 'th Grade',
        grade,
        total.studentsEnrolled,
        total.studentsPlaced,
        percentPlaced
      ]);
    }
  });
  
  // Add building total
  if (buildingTotal.studentsEnrolled > 0) {
    const percentPlaced = Math.round((buildingTotal.studentsPlaced / buildingTotal.studentsEnrolled) * 100) + '%';
    rows.push([
      dateStr,
      'Building',
      'All',
      buildingTotal.studentsEnrolled,
      buildingTotal.studentsPlaced,
      percentPlaced
    ]);
  }
  
  // Append rows to sheet
  if (rows.length > 0) {
    const lastRow = sheet.getLastRow();
    sheet.getRange(lastRow + 1, 1, rows.length, 6).setValues(rows);
    Logger.log('Appended ' + rows.length + ' rows to LTI Data sheet');
  }
}

/**
 * Writes grade-level summary data to the Month sheet
 * Format: Month name header row, then grade rows, then building total
 * @param {Object} advisorStats - Aggregated advisor statistics
 * @param {boolean} isTestMode - If true, uses fake month name for testing
 */
function writeToMonthSheet(advisorStats, isTestMode) {
  const ss = SpreadsheetApp.openById(getLtiDataSpreadsheetId());
  const sheetName = getLtiMonthSheetName();
  const sheet = ss.getSheetByName(sheetName);
  
  if (!sheet) {
    throw new Error('Month sheet not found: ' + sheetName);
  }
  
  // Get date info - use fake month for test mode
  const now = new Date();
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                      'July', 'August', 'September', 'October', 'November', 'December'];
  const monthName = isTestMode ? 'Test' : monthNames[now.getMonth()];
  
  // Calculate grade and building totals
  const { gradeTotals, buildingTotal } = calculateGradeAndBuildingTotals(advisorStats);
  
  // Prepare rows to append
  const rows = [];
  
  // Add blank row separator
  rows.push(['', '', '', '', '', '']);
  
  // Add month header row
  rows.push([monthName + ' 1', '', '', '', '', '']);
  
  // Add grade-level rows
  [9, 10, 11, 12].forEach(grade => {
    const total = gradeTotals[grade];
    const percentPlaced = total.studentsEnrolled > 0 
      ? Math.round((total.studentsPlaced / total.studentsEnrolled) * 100) + '%'
      : '0%';
    
    rows.push([
      grade + 'th Grade',
      grade,
      total.studentsEnrolled,
      total.studentsPlaced,
      percentPlaced,
      ''
    ]);
  });
  
  // Add building total
  const buildingPercent = buildingTotal.studentsEnrolled > 0 
    ? Math.round((buildingTotal.studentsPlaced / buildingTotal.studentsEnrolled) * 100) + '%'
    : '0%';
  
  rows.push([
    'Building',
    'All',
    buildingTotal.studentsEnrolled,
    buildingTotal.studentsPlaced,
    buildingPercent,
    ''
  ]);
  
  // Append rows to sheet
  if (rows.length > 0) {
    const lastRow = sheet.getLastRow();
    sheet.getRange(lastRow + 1, 1, rows.length, 6).setValues(rows);
    Logger.log('Appended ' + rows.length + ' rows to Month sheet');
  }
}

/**
 * Writes percentage data to the Percentage only Data sheet
 * Format: Single row with Date, advisor percentages, grade percentages, building percentage
 * Finds the correct row by looking for matching date or first empty date cell
 * @param {Object} advisorStats - Aggregated advisor statistics
 * @param {boolean} isTestMode - If true, uses fake date (13/1) for testing
 */
function writeToPercentageSheet(advisorStats, isTestMode) {
  const ss = SpreadsheetApp.openById(getLtiDataSpreadsheetId());
  const sheetName = getLtiPercentageSheetName();
  const sheet = ss.getSheetByName(sheetName);
  
  if (!sheet) {
    throw new Error('Percentage sheet not found: ' + sheetName);
  }
  
  // Get date formatted as M/D/YYYY - use fake date 13/1 for test mode
  const now = new Date();
  const dateStr = isTestMode ? '13/1/' + now.getFullYear() : (now.getMonth() + 1) + '/1/' + now.getFullYear();
  
  // Calculate grade and building totals
  const { gradeTotals, buildingTotal } = calculateGradeAndBuildingTotals(advisorStats);
  
  // Helper function to calculate percentage string
  function calcPercent(stats) {
    if (!stats || stats.studentsEnrolled === 0) {
      return '';
    }
    return (stats.studentsPlaced / stats.studentsEnrolled * 100).toFixed(2) + '%';
  }
  
  // Build row data based on column order (from Script Properties or defaults)
  const percentageColumns = getPercentageSheetColumns();
  const rowData = percentageColumns.map(colName => {
    if (colName === 'Date') {
      return dateStr;
    } else if (colName === '9th Grade') {
      return calcPercent(gradeTotals[9]);
    } else if (colName === '10th Grade') {
      return calcPercent(gradeTotals[10]);
    } else if (colName === '11th Grade') {
      return calcPercent(gradeTotals[11]);
    } else if (colName === '12th Grade') {
      return calcPercent(gradeTotals[12]);
    } else if (colName === 'Building') {
      return calcPercent(buildingTotal);
    } else {
      // It's an advisor name
      return calcPercent(advisorStats[colName]);
    }
  });
  
  // Find the correct row to update
  // First, check if a row with this date already exists
  // If not, find the first row with an empty Date column (after header)
  const lastRow = sheet.getLastRow();
  const dateColumn = sheet.getRange(1, 1, lastRow, 1).getValues();
  
  let targetRow = -1;
  
  // Look for existing date match or first empty date cell
  for (let i = 1; i < dateColumn.length; i++) { // Start at 1 to skip header
    const cellValue = dateColumn[i][0];
    
    // Check if this row has our date
    if (cellValue) {
      const cellDateStr = formatDateForComparison(cellValue);
      if (cellDateStr === dateStr) {
        targetRow = i + 1; // Convert to 1-based row number
        Logger.log('Found existing row for date ' + dateStr + ' at row ' + targetRow);
        break;
      }
    } else {
      // Empty date cell - this is where we should write
      targetRow = i + 1; // Convert to 1-based row number
      Logger.log('Found empty date cell at row ' + targetRow);
      break;
    }
  }
  
  // If no suitable row found, append after last row
  if (targetRow === -1) {
    targetRow = lastRow + 1;
    Logger.log('No suitable row found, appending at row ' + targetRow);
  }
  
  // Write the data (only the columns we have data for, preserving Arthur column)
  sheet.getRange(targetRow, 1, 1, rowData.length).setValues([rowData]);
  Logger.log('Updated row ' + targetRow + ' in Percentage only Data sheet');
}

/**
 * Helper function to format a date value for comparison
 * @param {Date|string} dateValue - The date value from the spreadsheet
 * @returns {string} Date formatted as M/D/YYYY
 */
function formatDateForComparison(dateValue) {
  if (dateValue instanceof Date) {
    return (dateValue.getMonth() + 1) + '/' + dateValue.getDate() + '/' + dateValue.getFullYear();
  }
  // If it's already a string, return as-is
  return dateValue.toString();
}

/**
 * Test function to run the process manually
 * Uses fake date (13/1) to avoid overwriting real data
 */
function testProcessInternshipStatus() {
  processInternshipStatus(true);
}
