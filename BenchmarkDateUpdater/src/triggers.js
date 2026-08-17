/**
 * Create time-based triggers for upcoming dates in the Program sheet
 * Google Apps Script limit: 20 triggers per script
 */
function createTriggersFromProgramSheet() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const programSheet = ss.getSheetByName('Program');
  
  if (!programSheet) {
    ui.alert('Error: "Program" sheet not found!');
    return;
  }
  
  // First, delete all existing triggers for this script
  deleteAllTriggers();
  
  // Get the Program sheet data
  const programData = programSheet.getDataRange().getValues();
  const headers = programData[0]; // First row contains sheet names
  
  // Collect all dates with their sheet names
  const allDates = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Process each column in the Program sheet
  for (let col = 0; col < headers.length; col++) {
    const sheetName = headers[col];
    
    if (!sheetName) continue; // Skip empty columns
    
    // Get the dates for this sheet (skip header row)
    for (let row = 1; row < programData.length; row++) {
      const dateValue = programData[row][col];
      
      if (dateValue && dateValue instanceof Date) {
        const dateOnly = new Date(dateValue);
        dateOnly.setHours(0, 0, 0, 0);
        
        // Only include future dates
        if (dateOnly >= today) {
          allDates.push({
            date: dateValue,
            sheetName: sheetName,
            sortKey: dateValue.getTime()
          });
        }
      }
    }
  }
  
  // Sort by date (earliest first)
  allDates.sort((a, b) => a.sortKey - b.sortKey);
  
  // Limit to 19 triggers (keep 1 slot for the daily check trigger)
  const MAX_TRIGGERS = 19;
  const datesToSchedule = allDates.slice(0, MAX_TRIGGERS);
  
  if (datesToSchedule.length === 0) {
    ui.alert('No future dates found in the Program sheet.');
    return;
  }
  
  // Create triggers for the upcoming dates
  let triggerCount = 0;
  for (let i = 0; i < datesToSchedule.length; i++) {
    createTriggerForDate(datesToSchedule[i].date, datesToSchedule[i].sheetName);
    triggerCount++;
  }
  
  // Create a daily trigger to automatically add more triggers as dates approach
  createDailyCheckTrigger();
  
  let message = `Created ${triggerCount} trigger(s) for upcoming dates.`;
  if (allDates.length > MAX_TRIGGERS) {
    message += `\n\nNote: ${allDates.length - MAX_TRIGGERS} date(s) were not scheduled due to the 20-trigger limit. They will be automatically added as earlier triggers complete.`;
  }
  
  ui.alert('Success!', message, ui.ButtonSet.OK);
  Logger.log(`Created ${triggerCount} triggers`);
}

/**
 * Create a time-based trigger for a specific date and sheet
 */
function createTriggerForDate(date, sheetName) {
  // Set trigger to run at 9:00 AM on the specified date
  const triggerDate = new Date(date);
  triggerDate.setHours(9, 0, 0, 0);
  
  // Create the trigger
  const trigger = ScriptApp.newTrigger('runScheduledCopy')
      .timeBased()
      .at(triggerDate)
      .create();
  
  // Store metadata about this trigger in script properties
  const props = PropertiesService.getScriptProperties();
  const triggerId = trigger.getUniqueId();
  props.setProperty(triggerId, JSON.stringify({
    date: triggerDate.toString(),
    sheetName: sheetName,
    created: new Date().toString()
  }));
  
  Logger.log(`Created trigger for ${sheetName} on ${triggerDate}`);
}

/**
 * Create a daily trigger that checks and adds new triggers as needed
 */
function createDailyCheckTrigger() {
  ScriptApp.newTrigger('dailyTriggerCheck')
      .timeBased()
      .everyDays(1)
      .atHour(0) // Run at midnight
      .create();
  
  Logger.log('Created daily check trigger');
}

/**
 * Daily check function that adds new triggers as slots become available
 * Also removes expired triggers automatically
 */
function dailyTriggerCheck() {
  Logger.log('Running daily trigger check...');
  
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const programSheet = ss.getSheetByName('Program');
  
  if (!programSheet) {
    Logger.log('Error: "Program" sheet not found!');
    return;
  }
  
  // First, delete expired triggers
  deleteExpiredTriggers();
  
  // Get current triggers
  const triggers = ScriptApp.getProjectTriggers();
  
  // Count how many date triggers we currently have (exclude the daily check trigger)
  let dateTriggersCount = 0;
  for (let i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'runScheduledCopy') {
      dateTriggersCount++;
    }
  }
  
  // Calculate how many slots are available (1 slot reserved for daily check)
  const MAX_DATE_TRIGGERS = 19;
  const availableSlots = MAX_DATE_TRIGGERS - dateTriggersCount;
  
  if (availableSlots <= 0) {
    Logger.log('No available trigger slots.');
    return;
  }
  
  // Get all future dates from Program sheet
  const programData = programSheet.getDataRange().getValues();
  const headers = programData[0];
  
  const allDates = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  for (let col = 0; col < headers.length; col++) {
    const sheetName = headers[col];
    if (!sheetName) continue;
    
    for (let row = 1; row < programData.length; row++) {
      const dateValue = programData[row][col];
      
      if (dateValue && dateValue instanceof Date) {
        const dateOnly = new Date(dateValue);
        dateOnly.setHours(0, 0, 0, 0);
        
        if (dateOnly >= today) {
          allDates.push({
            date: dateValue,
            sheetName: sheetName,
            sortKey: dateValue.getTime()
          });
        }
      }
    }
  }
  
  // Sort by date
  allDates.sort((a, b) => a.sortKey - b.sortKey);
  
  // Get existing trigger dates from script properties
  const props = PropertiesService.getScriptProperties();
  const allProps = props.getProperties();
  const existingDates = new Set();
  
  for (let triggerId in allProps) {
    try {
      const data = JSON.parse(allProps[triggerId]);
      existingDates.add(`${data.sheetName}|${new Date(data.date).getTime()}`);
    } catch (e) {
      // Ignore parse errors
    }
  }
  
  // Find new dates that don't have triggers yet
  const newDatesToSchedule = [];
  for (let i = 0; i < allDates.length && newDatesToSchedule.length < availableSlots; i++) {
    const dateKey = `${allDates[i].sheetName}|${allDates[i].sortKey}`;
    if (!existingDates.has(dateKey)) {
      newDatesToSchedule.push(allDates[i]);
    }
  }
  
  // Create new triggers
  for (let i = 0; i < newDatesToSchedule.length; i++) {
    createTriggerForDate(newDatesToSchedule[i].date, newDatesToSchedule[i].sheetName);
  }
  
  Logger.log(`Daily check: Added ${newDatesToSchedule.length} new trigger(s)`);
}

/**
 * This function runs when a trigger fires
 * It executes the copy function for the specific sheet and date
 * The trigger is automatically deleted after execution
 */
function runScheduledCopy(e) {
  Logger.log('Trigger fired! Running scheduled copy...');
  
  try {
    // Get the trigger ID to retrieve metadata
    const triggerUid = e.triggerUid;
    const props = PropertiesService.getScriptProperties();
    const metadata = props.getProperty(triggerUid);
    
    if (!metadata) {
      Logger.log('Error: Could not find trigger metadata');
      // Try to find and delete the trigger anyway
      deleteTriggerById(triggerUid);
      return;
    }
    
    const data = JSON.parse(metadata);
    const sheetName = data.sheetName;
    const date = new Date(data.date);
    
    Logger.log(`Processing sheet "${sheetName}" for date ${date}`);
    
    // Call the single sheet/date copy function
    copySingleSheetDate(sheetName, date);
    
    // Clean up the trigger metadata after successful execution
    props.deleteProperty(triggerUid);
    
    // Delete the trigger that just fired
    deleteTriggerById(triggerUid);
    
    Logger.log('Scheduled copy completed successfully and trigger deleted.');
  } catch (error) {
    Logger.log('Error during scheduled copy: ' + error.toString());
    
    // Clean up trigger even if there was an error
    const triggerUid = e.triggerUid;
    const props = PropertiesService.getScriptProperties();
    props.deleteProperty(triggerUid);
    deleteTriggerById(triggerUid);
    
    // Send email notification if there's an error
    const email = Session.getActiveUser().getEmail();
    if (email) {
      MailApp.sendEmail({
        to: email,
        subject: 'Error in Scheduled Spreadsheet Copy',
        body: 'An error occurred during the scheduled copy operation:\n\n' + error.toString()
      });
    }
  }
}

/**
 * Helper function to delete a trigger by its unique ID
 */
function deleteTriggerById(triggerUid) {
  const triggers = ScriptApp.getProjectTriggers();
  
  for (let i = 0; i < triggers.length; i++) {
    if (triggers[i].getUniqueId() === triggerUid) {
      ScriptApp.deleteTrigger(triggers[i]);
      Logger.log(`Deleted trigger: ${triggerUid}`);
      return true;
    }
  }
  
  Logger.log(`Trigger not found: ${triggerUid}`);
  return false;
}

/**
 * Delete all existing triggers for this project
 */
function deleteAllTriggers() {
  const triggers = ScriptApp.getProjectTriggers();
  
  for (let i = 0; i < triggers.length; i++) {
    ScriptApp.deleteTrigger(triggers[i]);
  }
  
  // Clear script properties
  PropertiesService.getScriptProperties().deleteAllProperties();
  
  Logger.log(`Deleted ${triggers.length} existing trigger(s)`);
}

/**
 * View all active triggers with details
 */
function viewActiveTriggers() {
  const ui = SpreadsheetApp.getUi();
  const triggers = ScriptApp.getProjectTriggers();
  
  if (triggers.length === 0) {
    ui.alert('No active triggers found.');
    return;
  }
  
  let message = `Active Triggers (${triggers.length}/20):\n\n`;
  
  const props = PropertiesService.getScriptProperties();
  const allProps = props.getProperties();
  
  for (let i = 0; i < triggers.length; i++) {
    const trigger = triggers[i];
    const handlerFunction = trigger.getHandlerFunction();
    const triggerId = trigger.getUniqueId();
    
    message += `${i + 1}. Function: ${handlerFunction}\n`;
    
    if (trigger.getEventType() === ScriptApp.EventType.CLOCK) {
      message += `   Type: Time-based\n`;
      
      // Try to get additional info from properties
      const metadata = allProps[triggerId];
      if (metadata) {
        try {
          const data = JSON.parse(metadata);
          message += `   Sheet: ${data.sheetName}\n`;
          message += `   Date: ${data.date}\n`;
        } catch (e) {
          // Ignore parse errors
        }
      }
    }
    
    message += '\n';
  }
  
  ui.alert('Active Triggers', message, ui.ButtonSet.OK);
}

/**
 * Delete all triggers (with confirmation)
 */
function deleteAllTriggersWithConfirmation() {
  const ui = SpreadsheetApp.getUi();
  
  const response = ui.alert(
    'Delete All Triggers',
    'Are you sure you want to delete all triggers? This cannot be undone.',
    ui.ButtonSet.YES_NO
  );
  
  if (response === ui.Button.YES) {
    deleteAllTriggers();
    ui.alert('All triggers have been deleted.');
  }
}

/**
 * Delete expired triggers (triggers that have already fired or are in the past)
 * This is called automatically by the daily check
 */
function deleteExpiredTriggers() {
  const triggers = ScriptApp.getProjectTriggers();
  const props = PropertiesService.getScriptProperties();
  const now = new Date();
  let expiredCount = 0;
  
  for (let i = 0; i < triggers.length; i++) {
    const trigger = triggers[i];
    
    // Only process scheduled copy triggers
    if (trigger.getHandlerFunction() !== 'runScheduledCopy') {
      continue;
    }
    
    const triggerId = trigger.getUniqueId();
    const metadata = props.getProperty(triggerId);
    
    if (!metadata) {
      // Orphaned trigger without metadata - delete it
      ScriptApp.deleteTrigger(trigger);
      expiredCount++;
      Logger.log(`Deleted orphaned trigger: ${triggerId}`);
      continue;
    }
    
    try {
      const data = JSON.parse(metadata);
      const triggerDate = new Date(data.date);
      
      // If the trigger date is in the past (with 1 day buffer), delete it
      const oneDayAgo = new Date(now.getTime() - (24 * 60 * 60 * 1000));
      
      if (triggerDate < oneDayAgo) {
        ScriptApp.deleteTrigger(trigger);
        props.deleteProperty(triggerId);
        expiredCount++;
        Logger.log(`Deleted expired trigger for ${data.sheetName} on ${data.date}`);
      }
    } catch (e) {
      // If we can't parse the metadata, delete the trigger
      ScriptApp.deleteTrigger(trigger);
      props.deleteProperty(triggerId);
      expiredCount++;
      Logger.log(`Deleted trigger with invalid metadata: ${triggerId}`);
    }
  }
  
  if (expiredCount > 0) {
    Logger.log(`Deleted ${expiredCount} expired trigger(s)`);
  }
  
  return expiredCount;
}

/**
 * Manual trigger deletion with UI feedback
 */
function deleteExpiredTriggersManual() {
  const ui = SpreadsheetApp.getUi();
  const count = deleteExpiredTriggers();
  
  if (count > 0) {
    ui.alert(`Deleted ${count} expired trigger(s).`);
  } else {
    ui.alert('No expired triggers found.');
  }
}