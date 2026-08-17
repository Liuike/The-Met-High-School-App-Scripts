// Server-side Google Apps Script functions for the web interface
/**
 * Main function to run the pathway interview scheduler with configuration from web interface
 */
function runPathwayInterviewScheduler(config) {
  try {
    Logger.log("Starting Pathway Interview scheduling process from web interface...\n");
    Logger.log("Configuration received: " + JSON.stringify(config));
    
    // Get form responses with dates and supervisors
    Logger.log("Step 1: Retrieving form responses...");
    const responses = getFormResponsesComplete(
      config.formSpreadsheetId, 
      config.dateSpreadsheetId, 
      config.supervisorSpreadsheetId, 
      config.dateSheetName || null
    );
    Logger.log(`Retrieved ${responses.length} responses\n`);
    
    // Create calendar events
    Logger.log("Step 2: Creating calendar events...");
    const results = createEvents(responses, config.calendarId);
    
    // Prepare success response
    const successResponse = {
      success: true,
      totalEvents: results.createdEvents.length || 0,
      successCount: results.successCount || 0,
      errorCount: results.errorCount || 0,
      summary: `Successfully processed interview requests.`,
      details: results.createdEvents
    };
    
    Logger.log("\n✅ Process completed successfully!");
    Logger.log("Results: " + JSON.stringify(successResponse));
    
    return successResponse;
    
  } catch (error) {
    Logger.log("\n❌ Fatal error occurred: " + error.message);
    Logger.log("Stack trace: " + error.stack);
    
    // Return error response
    throw new Error(`Interview scheduling failed: ${error.message}`);
  }
}

/**
 * Serve the HTML web interface
 */
function doGet() {
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle('Pathway Interview Scheduler')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Include HTML files (for templating if needed)
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}


/**
 * Get available Google Spreadsheets from user's Drive
 */
function getAvailableSpreadsheets() {
  try {
  // First, try the Drive API approach
  try {
    const files = DriveApp.searchFiles(
      "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
    );
    
    const spreadsheets = [];
    while (files.hasNext()) {
      const file = files.next();
      spreadsheets.push({
        id: file.getId(),
        name: file.getName(),
        lastModified: file.getLastUpdated().toLocaleDateString(),
        owner: file.getOwner() ? file.getOwner().getEmail() : 'Unknown'
      });
    }
    
    // Sort by last modified date (most recent first)
    spreadsheets.sort((a, b) => new Date(b.lastModified) - new Date(a.lastModified));
    
    Logger.log(`Found ${spreadsheets.length} spreadsheets via Drive API`);
    return spreadsheets;
    
  } catch (driveError) {
    Logger.log("Drive API not available, falling back to manual entry: " + driveError.message);
    
    // Return empty array to indicate manual entry is needed
    return [];
  }
    
  } catch (error) {
    Logger.log("Error getting spreadsheets: " + error.message);
    throw new Error(`Failed to load spreadsheets: ${error.message}`);
  }
}

/**
 * Get available Google Calendars for the user
 */
function getAvailableCalendars() {
  try {
    const calendars = CalendarApp.getAllCalendars();
    
    const calendarList = calendars.map(calendar => {
      return {
        id: calendar.getId(),
        name: calendar.getName(),
        accessRole: calendar.isOwnedByMe() ? 'Owner' : 'Shared',
        color: calendar.getColor(),
        description: calendar.getDescription() || ''
      };
    });
    
    // Add primary calendar if not already included
    const primaryCalendar = CalendarApp.getDefaultCalendar();
    const primaryExists = calendarList.some(cal => cal.id === primaryCalendar.getId());
    
    if (!primaryExists) {
      calendarList.unshift({
        id: primaryCalendar.getId(),
        name: `${primaryCalendar.getName()} (Primary)`,
        accessRole: 'Owner',
        color: primaryCalendar.getColor(),
        description: 'Your primary Google Calendar'
      });
    }
    
    Logger.log(`Found ${calendarList.length} calendars`);
    return calendarList;
    
  } catch (error) {
    Logger.log("Error getting calendars: " + error.message);
    throw new Error(`Failed to load calendars: ${error.message}`);
  }
}

/**
 * Serve the HTML web interface
 */
function doGet() {
  return HtmlService.createTemplateFromFile('index')
    .evaluate()
    .setTitle('Pathway Interview Scheduler')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Include HTML files (for templating if needed)
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

/**
 * Force authorization for Drive API access - call this function first
 */
function authorizeDriveAccess() {
  try {
    Logger.log("Testing Drive API access...");
    
    // Test basic Drive access
    const rootFolder = DriveApp.getRootFolder();
    Logger.log("✅ Drive root folder access: " + rootFolder.getName());
    
    // Test file iteration
    const allFiles = DriveApp.getFiles();
    let fileCount = 0;
    while (allFiles.hasNext() && fileCount < 3) {
      const file = allFiles.next();
      Logger.log("✅ Found file: " + file.getName());
      fileCount++;
    }
    
    // Test spreadsheet search with working syntax
    try {
      const spreadsheets = DriveApp.searchFiles("mimeType='application/vnd.google-apps.spreadsheet'");
      let sheetCount = 0;
      while (spreadsheets.hasNext() && sheetCount < 3) {
        const sheet = spreadsheets.next();
        Logger.log("✅ Found spreadsheet: " + sheet.getName());
        sheetCount++;
      }
      Logger.log(`Found ${sheetCount} spreadsheets`);
    } catch (searchError) {
      Logger.log("⚠️ Spreadsheet search syntax error: " + searchError.message);
      Logger.log("But basic Drive access is working, so this is OK");
    }
    
    Logger.log("🎉 Drive authorization test completed successfully!");
    return { success: true, message: "Drive API access is working correctly!" };
    
  } catch (error) {
    Logger.log("❌ Drive authorization failed: " + error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Check if Drive API is available without triggering authorization
 */
function checkDriveAccess() {
  try {
    // Try a simple Drive operation
    DriveApp.getRootFolder();
    return { hasAccess: true, message: "Drive API is accessible" };
  } catch (error) {
    return { hasAccess: false, message: error.message };
  }
}

/**
 * Helper function to validate spreadsheet access
 */
function validateSpreadsheetAccess(spreadsheetId) {
  try {
    const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    const sheets = spreadsheet.getSheets();
    
    return {
      success: true,
      name: spreadsheet.getName(),
      sheetCount: sheets.length,
      sheetNames: sheets.map(sheet => sheet.getName())
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Helper function to validate calendar access
 */
function validateCalendarAccess(calendarId) {
  try {
    const calendar = CalendarApp.getCalendarById(calendarId) || CalendarApp.getDefaultCalendar();
    
    return {
      success: true,
      name: calendar.getName(),
      canCreateEvents: true
    };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}