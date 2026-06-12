const db = require('../config/db');

// ── DRUGS MASTER ─────────────────────────────────────────────────────────────
const getAllDrugs = async (req, res) => {
  const { search, category } = req.query;
  try {
    let where = ['d.is_active = 1'];
    let params = [];
    if (search) { where.push('(d.name LIKE ? OR d.category LIKE ? OR d.traditional_use LIKE ?)'); params.push(`%${search}%`,`%${search}%`,`%${search}%`); }
    if (category) { where.push('d.category = ?'); params.push(category); }
    const [drugs] = await db.query(`SELECT d.*,
      COUNT(DISTINCT da.admin_id) as times_prescribed,
      COUNT(DISTINCT da.treatment_id) as treatments_used,
      ROUND(AVG(do2.efficacy_score),1) as avg_efficacy
      FROM Drugs d
      LEFT JOIN Drug_Administrations da ON d.drug_id = da.drug_id
      LEFT JOIN Drug_Outcomes do2 ON da.admin_id = do2.admin_id
      WHERE ${where.join(' AND ')}
      GROUP BY d.drug_id ORDER BY times_prescribed DESC, d.name`, params);
    res.json({ success:true, drugs });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

const getDrugById = async (req,res) => {
  try {
    const [drugs] = await db.query(`SELECT d.*,
      COUNT(DISTINCT da.admin_id) as times_prescribed,
      COUNT(DISTINCT da.treatment_id) as treatments_used,
      COUNT(DISTINCT t.patient_id) as patients_treated,
      ROUND(AVG(do2.efficacy_score),1) as avg_efficacy,
      MIN(do2.efficacy_score) as min_efficacy,
      MAX(do2.efficacy_score) as max_efficacy
      FROM Drugs d
      LEFT JOIN Drug_Administrations da ON d.drug_id=da.drug_id
      LEFT JOIN Drug_Outcomes do2 ON da.admin_id=do2.admin_id
      LEFT JOIN Treatments t ON da.treatment_id=t.treatment_id
      WHERE d.drug_id=?
      GROUP BY d.drug_id`, [req.params.id]);
    if (!drugs.length) return res.status(404).json({ success:false, message:'Drug not found' });

    // Disease breakdown
    const [diseaseBreakdown] = await db.query(`
      SELECT dis.disease_name, dis.category_name,
        COUNT(DISTINCT da.admin_id) as prescriptions,
        ROUND(AVG(do2.efficacy_score),1) as avg_efficacy,
        SUM(CASE WHEN t.status='Cured' THEN 1 ELSE 0 END) as cured,
        COUNT(DISTINCT t.treatment_id) as total_treatments
      FROM Drug_Administrations da
      JOIN Treatments t ON da.treatment_id=t.treatment_id
      JOIN Diseases dis ON t.disease_id=dis.disease_id
      LEFT JOIN Drug_Outcomes do2 ON da.admin_id=do2.admin_id
      WHERE da.drug_id=?
      GROUP BY dis.disease_id ORDER BY prescriptions DESC`, [req.params.id]);

    // Outcomes over time
    const [outcomesTrend] = await db.query(`
      SELECT DATE_FORMAT(do2.assessment_date,'%Y-%m') as month,
        ROUND(AVG(do2.efficacy_score),1) as avg_efficacy,
        COUNT(*) as assessments
      FROM Drug_Outcomes do2
      JOIN Drug_Administrations da ON do2.admin_id=da.admin_id
      WHERE da.drug_id=?
      GROUP BY month ORDER BY month DESC LIMIT 12`, [req.params.id]);

    // Side effects summary
    const [sideEffects] = await db.query(`
      SELECT do2.side_effects, COUNT(*) as frequency
      FROM Drug_Outcomes do2
      JOIN Drug_Administrations da ON do2.admin_id=da.admin_id
      WHERE da.drug_id=? AND do2.side_effects IS NOT NULL AND do2.side_effects != ''
      GROUP BY do2.side_effects ORDER BY frequency DESC LIMIT 10`, [req.params.id]);

    // Recent administrations
    const [administrations] = await db.query(`
      SELECT da.*, p.name as patient_name, p.patient_code, p.age, p.gender,
        dis.disease_name, u.name as doctor_name, t.status as treatment_status,
        do2.efficacy_score, do2.side_effects as outcome_side_effects
      FROM Drug_Administrations da
      JOIN Treatments t ON da.treatment_id=t.treatment_id
      JOIN Patients p ON t.patient_id=p.patient_id
      JOIN Diseases dis ON t.disease_id=dis.disease_id
      JOIN Users u ON t.doctor_id=u.user_id
      LEFT JOIN Drug_Outcomes do2 ON da.admin_id=do2.admin_id
      WHERE da.drug_id=?
      ORDER BY da.created_at DESC LIMIT 50`, [req.params.id]);

    res.json({ success:true, drug:drugs[0], diseaseBreakdown, outcomesTrend:[...outcomesTrend].reverse(), sideEffects, administrations });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

const createDrug = async (req,res) => {
  const { name, category, description, traditional_use } = req.body;
  try {
    const [r] = await db.query('INSERT INTO Drugs(name,category,description,traditional_use) VALUES(?,?,?,?)',[name,category,description,traditional_use]);
    res.status(201).json({ success:true, drugId:r.insertId });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

const updateDrug = async (req,res) => {
  const { name, category, description, traditional_use } = req.body;
  try {
    await db.query('UPDATE Drugs SET name=?,category=?,description=?,traditional_use=? WHERE drug_id=?',[name,category,description,traditional_use,req.params.id]);
    res.json({ success:true });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

// ── DRUG ADMINISTRATIONS ─────────────────────────────────────────────────────
const getAdminsByTreatment = async (req,res) => {
  try {
    const [rows] = await db.query(`
      SELECT da.*, d.name as drug_name, d.category,
        do2.efficacy_score, do2.side_effects as outcome_se, do2.assessment_date
      FROM Drug_Administrations da
      JOIN Drugs d ON da.drug_id=d.drug_id
      LEFT JOIN Drug_Outcomes do2 ON da.admin_id=do2.admin_id
      WHERE da.treatment_id=?
      ORDER BY da.created_at DESC`, [req.params.treatmentId]);
    res.json({ success:true, administrations:rows });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

const addDrugAdmin = async (req,res) => {
  const { treatment_id, drug_id, dosage, frequency, duration_days, start_date, end_date, route, notes } = req.body;
  try {
    const [r] = await db.query(
      'INSERT INTO Drug_Administrations(treatment_id,drug_id,dosage,frequency,duration_days,start_date,end_date,route,notes) VALUES(?,?,?,?,?,?,?,?,?)',
      [treatment_id,drug_id,dosage,frequency,duration_days||null,start_date||null,end_date||null,route||'Oral',notes||null]
    );
    res.status(201).json({ success:true, adminId:r.insertId });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

const updateDrugAdmin = async (req,res) => {
  const { dosage,frequency,duration_days,end_date,notes } = req.body;
  try {
    await db.query('UPDATE Drug_Administrations SET dosage=?,frequency=?,duration_days=?,end_date=?,notes=? WHERE admin_id=?',
      [dosage,frequency,duration_days,end_date,notes,req.params.id]);
    res.json({ success:true });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

// ── DRUG OUTCOMES ─────────────────────────────────────────────────────────────
const addOutcome = async (req,res) => {
  const { admin_id, assessment_date, efficacy_score, side_effects, patient_feedback, doctor_notes } = req.body;
  try {
    const [r] = await db.query(
      'INSERT INTO Drug_Outcomes(admin_id,assessment_date,efficacy_score,side_effects,patient_feedback,doctor_notes) VALUES(?,?,?,?,?,?)',
      [admin_id,assessment_date,efficacy_score,side_effects||null,patient_feedback||null,doctor_notes||null]
    );
    res.status(201).json({ success:true, outcomeId:r.insertId });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

// ── DRUG ANALYTICS ────────────────────────────────────────────────────────────
const getDrugAnalytics = async (req,res) => {
  try {
    // Top drugs by efficacy
    const [topEfficacy] = await db.query(`
      SELECT d.drug_id, d.name, d.category,
        COUNT(DISTINCT da.admin_id) as prescriptions,
        ROUND(AVG(do2.efficacy_score),1) as avg_efficacy,
        COUNT(DISTINCT do2.outcome_id) as outcomes_recorded
      FROM Drugs d
      JOIN Drug_Administrations da ON d.drug_id=da.drug_id
      JOIN Drug_Outcomes do2 ON da.admin_id=do2.admin_id
      WHERE d.is_active=1
      GROUP BY d.drug_id
      HAVING outcomes_recorded >= 1
      ORDER BY avg_efficacy DESC LIMIT 10`);

    // Most prescribed
    const [mostPrescribed] = await db.query(`
      SELECT d.drug_id, d.name, d.category,
        COUNT(da.admin_id) as prescriptions,
        COUNT(DISTINCT t.patient_id) as patients
      FROM Drugs d
      JOIN Drug_Administrations da ON d.drug_id=da.drug_id
      JOIN Treatments t ON da.treatment_id=t.treatment_id
      WHERE d.is_active=1
      GROUP BY d.drug_id ORDER BY prescriptions DESC LIMIT 10`);

    // Efficacy by category
    const [byCategory] = await db.query(`
      SELECT d.category,
        COUNT(DISTINCT da.admin_id) as prescriptions,
        ROUND(AVG(do2.efficacy_score),1) as avg_efficacy,
        COUNT(DISTINCT d.drug_id) as drug_count
      FROM Drugs d
      JOIN Drug_Administrations da ON d.drug_id=da.drug_id
      LEFT JOIN Drug_Outcomes do2 ON da.admin_id=do2.admin_id
      WHERE d.is_active=1
      GROUP BY d.category ORDER BY avg_efficacy DESC`);

    // Drug-disease matrix (top combos)
    const [drugDisease] = await db.query(`
      SELECT d.name as drug_name, dis.disease_name,
        COUNT(da.admin_id) as prescriptions,
        ROUND(AVG(do2.efficacy_score),1) as avg_efficacy,
        SUM(CASE WHEN t.status='Cured' THEN 1 ELSE 0 END) as cured_cases
      FROM Drug_Administrations da
      JOIN Drugs d ON da.drug_id=d.drug_id
      JOIN Treatments t ON da.treatment_id=t.treatment_id
      JOIN Diseases dis ON t.disease_id=dis.disease_id
      LEFT JOIN Drug_Outcomes do2 ON da.admin_id=do2.admin_id
      GROUP BY da.drug_id, t.disease_id
      HAVING prescriptions >= 1
      ORDER BY avg_efficacy DESC, prescriptions DESC LIMIT 20`);

    // Side effects frequency
    const [sideEffects] = await db.query(`
      SELECT d.name as drug_name, do2.side_effects,
        COUNT(*) as reports
      FROM Drug_Outcomes do2
      JOIN Drug_Administrations da ON do2.admin_id=da.admin_id
      JOIN Drugs d ON da.drug_id=d.drug_id
      WHERE do2.side_effects IS NOT NULL AND do2.side_effects!=''
      GROUP BY da.drug_id, do2.side_effects
      ORDER BY reports DESC LIMIT 15`);

    // Overall stats
    const [overall] = await db.query(`
      SELECT
        COUNT(DISTINCT d.drug_id) as total_drugs,
        COUNT(DISTINCT da.admin_id) as total_prescriptions,
        COUNT(DISTINCT do2.outcome_id) as outcomes_recorded,
        ROUND(AVG(do2.efficacy_score),1) as overall_avg_efficacy,
        COUNT(DISTINCT da.treatment_id) as treatments_with_drugs
      FROM Drugs d
      LEFT JOIN Drug_Administrations da ON d.drug_id=da.drug_id
      LEFT JOIN Drug_Outcomes do2 ON da.admin_id=do2.admin_id`);

    res.json({ success:true, topEfficacy, mostPrescribed, byCategory, drugDisease, sideEffects, overall:overall[0] });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

// ── AI DRUG INTELLIGENCE ──────────────────────────────────────────────────────
const generateDrugAI = async (req,res) => {
  const { drugId } = req.params;
  try {
    const [drugs] = await db.query('SELECT * FROM Drugs WHERE drug_id=?',[drugId]);
    if (!drugs.length) return res.status(404).json({ success:false, message:'Drug not found' });
    const drug = drugs[0];

    const [stats] = await db.query(`
      SELECT COUNT(DISTINCT da.admin_id) as prescriptions,
        COUNT(DISTINCT t.patient_id) as patients,
        ROUND(AVG(do2.efficacy_score),1) as avg_efficacy,
        SUM(CASE WHEN t.status='Cured' THEN 1 ELSE 0 END) as cured,
        SUM(CASE WHEN t.status='Left Treatment' THEN 1 ELSE 0 END) as dropout
      FROM Drug_Administrations da
      JOIN Treatments t ON da.treatment_id=t.treatment_id
      LEFT JOIN Drug_Outcomes do2 ON da.admin_id=do2.admin_id
      WHERE da.drug_id=?`,[drugId]);

    const [diseases] = await db.query(`
      SELECT dis.disease_name, COUNT(*) as cases, ROUND(AVG(do2.efficacy_score),1) as efficacy
      FROM Drug_Administrations da
      JOIN Treatments t ON da.treatment_id=t.treatment_id
      JOIN Diseases dis ON t.disease_id=dis.disease_id
      LEFT JOIN Drug_Outcomes do2 ON da.admin_id=do2.admin_id
      WHERE da.drug_id=? GROUP BY dis.disease_id ORDER BY cases DESC LIMIT 8`,[drugId]);

    const [sideEffects] = await db.query(`
      SELECT side_effects, COUNT(*) as count FROM Drug_Outcomes do2
      JOIN Drug_Administrations da ON do2.admin_id=da.admin_id
      WHERE da.drug_id=? AND side_effects IS NOT NULL AND side_effects!=''
      GROUP BY side_effects ORDER BY count DESC LIMIT 5`,[drugId]);

    const [dosages] = await db.query(`
      SELECT dosage, frequency, COUNT(*) as count
      FROM Drug_Administrations WHERE drug_id=?
      GROUP BY dosage,frequency ORDER BY count DESC LIMIT 5`,[drugId]);

    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model:'gemini-pro' });

    const prompt = `You are an Ayurvedic clinical research analyst. Analyze this drug's clinical data and generate a comprehensive research report.

DRUG: ${drug.name}
CATEGORY: ${drug.category}
TRADITIONAL USE: ${drug.traditional_use}
DESCRIPTION: ${drug.description}

CLINICAL DATA FROM AYUSHI SYSTEM:
- Total Prescriptions: ${stats[0].prescriptions}
- Patients Treated: ${stats[0].patients}
- Average Efficacy Score: ${stats[0].avg_efficacy}/100
- Cured Cases: ${stats[0].cured}
- Dropout Cases: ${stats[0].dropout}

DISEASE APPLICATIONS:
${diseases.map(d=>`- ${d.disease_name}: ${d.cases} cases, avg efficacy ${d.efficacy}/100`).join('\n')}

MOST COMMON DOSAGES:
${dosages.map(d=>`- ${d.dosage} ${d.frequency} (${d.count} times)`).join('\n')}

REPORTED SIDE EFFECTS:
${sideEffects.length ? sideEffects.map(s=>`- ${s.side_effects} (${s.count} reports)`).join('\n') : 'No significant side effects reported'}

Generate a professional Ayurvedic drug research report covering:
1. **Drug Overview** — Traditional and modern understanding
2. **Clinical Efficacy Analysis** — Based on the data above
3. **Disease-wise Performance** — Which conditions respond best
4. **Optimal Dosage Patterns** — From observed data
5. **Safety Profile** — Side effects analysis
6. **Research Insights** — Key findings from this dataset
7. **Recommendations** — For clinical practice and future research

Format as a professional markdown research report. Be specific with the numbers.
Note at the end: This is AI-generated analysis for research purposes only. Not medical advice.`;

    const result = await model.generateContent(prompt);
    const reportText = result.response.text();

    await db.query(
      'INSERT INTO AI_Reports(generated_by,report_type,report_title,report_text) VALUES(?,?,?,?)',
      [req.user.userId,'clinical_insights',`Drug Research: ${drug.name}`,reportText]
    );

    res.json({ success:true, report:{ report_text:reportText, drug, stats:stats[0] } });
  } catch(err) {
    console.error('Drug AI error:', err.message);
    res.status(500).json({ success:false, message:'AI generation failed: '+err.message });
  }
};

const getDrugCategories = async (req,res) => {
  try {
    const [cats] = await db.query('SELECT DISTINCT category, COUNT(*) as count FROM Drugs WHERE is_active=1 GROUP BY category ORDER BY count DESC');
    res.json({ success:true, categories:cats });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
};

module.exports = {
  getAllDrugs, getDrugById, createDrug, updateDrug, getDrugCategories,
  getAdminsByTreatment, addDrugAdmin, updateDrugAdmin,
  addOutcome, getDrugAnalytics, generateDrugAI
};
