/**
 * Show dialog to delete rows by date
 */
function showDeleteRowsDialog() {
  const ui = SpreadsheetApp.getUi();
  
  // Get the active sheet name
  const activeSheet = SpreadsheetApp.getActiveSheet();
  const sheetName = activeSheet.getName();
  
  // Ask for the date to delete
  const response = ui.prompt(
    'Delete Rows by Date',
    `Enter the date to delete from sheet "${sheetName}" (e.g., 01/2025 or 1/15/2025):`,
    ui.ButtonSet.OK_CANCEL
  );
  
  if (response.getSelectedButton() === ui.Button.OK) {
    const dateInput = response.getResponseText().trim();
    
    if (!dateInput) {
      ui.alert('No date entered. Operation cancelled.');
      return;
    }
    
    // Confirm deletion
    const confirmResponse = ui.alert(
      'Confirm Deletion',
      `Are you sure you want to delete all rows with date "${dateInput}" from sheet "${sheetName}"?`,
      ui.ButtonSet.YES_NO
    );
    
    if (confirmResponse === ui.Button.YES) {
      deleteRowsByDate(activeSheet, dateInput);
    } else {
      ui.alert('Operation cancelled.');
    }
  }
}

/**
 * Delete all rows with a specific date from a sheet
 */
function deleteRowsByDate(sheet, targetDate) {
  const ui = SpreadsheetApp.getUi();
  const data = sheet.getDataRange().getValues();
  
  if (data.length <= 5) {
    ui.alert('No data rows found in this sheet.');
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
    ui.alert('Error: No date column found in this sheet.');
    return;
  }
  
  // Get all data rows (starting from row 6, index 5)
  const dataRows = data.slice(5);
  
  // Find rows to delete (work backwards to avoid index shifting issues)
  const rowsToDelete = [];
  
  // Normalize the target date for comparison
  const normalizedTarget = targetDate.toString().trim().toLowerCase();
  
  for (let i = dataRows.length - 1; i >= 0; i--) {
    const cellDate = dataRows[i][dateColIndex];
    
    if (!cellDate) continue; // Skip empty cells
    
    // Compare dates (handle both Date objects and strings)
    let dateMatch = false;
    
    if (cellDate instanceof Date) {
      // Try multiple date formats
      const formats = [
        Utilities.formatDate(cellDate, Session.getScriptTimeZone(), 'MM/yyyy'),
        Utilities.formatDate(cellDate, Session.getScriptTimeZone(), 'M/yyyy'),
        Utilities.formatDate(cellDate, Session.getScriptTimeZone(), 'MM/dd/yyyy'),
        Utilities.formatDate(cellDate, Session.getScriptTimeZone(), 'M/d/yyyy'),
        cellDate.toString()
      ];
      
      for (let format of formats) {
        if (format.toLowerCase().includes(normalizedTarget) || normalizedTarget.includes(format.toLowerCase())) {
          dateMatch = true;
          break;
        }
      }
    } else {
      // String comparison - normalize both
      const cellDateStr = cellDate.toString().trim().toLowerCase();
      dateMatch = cellDateStr.includes(normalizedTarget) || normalizedTarget.includes(cellDateStr) || cellDateStr === normalizedTarget;
    }
    
    if (dateMatch) {
      // Store actual row number (add 6 because: 5 header rows + 1 for 1-based indexing)
      rowsToDelete.push(i + 6);
      Logger.log(`Found matching row ${i + 6} with date: ${cellDate}`);
    }
  }
  
  if (rowsToDelete.length === 0) {
    ui.alert(`No rows found with date "${targetDate}".`);
    return;
  }
  
  // Delete rows (already in reverse order)
  for (let i = 0; i < rowsToDelete.length; i++) {
    sheet.deleteRow(rowsToDelete[i]);
  }
  
  ui.alert(`Successfully deleted ${rowsToDelete.length} row(s) with date "${targetDate}".`);
  Logger.log(`Deleted ${rowsToDelete.length} rows from sheet "${sheet.getName()}" with date "${targetDate}"`);
}