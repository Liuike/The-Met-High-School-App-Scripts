/**
 * Main function - Run this to duplicate the template structure
 */
function duplicateTemplateStructure() {
  try {
    Logger.log('Starting template duplication process...');
    Logger.log('====================================');
    
    // Validate configuration
    if (CONFIG.templateSpreadsheetId === 'YOUR_TEMPLATE_SPREADSHEET_ID_HERE' || 
        CONFIG.targetSpreadsheetId === 'YOUR_TARGET_SPREADSHEET_ID_HERE') {
      throw new Error('Please update the spreadsheet IDs in the CONFIG object');
    }
    
    // Open spreadsheets
    var templateSpreadsheet = SpreadsheetApp.openById(CONFIG.templateSpreadsheetId);
    var targetSpreadsheet = SpreadsheetApp.openById(CONFIG.targetSpreadsheetId);
    
    Logger.log('Template: ' + templateSpreadsheet.getName());
    Logger.log('Target: ' + targetSpreadsheet.getName());
    Logger.log('====================================');
    
    // Get owner emails: script owner, sheet owner, and configured additional owners
    var scriptOwnerEmail = Session.getEffectiveUser().getEmail();
    var sheetOwnerEmail = targetSpreadsheet.getOwner().getEmail();
    var ownerEmails = [scriptOwnerEmail, sheetOwnerEmail];
    
    // Add configured owner emails
    if (CONFIG.ownerEmails && CONFIG.ownerEmails.length > 0) {
      CONFIG.ownerEmails.forEach(function(email) {
        if (email && email.trim() !== '' && ownerEmails.indexOf(email) === -1) {
          ownerEmails.push(email.trim());
        }
      });
    }
    
    Logger.log('Owner emails: ' + ownerEmails.join(', '));
    Logger.log('====================================');
    
    // Step 1: Copy non-student sheets (Cover Page, Master, Advisory LP Overview)
    Logger.log('STEP 1: Copying non-student sheets...');
    CONFIG.nonStudentSheets.forEach(function(sheetName) {
      copyNonStudentSheet(templateSpreadsheet, targetSpreadsheet, sheetName, ownerEmails);
    });
    Logger.log('====================================');
    
    // Step 2: Get student list from target roster
    var targetRoster = targetSpreadsheet.getSheetByName(CONFIG.rosterSheetName);
    if (!targetRoster) {
      throw new Error('Roster sheet "' + CONFIG.rosterSheetName + '" not found in target spreadsheet');
    }
    
    var students = getStudentList(targetRoster);
    Logger.log('STEP 2: Found ' + students.length + ' students in roster');
    Logger.log('====================================');
    
    // Step 2.5: Populate Advisory LP Overview with student names
    Logger.log('STEP 2.5: Populating Advisory LP Overview with student names...');
    populateAdvisoryLPOverview(targetSpreadsheet, students);
    Logger.log('====================================');
    
    // Step 3: Get Example Student template
    var exampleStudentSheet = templateSpreadsheet.getSheetByName(CONFIG.exampleStudentSheetName);
    if (!exampleStudentSheet) {
      throw new Error('Example Student sheet "' + CONFIG.exampleStudentSheetName + '" not found in template');
    }
    Logger.log('STEP 3: Using "' + CONFIG.exampleStudentSheetName + '" as template');
    Logger.log('====================================');
    
    // Step 4: Create sheets for each student
    Logger.log('STEP 4: Creating student sheets...');
    var createdCount = 0;
    students.forEach(function(student) {
      try {
        createStudentSheet(targetSpreadsheet, exampleStudentSheet, student, ownerEmails);
        createdCount++;
        Logger.log('  ✓ Created sheet for: ' + student.name);
      } catch (error) {
        Logger.log('  ✗ Error creating sheet for ' + student.name + ': ' + error.toString());
      }
    });
    Logger.log('====================================');
    
    // Step 5: Apply permissions to all sheets
    Logger.log('STEP 5: Applying permissions...');
    applyAllPermissions(targetSpreadsheet, students, ownerEmails);
    Logger.log('====================================');
    
    // Display results
    Logger.log('SUCCESS! Template structure duplicated');
    Logger.log('====================================');
    Logger.log('Copied ' + CONFIG.nonStudentSheets.length + ' non-student sheet(s)');
    Logger.log('Created ' + createdCount + ' student sheet(s)');
    Logger.log('Target Spreadsheet URL: ' + targetSpreadsheet.getUrl());
    Logger.log('====================================');
    
    return createdCount;
    
  } catch (error) {
    Logger.log('====================================');
    Logger.log('ERROR: ' + error.toString());
    Logger.log('====================================');
    throw error;
  }
}

/**
 * Main function with custom logging support for UI
 * @param {Function} customLog - Optional custom logging function
 */
function duplicateTemplateStructureWithLogging(customLog) {
  var log = customLog || Logger.log.bind(Logger);
  
  // Temporarily override Logger.log to capture all logs
  var originalLoggerLog = Logger.log;
  Logger.log = log;
  
  try {
    var result = duplicateTemplateStructure();
    Logger.log = originalLoggerLog; // Restore
    return result;
  } catch (error) {
    Logger.log = originalLoggerLog; // Restore
    throw error;
  }
}