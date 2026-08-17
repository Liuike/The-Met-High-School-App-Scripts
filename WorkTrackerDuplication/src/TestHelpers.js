/**
 * Helper function to test with just one student
 */
function testWithOneStudent() {
  // Temporarily modify to only process first student
  var originalFunction = getStudentList;
  getStudentList = function(rosterSheet) {
    var students = originalFunction(rosterSheet);
    return students.slice(0, 1); // Only return first student
  };
  
  duplicateTemplateStructure();
  
  // Restore original function
  getStudentList = originalFunction;
}

/**
 * Helper function to delete all created sheets (useful for testing)
 * Keeps only the Roster sheet
 */
function deleteAllCreatedSheets() {
  var targetSpreadsheet = SpreadsheetApp.openById(CONFIG.targetSpreadsheetId);
  var sheets = targetSpreadsheet.getSheets();
  
  var deletedCount = 0;
  sheets.forEach(function(sheet) {
    var sheetName = sheet.getName();
    // Keep only Roster
    if (sheetName !== CONFIG.rosterSheetName) {
      targetSpreadsheet.deleteSheet(sheet);
      deletedCount++;
      Logger.log('Deleted: ' + sheetName);
    }
  });
  
  Logger.log('====================================');
  Logger.log('Deleted ' + deletedCount + ' sheet(s)');
  Logger.log('Kept: ' + CONFIG.rosterSheetName);
  Logger.log('====================================');
}
