// The shape of the answer we ask the AI for. It was made from the Python models in
// approach-prototype/read_poster.py, so both readers ask for exactly the same thing.
// "visa_check" is only there to make the model look for proof. The function takes it out again.
export default {
  "$defs": {
    "Allowance": {
      "properties": {
        "food_allowance": {
          "title": "Food Allowance",
          "type": "string"
        },
        "accommodation_allowance": {
          "title": "Accommodation Allowance",
          "type": "string"
        },
        "trip_allowance": {
          "title": "Trip Allowance",
          "type": "string"
        },
        "trip_allowance_note": {
          "title": "Trip Allowance Note",
          "type": "string"
        }
      },
      "required": [
        "food_allowance",
        "accommodation_allowance",
        "trip_allowance",
        "trip_allowance_note"
      ],
      "title": "Allowance",
      "type": "object"
    },
    "Compensation": {
      "properties": {
        "salary": {
          "title": "Salary",
          "type": "string"
        },
        "is_overtime_provided": {
          "enum": [
            "Yes",
            "No"
          ],
          "title": "Is Overtime Provided",
          "type": "string"
        },
        "overtime_note": {
          "title": "Overtime Note",
          "type": "string"
        },
        "allowance": {
          "$ref": "#/$defs/Allowance"
        }
      },
      "required": [
        "salary",
        "is_overtime_provided",
        "overtime_note",
        "allowance"
      ],
      "title": "Compensation",
      "type": "object"
    },
    "Job": {
      "properties": {
        "job_title": {
          "title": "Job Title",
          "type": "string"
        },
        "company": {
          "title": "Company",
          "type": "string"
        },
        "country": {
          "title": "Country",
          "type": "string"
        },
        "city": {
          "title": "City",
          "type": "string"
        },
        "category": {
          "enum": [
            "white collar",
            "blue collar"
          ],
          "title": "Category",
          "type": "string"
        },
        "positions": {
          "title": "Positions",
          "type": "string"
        },
        "compensation": {
          "$ref": "#/$defs/Compensation"
        },
        "education": {
          "title": "Education",
          "type": "string"
        },
        "specialization": {
          "items": {
            "type": "string"
          },
          "title": "Specialization",
          "type": "array"
        },
        "certification": {
          "items": {
            "type": "string"
          },
          "title": "Certification",
          "type": "array"
        },
        "experience": {
          "const": "Yes",
          "title": "Experience",
          "type": "string"
        },
        "experience_years": {
          "title": "Experience Years",
          "type": "string"
        },
        "experience_note": {
          "title": "Experience Note",
          "type": "string"
        },
        "gulf_experience_required": {
          "enum": [
            "Yes",
            "No",
            "Preferred"
          ],
          "title": "Gulf Experience Required",
          "type": "string"
        },
        "gulf_experience_note": {
          "title": "Gulf Experience Note",
          "type": "string"
        },
        "job_description": {
          "items": {
            "type": "string"
          },
          "title": "Job Description",
          "type": "array"
        },
        "skills": {
          "items": {
            "type": "string"
          },
          "title": "Skills",
          "type": "array"
        },
        "visa_check": {
          "$ref": "#/$defs/VisaCheck"
        },
        "visa_type": {
          "title": "Visa Type",
          "type": "string"
        },
        "visa_type_note": {
          "title": "Visa Type Note",
          "type": "string"
        },
        "duty_hours": {
          "title": "Duty Hours",
          "type": "string"
        },
        "work_days": {
          "title": "Work Days",
          "type": "string"
        },
        "age_requirement": {
          "title": "Age Requirement",
          "type": "string"
        },
        "benefits": {
          "items": {
            "type": "string"
          },
          "title": "Benefits",
          "type": "array"
        },
        "interview_mode": {
          "title": "Interview Mode",
          "type": "string"
        },
        "interview_note": {
          "title": "Interview Note",
          "type": "string"
        },
        "candidate_conditions": {
          "items": {
            "type": "string"
          },
          "title": "Candidate Conditions",
          "type": "array"
        },
        "application_conditions": {
          "items": {
            "type": "string"
          },
          "title": "Application Conditions",
          "type": "array"
        },
        "other_notes": {
          "items": {
            "type": "string"
          },
          "title": "Other Notes",
          "type": "array"
        },
        "recruiter": {
          "$ref": "#/$defs/Recruiter"
        }
      },
      "required": [
        "job_title",
        "company",
        "country",
        "city",
        "category",
        "positions",
        "compensation",
        "education",
        "specialization",
        "certification",
        "experience",
        "experience_years",
        "experience_note",
        "gulf_experience_required",
        "gulf_experience_note",
        "job_description",
        "skills",
        "visa_check",
        "visa_type",
        "visa_type_note",
        "duty_hours",
        "work_days",
        "age_requirement",
        "benefits",
        "interview_mode",
        "interview_note",
        "candidate_conditions",
        "application_conditions",
        "other_notes",
        "recruiter"
      ],
      "title": "Job",
      "type": "object"
    },
    "Recruiter": {
      "properties": {
        "name": {
          "title": "Name",
          "type": "string"
        },
        "phone": {
          "title": "Phone",
          "type": "string"
        },
        "whatsapp": {
          "title": "Whatsapp",
          "type": "string"
        },
        "email": {
          "title": "Email",
          "type": "string"
        },
        "address": {
          "title": "Address",
          "type": "string"
        },
        "licence_number": {
          "title": "Licence Number",
          "type": "string"
        }
      },
      "required": [
        "name",
        "phone",
        "whatsapp",
        "email",
        "address",
        "licence_number"
      ],
      "title": "Recruiter",
      "type": "object"
    },
    "VisaCheck": {
      "properties": {
        "visa_words": {
          "title": "Visa Words",
          "type": "string"
        },
        "visa_words_tell": {
          "enum": [
            "kind of visa",
            "only other details",
            "nothing"
          ],
          "title": "Visa Words Tell",
          "type": "string"
        },
        "printed_visa": {
          "title": "Printed Visa",
          "type": "string"
        },
        "employer_words": {
          "title": "Employer Words",
          "type": "string"
        },
        "employer_words_place": {
          "enum": [
            "poster text",
            "employer logo",
            "photo",
            "nowhere"
          ],
          "title": "Employer Words Place",
          "type": "string"
        },
        "employer": {
          "enum": [
            "business",
            "private",
            "not said"
          ],
          "title": "Employer",
          "type": "string"
        }
      },
      "required": [
        "visa_words",
        "visa_words_tell",
        "printed_visa",
        "employer_words",
        "employer_words_place",
        "employer"
      ],
      "title": "VisaCheck",
      "type": "object"
    }
  },
  "properties": {
    "jobs": {
      "items": {
        "$ref": "#/$defs/Job"
      },
      "title": "Jobs",
      "type": "array"
    }
  },
  "required": [
    "jobs"
  ],
  "title": "Poster",
  "type": "object"
};
