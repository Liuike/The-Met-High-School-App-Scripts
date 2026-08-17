/**
 * Apply permissions to all sheets in the target spreadsheet
 * - Non-student sheets: Owner only
 * - Student sheets: Owner can edit all, student can edit specific columns
 */
function applyAllPermissions(targetSpreadsheet, students, ownerEmails) {
  // Build firstName -> email map
  var nameToEmail = {};
  students.forEach(function(student) {
    nameToEmail[student.name.toLowerCase()] = student.email;
  });
  
  // Iterate through all sheets
  var sheets = targetSpreadsheet.getSheets();
  sheets.forEach(function(sheet) {
    var sheetName = sheet.getName();
    
    // Check if this is a non-student sheet
    var isNonStudentSheet = CONFIG.nonStudentSheets.indexOf(sheetName) !== -1 || 
                            sheetName === CONFIG.rosterSheetName;
    
    if (isNonStudentSheet) {
      // Protect entire sheet (owner only)
      protectSheetOwnerOnly(sheet, ownerEmails);
      Logger.log('  ✓ Protected (owner-only): ' + sheetName);
    } else {
      // Check if this is a student sheet
      var studentEmail = nameToEmail[sheetName.toLowerCase()];
      if (studentEmail) {
        // Apply student sheet permissions
        protectStudentSheet(sheet, studentEmail, ownerEmails);
        Logger.log('  ✓ Protected (student columns): ' + sheetName);
      }
    }
  });
}

/**
 * Protect entire sheet for owner only
 */
function protectSheetOwnerOnly(sheet, ownerEmails) {
  // Remove any existing protections
  var protections = sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET);
  protections.forEach(function(protection) {
    protection.remove();
  });
  
  // Protect entire sheet
  var protection = sheet.protect();
  protection.removeEditors(protection.getEditors());
  protection.addEditors(ownerEmails);
  protection.setDomainEdit(false);
  protection.setWarningOnly(false);
}

/**
 * Protect student sheet with specific column permissions
 * Logic:
 * - Owners can edit ALL columns (entire sheet)
 * - Students can ONLY edit specific columns defined in CONFIG.studentEditableColumns
 * - All other columns are owner-only
 */
function protectStudentSheet(sheet, studentEmail, ownerEmails) {
  var lastRow = sheet.getMaxRows();
  var lastCol = sheet.getMaxColumns();
  
  // Remove any existing protections
  var protections = sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET);
  protections.forEach(function(protection) {
    protection.remove();
  });
  
  protections = sheet.getProtections(SpreadsheetApp.ProtectionType.RANGE);
  protections.forEach(function(protection) {
    protection.remove();
  });
  
  // Protect entire sheet with owners + student access
  var sheetProtection = sheet.protect();
  sheetProtection.removeEditors(sheetProtection.getEditors());
  sheetProtection.addEditors(ownerEmails);
  sheetProtection.addEditor(studentEmail);
  sheetProtection.setDomainEdit(false);
  sheetProtection.setWarningOnly(false);
  
  // Unprotect student-editable columns from sheet-level protection
  var unprotectRanges = [];
  CONFIG.studentEditableColumns.forEach(function(col) {
    var range = sheet.getRange(col + '1:' + col + lastRow);
    unprotectRanges.push(range);
  });
  sheetProtection.setUnprotectedRanges(unprotectRanges);
  
  // Now protect ALL non-student-editable columns as owner-only
  // We need to identify which columns are NOT in the student-editable list
  var studentEditableColumnNumbers = CONFIG.studentEditableColumns.map(function(col) {
    return col.charCodeAt(0) - 64; // Convert A->1, B->2, etc.
  });
  
  for (var col = 1; col <= lastCol; col++) {
    // If this column is NOT in the student-editable list, protect it for owners only
    if (studentEditableColumnNumbers.indexOf(col) === -1) {
      var columnLetter = String.fromCharCode(64 + col); // Convert 1->A, 2->B, etc.
      var range = sheet.getRange(columnLetter + '1:' + columnLetter + lastRow);
      var rangeProtection = range.protect();
      rangeProtection.removeEditors(rangeProtection.getEditors());
      rangeProtection.addEditors(ownerEmails);
      rangeProtection.setDomainEdit(false);
      rangeProtection.setWarningOnly(false);
    }
  }
}
