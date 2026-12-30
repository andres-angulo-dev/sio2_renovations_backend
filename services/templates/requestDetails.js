// What a request says about the project, with the same words for the visitor and for the
// company. A detail the visitor left empty is not listed.

const PROJECT_LABELS = {
  requestType: 'Votre demande concerne',
  typeWork: 'Nature du projet',
  startDate: 'Date envisagée',
  address: 'Localisation du projet',
};

/**
 * @param {object} data - form fields
 * @param {object} [labels] - wording that replaces the default one, per field
 * @returns {[string, string][]} label and value of each detail filled in
 */
function projectDetails(data, labels = {}) {
  // The site joins the chosen types of work with bare commas: add the missing space
  const values = { ...data, typeWork: data.typeWork?.replace(/,(?=\S)/g, ', ') };
  return Object.entries({ ...PROJECT_LABELS, ...labels })
    .filter(([field]) => values[field])
    .map(([field, label]) => [label, values[field]]);
}

module.exports = { projectDetails };
