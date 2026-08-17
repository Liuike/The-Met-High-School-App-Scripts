/**
 * Main function to copy rows and update dates based on Program sheet
 */
function copyRowsWithNewDates() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const programSheet = ss.getSheetByName('Program');
  
  if (!programSheet) {
    SpreadsheetApp.getUi().alert('Error: "Program" sheet not found!');
    return;
  }
  
  // Get the Program sheet data
  const programData = programSheet.getDataRange().getValues();
  const headers = programData[0]; // First row contains sheet names
  
  // Process each column in the Program sheet (each represents a different page)
  for (let col = 0; col < headers.length; col++) {
    const sheetName = headers[col];
    
    if (!sheetName) continue; // Skip empty columns
    
    const targetSheet = ss.getSheetByName(sheetName);
    
    if (!targetSheet) {
      Logger.log(`Warning: Sheet "${sheetName}" not found, skipping...`);
      continue;
    }
    
    // Get the new dates for this sheet (skip header row)
    const newDates = [];
    for (let row = 1; row < programData.length; row++) {
      const dateValue = programData[row][col];
      if (dateValue) {
        newDates.push(new Date(dateValue));
      }
    }
    
    if (newDates.length === 0) {
      Logger.log(`No dates found for sheet "${sheetName}", skipping...`);
      continue;
    }
    
    // Process this sheet
    processSheet(targetSheet, newDates);
  }
  
  SpreadsheetApp.getUi().alert('Date copying completed!');
}

/**
 * Process a single sheet: copy existing rows and update dates
 */
function processSheet(sheet, newDates) {
  const data = sheet.getDataRange().getValues();
  
  if (data.length <= 5) {
    Logger.log(`Sheet "${sheet.getName()}" has no data rows, skipping...`);
    return;
  }
  
  // Headers are in row 5 (index 4)
  const headers = data[4];
  
  // Find the date column (looks for "Month/Year (XX/XXXX)")
  let dateColIndex = -1;
  for (let i = 0; i < headers.length; i++) {
    if (headers[i].toString().includes('Month/Year')) {
      dateColIndex = i;
      break;
    }
  }
  
  if (dateColIndex === -1) {
    Logger.log(`Warning: No date column found in sheet "${sheet.getName()}", skipping...`);
    return;
  }
  
  // Get all data rows (starting from row 6, index 5)
  const dataRows = data.slice(5);
  
  // Find the most recent batch of rows with the same date
  if (dataRows.length === 0) {
    Logger.log(`Sheet "${sheet.getName()}" has no data rows, skipping...`);
    return;
  }
  
  // Start from the last row and work backwards to find the most recent batch
  const lastDate = dataRows[dataRows.length - 1][dateColIndex];
  const rowBatch = [];
  
  // Collect all consecutive rows from the end with the same date as the last row
  for (let j = dataRows.length - 1; j >= 0; j--) {
    const currentDate = dataRows[j][dateColIndex];
    
    // Check if dates match (comparing as strings to handle different date formats)
    if (currentDate && lastDate && currentDate.toString() === lastDate.toString()) {
      rowBatch.unshift(dataRows[j]); // Add to beginning to maintain order
    } else if (rowBatch.length > 0) {
      // Stop when we hit a different date
      break;
    }
  }
  
  if (rowBatch.length === 0) {
    Logger.log(`No rows with matching dates found in sheet "${sheet.getName()}", skipping...`);
    return;
  }
  
  // Prepare new rows with updated dates
  const newRows = [];
  
  for (let i = 0; i < newDates.length; i++) {
    const newDate = newDates[i];
    
    // Copy only the first batch of rows with the same date
    for (let j = 0; j < rowBatch.length; j++) {
      const newRow = [...rowBatch[j]]; // Create a copy of the row
      newRow[dateColIndex] = newDate; // Update the date
      newRows.push(newRow);
    }
  }
  
  // Append the new rows to the sheet
  if (newRows.length > 0) {
    const lastRow = sheet.getLastRow();
    const numCols = sheet.getLastColumn(); // Use the sheet's column count
    
    // Ensure each row has the correct number of columns
    const paddedRows = newRows.map(row => {
      const paddedRow = [...row];
      while (paddedRow.length < numCols) {
        paddedRow.push(''); // Pad with empty strings if needed
      }
      return paddedRow.slice(0, numCols); // Trim if too long
    });
    
    // Set the values
    const newRange = sheet.getRange(lastRow + 1, 1, paddedRows.length, numCols);
    newRange.setValues(paddedRows);
    
    // Copy formatting from the source batch
    // Calculate the starting row of the source batch in the sheet (add 5 for rows 1-5, add 1 for 1-based indexing)
    const sourceStartRow = dataRows.length - rowBatch.length + 6;
    const sourceRange = sheet.getRange(sourceStartRow, 1, rowBatch.length, numCols);
    
    // Copy formatting multiple times for each new date
    for (let i = 0; i < newDates.length; i++) {
      const targetStartRow = lastRow + 1 + (i * rowBatch.length);
      const targetRange = sheet.getRange(targetStartRow, 1, rowBatch.length, numCols);
      sourceRange.copyFormatToRange(sheet, 1, numCols, targetStartRow, targetStartRow + rowBatch.length - 1);
    }
    
    Logger.log(`Added ${paddedRows.length} rows to sheet "${sheet.getName()}" with formatting`);
  }
}

/**
 * Copy rows for a single sheet with a single new date
 * Used by scheduled triggers
 */
function copySingleSheetDate(sheetName, newDate) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const targetSheet = ss.getSheetByName(sheetName);
  
  if (!targetSheet) {
    Logger.log(`Error: Sheet "${sheetName}" not found!`);
    return;
  }
  
  Logger.log(`Processing sheet "${sheetName}" with date ${newDate}`);
  
  // Process this sheet with only the single date
  processSheet(targetSheet, [newDate]);
  
  Logger.log(`Completed processing sheet "${sheetName}"`);
}

/**
 * Show dialog to manually copy rows for a single sheet and date
 */
function showCopySingleSheetDateDialog() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // Get the current active sheet
  const activeSheet = ss.getActiveSheet();
  const sheetName = activeSheet.getName();
  
  // Get the Program sheet to find dates
  const programSheet = ss.getSheetByName('Program');
  
  if (!programSheet) {
    ui.alert('Error: "Program" sheet not found!');
    return;
  }
  
  // Find the column for this sheet in the Program sheet
  const programData = programSheet.getDataRange().getValues();
  const headers = programData[0];
  
  let sheetColIndex = -1;
  for (let i = 0; i < headers.length; i++) {
    if (headers[i] === sheetName) {
      sheetColIndex = i;
      break;
    }
  }
  
  if (sheetColIndex === -1) {
    ui.alert(`Error: Sheet "${sheetName}" not found in Program sheet.`);
    return;
  }
  
  // Get all dates for this sheet from the Program sheet
  const programDates = [];
  for (let row = 1; row < programData.length; row++) {
    const dateValue = programData[row][sheetColIndex];
    if (dateValue && dateValue instanceof Date) {
      programDates.push(new Date(dateValue));
    }
  }
  
  if (programDates.length === 0) {
    ui.alert(`Error: No dates found for sheet "${sheetName}" in Program sheet.`);
    return;
  }
  
  // Sort dates
  programDates.sort((a, b) => a.getTime() - b.getTime());
  
  // Get existing dates from the current sheet
  const sheetData = activeSheet.getDataRange().getValues();
  
  if (sheetData.length <= 5) {
    // No data rows, use the first date
    const nextDate = programDates[0];
    confirmAndCopy(ui, sheetName, nextDate);
    return;
  }
  
  // Find the date column
  const sheetHeaders = sheetData[4];
  let dateColIndex = -1;
  for (let i = 0; i < sheetHeaders.length; i++) {
    if (sheetHeaders[i].toString().includes('Month/Year')) {
      dateColIndex = i;
      break;
    }
  }
  
  if (dateColIndex === -1) {
    ui.alert(`Error: No date column found in sheet "${sheetName}".`);
    return;
  }
  
  // Get all existing dates in the sheet (starting from row 6)
  const existingDates = new Set();
  for (let row = 5; row < sheetData.length; row++) {
    const dateValue = sheetData[row][dateColIndex];
    if (dateValue && dateValue instanceof Date) {
      existingDates.add(dateValue.getTime());
    }
  }
  
  // Find the earliest date from Program sheet that's not already in the current sheet
  let nextDate = null;
  for (let i = 0; i < programDates.length; i++) {
    if (!existingDates.has(programDates[i].getTime())) {
      nextDate = programDates[i];
      break;
    }
  }
  
  if (!nextDate) {
    ui.alert(`All dates from the Program sheet have already been added to "${sheetName}".`);
    return;
  }
  
  confirmAndCopy(ui, sheetName, nextDate);
}

/**
 * Helper function to confirm and execute the copy operation
 */
function confirmAndCopy(ui, sheetName, newDate) {
  const dateStr = Utilities.formatDate(newDate, Session.getScriptTimeZone(), 'MM/dd/yyyy');
  
  const confirmResponse = ui.alert(
    'Confirm Copy',
    `Copy rows to sheet "${sheetName}" with date "${dateStr}"?`,
    ui.ButtonSet.YES_NO
  );
  
  if (confirmResponse === ui.Button.YES) {
    try {
      copySingleSheetDate(sheetName, newDate);
      ui.alert('Copy completed successfully!');
    } catch (error) {
      ui.alert('Error: ' + error.toString());
    }
  }
}

/**
 * Create a custom menu when the spreadsheet opens
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('Tools')
      .addItem('Copy Rows with New Dates', 'copyRowsWithNewDates')
      .addItem('Copy Single Sheet Date', 'showCopySingleSheetDateDialog')
      .addItem('Delete Rows by Date', 'showDeleteRowsDialog')
      .addSeparator()
      .addItem('Create Triggers from Program Sheet', 'createTriggersFromProgramSheet')
      .addItem('View Active Triggers', 'viewActiveTriggers')
      .addItem('Delete All Triggers', 'deleteAllTriggersWithConfirmation')
      .addToUi();
}