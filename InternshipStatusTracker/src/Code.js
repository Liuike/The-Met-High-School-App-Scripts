/**
 * Internship Status Tracker - Main Entry Point
 * 
 * This Google Apps Script tracks internship status data and aggregates it by advisor.
 * 
 * Files:
 * - Config.js: Configuration settings and spreadsheet IDs
 * - InternshipTracker.js: Main logic for reading and processing data
 * - Triggers.js: Monthly trigger setup and management
 * 
 * Setup Instructions:
 * 1. Update CONFIG.COMPLIANCE_SPREADSHEET_ID in Config.js with your compliance sheet ID
 * 2. Update CONFIG.LTI_DATA_SPREADSHEET_ID in Config.js with your LTI data sheet ID
 * 3. Run createMonthlyTrigger() once to set up the monthly automation
 * 4. Optionally run testProcessInternshipStatus() to test the process manually
 */

/**
 * Opens the setup instructions in the Logger
 */
function showSetupInstructions() {
  Logger.log('=== Internship Status Tracker Setup ===');
  Logger.log('');
  Logger.log('1. Open Config.js and update the following:');
  Logger.log('   - COMPLIANCE_SPREADSHEET_ID: The ID of your compliance spreadsheet');
  Logger.log('   - LTI_DATA_SPREADSHEET_ID: The ID of your LTI Data spreadsheet');
  Logger.log('');
  Logger.log('2. Verify advisor name mappings in ADVISOR_NAME_MAP');
  Logger.log('');
  Logger.log('3. Run createMonthlyTrigger() to set up automatic monthly runs');
  Logger.log('');
  Logger.log('4. To test, run testProcessInternshipStatus()');
  Logger.log('');
  Logger.log('The script will run on the 1st of each month at 8 AM');
}
