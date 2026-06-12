# AYUSHI — Ayurvedic Patient Data Management & Clinical Research System

A complete production-style full-stack web application for Ayurvedic clinics, built as a final-year engineering project.

---

## Project Overview

AYUSHI addresses a core challenge in Ayurvedic clinical research: patient dropout. By providing comprehensive tracking of treatments, follow-ups, and outcomes—combined with AI-powered analytics—it enables data-driven insights for clinical research.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React.js (Vite), Material UI, Recharts, React Router |
| Backend | Node.js, Express.js |
| Database | MySQL (raw SQL, no ORM) |
| Auth | JWT + Email OTP (Nodemailer) |
| AI | Google Gemini API |
| PDF | PDFKit |

---

## Project Structure

```
ayushi/
├── backend/
│   ├── config/
│   │   └── db.js                 # MySQL connection pool
│   ├── controllers/
│   │   ├── authController.js     # Auth logic
│   │   ├── patientController.js  # Patient CRUD
│   │   ├── doctorController.js   # Doctor management
│   │   ├── diseaseController.js  # Disease + intelligence
│   │   ├── treatmentController.js
│   │   ├── followupController.js
│   │   ├── dashboardController.js
│   │   ├── aiController.js       # Gemini AI integration
│   │   └── timelineController.js
│   ├── middleware/
│   │   └── auth.js               # JWT middleware
│   ├── routes/
│   │   ├── auth.js
│   │   ├── patients.js
│   │   ├── doctors.js
│   │   ├── diseases.js
│   │   ├── treatments.js
│   │   ├── followups.js
│   │   ├── dashboard.js
│   │   ├── ai.js
│   │   ├── timeline.js
│   │   └── reports.js
│   ├── sql/
│   │   ├── schema.sql            # All table definitions
│   │   ├── indexes.sql           # Performance indexes
│   │   ├── seed.sql              # 500 patients, 25 doctors, 75 diseases
│   │   └── seed2.sql             # Treatments, followups, timeline, AI reports
│   ├── utils/
│   │   ├── mailer.js             # Nodemailer OTP
│   │   ├── timeline.js           # Timeline event helper
│   │   └── pdfGenerator.js       # PDFKit reports
│   ├── server.js                 # Express app entry
│   ├── package.json
│   └── .env.example
│
└── frontend/
    ├── src/
    │   ├── api/
    │   │   └── axios.js          # Axios with JWT interceptor
    │   ├── components/
    │   │   ├── Layout.jsx        # Sidebar + AppBar
    │   │   ├── PatientFormDialog.jsx
    │   │   ├── TreatmentFormDialog.jsx
    │   │   ├── FollowupFormDialog.jsx
    │   │   └── AIReportCard.jsx
    │   ├── contexts/
    │   │   └── AuthContext.jsx
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   ├── Dashboard.jsx
    │   │   ├── DoctorManagement.jsx
    │   │   ├── DiseaseManagement.jsx
    │   │   ├── PatientList.jsx
    │   │   ├── PatientDetails.jsx
    │   │   ├── TreatmentPage.jsx
    │   │   ├── FollowUpPage.jsx
    │   │   ├── TimelinePage.jsx
    │   │   ├── DiseaseIntelligence.jsx
    │   │   ├── DiseaseDetail.jsx
    │   │   ├── Analytics.jsx
    │   │   ├── AIInsights.jsx
    │   │   ├── Reports.jsx
    │   │   ├── Notifications.jsx
    │   │   └── Profile.jsx
    │   ├── utils/
    │   │   └── theme.js          # MUI green Ayurvedic theme
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## Setup Instructions

### 1. Prerequisites

- Node.js v18+
- MySQL 8.0+
- Google Gemini API key (free at [Google AI Studio](https://aistudio.google.com/))

### 2. Database Setup

```sql
-- In MySQL client:
CREATE DATABASE ayushi_db;
USE ayushi_db;

-- Run SQL files in order:
SOURCE backend/sql/schema.sql;
SOURCE backend/sql/indexes.sql;
SOURCE backend/sql/seed.sql;
SOURCE backend/sql/seed2.sql;
```

### 3. Backend Setup

```bash
cd backend
cp .env.example .env
# Edit .env with your MySQL credentials, email, and Gemini API key

npm install
npm run dev
# API runs at http://localhost:5000
```

### 4. Frontend Setup

```bash
cd frontend
npm install
npm run dev
# App runs at http://localhost:5173
```

---

##  Default Login

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@ayushi.in | Admin@123 |
| Doctor | priya.nair@ayushi.in | Admin@123 |

> **Note:** The hashed password in seed.sql corresponds to `Admin@123`. All seeded users share the same password for demo purposes.

---

##  Features

### Core Modules
- **Patient Management** — Add, edit, search, paginate 500+ patients
- **Treatment Management** — Full treatment lifecycle with medicines (JSON), lifestyle, diet
- **Follow-Up Tracking** — Upcoming and missed follow-up dashboards
- **Patient Timeline** — Automatic event logging with vertical visual timeline
- **Doctor Management** — Enable/disable doctors, performance stats
- **Disease Management** — 75 diseases across 15 categories with accordion view

### Analytics
- **Dashboard** — 5 stat cards, 5 charts (pie, bar, line, horizontal bar)
- **Analytics Page** — Category performance, age/gender distribution, yearly growth, dropout timeline
- **Disease Intelligence** — Per-disease cure rates, patient tables, monthly trends

### AI Features (Google Gemini)
- Clinical Insights — Clinic-wide research analysis
- Patient Summary — Individual patient treatment narrative
- Dropout Risk — Low/Medium/High risk classification
- Disease Intelligence — Deep dive per disease
- Doctor Performance — Individual doctor analytics

### Reports (PDF)
- Patient PDF — Demographics + treatments + followups + timeline
- Clinic PDF — Summary statistics

---

##  Database Design

9 normalized tables with foreign keys and indexes:

```
Users → OTP_Verifications
Users → Patients (created_by)
Patients → Treatments → Followups
Treatments → Diseases
Treatments → Users (doctor)
Patients → Timeline_Events
AI_Reports → Patients, Diseases, Users
Notifications → Users
```

---

##  Seed Data Summary

| Entity | Count |
|--------|-------|
| Admin | 1 |
| Doctors | 25 |
| Disease Categories | 15 |
| Diseases | 75 |
| Patients | 500 |
| Treatments | ~700 |
| Follow-ups | ~2500 |
| Timeline Events | ~5000 |
| AI Reports | ~300 |
| Notifications | ~1000 |

---

##  Important Notes

- **No ORM used** — All DB operations use raw SQL with `mysql2` parameterized queries
- **AI Disclaimer** — All AI features include the mandatory disclaimer: *"AI-generated insights are for analytical and research purposes only and should not be considered medical advice."*
- **Gemini API** — If `GEMINI_API_KEY` is not set, AI features will fail gracefully with an error message
- **Email OTP** — Requires a valid SMTP config. Use Gmail App Password or disable verification for local dev

---

##  Project Context

**College:** BMS College of Engineering (BMSCE), Bangalore  
**Branch:** Computer Science Engineering  
**Project Type:** Final Year Major Project  
**Problem Statement:** Ayurvedic clinics lose clinical research value due to high patient dropout rates. AYUSHI provides structured tracking, timeline documentation, and AI-powered research insights to bridge this gap.

---

*Built with for Ayurvedic clinical research*
