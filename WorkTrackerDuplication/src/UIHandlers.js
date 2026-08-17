/**
 * Show the web UI as a modal dialog in Google Sheets
 */
function showUI() {
  var html = HtmlService.createHtmlOutputFromFile('index')
    .setWidth(650)
    .setHeight(850)
    .setTitle('WorkTracker Duplication');
  SpreadsheetApp.getUi().showModalDialog(html, 'WorkTracker Duplication');
}

/**
 * Serve the web UI as a standalone web app
 * Required for web app deployment
 */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('WorkTracker Duplication')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Get current config values for the UI
 */
function getConfigValues() {
  return {
    templateSpreadsheetId: CONFIG.templateSpreadsheetId,
    targetSpreadsheetId: CONFIG.targetSpreadsheetId,
    ownerEmails: CONFIG.ownerEmails || []
  };
}

/**
 * Run duplication with config from UI
 */
function runDuplicationWithConfig(templateId, targetId, ownerEmails) {
  try {
    // Temporarily update CONFIG
    var originalTemplateId = CONFIG.templateSpreadsheetId;
    var originalTargetId = CONFIG.targetSpreadsheetId;
    var originalOwnerEmails = CONFIG.ownerEmails;
    
    CONFIG.templateSpreadsheetId = templateId;
    CONFIG.targetSpreadsheetId = targetId;
    CONFIG.ownerEmails = ownerEmails || [];
    
    // Run the duplication
    var createdCount = duplicateTemplateStructure();
    
    // Restore original CONFIG
    CONFIG.templateSpreadsheetId = originalTemplateId;
    CONFIG.targetSpreadsheetId = originalTargetId;
    CONFIG.ownerEmails = originalOwnerEmails;
    
    return {
      success: true,
      createdCount: createdCount,
      message: 'Duplication completed successfully!'
    };
    
  } catch (error) {
    // Restore original CONFIG on error
    CONFIG.templateSpreadsheetId = originalTemplateId;
    CONFIG.targetSpreadsheetId = originalTargetId;
    CONFIG.ownerEmails = originalOwnerEmails;
    
    return {
      success: false,
      error: error.toString()
    };
  }
}

/**
 * Reset target spreadsheet from UI (with target ID parameter)
 */
function resetTargetSpreadsheetFromUI(targetId) {
  try {
    // Temporarily update CONFIG
    var originalTargetId = CONFIG.targetSpreadsheetId;
    CONFIG.targetSpreadsheetId = targetId;
    
    var targetSpreadsheet = SpreadsheetApp.openById(CONFIG.targetSpreadsheetId);
    var sheets = targetSpreadsheet.getSheets();
    
    var deletedCount = 0;
    var keptSheets = [];
    
    sheets.forEach(function(sheet) {
      var sheetName = sheet.getName();
      
      // Keep only Roster sheet
      if (sheetName === CONFIG.rosterSheetName) {
        keptSheets.push(sheetName);
      } else {
        try {
          targetSpreadsheet.deleteSheet(sheet);
          deletedCount++;
        } catch (error) {
          Logger.log('Error deleting ' + sheetName + ': ' + error.toString());
        }
      }
    });
    
    // Restore original CONFIG
    CONFIG.targetSpreadsheetId = originalTargetId;
    
    return {
      deleted: deletedCount,
      kept: keptSheets
    };
    
  } catch (error) {
    // Restore original CONFIG on error
    CONFIG.targetSpreadsheetId = originalTargetId;
    throw new Error(error.toString());
  }
}

/**
 * Create a menu item to open the UI
 * This function runs when the spreadsheet is opened
 */
function onOpen() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu('WorkTracker')
    .addItem('Open Duplication Tool', 'showUI')
    .addSeparator()
    .addItem('Reset Target Spreadsheet', 'resetTargetSpreadsheetWithConfirmation')
    .addToUi();
}
