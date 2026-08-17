/**
 * Read date/name data from a separate spreadsheet
 * @param {string} spreadsheetId - The ID of the spreadsheet containing dates
 * @param {string} sheetName - Optional sheet name (defaults to first sheet)
 * @returns {Object} Map of full names to dates
 */
function getDatesByName(spreadsheetId, sheetName) {
  try {
    const ss = SpreadsheetApp.openById(spreadsheetId);
    const sheet = sheetName ? ss.getSheetByName(sheetName) : ss.getSheets()[0];
    
    if (!sheet) {
      throw new Error('Sheet not found in date spreadsheet');
    }
    
    const data = sheet.getDataRange().getValues();
    
    if (data.length < 2) {
      Logger.log("No data found in date spreadsheet");
      return {};
    }
    
    // Create a map of names to dates (skip header row)
    const nameToDate = {};
    for (let i = 1; i < data.length; i++) {
      const date = data[i][0]; // Column A
      const name = data[i][1]; // Column B
      
      if (name) {
        // Normalize the name (trim whitespace, convert to lowercase for matching)
        const normalizedName = name.toString().trim().toLowerCase();
        nameToDate[normalizedName] = date;
      }
    }
    
    return nameToDate;
    
  } catch (error) {
    Logger.log("Error reading date spreadsheet: " + error.message);
    throw error;
  }
}

/**
 * Parse supervisor text to extract AM and PM supervisors
 * @param {string} supervisorText - Text like "AM: Shannon & Sky\nPM: Boulay & Caitlin"
 * @returns {Object} Object with am and pm arrays of supervisor names
 */
function parseSupervisors(supervisorText) {
  const result = { am: [], pm: [] };
  
  if (!supervisorText) return result;
  
  const text = supervisorText.toString();
  const lines = text.split('\n');
  
  lines.forEach(line => {
    const trimmedLine = line.trim();
    
    if (trimmedLine.toLowerCase().startsWith('am:')) {
      const supervisors = trimmedLine.substring(3).trim();
      result.am = supervisors.split('&').map(s => s.trim()).filter(s => s);
    } else if (trimmedLine.toLowerCase().startsWith('pm:')) {
      const supervisors = trimmedLine.substring(3).trim();
      result.pm = supervisors.split('&').map(s => s.trim()).filter(s => s);
    }
  });
  
  return result;
}

/**
 * Read supervisor data from the Pathway Supervision sheet
 * @param {string} spreadsheetId - The ID of the spreadsheet containing supervisor data
 * @returns {Object} Map of date strings to supervisor objects {am: [], pm: []}
 */
function getSupervisorsByDate(spreadsheetId) {
  try {
    const ss = SpreadsheetApp.openById(spreadsheetId);
    const sheet = ss.getSheetByName("Pathway Supervision");
    
    if (!sheet) {
      throw new Error('Sheet "Pathway Supervision" not found');
    }
    
    const data = sheet.getDataRange().getValues();
    
    if (data.length < 2) {
      Logger.log("No data found in Pathway Supervision sheet");
      return {};
    }
    
    // Get headers
    const headers = data[0];
    const dateColIndex = headers.findIndex(h => h.toString().toLowerCase().includes('date'));
    const supervisorColIndex = headers.findIndex(h => h.toString().toLowerCase().includes('supervising pathway'));
    
    if (dateColIndex === -1 || supervisorColIndex === -1) {
      throw new Error("Could not find date or supervising pathway columns");
    }
    
    // Create a map of dates to supervisors
    const dateToSupervisors = {};
    for (let i = 1; i < data.length; i++) {
      const date = data[i][dateColIndex];
      const supervisorText = data[i][supervisorColIndex];
      
      if (date) {
        // Create a normalized date key
        let dateKey;
        if (date instanceof Date) {
          dateKey = Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM-dd');
        } else {
          dateKey = date.toString();
        }
        
        dateToSupervisors[dateKey] = parseSupervisors(supervisorText);
      }
    }
    
    return dateToSupervisors;
    
  } catch (error) {
    Logger.log("Error reading supervisor spreadsheet: " + error.message);
    throw error;
  }
}

/**
 * Get supervisors based on date and time
 * @param {Date} datetime - The date/time object
 * @param {Object} dateToSupervisors - Map of dates to supervisor objects
 * @returns {Array} Array of supervisor names for that time period
 */
function getSupervisorsForDateTime(datetime, dateToSupervisors) {
  if (!datetime || !(datetime instanceof Date)) {
    return [];
  }
  
  const dateKey = Utilities.formatDate(datetime, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const supervisors = dateToSupervisors[dateKey];
  
  if (!supervisors) {
    return [];
  }
  
  // Check if time is before or after 12 PM
  const hour = datetime.getHours();
  
  if (hour < 12) {
    return supervisors.am || [];
  } else {
    return supervisors.pm || [];
  }
}

/**
 * Main function to read form responses and return structured data with dates and supervisors
 * @param {string} formSpreadsheetId - The ID of the form responses spreadsheet
 * @param {string} dateSpreadsheetId - The ID of the spreadsheet with dates
 * @param {string} supervisorSpreadsheetId - The ID of the spreadsheet with supervisor data
 * @param {string} dateSheetName - Optional sheet name for date spreadsheet
 * @returns {Array} Array of objects with structured response data including dates and supervisors
 */
function getFormResponsesComplete(formSpreadsheetId, dateSpreadsheetId, supervisorSpreadsheetId, dateSheetName) {
  try {
    // Get form responses
    const responses = getFormResponses(formSpreadsheetId);
    
    // Get date mappings
    const nameToDate = getDatesByName(dateSpreadsheetId, dateSheetName);
    
    // Get supervisor mappings
    const dateToSupervisors = getSupervisorsByDate(supervisorSpreadsheetId);
    
    // Add dates and supervisors to each response
    responses.forEach(response => {
      const fullName = (response.firstName + " " + response.lastName).trim().toLowerCase();
      response.date = nameToDate[fullName] || null;
      
      // Get supervisors based on date and time
      if (response.date) {
        response.supervisors = mapSupervisor(getSupervisorsForDateTime(response.date, dateToSupervisors));
      } else {
        response.supervisors = [];
      }
    });
    
    return responses;
    
  } catch (error) {
    Logger.log("Error: " + error.message);
    throw error;
  }
}

/**
 * Main function to read form responses and return structured data with dates
 * @param {string} formSpreadsheetId - The ID of the form responses spreadsheet
 * @param {string} dateSpreadsheetId - The ID of the spreadsheet with dates
 * @param {string} dateSheetName - Optional sheet name for date spreadsheet
 * @returns {Array} Array of objects with structured response data including dates
 */
function getFormResponsesWithDates(formSpreadsheetId, dateSpreadsheetId, dateSheetName) {
  try {
    // Get form responses
    const responses = getFormResponses(formSpreadsheetId);
    
    // Get date mappings
    const nameToDate = getDatesByName(dateSpreadsheetId, dateSheetName);
    
    // Add dates to each response
    responses.forEach(response => {
      const fullName = (response.firstName + " " + response.lastName).trim().toLowerCase();
      response.date = nameToDate[fullName] || null;
    });
    
    return responses;
    
  } catch (error) {
    Logger.log("Error: " + error.message);
    throw error;
  }
}

/**
 * Original function to read form responses without dates
 * @param {string} spreadsheetId - The ID of the spreadsheet to read from
 * @returns {Array} Array of objects with structured response data
 */
function getFormResponses(spreadsheetId) {
  try {
    // Open the spreadsheet by ID
    const ss = SpreadsheetApp.openById(spreadsheetId);
    
    // Get the "Form Responses 1" sheet
    const sheet = ss.getSheetByName("Form Responses 1");
    
    if (!sheet) {
      throw new Error('Sheet "Form Responses 1" not found');
    }
    
    // Get all data from the sheet
    const data = sheet.getDataRange().getValues();
    
    if (data.length < 2) {
      Logger.log("No responses found in the sheet");
      return [];
    }
    
    // Get headers from first row
    const headers = data[0];
    
    // Find column indices
    const firstNameCol = headers.indexOf("First Name");
    const lastNameCol = headers.indexOf("Last Name");
    const emailCol = headers.indexOf("Email Address");
    const jobCol = headers.indexOf("Primary Job title/field, ie. what kind of work do you do? Please keep answer to 1-2 words");
    const employerCol = headers.indexOf("Where do you work or who do you work for? Please keep answer under 100 characters");
    
    // Validate that all required columns exist
    if (firstNameCol === -1 || lastNameCol === -1 || emailCol === -1 || jobCol === -1 || employerCol === -1) {
      throw new Error("One or more required columns not found. Please check column names.");
    }
    
    // Process each row (skip header row)
    const responses = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      
      responses.push({
        firstName: row[firstNameCol] || "",
        lastName: row[lastNameCol] || "",
        email: row[emailCol] || "",
        job: row[jobCol] || "",
        employer: row[employerCol] || ""
      });
    }
    
    return responses;
    
  } catch (error) {
    Logger.log("Error: " + error.message);
    throw error;
  }
}

/**
 * Example usage function - demonstrates complete functionality with supervisors
 */
function exampleUsage() {
  // Replace with your actual spreadsheet IDs
  const formSpreadsheetId = "YOUR_FORM_SPREADSHEET_ID";
  const dateSpreadsheetId = "YOUR_DATE_SPREADSHEET_ID";
  const supervisorSpreadsheetId = "YOUR_SUPERVISOR_SPREADSHEET_ID";
  
  // Optional: specify sheet name for date spreadsheet (leave null to use first sheet)
  const dateSheetName = null; // or "Sheet1", "Dates", etc.
  
  const responses = getFormResponsesComplete(formSpreadsheetId, dateSpreadsheetId, supervisorSpreadsheetId, dateSheetName);
  
  // Log the results
  Logger.log("Total responses: " + responses.length);
  
  // Log each response
  responses.forEach((response, index) => {
    Logger.log("\n--- Response " + (index + 1) + " ---");
    Logger.log("First Name: " + response.firstName);
    Logger.log("Last Name: " + response.lastName);
    Logger.log("Email: " + response.email);
    Logger.log("Job: " + response.job);
    Logger.log("Employer: " + response.employer);
    Logger.log("Date: " + response.date);
    Logger.log("Supervisors: " + (response.supervisors.length > 0 ? response.supervisors.join(', ') : 'None'));
  });
  
  return responses;
}
