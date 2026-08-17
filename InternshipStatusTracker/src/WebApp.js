/**
 * Web App for Internship Status Tracker
 * Provides a landing page for updating spreadsheet IDs and managing triggers
 */

/**
 * Serves the web app landing page
 * @param {Object} e - Event object from the GET request
 * @returns {HtmlOutput} The HTML page to display
 */
function doGet(e) {
  return HtmlService.createHtmlOutputFromFile('LandingPage')
    .setTitle('Internship Status Tracker')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Gets the current configuration values
 * Called from the client-side JavaScript
 * Uses helper functions to get actual values (from Script Properties or defaults)
 * @returns {Object} Current config values
 */
function getConfig() {
  return {
    complianceSpreadsheetId: getComplianceSpreadsheetId(),
    complianceSheetName: getComplianceSheetName(),
    ltiDataSpreadsheetId: getLtiDataSpreadsheetId(),
    ltiDataSheetName: getLtiDataSheetName(),
    ltiMonthSheetName: getLtiMonthSheetName(),
    ltiPercentageSheetName: getLtiPercentageSheetName()
  };
}

/**
 * Gets the current trigger status
 * @returns {Object} Trigger information
 */
function getTriggerStatus() {
  const triggers = ScriptApp.getProjectTriggers();
  const internshipTriggers = triggers.filter(t => 
    t.getHandlerFunction() === 'processInternshipStatus' || 
    t.getHandlerFunction() === 'triggerProcessInternshipStatus'
  );
  
  return {
    hasTrigger: internshipTriggers.length > 0,
    triggerCount: internshipTriggers.length,
    triggers: internshipTriggers.map(t => ({
      id: t.getUniqueId(),
      type: t.getEventType().toString()
    }))
  };
}

/**
 * Refreshes the monthly trigger
 * Deletes existing triggers and creates a new one
 * @returns {Object} Result of the operation
 */
function refreshTriggers() {
  try {
    createMonthlyTrigger();
    return {
      success: true,
      message: 'Trigger refreshed successfully. Will run on the 1st of each month at 8 AM.'
    };
  } catch (error) {
    return {
      success: false,
      message: 'Error refreshing trigger: ' + error.message
    };
  }
}

/**
 * Runs the internship status process manually (test mode with fake date)
 * @returns {Object} Result of the operation
 */
function runProcessNow() {
  try {
    processInternshipStatus(true); // Test mode with fake date
    return {
      success: true,
      message: 'Process completed successfully (test mode with fake date 13/1).'
    };
  } catch (error) {
    return {
      success: false,
      message: 'Error running process: ' + error.message
    };
  }
}

/**
 * Runs the internship status process with real date (production)
 * @returns {Object} Result of the operation
 */
function runProcessProduction() {
  try {
    processInternshipStatus(false); // Real date
    return {
      success: true,
      message: 'Process completed successfully with current date.'
    };
  } catch (error) {
    return {
      success: false,
      message: 'Error running process: ' + error.message
    };
  }
}

/**
 * Updates the spreadsheet IDs and sheet names in Script Properties and refreshes the trigger
 * @param {string} complianceId - New compliance spreadsheet ID
 * @param {string} ltiDataId - New LTI data spreadsheet ID
 * @param {Object} sheetNames - Object containing sheet names
 * @returns {Object} Result of the operation
 */
function updateSpreadsheetIds(complianceId, ltiDataId, sheetNames) {
  try {
    const props = PropertiesService.getScriptProperties();
    
    if (complianceId) {
      props.setProperty('COMPLIANCE_SPREADSHEET_ID', complianceId);
    }
    if (ltiDataId) {
      props.setProperty('LTI_DATA_SPREADSHEET_ID', ltiDataId);
    }
    
    // Save sheet names if provided
    if (sheetNames) {
      if (sheetNames.complianceSheetName) {
        props.setProperty('COMPLIANCE_SHEET_NAME', sheetNames.complianceSheetName);
      }
      if (sheetNames.ltiDataSheetName) {
        props.setProperty('LTI_DATA_SHEET_NAME', sheetNames.ltiDataSheetName);
      }
      if (sheetNames.ltiMonthSheetName) {
        props.setProperty('LTI_MONTH_SHEET_NAME', sheetNames.ltiMonthSheetName);
      }
      if (sheetNames.ltiPercentageSheetName) {
        props.setProperty('LTI_PERCENTAGE_SHEET_NAME', sheetNames.ltiPercentageSheetName);
      }
    }
    
    // Refresh the trigger to ensure it uses the new settings
    createMonthlyTrigger();
    
    return {
      success: true,
      message: 'Configuration saved and trigger refreshed successfully.'
    };
  } catch (error) {
    return {
      success: false,
      message: 'Error saving config: ' + error.message
    };
  }
}
