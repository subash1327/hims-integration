const PATIENT_FIELDS = [
  "hospCode",
  "hosName",
  "patName",
  "fatherName",
  "motherName",
  "spouseName",
  "patGender",
  "patAge",
  "address",
  "stateCode",
  "districtCode",
  "patMobileNo",
  "email",
  "maritalStatus",
];

const REQUIRED_FIELDS = [
  "hospCode",
  "hosName",
  "patName",
  "patGender",
  "patAge",
  "address",
  "stateCode",
  "districtCode",
  "patMobileNo",
];

function firstValue(source, keys) {
  for (const key of keys) {
    const value = source[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return String(value).trim();
    }
  }
  return "";
}

function normalizePatient(input = {}) {
  return {
    hospCode: firstValue(input, ["hospCode", "hospitalCode"]),
    hosName: firstValue(input, ["hosName", "hospitalName"]),
    patName: firstValue(input, ["patName", "patientName", "name"]),
    fatherName: firstValue(input, ["fatherName"]),
    motherName: firstValue(input, ["motherName"]),
    spouseName: firstValue(input, ["spouseName"]),
    patGender: firstValue(input, ["patGender", "gender"]),
    patAge: firstValue(input, ["patAge", "age"]),
    address: firstValue(input, ["address"]),
    stateCode: firstValue(input, ["stateCode"]),
    districtCode: firstValue(input, ["districtCode"]),
    patMobileNo: firstValue(input, ["patMobileNo", "mobile", "mobileNo"]),
    email: firstValue(input, ["email"]),
    maritalStatus: firstValue(input, ["maritalStatus"]),
  };
}

function validatePatient(patient) {
  const missing = REQUIRED_FIELDS.filter((field) => !patient[field]);
  return missing;
}

module.exports = {
  PATIENT_FIELDS,
  REQUIRED_FIELDS,
  normalizePatient,
  validatePatient,
};
