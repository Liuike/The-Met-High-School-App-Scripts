/**
 * Create a student sheet based on Example Student template
 */
function createStudentSheet(targetSpreadsheet, templateSheet, student, ownerEmails) {
  // Check if sheet already exists
  var existingSheet = targetSpreadsheet.getSheetByName(student.name);
  if (existingSheet) {
    Logger.log('  - Sheet already exists for: ' + student.name + ', skipping creation');
    return existingSheet;
  }
  
  // Copy the template sheet to target spreadsheet
  // This copies: data, formulas, formatting, conditional formatting, data validations,
  // column widths, row heights, frozen rows/columns, hidden rows/columns, charts, images
  var newSheet = templateSheet.copyTo(targetSpreadsheet);
  newSheet.setName(student.name);
  
  // Update chart titles to include student name
  updateChartTitles(newSheet, student.name);
  
  return newSheet;
}

/**
 * Update chart titles in a student sheet to include the student's name
 * Looks for charts with "[studentName] Combined Worktracker" pattern
 */
function updateChartTitles(sheet, studentName) {
  var charts = sheet.getCharts();
  
  if (charts.length === 0) {
    return; // No charts to update
  }
  
  charts.forEach(function(chart) {
    var chartBuilder = chart.modify();
    var options = chart.getOptions();
    var currentTitle = options.get('title');
    
    // Check if the title exists and contains "Combined Worktracker"
    if (currentTitle && currentTitle.toString().indexOf('Combined Worktracker') !== -1) {
      var newTitle = studentName + ' Combined Worktracker';
      chartBuilder.setOption('title', newTitle);
      
      // Update the chart in the sheet
      var updatedChart = chartBuilder.build();
      sheet.updateChart(updatedChart);
      
      Logger.log('    - Updated chart title to: "' + newTitle + '"');
    }
  });
}
