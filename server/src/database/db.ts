import path from 'path';
import { fileURLToPath } from 'url';
import { promises as fs } from 'fs';
import bcrypt from 'bcrypt';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../../database/compliance.json');

type TableName = 'users' | 'clinics' | 'audit_templates' | 'audits' | 'audit_responses' |
  'actions' | 'calendar_events' | 'attachments' | 'reports' | 'audit_schedules' | 'policies';

interface DataModel {
  users: any[];
  clinics: any[];
  audit_templates: any[];
  audits: any[];
  audit_responses: any[];
  actions: any[];
  calendar_events: any[];
  attachments: any[];
  reports: any[];
  audit_schedules: any[];
  policies: any[];
}

class Database {
  private static instance: DataModel | null = null;
  private static initialized = false;

  static async initialize(): Promise<DataModel> {
    if (this.instance) return this.instance;

    try {
      const dir = path.dirname(dbPath);
      await fs.mkdir(dir, { recursive: true });

      let data: DataModel;
      try {
        const fileContent = await fs.readFile(dbPath, 'utf-8');
        data = JSON.parse(fileContent);
      } catch (readError: any) {
        if (readError.code === 'ENOENT') {
          // File doesn't exist, create with empty structure
          data = {
            users: [],
            clinics: [],
            audit_templates: [],
            audits: [],
            audit_responses: [],
            actions: [],
            calendar_events: [],
            attachments: [],
            reports: [],
            audit_schedules: [],
            policies: []
          };
        } else {
          throw readError;
        }
      }

      // Seed default data if empty
      if (data.users.length === 0) {
        const now = new Date().toISOString();

        // Compute password hash for Lovely1983!
        const adminPasswordHash = await bcrypt.hash('Lovely1983!', 10);

        data.users.push({
          id: 1,
          email: 'admin@clinic.com',
          password_hash: adminPasswordHash,
          name: 'System Administrator',
          role: 'admin',
          created_at: now,
          updated_at: now
        });

        data.clinics.push({
          id: 1,
          name: 'Mobile IV Drip Clinic',
          address: '123 Healthcare Lane, London, UK',
          phone: '+44 20 7123 4567',
          cqc_registration_number: 'CQC-REG-001',
          is_active: true,
          created_at: now,
          updated_at: now
        });

        // Seed CQC IV Drip Clinic Audit Templates
        const templateCreatedBy = 1; // admin user
        const templates = [
          {
            name: "Infection Prevention & Control - IV Therapy",
            category: "Infection Prevention & Control",
            description: "Audit template for assessing infection prevention and control measures in IV drip clinics, aligned with CQC standards and national infection control guidelines.",
            questions: [
              {
                id: "ipc_001",
                text: "Are all staff observed performing hand hygiene correctly (using the WHO 5 moments) before and after patient contact, and after exposure to blood/body fluids?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – never", score: 1 },
                  { text: "Yes – some of the time", score: 2 },
                  { text: "Yes – most of the time", score: 3 },
                  { text: "Yes – always", score: 4 }
                ]
              },
              {
                id: "ipc_002",
                text: "Is appropriate personal protective equipment (PPE) available, accessible, and used correctly by staff during IV procedures (gloves, apron/gown, eye protection as required)?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – PPE not available or never used", score: 1 },
                  { text: "Yes – available but inconsistently used", score: 2 },
                  { text: "Yes – available and used most of the time", score: 3 },
                  { text: "Yes – fully available and always used correctly", score: 4 }
                ]
              },
              {
                id: "ipc_003",
                text: "Are aseptic non-touch technique (ANTT) principles followed during IV cannulation and infusion therapy?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – aseptic technique not demonstrated", score: 1 },
                  { text: "Yes – partial adherence with breaches observed", score: 2 },
                  { text: "Yes – mostly adhered to with minor lapses", score: 3 },
                  { text: "Yes – full ANTT maintained throughout", score: 4 }
                ]
              },
              {
                id: "ipc_004",
                text: "Are IV catheters, administration sets, and insertion sites managed according to evidence-based guidelines (e.g., NICE, NHS) regarding dwell time and dressing changes?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – practices significantly deviate from guidelines", score: 1 },
                  { text: "Yes – partially followed with some deviations", score: 2 },
                  { text: "Yes – mostly followed with occasional exceptions", score: 3 },
                  { text: "Yes – fully compliant with guidelines", score: 4 }
                ]
              },
              {
                id: "ipc_005",
                text: "Is contaminated sharps waste disposed of safely in approved, puncture-resistant containers at the point of use?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – sharps not safely disposed or containers absent/overfilled", score: 1 },
                  { text: "Yes – disposal occurs but containers occasionally overfilled or poorly positioned", score: 2 },
                  { text: "Yes – generally safe disposal, containers maintained appropriately", score: 3 },
                  { text: "Yes – sharps immediately and safely disposed in compliant containers", score: 4 }
                ]
              },
              {
                id: "ipc_006",
                text: "Are clinical waste bags correctly labelled, stored securely, and removed by authorized contractors in accordance with regulations?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – waste mismanaged or unregulated disposal", score: 1 },
                  { text: "Yes – basic procedures followed with occasional issues", score: 2 },
                  { text: "Yes – good practices with minor lapses", score: 3 },
                  { text: "Yes – fully compliant with waste regulations", score: 4 }
                ]
              },
              {
                id: "ipc_007",
                text: "Are cleaning and disinfection protocols for surfaces and equipment (particularly infusion pumps, blood pressure cuffs) clearly documented, followed, and recorded?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no protocols or poor compliance", score: 1 },
                  { text: "Yes – protocols exist but adherence is variable", score: 2 },
                  { text: "Yes – protocols followed with occasional breakdowns", score: 3 },
                  { text: "Yes – comprehensive protocols with excellent compliance and records", score: 4 }
                ]
              },
              {
                id: "ipc_008",
                text: "Is there evidence of regular infection prevention audits, with findings acted upon and improvements documented?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no audits or no follow-up actions", score: 1 },
                  { text: "Yes – audits conducted but actions inconsistent", score: 2 },
                  { text: "Yes – regular audits with mostly complete action plans", score: 3 },
                  { text: "Yes – robust audit cycle with demonstrable improvements", score: 4 }
                ]
              },
              {
                id: "ipc_009",
                text: "Are staff up-to-date with infection prevention and control training, including annual updates and competency assessments?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no training or significantly overdue", score: 1 },
                  { text: "Yes – some staff trained, others overdue", score: 2 },
                  { text: "Yes – most staff current with training", score: 3 },
                  { text: "Yes – all staff trained and competency assessed within required timeframe", score: 4 }
                ]
              },
              {
                id: "ipc_010",
                text: "Is there a clear policy for managing staff exposures to blood-borne viruses or needlestick injuries, and is it followed?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no policy or staff unaware", score: 1 },
                  { text: "Yes – policy exists but staff knowledge or compliance is low", score: 2 },
                  { text: "Yes – policy in place with reasonable compliance", score: 3 },
                  { text: "Yes – robust policy with immediate response and occupational health referral", score: 4 }
                ]
              }
            ]
          },
          {
            name: "Medicines Management - IV Therapy",
            category: "Medicines Management",
            description: "Focuses on safe handling, storage, prescribing, and administration of IV medications in compliance with CQC medicine regulations.",
            questions: [
              {
                id: "mm_001",
                text: "Are IV medications stored according to manufacturer requirements (temperature, light, security) with regular monitoring and recording?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – incorrect storage, no monitoring", score: 1 },
                  { text: "Yes – basic storage but inconsistent checks", score: 2 },
                  { text: "Yes – appropriate storage with periodic monitoring", score: 3 },
                  { text: "Yes – fully compliant storage with continuous monitoring and records", score: 4 }
                ]
              },
              {
                id: "mm_002",
                text: "Is there a clear, current policy for controlled drugs (if applicable) that meets controlled drug regulations?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no policy or non-compliant", score: 1 },
                  { text: "Yes – policy exists but outdated or not fully implemented", score: 2 },
                  { text: "Yes – policy current and mostly followed", score: 3 },
                  { text: "Yes – robust controlled drug policy with full regulatory compliance", score: 4 }
                ]
              },
              {
                id: "mm_003",
                text: "Are IV prescriptions/orders legible, unambiguous, and include all required legal elements (patient details, drug, dose, route, rate, prescriber signature/authorisation)?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – frequent errors, missing information", score: 1 },
                  { text: "Yes – some errors or omissions common", score: 2 },
                  { text: "Yes – mostly complete with occasional issues", score: 3 },
                  { text: "Yes – all prescriptions fully compliant with standards", score: 4 }
                ]
              },
              {
                id: "mm_004",
                text: "Is there a double-checking system in place for IV medication administration (independent check by second staff member) and is it consistently followed?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no double-check system or never followed", score: 1 },
                  { text: "Yes – system exists but adherence is poor", score: 2 },
                  { text: "Yes – mostly followed with exceptions", score: 3 },
                  { text: "Yes – 100% compliance with documented double-check for high-risk IV meds", score: 4 }
                ]
              },
              {
                id: "mm_005",
                text: "Are IV infusion pumps and syringe drivers regularly serviced, calibrated, and checked for accuracy?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no maintenance, pumps unchecked", score: 1 },
                  { text: "Yes – occasional servicing but gaps exist", score: 2 },
                  { text: "Yes – regular maintenance mostly up-to-date", score: 3 },
                  { text: "Yes – comprehensive maintenance schedule with full records", score: 4 }
                ]
              },
              {
                id: "mm_006",
                text: "Are adverse drug reactions (ADRs) and medication incidents reported, investigated, and used to improve safety?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – incidents unreported or ignored", score: 1 },
                  { text: "Yes – reporting occurs but investigation/action limited", score: 2 },
                  { text: "Yes – most incidents investigated with learning shared", score: 3 },
                  { text: "Yes – robust reporting culture with systematic learning and improvements", score: 4 }
                ]
              },
              {
                id: "mm_007",
                text: "Are expired or out-of-date IV medications promptly removed from clinical areas and disposed of safely?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – expired medicines regularly found in use areas", score: 1 },
                  { text: "Yes – some removal but outdated stock present", score: 2 },
                  { text: "Yes – regular checks with mostly current stock", score: 3 },
                  { text: "Yes – effective stock control with zero expired stock in clinical areas", score: 4 }
                ]
              },
              {
                id: "mm_008",
                text: "Is there a clear, accessible medicines information resource (e.g., BNF, clinical guidelines) available for staff?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no access to medicines information", score: 1 },
                  { text: "Yes – limited resource, outdated or not easily accessible", score: 2 },
                  { text: "Yes – good resource available on-site", score: 3 },
                  { text: "Yes – comprehensive, current, and readily accessible reference materials", score: 4 }
                ]
              }
            ]
          },
          {
            name: "Clinical Governance & Staffing - IV Therapy",
            category: "Clinical Governance",
            description: "Assesses governance arrangements, staff competence, training, and clinical supervision for IV therapy services.",
            questions: [
              {
                id: "cg_001",
                text: "Are all staff administering IV therapy appropriately qualified, trained, and assessed as competent (e.g., completed IV cannulation training, competency assessment)?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – unqualified/untrained staff performing IV procedures", score: 1 },
                  { text: "Yes – some staff qualified, others not", score: 2 },
                  { text: "Yes – most staff qualified and competent", score: 3 },
                  { text: "Yes – all staff hold current competence certificates and regular updates", score: 4 }
                ]
              },
              {
                id: "cg_002",
                text: "Is there clear clinical leadership with named clinical lead responsible for IV therapy services?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no clinical lead identified", score: 1 },
                  { text: "Yes – lead identified but limited involvement", score: 2 },
                  { text: "Yes – named lead with active oversight", score: 3 },
                  { text: "Yes – strong clinical leadership with visible presence and accountability", score: 4 }
                ]
              },
              {
                id: "cg_003",
                text: "Are evidence-based clinical guidelines, protocols, and SOPs available for all IV procedures (cannulation, infusion, blood sampling, etc.) and are they followed?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no protocols or outdated/inaccessible", score: 1 },
                  { text: "Yes – some protocols exist but not comprehensive", score: 2 },
                  { text: "Yes – protocols available and mostly followed", score: 3 },
                  { text: "Yes – comprehensive, current protocols readily available and consistently followed", score: 4 }
                ]
              },
              {
                id: "cg_004",
                text: "Is there an effective system for monitoring the quality and safety of clinical care (e.g., audit, incident reporting, clinical reviews) and acting on findings?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no quality monitoring system", score: 1 },
                  { text: "Yes – limited monitoring with little action", score: 2 },
                  { text: "Yes – monitoring in place with action planning", score: 3 },
                  { text: "Yes – robust quality improvement cycle with demonstrable outcomes", score: 4 }
                ]
              },
              {
                id: "cg_005",
                text: "Are staff provided with regular clinical supervision, mentorship, and opportunities for professional development related to IV therapy?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no supervision or development opportunities", score: 1 },
                  { text: "Yes – occasional supervision, irregular", score: 2 },
                  { text: "Yes – regular supervision with Some development access", score: 3 },
                  { text: "Yes – structured supervision, mentorship, and dedicated training budget", score: 4 }
                ]
              },
              {
                id: "cg_006",
                text: "Is there a clear process for staff to report concerns, and are staff confident they will be listened to and acted upon without fear of blame?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – staff fearful to report, or concerns ignored", score: 1 },
                  { text: "Yes – reporting possible but culture not open", score: 2 },
                  { text: "Yes – some openness, but not consistently followed up", score: 3 },
                  { text: "Yes – open culture with robust response and feedback on all concerns", score: 4 }
                ]
              },
              {
                id: "cg_007",
                text: "Are staffing levels and skill mix sufficient to deliver safe, effective IV therapy services with adequate time for each patient?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – consistently understaffed, rushed care", score: 1 },
                  { text: "Yes – sometimes under pressure but meets minimum", score: 2 },
                  { text: "Yes – generally adequate with occasional peaks", score: 3 },
                  { text: "Yes – excellent staffing levels with appropriate skill mix and time for care", score: 4 }
                ]
              },
              {
                id: "cg_008",
                text: "Are mandatory training (resuscitation, basic life support, anaphylaxis management) up-to-date for all relevant staff?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – many staff overdue for mandatory training", score: 1 },
                  { text: "Yes – some staff current, others overdue", score: 2 },
                  { text: "Yes – most staff meet training requirements", score: 3 },
                  { text: "Yes – 100% compliance with mandatory training within validity period", score: 4 }
                ]
              }
            ]
          },
          {
            name: "Patient Safety & Risk Management - IV Therapy",
            category: "Safety",
            description: "Evaluates risk management, incident handling, and safety systems specific to IV drip therapy.",
            questions: [
              {
                id: "safety_001",
                text: "Is there a clear process for identifying, reporting, and investigating patient safety incidents, including near misses?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – incidents unreported or not investigated", score: 1 },
                  { text: "Yes – some reporting but investigation superficial", score: 2 },
                  { text: "Yes – reporting and investigation mostly thorough", score: 3 },
                  { text: "Yes – robust investigation process with learning and sharing across organization", score: 4 }
                ]
              },
              {
                id: "safety_002",
                text: "Are risk assessments conducted for high-risk IV procedures (e.g., rapid infusions, vesicant drugs) and are controls implemented?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no risk assessments for IV procedures", score: 1 },
                  { text: "Yes – basic assessments but not comprehensive", score: 2 },
                  { text: "Yes – risk assessments conducted and controls in place", score: 3 },
                  { text: "Yes – proactive, dynamic risk assessment culture with staff engagement", score: 4 }
                ]
              },
              {
                id: "safety_003",
                text: "Is there effective provision for managing anaphylaxis and other acute infusion reactions, including immediate access to emergency drugs and equipment?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no emergency equipment or drugs unavailable", score: 1 },
                  { text: "Yes – equipment/drugs available but outdated or incomplete", score: 2 },
                  { text: "Yes – emergency provisions generally available and checked", score: 3 },
                  { text: "Yes – comprehensive emergency preparedness with regular drills and checks", score: 4 }
                ]
              },
              {
                id: "safety_004",
                text: "Are IV infusion pumps and flow rates regularly monitored to prevent fluid overload or under-infusion?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no monitoring or inconsistent checks", score: 1 },
                  { text: "Yes – occasional monitoring, not systematic", score: 2 },
                  { text: "Yes – regular monitoring with documentation", score: 3 },
                  { text: "Yes – continuous monitoring with automated alerts and documented reassessments", score: 4 }
                ]
              },
              {
                id: "safety_005",
                text: "Is there a clear policy and procedure for managing extravasation injuries, including escalation and documentation?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no extravasation policy", score: 1 },
                  { text: "Yes – basic policy but staff unaware or untrained", score: 2 },
                  { text: "Yes – policy exists and staff demonstrate knowledge", score: 3 },
                  { text: "Yes – comprehensive policy with immediate response protocols and follow-up care", score: 4 }
                ]
              },
              {
                id: "safety_006",
                text: "Are all IV sites regularly assessed for signs of complications (phlebitis, infection, infiltration) and documented?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no routine site assessment", score: 1 },
                  { text: "Yes – occasional assessment, inconsistent documentation", score: 2 },
                  { text: "Yes – regular assessments with standard documentation", score: 3 },
                  { text: "Yes – systematic assessment using validated tools (e.g., VIP, PVCAS) at every shift/visit", score: 4 }
                ]
              }
            ]
          },
          {
            name: "Patient Experience & Consent - IV Therapy",
            category: "Patient Experience",
            description: "Assesses consent processes, patient dignity, information provision, and handling of complaints for IV therapy patients.",
            questions: [
              {
                id: "pe_001",
                text: "Is valid, informed consent obtained before IV therapy, with patient understanding of benefits, risks, and alternatives documented?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – consent not obtained or perfunctory", score: 1 },
                  { text: "Yes – consent obtained but exploration of understanding limited", score: 2 },
                  { text: "Yes – consent process generally thorough with documentation", score: 3 },
                  { text: "Yes – robust consent process with demonstrated patient understanding and capacity assessment", score: 4 }
                ]
              },
              {
                id: "pe_002",
                text: "Are patients' privacy and dignity maintained during IV procedures (e.g., use of screens, curtains, private rooms)?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – procedures performed in open areas without regard for privacy", score: 1 },
                  { text: "Yes – some efforts but not consistently applied", score: 2 },
                  { text: "Yes – privacy generally maintained using available facilities", score: 3 },
                  { text: "Yes – exceptional attention to privacy with appropriate environment and patient comfort", score: 4 }
                ]
              },
              {
                id: "pe_003",
                text: "Are patients provided with clear, understandable information about their IV therapy, including purpose, expected duration, potential side effects, and when to seek help?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – minimal or no information provided", score: 1 },
                  { text: "Yes – basic information given but not all key points", score: 2 },
                  { text: "Yes – comprehensive verbal information provided", score: 3 },
                  { text: "Yes – information provided both verbally and in writing with opportunity for questions", score: 4 }
                ]
              },
              {
                id: "pe_004",
                text: "Is patient feedback about IV services actively sought (surveys, feedback forms) and used to drive improvements?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no patient feedback mechanisms", score: 1 },
                  { text: "Yes – feedback collected but rarely analysed or acted upon", score: 2 },
                  { text: "Yes – feedback reviewed and some changes implemented", score: 3 },
                  { text: "Yes – systematic feedback collection with transparent response and service improvements", score: 4 }
                ]
              },
              {
                id: "pe_005",
                text: "Are complaints about IV services handled sensitively, investigated thoroughly, and responded to within agreed timescales?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – complaints ignored or dismissed", score: 1 },
                  { text: "Yes – complaints acknowledged but responses delayed/inadequate", score: 2 },
                  { text: "Yes – most complaints investigated with reasonable responses", score: 3 },
                  { text: "Yes – robust complaints procedure with timely, empathetic responses and learning", score: 4 }
                ]
              },
              {
                id: "pe_006",
                text: "Do staff demonstrate respectful, compassionate interactions with patients during IV procedures, explaining each step and checking patient comfort?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – poor communication, dismissive attitude", score: 1 },
                  { text: "Yes – basic courtesy but inconsistent engagement", score: 2 },
                  { text: "Yes – generally good communication and care", score: 3 },
                  { text: "Yes – exceptional patient-centred care with clear explanations and reassurance", score: 4 }
                ]
              },
              {
                id: "pe_007",
                text: "Are patients' individual needs (language, disability, cultural considerations) taken into account during IV treatment?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no adjustments made for individual needs", score: 1 },
                  { text: "Yes – some consideration but not consistently implemented", score: 2 },
                  { text: "Yes – reasonable adjustments made for most patients", score: 3 },
                  { text: "Yes – personalised care approach with proactive accommodation of all needs", score: 4 }
                ]
              }
            ]
          },
          {
            name: "Premises & Equipment - IV Therapy",
            category: "Premises & Equipment",
            description: "Evaluates the suitability, cleanliness, and maintenance of clinical areas and equipment used for IV therapy.",
            questions: [
              {
                id: "peq_001",
                text: "Are clinical areas used for IV procedures clean, tidy, and appropriately maintained to support safe care?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – dirty or poorly maintained environment", score: 1 },
                  { text: "Yes – basic cleanliness but standards variable", score: 2 },
                  { text: "Yes – generally clean and well-maintained", score: 3 },
                  { text: "Yes – impeccably clean, well-organized clinical spaces", score: 4 }
                ]
              },
              {
                id: "peq_002",
                text: "Are hand hygiene facilities (sinks, handrub) readily available, functional, and stocked at point of care?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no hand hygiene facilities or non-functional", score: 1 },
                  { text: "Yes – facilities available but sometimes empty/blocked", score: 2 },
                  { text: "Yes – generally available and maintained", score: 3 },
                  { text: "Yes – excellent provision with regular checks and replenishment", score: 4 }
                ]
              },
              {
                id: "peq_003",
                text: "Is storage of IV equipment, medications, and supplies secure, organized, and prevents contamination?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – chaotic storage, risk of contamination or errors", score: 1 },
                  { text: "Yes – basic organization but some issues", score: 2 },
                  { text: "Yes – well-organized with good stock control", score: 3 },
                  { text: "Yes – optimal storage systems with FIFO, temperature control, and security", score: 4 }
                ]
              },
              {
                id: "peq_004",
                text: "Are IV infusion pumps, monitors, and other medical devices subject to regular safety checks, maintenance, and calibration?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no maintenance regime", score: 1 },
                  { text: "Yes – some checks but not comprehensive or regular", score: 2 },
                  { text: "Yes – maintenance program mostly followed", score: 3 },
                  { text: "Yes – planned preventive maintenance with full documentation and calibration records", score: 4 }
                ]
              },
              {
                id: "peq_005",
                text: "Are clinical waste and sharps disposal facilities adequate, with sufficient numbers of appropriately sized bins placed at points of use?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – inadequate bins, overfilled, or poorly located", score: 1 },
                  { text: "Yes – basic provision but often insufficient", score: 2 },
                  { text: "Yes – generally adequate with regular collection", score: 3 },
                  { text: "Yes – excellent waste management infrastructure with colour-coded, readily available containers", score: 4 }
                ]
              },
              {
                id: "peq_006",
                text: "Are resuscitation and emergency equipment (oxygen, suction, emergency drugs, defibrillator if applicable) readily available, checked, and within expiry dates?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – equipment unavailable or not maintained", score: 1 },
                  { text: "Yes – equipment present but checks irregular", score: 2 },
                  { text: "Yes – equipment available with regular checks", score: 3 },
                  { text: "Yes – comprehensive emergency equipment with daily checks and immediate replacement of expired items", score: 4 }
                ]
              },
              {
                id: "peq_007",
                text: "Is the physical layout of the clinic conducive to safe IV procedures (adequate space, lighting, patient positioning, access for emergency egress)?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – constraints significantly impact safety", score: 1 },
                  { text: "Yes – layout workable but with limitations", score: 2 },
                  { text: "Yes – good layout supporting safe care", score: 3 },
                  { text: "Yes – purpose-built or optimally adapted spaces for IV therapy", score: 4 }
                ]
              }
            ]
          },
          {
            name: "Documentation & Record Keeping - IV Therapy",
            category: "Documentation",
            description: "Ensures accurate, timely, and complete documentation of IV therapy procedures, observations, and patient records.",
            questions: [
              {
                id: "doc_001",
                text: "Are IV therapy records (prescriptions, administration charts, fluid balance) complete, accurate, and contemporaneous?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – records incomplete or inaccurate", score: 1 },
                  { text: "Yes – some records acceptable but gaps common", score: 2 },
                  { text: "Yes – mostly accurate and timely documentation", score: 3 },
                  { text: "Yes – excellent documentation with clear, complete, real-time entries", score: 4 }
                ]
              },
              {
                id: "doc_002",
                text: "Is there clear documentation of IV site assessments (phlebitis scores, dressing condition, catheter length) at each shift/visit?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no recording of IV site assessments", score: 1 },
                  { text: "Yes – occasional assessments recorded", score: 2 },
                  { text: "Yes – regular assessments documented", score: 3 },
                  { text: "Yes – systematic use of assessment tools recorded at every opportunity", score: 4 }
                ]
              },
              {
                id: "doc_003",
                text: "Are medication administration records (MAR or equivalent) signed promptly after administration, including drug, dose, rate, site, and staff signature?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – signatures absent or backdated", score: 1 },
                  { text: "Yes – some signing but delays common", score: 2 },
                  { text: "Yes – mostly contemporaneous signing", score: 3 },
                  { text: "Yes – real-time electronic or paper records with full details", score: 4 }
                ]
              },
              {
                id: "doc_004",
                text: "Are adverse incidents, complications, or 'never events' related to IV therapy accurately recorded and reported?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – incidents not recorded or deliberately omitted", score: 1 },
                  { text: "Yes – some reporting but significant under-reporting", score: 2 },
                  { text: "Yes – most incidents documented and reported", score: 3 },
                  { text: "Yes – transparent reporting culture with comprehensive documentation", score: 4 }
                ]
              },
              {
                id: "doc_005",
                text: "Are patient consent forms (or documented verbal consent) retained in the patient record for all IV procedures?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – consent not documented", score: 1 },
                  { text: "Yes – some consent documentation but inconsistent", score: 2 },
                  { text: "Yes – most procedures have consent recorded", score: 3 },
                  { text: "Yes – complete and auditable consent trail for all treatments", score: 4 }
                ]
              },
              {
                id: "doc_006",
                text: "Are there clear, up-to-date patient care plans that reflect ongoing IV therapy needs and any changes in condition?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – care plans absent or outdated", score: 1 },
                  { text: "Yes – basic care plans but not reflective of current care", score: 2 },
                  { text: "Yes – care plans mostly current and comprehensive", score: 3 },
                  { text: "Yes – dynamic care plans reviewed daily with patient involvement", score: 4 }
                ]
              }
            ]
          },
          {
            name: "Clinical Effectiveness - IV Therapy",
            category: "Clinical Effectiveness",
            description: "Measures evidence-based practice, outcome monitoring, and continuous improvement in IV therapy delivery.",
            questions: [
              {
                id: "ce_001",
                text: "Are IV practices consistent with current national guidelines (e.g., NICE, NHS England, CDC) and evidence-based protocols?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – practices outdated or not evidence-based", score: 1 },
                  { text: "Yes – partial adherence to guidelines", score: 2 },
                  { text: "Yes – mostly aligned with current evidence", score: 3 },
                  { text: "Yes – fully evidence-based with regular review of guidance updates", score: 4 }
                ]
              },
              {
                id: "ce_002",
                text: "Are there established clinical outcome metrics for IV therapy (e.g., phlebitis rates, infiltration rates, infection rates) that are monitored?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no outcome monitoring", score: 1 },
                  { text: "Yes – some data collected but not analysed", score: 2 },
                  { text: "Yes – outcomes monitored with periodic review", score: 3 },
                  { text: "Yes – comprehensive outcome measurement with trends and improvement targets", score: 4 }
                ]
              },
              {
                id: "ce_003",
                text: "Is there a system for reviewing the effectiveness of IV therapy (e.g., patient outcomes, satisfaction) and implementing changes?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no review or quality improvement activity", score: 1 },
                  { text: "Yes – occasional reviews but limited impact", score: 2 },
                  { text: "Yes – regular reviews with planned improvements", score: 3 },
                  { text: "Yes – continuous quality improvement programme with demonstrated outcomes", score: 4 }
                ]
              },
              {
                id: "ce_004",
                text: "Are clinical audits conducted regularly against these templates or other standards, with findings shared and actions completed?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no clinical audit programme", score: 1 },
                  { text: "Yes – audits undertaken but actions incomplete", score: 2 },
                  { text: "Yes – regular audit cycle with good compliance", score: 3 },
                  { text: "Yes – robust audit programme with evidence of sustained improvement", score: 4 }
                ]
              },
              {
                id: "ce_005",
                text: "Are new treatments, drugs, or technologies introduced into the IV service based on evidence and with appropriate governance approval?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – new practices adopted without review", score: 1 },
                  { text: "Yes – some consideration but informal processes", score: 2 },
                  { text: "Yes – new treatments reviewed through committee/lead", score: 3 },
                  { text: "Yes – formal governance with evidence appraisal, piloting, and full documentation", score: 4 }
                ]
              },
              {
                id: "ce_006",
                text: "Do staff have access to and follow specialist advice (e.g., pharmacists, specialist nurses) when dealing with complex IV therapies?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no access to specialist input", score: 1 },
                  { text: "Yes – access available but rarely sought", score: 2 },
                  { text: "Yes – staff able to access specialist advice when needed", score: 3 },
                  { text: "Yes – multidisciplinary collaboration embedded with easy access to expertise", score: 4 }
                ]
              }
            ]
          },
          {
            name: "Safety & Environment - IV Therapy",
            category: "Environment",
            description: "Assesses the physical environment, emergency preparedness, and occupational health aspects of IV therapy provision.",
            questions: [
              {
                id: "env_001",
                text: "Are clinical areas suitable for IV procedures with adequate space, lighting, temperature control, and infection control features?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – environment unsuitable for safe procedures", score: 1 },
                  { text: "Yes – basic environment but with limitations", score: 2 },
                  { text: "Yes – generally suitable clinical environment", score: 3 },
                  { text: "Yes – purpose-built or optimally adapted spaces with excellent amenities", score: 4 }
                ]
              },
              {
                id: "env_002",
                text: "Is there clear signage and accessibility for patients with reduced mobility, sensory impairments, or other needs?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no accessibility considerations", score: 1 },
                  { text: "Yes – some adaptations but not comprehensive", score: 2 },
                  { text: "Yes – reasonable adjustments in place", score: 3 },
                  { text: "Yes – fully accessible environment meeting all standards (Equality Act)", score: 4 }
                ]
              },
              {
                id: "env_003",
                text: "Are occupational health risks to staff (needlestick injuries, hazardous drug handling, manual handling) properly assessed and controlled?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – staff at significant risk", score: 1 },
                  { text: "Yes – basic risk assessment but controls inadequate", score: 2 },
                  { text: "Yes – risks identified with reasonable controls", score: 3 },
                  { text: "Yes – comprehensive occupational health programme with training and surveillance", score: 4 }
                ]
              },
              {
                id: "env_004",
                text: "Are safety drills (fire, evacuation, major incident) conducted regularly and staff aware of procedures?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no drills or staff unaware", score: 1 },
                  { text: "Yes – occasional drills but not regular or comprehensive", score: 2 },
                  { text: "Yes – regular drills with reasonable participation", score: 3 },
                  { text: "Yes – frequent, realistic drills with full staff participation and debriefing", score: 4 }
                ]
              },
              {
                id: "env_005",
                text: "Is there a business continuity plan that covers IV services in case of emergencies (power failure, supply chain disruption, pandemic)?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no continuity planning", score: 1 },
                  { text: "Yes – basic plan but not tested or specific to IV", score: 2 },
                  { text: "Yes – continuity plan reviewed annually", score: 3 },
                  { text: "Yes – detailed, tested business continuity plan with IV-specific contingencies", score: 4 }
                ]
              }
            ]
          },
          {
            name: "Nutrition & Hydration - IV Therapy",
            category: "Nutrition & Hydration",
            description: "Covers safe prescribing, administration, and monitoring of IV fluids for hydration and nutritional support.",
            questions: [
              {
                id: "nut_001",
                text: "Are IV fluid prescriptions appropriate for patient's clinical condition, fluid balance status, and electrolyte needs?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – inappropriate fluid prescriptions common", score: 1 },
                  { text: "Yes – some prescriptions appropriate but errors occur", score: 2 },
                  { text: "Yes – most prescriptions clinically appropriate", score: 3 },
                  { text: "Yes – all fluid therapy prescribed following assessment and guidelines", score: 4 }
                ]
              },
              {
                id: "nut_002",
                text: "Are infusion rates and total volumes monitored to prevent fluid overload or dehydration?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no monitoring of infusion rate/volume", score: 1 },
                  { text: "Yes – occasional checks, not systematic", score: 2 },
                  { text: "Yes – regular monitoring and adjustment", score: 3 },
                  { text: "Yes – continuous monitoring with automated alerts for deviations", score: 4 }
                ]
              },
              {
                id: "nut_003",
                text: "Are patients receiving parenteral nutrition (PN) managed by appropriately trained staff with dietetic input?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – PN administered without specialist oversight", score: 1 },
                  { text: "Yes – some training but not consistent", score: 2 },
                  { text: "Yes – trained staff with dietetic support available", score: 3 },
                  { text: "Yes – dedicated nutrition team overseeing all PN cases", score: 4 }
                ]
              },
              {
                id: "nut_004",
                text: "Are central venous access devices (if used for parenteral nutrition/vesicant drugs) managed according to maximal sterile barrier precautions and specialist protocols?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – central lines inserted/managed without aseptic technique", score: 1 },
                  { text: "Yes – partial adherence to sterile precautions", score: 2 },
                  { text: "Yes – mostly sterile technique maintained", score: 3 },
                  { text: "Yes – full sterile barrier precautions with chlorhexidine skin prep and ultrasound guidance", score: 4 }
                ]
              },
              {
                id: "nut_005",
                text: "Are electrolyte and blood glucose levels appropriately monitored during IV fluid therapy, especially for high-risk infusions?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no routine monitoring of electrolytes/glucose", score: 1 },
                  { text: "Yes – some monitoring but incomplete", score: 2 },
                  { text: "Yes – regular monitoring according to protocols", score: 3 },
                  { text: "Yes – comprehensive monitoring schedule with rapid response to abnormalities", score: 4 }
                ]
              }
            ]
          },
          {
            name: "Paediatric & Vulnerable Adults - IV Therapy",
            category: "Special Populations",
            description: "Special considerations for IV therapy in children, elderly, and vulnerable adults, covering consent, dosing, and safeguarding.",
            questions: [
              {
                id: "sp_001",
                text: "Are IV doses for children calculated accurately based on weight/body surface area and double-checked by a second clinician?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – weight-based dosing not used or errors common", score: 1 },
                  { text: "Yes – some weight checks but not always", score: 2 },
                  { text: "Yes – most doses calculated correctly with double-check", score: 3 },
                  { text: "Yes – mandatory independent double-check for all paediatric IV medications with calculation verification", score: 4 }
                ]
              },
              {
                id: "sp_002",
                text: "Is parental/guardian consent obtained for children's IV therapy, with age-appropriate explanations to the child?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – consent not properly obtained", score: 1 },
                  { text: "Yes – parent consent but child not included", score: 2 },
                  { text: "Yes – parent consent and child appropriately informed", score: 3 },
                  { text: "Yes – comprehensive consent process respecting Gillick competence and involving child", score: 4 }
                ]
              },
              {
                id: "sp_003",
                text: "Are staff trained and competent in venipuncture/IV access for children, using appropriate equipment (smaller gauges, vein finders)?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – adult techniques used on children", score: 1 },
                  { text: "Yes – some paediatric training but limited", score: 2 },
                  { text: "Yes – most staff trained in paediatric IV techniques", score: 3 },
                  { text: "Yes – dedicated paediatric-trained staff with appropriate equipment", score: 4 }
                ]
              },
              {
                id: "sp_004",
                text: "Are there additional safeguards for vulnerable adults (dementia, learning disabilities) regarding consent and distress minimisation during IV procedures?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – no special considerations for vulnerable patients", score: 1 },
                  { text: "Yes – some awareness but not consistently applied", score: 2 },
                  { text: "Yes – reasonable adjustments made for vulnerable patients", score: 3 },
                  { text: "Yes – comprehensive safeguarding policy with mental capacity assessments and tailored approaches", score: 4 }
                ]
              },
              {
                id: "sp_005",
                text: "Is nutritional support for malnourished or frail patients planned in conjunction with dietitians and considers ethical issues (ANH)?",
                type: "multiple_choice",
                required: true,
                options: [
                  { text: "No – nutrition decisions made without specialist input", score: 1 },
                  { text: "Yes – dietitian input available but not always sought", score: 2 },
                  { text: "Yes – dietitian involved in most complex nutrition cases", score: 3 },
                  { text: "Yes – multi-disciplinary nutrition team with ethical framework for ANH decisions", score: 4 }
                ]
              }
            ]
          }
        ];

        for (const templateData of templates) {
          data.audit_templates.push({
            id: Math.max(...data.audit_templates.map((t: any) => t.id), 0) + 1,
            ...templateData,
            created_at: now,
            updated_at: now
          });
        }

        // Seed sample policies if none exist
        const samplePolicies = [
          {
            title: 'Health and Safety Policy',
            category: 'Health & Safety',
            content: `This Health and Safety Policy outlines our commitment to providing a safe working environment for all staff, patients, and visitors. It covers risk assessments, manual handling, fire safety, and first aid procedures.

Key responsibilities:
- All staff must follow safe working practices
- Report hazards and incidents immediately
- Participate in mandatory training
- Cooperate with risk assessments

The policy is reviewed annually or when significant changes occur.`,
            file_path: null,
            version: '1.0',
            status: 'active',
            created_by: 1,
            created_at: now,
            updated_at: now
          },
          {
            title: 'Data Protection and Confidentiality Policy',
            category: 'Compliance',
            content: `This policy details how we handle patient data in compliance with UK GDPR and the Data Protection Act 2018.

Principles:
- Lawful, fair, and transparent processing
- Data collection for specified, explicit purposes
- Data minimisation - only collect what is necessary
- Accuracy - keep data up to date
- Storage limitation - retain only as long as needed
- Integrity and confidentiality - appropriate security

All staff must complete data protection training and report breaches within 24 hours.`,
            file_path: null,
            version: '1.0',
            status: 'active',
            created_by: 1,
            created_at: now,
            updated_at: now
          },
          {
            title: 'Infection Prevention and Control Policy',
            category: 'Infection Control',
            content: `This infection prevention and control policy sets out the procedures to minimise the risk of infection transmission within the clinic.

Hand Hygiene:
- Perform hand hygiene before and after every patient contact
- Use alcohol-based handrub when hands are not visibly soiled
- Wash with soap and water when hands are visibly dirty

PPE:
- Gloves for any procedure with potential exposure to blood/body fluids
- Aprons/gowns to protect clothing
- Face protection for procedures with splash risk

All incidents of potential exposure must be reported immediately via the incident reporting system.`,
            file_path: null,
            version: '1.0',
            status: 'active',
            created_by: 1,
            created_at: now,
            updated_at: now
          }
        ];

        for (const policyData of samplePolicies) {
          data.policies.push({
            id: Math.max(...data.policies.map((p: any) => p.id), 0) + 1,
            ...policyData
          });
        }

        await this.writeData(data);
        console.log(`✅ Database initialized with seed data (admin password: Lovely1983!) and ${templates.length} CQC IV Drip Clinic audit templates`);
      } else {
        console.log('✅ Database loaded from file');
      }

      this.instance = data;
      this.initialized = true;
      return this.instance;
    } catch (error) {
      console.error('Failed to initialize database:', error);
      throw error;
    }
  }

  private static async writeData(data: DataModel): Promise<void> {
    await fs.writeFile(dbPath, JSON.stringify(data, null, 2), 'utf-8');
  }

  private static ensureInitialized(): void {
    if (!this.initialized) {
      throw new Error('Database not initialized. Call Database.initialize() first.');
    }
  }

  static async insert<T extends TableName>(table: T, record: any): Promise<number> {
    this.ensureInitialized();

    const db = await this.initialize();
    const tableData = db[table] || [];

    const maxId = tableData.length > 0
      ? Math.max(...tableData.map((r: any) => r.id))
      : 0;
    const newRecord = { ...record, id: maxId + 1 };

    db[table] = [...tableData, newRecord];
    await this.writeData(db);

    return newRecord.id;
  }

  static async findById<T extends TableName>(table: T, id: number): Promise<any | undefined> {
    const db = await this.initialize();
    return db[table]?.find((r: any) => r.id === id);
  }

  static async findAll<T extends TableName>(table: T, filters: Record<string, any> = {}): Promise<any[]> {
    const db = await this.initialize();
    let results = db[table] || [];

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        results = results.filter((r: any) => r[key] === value);
      }
    });

    return results;
  }

  static async updateById<T extends TableName>(table: T, id: number, updates: Record<string, any>): Promise<boolean> {
    this.ensureInitialized();

    const db = await this.initialize();
    const tableData = db[table] || [];

    const index = tableData.findIndex((r: any) => r.id === id);
    if (index === -1) return false;

    tableData[index] = { ...tableData[index], ...updates };
    db[table] = tableData;
    await this.writeData(db);

    return true;
  }

  static async deleteById<T extends TableName>(table: T, id: number): Promise<boolean> {
    this.ensureInitialized();

    const db = await this.initialize();
    const tableData = db[table] || [];

    const initialLength = tableData.length;
    db[table] = tableData.filter((r: any) => r.id !== id);
    await this.writeData(db);

    return db[table].length < initialLength;
  }

  static async count(table: TableName, filters: Record<string, any> = {}): Promise<number> {
    const items = await this.findAll(table, filters);
    return items.length;
  }

  static async transaction<T>(callback: () => Promise<T>): Promise<T> {
    this.ensureInitialized();

    const db = await this.initialize();
    const originalData = JSON.parse(JSON.stringify(db));

    try {
      const result = await callback();
      await this.writeData(db);
      return result;
    } catch (error) {
      // Rollback
      Object.assign(db, originalData);
      await this.writeData(db);
      throw error;
    }
  }
}

export { Database };
