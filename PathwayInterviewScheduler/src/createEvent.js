function createEvents(responses, calId) {
  const results = {
    successCount: 0,
    errorCount: 0,
    errors: [],
    createdEvents: []
  };

  responses.forEach((response, index) => {
    try{
      const fullName = `${response.firstName} ${response.lastName}`.trim();
      const title = `Pathway Interview with ${fullName} (${response.job}, ${response.employer})`;
      
      // Set up event time (1 hour duration)
      const startTime = new Date(response.date);
      const endTime = new Date(startTime.getTime() + (60 * 60 * 1000)); // Add 1 hour
      
      // Create event description with supervisor info
      let description = `Interview with ${fullName}\n\n`;

      const attendees = [{ email: response.email}]
      
      response.supervisors.forEach((supervisor, index) => {
        attendees.push({email: supervisor})
      })

      const event = {
        summary: title,
        description: description,
        start: { dateTime: startTime.toISOString(), timeZone: Session.getScriptTimeZone() },
        end:   { dateTime: endTime.toISOString(),   timeZone: Session.getScriptTimeZone() },
        attendees: attendees
      };

      const created = Calendar.Events.insert(event, calId, { sendUpdates: 'all' });
      Logger.log('After insert: id=' + created.id + ' organizer=' + (created.organizer && created.organizer.email));
      // try an explicit update/patch to force notification
      try {
        Calendar.Events.patch({ attendees: event.attendees }, calId, created.id, { sendUpdates: 'all' });
        Logger.log('Patch called with sendUpdates=all');
      } catch (e) {
        Logger.log('Patch failed: ' + e.message);
      }
      results.successCount++;
      results.createdEvents.push({
        name: fullName,
        email: response.email,  
        date: startTime,
        eventId: created.id
      })
    }catch (error) {
      results.errorCount++;
      results.errors.push({
        name: `${response.firstName} ${response.lastName}`,
        error: error.message
      });
      Logger.log(`✗ Error creating event for ${response.firstName} ${response.lastName}: ${error.message}`);
    }
  })
  return results
}