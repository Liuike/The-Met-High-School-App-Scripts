/**
 * Get list of students from roster sheet
 * Expects: Row 1 = Headers (FirstName, Email)
 *          Row 2+ = Student data
 */
function getStudentList(rosterSheet) {
  var data = rosterSheet.getDataRange().getValues();
  var students = [];
  
  // Verify we have data
  if (data.length < 2) {
    throw new Error('Roster has no data under headers');
  }
  
  // Get headers
  var headers = data[0];
  var firstNameHeader = headers[CONFIG.firstNameColumn - 1];
  var emailHeader = headers[CONFIG.emailColumn - 1];
  Logger.log('Roster columns: "' + firstNameHeader + '", "' + emailHeader + '"');
  
  // Start from row 2 (after header row)
  for (var i = CONFIG.rosterHeaderRow; i < data.length; i++) {
    var firstName = data[i][CONFIG.firstNameColumn - 1];
    var email = data[i][CONFIG.emailColumn - 1];
    
    // Skip empty rows
    if (firstName && firstName.toString().trim() !== '') {
      students.push({
        name: firstName.toString().trim(),
        email: email ? email.toString().trim() : ''
      });
    }
  }
  
  return students;
}
