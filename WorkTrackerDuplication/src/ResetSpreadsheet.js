/**
 * Reset the target spreadsheet to only have the Roster sheet
 * Deletes all sheets except Roster
 * WARNING: This will delete all created sheets including student sheets and non-student sheets
 */
function resetTargetSpreadsheet() {
  try {
    Logger.log('Starting target spreadsheet reset...');
    Logger.log('====================================');
    
    var targetSpreadsheet = SpreadsheetApp.openById(CONFIG.targetSpreadsheetId);
    var sheets = targetSpreadsheet.getSheets();
    
    Logger.log('Target Spreadsheet: ' + targetSpreadsheet.getName());
    Logger.log('Total sheets found: ' + sheets.length);
    Logger.log('====================================');
    
    var deletedCount = 0;
    var keptSheets = [];
    
    sheets.forEach(function(sheet) {
      var sheetName = sheet.getName();
      
      // Keep only Roster sheet
      if (sheetName === CONFIG.rosterSheetName) {
        keptSheets.push(sheetName);
        Logger.log('  ✓ Keeping: ' + sheetName);
      } else {
        try {
          targetSpreadsheet.deleteSheet(sheet);
          deletedCount++;
          Logger.log('  ✗ Deleted: ' + sheetName);
        } catch (error) {
          Logger.log('  ! Error deleting ' + sheetName + ': ' + error.toString());
        }
      }
    });
    
    Logger.log('====================================');
    Logger.log('Reset complete!');
    Logger.log('Deleted: ' + deletedCount + ' sheet(s)');
    Logger.log('Kept: ' + keptSheets.join(', '));
    Logger.log('====================================');
    
    return {
      deleted: deletedCount,
      kept: keptSheets
    };
    
  } catch (error) {
    Logger.log('====================================');
    Logger.log('ERROR: ' + error.toString());
    Logger.log('====================================');
    throw error;
  }
}

/**
 * Reset with confirmation prompt (use this in UI/menu)
 * Returns true if reset was performed, false if cancelled
 */
function resetTargetSpreadsheetWithConfirmation() {
  var ui = SpreadsheetApp.getUi();
  var response = ui.alert(
    'Reset Target Spreadsheet',
    'This will delete ALL sheets except Roster. This action cannot be undone.\n\nAre you sure you want to continue?',
    ui.ButtonSet.YES_NO
  );
  
  if (response === ui.Button.YES) {
    resetTargetSpreadsheet();
    ui.alert('Reset Complete', 'Target spreadsheet has been reset to only the Roster sheet.', ui.ButtonSet.OK);
    return true;
  } else {
    Logger.log('Reset cancelled by user');
    return false;
  }
}
