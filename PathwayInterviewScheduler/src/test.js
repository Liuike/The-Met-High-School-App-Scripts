function test_workflow(config) {
  try {
    // Get form responses with dates and supervisors
    Logger.log("Step 1: Retrieving form responses...");
    const responses = getFormResponsesComplete(
      "YOUR_FORM_SPREADSHEET_ID", 
      "YOUR_DATE_SPREADSHEET_ID", 
      "YOUR_SUPERVISOR_SPREADSHEET_ID", 
    );
    Logger.log(`Retrieved ${responses.length} responses\n`);
    Logger.log(responses)
    
    // Create calendar events
    Logger.log("Step 2: Creating calendar events...");
    const results = createEvents(responses, "YOUR_CALENDAR_ID");
    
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


function testSupervisorMapping(){
  const responses = getFormResponsesComplete(
      "YOUR_FORM_SPREADSHEET_ID", 
      "YOUR_DATE_SPREADSHEET_ID", 
      "YOUR_SUPERVISOR_SPREADSHEET_ID", 
  );

  Logger.log(responses)
}

function test_github(){
  Logger.log("logged")
}
