/** Copy to mapSupervisor.js and add only local supervisor mappings. */
function mapSupervisor(supervisors) {
  const nameToEmail = {
    'Example Supervisor': 'supervisor@example.org'
  };
  return supervisors.map(supervisor => nameToEmail[supervisor]);
}
