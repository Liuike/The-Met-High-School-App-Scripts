/**
 * Copy a non-student sheet from template to target
 */
function copyNonStudentSheet(templateSpreadsheet, targetSpreadsheet, sheetName, ownerEmails) {
  // Check if sheet already exists in target
  var existingSheet = targetSpreadsheet.getSheetByName(sheetName);
  if (existingSheet) {
    Logger.log('  - Sheet "' + sheetName + '" already exists, skipping copy');
    return existingSheet;
  }
  
  // Get sheet from template
  var templateSheet = templateSpreadsheet.getSheetByName(sheetName);
  if (!templateSheet) {
    Logger.log('  - Warning: Sheet "' + sheetName + '" not found in template, skipping');
    return null;
  }
  
  // Copy to target
  var newSheet = templateSheet.copyTo(targetSpreadsheet);
  newSheet.setName(sheetName);
  Logger.log('  ✓ Copied: ' + sheetName);
  
  return newSheet;
}

/**
 * Populate the first column of Advisory LP Overview with student names
 * Row 1: "Student" (header)
 * Rows 2+: Student names from roster
 */
function populateAdvisoryLPOverview(targetSpreadsheet, students) {
  var advisorySheet = targetSpreadsheet.getSheetByName('Advisory LP Overview');
  if (!advisorySheet) {
    Logger.log('  - Warning: "Advisory LP Overview" sheet not found, skipping student name population');
    return;
  }
  
  // Clear all existing entries in column A (except we'll overwrite them anyway)
  var lastRow = advisorySheet.getMaxRows();
  if (lastRow > 1) {
    // Clear from A2 to the last row
    advisorySheet.getRange(2, 1, lastRow - 1, 1).clearContent();
  }
  
  // Set header in A1
  advisorySheet.getRange('A1').setValue('Student');
  
  // Set student names starting from A2
  if (students.length > 0) {
    var startRow = 2;
    var studentNames = students.map(function(student) {
      return [student.name];
    });
    
    advisorySheet.getRange(startRow, 1, studentNames.length, 1).setValues(studentNames);
    Logger.log('  ✓ Populated ' + students.length + ' student names in Advisory LP Overview');
  }
}
