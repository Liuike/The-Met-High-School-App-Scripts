/**
 * Trigger Management for Internship Status Tracker
 * 
 * Sets up and manages the monthly trigger to run on the 1st of each month
 * Triggers only run from October 1st through May 1st (school year)
 * After May 1st, the trigger is automatically deleted
 */

/**
 * Wrapper function called by the trigger
 * Only runs between October 1st and May 1st
 * Before October 1st: skips execution but keeps trigger
 * After May 1st: deletes the trigger and exits
 */
function triggerProcessInternshipStatus() {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-indexed (0 = January, 9 = October)
  
  // Determine the school year boundaries
  // School year runs from October 1st to May 1st
  // If we're in Jan-May, we're in the second half of the school year (started previous October)
  // If we're in Oct-Dec, we're in the first half of the school year (ends next May)
  
  let startYear, endYear;
  
  if (currentMonth >= 9) { // October or later (Oct-Dec)
    startYear = currentYear;
    endYear = currentYear + 1;
  } else { // Jan-Sept
    startYear = currentYear - 1;
    endYear = currentYear;
  }
  
  const startDate = new Date(startYear, 9, 1, 0, 0, 0); // October 1st
  const endDate = new Date(endYear, 4, 1, 23, 59, 59);   // May 1st
  
  // Before October 1st - skip but keep trigger
  if (now < startDate) {
    Logger.log('Before start date (October 1st). Skipping execution.');
    return;
  }
  
  // After May 1st - delete trigger and exit
  if (now > endDate) {
    Logger.log('Past end date (May 1st). Deleting trigger and skipping execution.');
    deleteExistingTriggers();
    return;
  }
  
  // Within school year (Oct 1 - May 1) - run the actual process
  processInternshipStatus(false);
}

/**
 * Creates a monthly trigger to run on the 1st of each month
 * Only executes between October 1st and May 1st
 * Run this function once to set up the trigger
 */
function createMonthlyTrigger() {
  // Delete any existing triggers for this function first
  deleteExistingTriggers();
  
  // Create new trigger for the 1st of each month
  // The trigger calls triggerProcessInternshipStatus which checks the date range
  ScriptApp.newTrigger('triggerProcessInternshipStatus')
    .timeBased()
    .onMonthDay(1)
    .atHour(8) // Run at 8 AM
    .create();
  
  Logger.log('Monthly trigger created successfully - will run on the 1st of each month at 8 AM until May 1st');
}

/**
 * Deletes all existing triggers for the internship status functions
 */
function deleteExistingTriggers() {
  const triggers = ScriptApp.getProjectTriggers();
  let deletedCount = 0;
  
  triggers.forEach(trigger => {
    const handlerFunction = trigger.getHandlerFunction();
    if (handlerFunction === 'processInternshipStatus' || handlerFunction === 'triggerProcessInternshipStatus') {
      ScriptApp.deleteTrigger(trigger);
      deletedCount++;
    }
  });
  
  if (deletedCount > 0) {
    Logger.log('Deleted ' + deletedCount + ' existing trigger(s)');
  }
}

/**
 * Lists all triggers in the project
 * Useful for debugging and verification
 */
function listAllTriggers() {
  const triggers = ScriptApp.getProjectTriggers();
  
  if (triggers.length === 0) {
    Logger.log('No triggers found');
    return;
  }
  
  Logger.log('Found ' + triggers.length + ' trigger(s):');
  triggers.forEach((trigger, index) => {
    Logger.log((index + 1) + '. Function: ' + trigger.getHandlerFunction() + 
               ', Type: ' + trigger.getEventType() +
               ', ID: ' + trigger.getUniqueId());
  });
}

/**
 * Manual trigger to run the process immediately
 * Useful for testing or running outside the scheduled time
 */
function runNow() {
  Logger.log('Running internship status process manually...');
  processInternshipStatus();
  Logger.log('Manual run completed');
}
