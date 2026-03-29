// Mobile Clinic CQC Audit Template
// Comprehensive audit covering 8 quality statements for mobile clinic services

export const MOBILE_CLINIC_TEMPLATE = {
  name: "Mobile Clinic CQC Audit",
  category: "mobile clinic",
  description: "Comprehensive CQC compliance audit for mobile clinic services covering all 8 quality statements: Learning Culture, Safe Systems, Safeguarding, Involving People to Manage Risks, Safe Environments, Safe and Effective Staffing, Infection Prevention and Control, and Medicines Optimisation.",
  questions: [
    // Quality Statement 1: Learning Culture
    {
      id: "lc_1.1",
      text: "Section: Learning Culture\n1.1 Is there a Significant Events Policy in place?",
      type: "boolean",
      required: true
    },
    {
      id: "lc_1.2",
      text: "1.2 How many significant events / incidents were recorded in the past 12 months?",
      type: "number",
      required: true
    },
    {
      id: "lc_1.3",
      text: "1.3 List the dates of the last three recorded incidents:",
      type: "text",
      required: false
    },
    {
      id: "lc_1.4",
      text: "1.4 For each incident recorded, was a root cause or investigation outcome documented?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "All", score: 4 },
        { text: "Most", score: 3 },
        { text: "Some", score: 2 },
        { text: "None", score: 1 }
      ]
    },
    {
      id: "lc_1.5",
      text: "1.5 Were learning actions identified and shared with staff following incidents?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes — always", score: 4 },
        { text: "Sometimes", score: 2 },
        { text: "No", score: 1 },
        { text: "No incidents recorded", score: 4 }
      ]
    },
    {
      id: "lc_1.6",
      text: "1.6 Is there evidence that changes were made to practice as a result of incident learning?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 },
        { text: "Not applicable", score: 0 }
      ]
    },
    {
      id: "lc_1.6_example",
      text: "If yes, provide one example:",
      type: "text",
      required: false
    },
    {
      id: "lc_1.7",
      text: "1.7 Are near-misses and low-level concerns also recorded (not just significant events)?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 },
        { text: "Unsure", score: 0 }
      ]
    },
    {
      id: "lc_1.8",
      text: "1.8 Are incident findings discussed at team meetings?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes — minuted", score: 4 },
        { text: "Yes — informally", score: 3 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "lc_1.8_date",
      text: "Date of last meeting where incidents were discussed:",
      type: "date",
      required: false
    },
    {
      id: "lc_1.9_1",
      text: "1.9 Staff interview — ask at least two members of staff: \"What would you do if something went wrong during a treatment?\"\nStaff member 1 response summary:",
      type: "text",
      required: false
    },
    {
      id: "lc_1.9_2",
      text: "Staff member 2 response summary:",
      type: "text",
      required: false
    },
    {
      id: "lc_1.10",
      text: "1.10 Overall RAG Rating for Quality Statement 1:",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "🟢 Good", score: 4 },
        { text: "🟡 Requires Improvement", score: 2 },
        { text: "🔴 Inadequate", score: 1 }
      ]
    },
    {
      id: "lc_notes",
      text: "Notes / Actions Required:",
      type: "text",
      required: false
    },
    {
      id: "lc_owner",
      text: "Action Owner:",
      type: "text",
      required: false
    },
    {
      id: "lc_deadline",
      text: "Deadline:",
      type: "date",
      required: false
    },

    // Quality Statement 2: Safe Systems, Pathways and Transitions
    {
      id: "ss_2.1",
      text: "Section: Safe Systems, Pathways and Transitions\n2.1 Is there a documented client suitability / pre-treatment eligibility assessment process?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 },
        { text: "Partially", score: 2 }
      ]
    },
    {
      id: "ss_2.2",
      text: "2.2 Is there a written escalation pathway for clients who deteriorate during treatment?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ss_2.2_doc",
      text: "Where is this documented?",
      type: "text",
      required: false
    },
    {
      id: "ss_2.3",
      text: "2.3 Is the Medical Emergency Policy in place and current?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ss_2.3_date",
      text: "Date last reviewed:",
      type: "date",
      required: false
    },
    {
      id: "ss_2.4",
      text: "2.4 Are emergency contact details (A&E, local hospitals, GP surgeries) accessible to all clinical staff during visits?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes — in clinical bags", score: 4 },
        { text: "Yes — digital access only", score: 3 },
        { text: "No", score: 1 },
        { text: "Unsure", score: 0 }
      ]
    },
    {
      id: "ss_2.5",
      text: "2.5 Is there a Business Continuity Plan in place?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ss_2.5_date",
      text: "Date last reviewed:",
      type: "date",
      required: false
    },
    {
      id: "ss_2.6",
      text: "2.6 Are formal referral or communication pathways documented with partner organisations (e.g., GP surgeries, hospitals, laboratories)?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 },
        { text: "Informal only", score: 2 }
      ]
    },
    {
      id: "ss_2.6_orgs",
      text: "Names of partner organisations documented:",
      type: "text",
      required: false
    },
    // 2.7 - three records
    {
      id: "ss_2.7_rec1",
      text: "2.7 Record 1 (anonymised reference):",
      type: "text",
      required: false
    },
    {
      id: "ss_2.7_rec1_status",
      text: "Was a pre-treatment suitability assessment completed?",
      type: "multiple_choice",
      required: false,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 },
        { text: "Incomplete", score: 2 }
      ]
    },
    {
      id: "ss_2.7_rec2",
      text: "2.7 Record 2 (anonymised reference):",
      type: "text",
      required: false
    },
    {
      id: "ss_2.7_rec2_status",
      text: "Was a pre-treatment suitability assessment completed?",
      type: "multiple_choice",
      required: false,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 },
        { text: "Incomplete", score: 2 }
      ]
    },
    {
      id: "ss_2.7_rec3",
      text: "2.7 Record 3 (anonymised reference):",
      type: "text",
      required: false
    },
    {
      id: "ss_2.7_rec3_status",
      text: "Was a pre-treatment suitability assessment completed?",
      type: "multiple_choice",
      required: false,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 },
        { text: "Incomplete", score: 2 }
      ]
    },
    {
      id: "ss_2.8",
      text: "2.8 Overall RAG Rating for Quality Statement 2:",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "🟢 Good", score: 4 },
        { text: "🟡 Requires Improvement", score: 2 },
        { text: "🔴 Inadequate", score: 1 }
      ]
    },
    {
      id: "ss_notes",
      text: "Notes / Actions Required:",
      type: "text",
      required: false
    },
    {
      id: "ss_owner",
      text: "Action Owner:",
      type: "text",
      required: false
    },
    {
      id: "ss_deadline",
      text: "Deadline:",
      type: "date",
      required: false
    },

    // Quality Statement 3: Safeguarding
    {
      id: "sg_3.1",
      text: "Section: Safeguarding\n3.1 Is there a Safeguarding Adults Policy in place?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "sg_3.1_date",
      text: "Date last reviewed:",
      type: "date",
      required: false
    },
    {
      id: "sg_3.2",
      text: "3.2 How many members of staff are currently employed in clinical roles?",
      type: "number",
      required: true
    },
    {
      id: "sg_3.3",
      text: "3.3 How many have a current, in-date DBS certificate at enhanced level?",
      type: "number",
      required: true
    },
    {
      id: "sg_3.3_covered",
      text: "Are all clinical staff covered?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "sg_3.4_trained",
      text: "3.4 Number of clinical staff who have completed safeguarding adults training at the appropriate level for their role:",
      type: "number",
      required: true
    },
    {
      id: "sg_3.4_total",
      text: "Total number of clinical staff:",
      type: "number",
      required: true
    },
    {
      id: "sg_3.4_dates",
      text: "Date range of certificates: from (start date) to (end date):",
      type: "text",
      required: false
    },
    {
      id: "sg_3.5",
      text: "3.5 Is there a lone working policy / procedure in place for home visits?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "sg_3.6",
      text: "3.6 Is there a check-in system for lone workers during home visits?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes — documented log", score: 4 },
        { text: "Yes — informal", score: 3 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "sg_3.6_how",
      text: "How does the check-in system work?",
      type: "text",
      required: false
    },
    {
      id: "sg_3.7",
      text: "3.7 Does the registered manager know the name and contact details of the local safeguarding lead?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "sg_3.7_contact",
      text: "Local safeguarding lead name/contact:",
      type: "text",
      required: false
    },
    {
      id: "sg_3.8_1",
      text: "3.8 Staff interview — ask two clinical staff members: \"What would you do if a client told you they felt unsafe at home?\"\nStaff member 1 response summary:",
      type: "text",
      required: false
    },
    {
      id: "sg_3.8_2",
      text: "Staff member 2 response summary:",
      type: "text",
      required: false
    },
    {
      id: "sg_3.9_made",
      text: "3.9 Have any safeguarding referrals been made in the past 12 months?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 4 }
      ]
    },
    {
      id: "sg_3.9_count",
      text: "If yes, number of referrals:",
      type: "number",
      required: false
    },
    {
      id: "sg_3.9_followup",
      text: "Were these documented and followed up?",
      type: "multiple_choice",
      required: false,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "sg_3.10",
      text: "3.10 Overall RAG Rating for Quality Statement 3:",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "🟢 Good", score: 4 },
        { text: "🟡 Requires Improvement", score: 2 },
        { text: "🔴 Inadequate", score: 1 }
      ]
    },
    {
      id: "sg_notes",
      text: "Notes / Actions Required:",
      type: "text",
      required: false
    },
    {
      id: "sg_owner",
      text: "Action Owner:",
      type: "text",
      required: false
    },
    {
      id: "sg_deadline",
      text: "Deadline:",
      type: "date",
      required: false
    },

    // Quality Statement 4: Involving People to Manage Risks
    {
      id: "ip_4.1",
      text: "Section: Involving People to Manage Risks\n4.1 Is risk discussed with clients as part of the pre-treatment process?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes — always documented", score: 4 },
        { text: "Sometimes documented", score: 3 },
        { text: "Verbal only", score: 2 },
        { text: "No", score: 1 }
      ]
    },
    // 4.2 five records
    {
      id: "ip_4.2_rec1_ref",
      text: "4.2 Record 1 (anonymised reference):",
      type: "text",
      required: false
    },
    {
      id: "ip_4.2_rec1_status",
      text: "Is there documented evidence of a risk discussion with the client before treatment?",
      type: "multiple_choice",
      required: false,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 },
        { text: "Partial", score: 2 }
      ]
    },
    {
      id: "ip_4.2_rec2_ref",
      text: "4.2 Record 2 (anonymised reference):",
      type: "text",
      required: false
    },
    {
      id: "ip_4.2_rec2_status",
      text: "Is there documented evidence of a risk discussion with the client before treatment?",
      type: "multiple_choice",
      required: false,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 },
        { text: "Partial", score: 2 }
      ]
    },
    {
      id: "ip_4.2_rec3_ref",
      text: "4.2 Record 3 (anonymised reference):",
      type: "text",
      required: false
    },
    {
      id: "ip_4.2_rec3_status",
      text: "Is there documented evidence of a risk discussion with the client before treatment?",
      type: "multiple_choice",
      required: false,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 },
        { text: "Partial", score: 2 }
      ]
    },
    {
      id: "ip_4.2_rec4_ref",
      text: "4.2 Record 4 (anonymised reference):",
      type: "text",
      required: false
    },
    {
      id: "ip_4.2_rec4_status",
      text: "Is there documented evidence of a risk discussion with the client before treatment?",
      type: "multiple_choice",
      required: false,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 },
        { text: "Partial", score: 2 }
      ]
    },
    {
      id: "ip_4.2_rec5_ref",
      text: "4.2 Record 5 (anonymised reference):",
      type: "text",
      required: false
    },
    {
      id: "ip_4.2_rec5_status",
      text: "Is there documented evidence of a risk discussion with the client before treatment?",
      type: "multiple_choice",
      required: false,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 },
        { text: "Partial", score: 2 }
      ]
    },
    {
      id: "ip_4.3",
      text: "4.3 Is client information provided in plain, accessible language?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "Partially", score: 2 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ip_4.4",
      text: "4.4 Is there a process for clients with additional communication needs (e.g., language, literacy, sensory impairment)?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes — documented", score: 4 },
        { text: "Yes — ad hoc", score: 3 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ip_4.5",
      text: "4.5 Are contraindications and known risks documented in every client record before treatment commences?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes — consistently", score: 4 },
        { text: "Mostly", score: 3 },
        { text: "Inconsistently", score: 2 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ip_4.6",
      text: "4.6 Overall RAG Rating for Quality Statement 4:",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "🟢 Good", score: 4 },
        { text: "🟡 Requires Improvement", score: 2 },
        { text: "🔴 Inadequate", score: 1 }
      ]
    },
    {
      id: "ip_notes",
      text: "Notes / Actions Required:",
      type: "text",
      required: false
    },
    {
      id: "ip_owner",
      text: "Action Owner:",
      type: "text",
      required: false
    },
    {
      id: "ip_deadline",
      text: "Deadline:",
      type: "date",
      required: false
    },

    // Quality Statement 5: Safe Environments
    {
      id: "se_5.1",
      text: "Section: Safe Environments\n5.1 Is there a Health and Safety Risk Assessment in place covering home visit environments?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "se_5.1_date",
      text: "Date last reviewed:",
      type: "date",
      required: false
    },
    {
      id: "se_5.2",
      text: "5.2 Is there a documented pre-visit or on-arrival environment check that staff are required to complete?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    // 5.3 equipment bag items
    {
      id: "se_5.3_anaphylaxis",
      text: "5.3 Anaphylaxis kit (adrenaline) present and within expiry date?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "se_5.3_iv_cannulas",
      text: "5.3 IV cannulas present and within expiry date?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "se_5.3_iv_sets",
      text: "5.3 IV infusion giving sets present and within expiry date?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "se_5.3_blood_collection",
      text: "5.3 Blood collection equipment present and within expiry date?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "se_5.3_sharps",
      text: "5.3 Sharps container present (N/A if not needed) and not overfilled?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 },
        { text: "N/A", score: 4 }
      ]
    },
    {
      id: "se_5.3_ppe",
      text: "5.3 PPE (gloves, aprons, masks) present and available?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "se_5.3_waste_bags",
      text: "5.3 Clinical waste bags present (N/A if not needed)?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 },
        { text: "N/A", score: 4 }
      ]
    },
    {
      id: "se_5.3_alcohol_wipes",
      text: "5.3 Alcohol wipes / skin prep present and within expiry?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "se_5.4",
      text: "5.4 Is there a log showing equipment checks are completed regularly?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "se_5.4_date",
      text: "Date of most recent equipment check log entry:",
      type: "date",
      required: false
    },
    {
      id: "se_5.5",
      text: "5.5 Are all staff trained in the use of the anaphylaxis kit?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes — all staff", score: 4 },
        { text: "Some staff", score: 2 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "se_5.5_staff_trained",
      text: "Number of staff with current anaphylaxis training:",
      type: "number",
      required: false
    },
    {
      id: "se_5.5_staff_total",
      text: "Total number of staff:",
      type: "number",
      required: false
    },
    {
      id: "se_5.6",
      text: "5.6 Is there a process for identifying and removing expired or faulty equipment from use?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes — documented", score: 4 },
        { text: "Yes — informal", score: 3 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "se_5.7",
      text: "5.7 Overall RAG Rating for Quality Statement 5:",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "🟢 Good", score: 4 },
        { text: "🟡 Requires Improvement", score: 2 },
        { text: "🔴 Inadequate", score: 1 }
      ]
    },
    {
      id: "se_notes",
      text: "Notes / Actions Required:",
      type: "text",
      required: false
    },
    {
      id: "se_owner",
      text: "Action Owner:",
      type: "text",
      required: false
    },
    {
      id: "se_deadline",
      text: "Deadline:",
      type: "date",
      required: false
    },

    // Quality Statement 6: Safe and Effective Staffing
    {
      id: "st_6.1_total",
      text: "Section: Safe and Effective Staffing\n6.1 Total number of clinical staff currently employed:",
      type: "number",
      required: true
    },
    {
      id: "st_6.1_rn_count",
      text: "Number of Registered Nurses:",
      type: "number",
      required: false
    },
    {
      id: "st_6.1_hca_count",
      text: "Number of Healthcare Assistants:",
      type: "number",
      required: false
    },
    {
      id: "st_6.1_other_count",
      text: "Number of Other clinical staff:",
      type: "number",
      required: false
    },
    // Training matrix as a single text area
    {
      id: "st_6.2",
      text: "6.2 Training Matrix — complete the table below for all clinical staff (columns: Staff Name, Role, BLS/ALS, Safeguarding, IPC, IV Competency, Anaphylaxis, Medication, All In Date?). Enter data:",
      type: "text",
      required: false
    },
    {
      id: "st_6.3_count",
      text: "6.3 How many staff have any expired mandatory training?",
      type: "number",
      required: true
    },
    {
      id: "st_6.3_modules",
      text: "Which training modules are expired?",
      type: "text",
      required: false
    },
    {
      id: "st_6.4",
      text: "6.4 NMC Registration — is a process in place to verify all nurses are currently registered?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "st_6.4_date",
      text: "Date of last NMC verification check for all nursing staff:",
      type: "date",
      required: false
    },
    {
      id: "st_6.5",
      text: "6.5 Do all staff have a current, valid DBS certificate?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes — all", score: 4 },
        { text: "No — number without:", score: 1 }
      ]
    },
    {
      id: "st_6.5_count",
      text: "Number of staff without valid DBS:",
      type: "number",
      required: false
    },
    {
      id: "st_6.6_count",
      text: "6.6 Number of staff who received a formal supervision session in the past 12 months:",
      type: "number",
      required: true
    },
    {
      id: "st_6.6_total",
      text: "Total number of staff:",
      type: "number",
      required: true
    },
    {
      id: "st_6.7_count",
      text: "6.7 Number of staff who received a formal annual appraisal in the past 12 months:",
      type: "number",
      required: true
    },
    {
      id: "st_6.7_total",
      text: "Total number of staff:",
      type: "number",
      required: true
    },
    {
      id: "st_6.8",
      text: "6.8 Is there a written induction programme for new staff?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "st_6.8_date",
      text: "Date last reviewed:",
      type: "date",
      required: false
    },
    {
      id: "st_6.9",
      text: "6.9 Is there an on-call or out-of-hours management arrangement in place?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes — documented", score: 4 },
        { text: "Yes — informal", score: 3 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "st_6.10",
      text: "6.10 Overall RAG Rating for Quality Statement 6:",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "🟢 Good", score: 4 },
        { text: "🟡 Requires Improvement", score: 2 },
        { text: "🔴 Inadequate", score: 1 }
      ]
    },
    {
      id: "st_notes",
      text: "Notes / Actions Required:",
      type: "text",
      required: false
    },
    {
      id: "st_owner",
      text: "Action Owner:",
      type: "text",
      required: false
    },
    {
      id: "st_deadline",
      text: "Deadline:",
      type: "date",
      required: false
    },

    // Quality Statement 7: Infection Prevention and Control
    {
      id: "ipc_7.1_policy",
      text: "Section: Infection Prevention and Control\n7.1 Is there an IPC Policy in place?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ipc_7.1_date",
      text: "Date last reviewed:",
      type: "date",
      required: false
    },
    {
      id: "ipc_7.1_adapted",
      text: "Is the policy adapted for mobile/home visit settings?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ipc_7.2_lead",
      text: "7.2 Is there a named IPC lead?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ipc_7.2_name",
      text: "Name of IPC lead:",
      type: "text",
      required: false
    },
    {
      id: "ipc_7.2_training",
      text: "IPC training up to date?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ipc_7.3_count",
      text: "7.3 Number of staff who have completed IPC training in the past 12 months:",
      type: "number",
      required: true
    },
    {
      id: "ipc_7.3_total",
      text: "Total number of staff:",
      type: "number",
      required: true
    },
    {
      id: "ipc_7.4_audit",
      text: "7.4 Has an IPC audit been completed in the past 12 months?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ipc_7.4_date",
      text: "Date of last IPC audit:",
      type: "date",
      required: false
    },
    {
      id: "ipc_7.4_actions",
      text: "Were any actions raised?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 2 },
        { text: "No", score: 4 }
      ]
    },
    {
      id: "ipc_7.4_complete",
      text: "If yes, have all actions been completed?",
      type: "multiple_choice",
      required: false,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 },
        { text: "In progress", score: 2 }
      ]
    },
    // 7.5 bag checks
    {
      id: "ipc_7.5_gloves",
      text: "7.5 Sufficient gloves present (multiple sizes)",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ipc_7.5_aprons",
      text: "7.5 Aprons present",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ipc_7.5_gel",
      text: "7.5 Alcohol hand gel present",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ipc_7.5_sharps",
      text: "7.5 Sharps container present and not overfilled",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ipc_7.5_waste_bags",
      text: "7.5 Clinical waste bags present",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ipc_7.5_no_mixed",
      text: "7.5 No mixed clinical/non-clinical waste visible",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ipc_7.5_zones",
      text: "7.5 Clean and dirty zones maintained during preparation",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ipc_7.6_contractor",
      text: "7.6 Clinical waste — is there a documented arrangement with a licensed clinical waste contractor?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ipc_7.6_name",
      text: "Contractor name:",
      type: "text",
      required: false
    },
    {
      id: "ipc_7.6_review",
      text: "Contract review date:",
      type: "date",
      required: false
    },
    {
      id: "ipc_7.7_protocol",
      text: "7.7 Is there a sharps injury protocol in place and known to staff?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "ipc_7.7_s1",
      text: "Staff interview — ask two staff: \"What would you do if you had a needlestick injury?\"\nStaff 1 response:",
      type: "text",
      required: false
    },
    {
      id: "ipc_7.7_s2",
      text: "Staff 2 response:",
      type: "text",
      required: false
    },
    {
      id: "ipc_7.8",
      text: "7.8 Overall RAG Rating for Quality Statement 7:",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "🟢 Good", score: 4 },
        { text: "🟡 Requires Improvement", score: 2 },
        { text: "🔴 Inadequate", score: 1 }
      ]
    },
    {
      id: "ipc_notes",
      text: "Notes / Actions Required:",
      type: "text",
      required: false
    },
    {
      id: "ipc_owner",
      text: "Action Owner:",
      type: "text",
      required: false
    },
    {
      id: "ipc_deadline",
      text: "Deadline:",
      type: "date",
      required: false
    },

    // Quality Statement 8: Medicines Optimisation
    {
      id: "mo_8.1_policy",
      text: "Section: Medicines Optimisation\n8.1 Is there a Medication Policy in place?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "mo_8.1_date",
      text: "Date last reviewed:",
      type: "date",
      required: false
    },
    {
      id: "mo_8.2_auth",
      text: "8.2 Are all medications administered covered by a valid prescription or Patient Group Direction (PGD)?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes — all", score: 4 },
        { text: "Some", score: 2 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "mo_8.2_list",
      text: "List medications/treatments and their authorisation type (Prescription / PGD / Other) and PGD review dates:",
      type: "text",
      required: false
    },
    // 8.3 simplified
    {
      id: "mo_8.3_summary",
      text: "8.3 Sample medication record check — review 5 administration records. Describe whether the following were documented: batch number, expiry date, client ID verification, pre-treatment check. Provide summary:",
      type: "text",
      required: false
    },
    {
      id: "mo_8.4_audit",
      text: "8.4 Is medication stock audited regularly?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 }
      ]
    },
    {
      id: "mo_8.4_date",
      text: "Date of last stock audit:",
      type: "date",
      required: false
    },
    {
      id: "mo_8.5_cold",
      text: "8.5 Is cold chain management documented for temperature-sensitive medications?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 },
        { text: "Not applicable", score: 4 }
      ]
    },
    {
      id: "mo_8.6_errors",
      text: "8.6 How many medication errors or near-misses were recorded in the past 12 months?",
      type: "number",
      required: true
    },
    {
      id: "mo_8.6_reported",
      text: "Were these reported through the significant events process?",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "Yes", score: 4 },
        { text: "No", score: 1 },
        { text: "N/A", score: 4 }
      ]
    },
    {
      id: "mo_8.7",
      text: "8.7 Overall RAG Rating for Quality Statement 8:",
      type: "multiple_choice",
      required: true,
      options: [
        { text: "🟢 Good", score: 4 },
        { text: "🟡 Requires Improvement", score: 2 },
        { text: "🔴 Inadequate", score: 1 }
      ]
    },
    {
      id: "mo_notes",
      text: "Notes / Actions Required:",
      type: "text",
      required: false
    },
    {
      id: "mo_owner",
      text: "Action Owner:",
      type: "text",
      required: false
    },
    {
      id: "mo_deadline",
      text: "Deadline:",
      type: "date",
      required: false
    }
  ]
};

export default MOBILE_CLINIC_TEMPLATE;
