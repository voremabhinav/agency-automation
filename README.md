<div align="center">

# ⚡ Agency Automation
### Autonomous AI Lead Ingestion, Scoring & HR Operations Portal

[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![Flask](https://img.shields.io/badge/Flask-REST_API-000000?style=for-the-badge&logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![React](https://img.shields.io/badge/React-Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![MySQL](https://img.shields.io/badge/MySQL-Database-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Gemini AI](https://img.shields.io/badge/Gemini_AI-GenAI_SDK-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![scikit-learn](https://img.shields.io/badge/ML-RandomForest-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)](https://scikit-learn.org/)

*Turning raw client inbox inquiries into scored leads, personalized responses, and tracked agency projects—in seconds.*

[Overview](#-overview) • [Architecture](#-system-architecture) • [Key Features](#-key-features) • [Project Structure](#-project-structure) • [Quick Start](#-quick-start) • [API Reference](#-api-reference)

</div>

---

## 🎯 Overview

Digital agencies lose hours every week manually reading client inquiry emails, qualifying budgets, drafting repetitive replies, and updating project trackers. **Agency Automation** streamlines this entire lifecycle into a single human-in-the-loop workflow:

| Manual Agency Workflow | With Agency Automation |
| :--- | :--- |
| Reading and sorting raw client emails by hand | **One-click IMAP sync** pulls unread inquiries automatically |
| Guessing lead quality and budget feasibility | **Hybrid AI + ML pipeline** extracts scope & scores conversion odds |
| Writing custom follow-up emails from scratch | **Gemini AI** drafts personalized, context-aware responses |
| Scattered spreadsheets for approvals & progress | **JWT-secured HR Portal** unifies approvals, rejections & live tracking |

---

## 🏗 System Architecture

```mermaid
flowchart TD
    A[📩 Gmail Inbox - Unread Inquiries] -->|IMAP SSL| B[⚙️ Flask API: /api/fetch-emails]
    
    subgraph AI_Pipeline [Hybrid Intelligence Engine - pipeline.py]
        B --> C[✨ Gemini AI: Entity Extraction & Draft Reply]
        B --> D[🧠 spaCy NLP: Requirements & Tech Stack]
        B --> E[🌲 RandomForest ML: Lead Quality Score]
    end

    C & D & E --> F[(🗄️ MySQL Database)]
    F <-->|REST + JWT Auth| G[🖥️ React + Vite HR Dashboard]

    G -->|Approve & Auto-Reply| H[📤 Gmail SMTP Dispatch]
    G -->|Approve & Auto-Reply| I[💬 Node.js WhatsApp Bridge]
    G -->|Reject| J[📊 Live Chart Analytics Update]
    G -->|Track Milestones| K[📈 Progress Tracking Module]
```

---

## ✨ Key Features

### 1. 📥 Real-Time Gmail Ingestion (`email_fetcher.py`)
* Connects directly to Gmail via **IMAP SSL** (`UNSEEN` filter) to ingest incoming client leads on demand.
* Includes a resilient fallback inquiry payload so demos and offline testing run uninterrupted even when the inbox has zero unread emails.

### 2. 🧠 Three-Stage AI, NLP & ML Scoring (`pipeline.py`)
* **Generative Extraction (Gemini):** Parses unstructured email bodies into clean JSON (`client_name`, `client_email`, `client_phone`, `company`, `budget`, `timeline_urgency`, and `suggested_reply`) with automatic model fallback (`gemini-3.6-flash` → `gemini-3.7-flash` → `gemini-2.5-flash`).
* **Rule-Based NLP (`spaCy`):** Uses `en_core_web_sm` matcher patterns to extract functional project requirements and proper-noun technology stacks.
* **Predictive Lead Scoring (`lead_scorer_model.pkl`):** Scores each inquiry using a pre-trained **RandomForest** classifier trained on engagement, budget, and scope signals.

### 3. 🛡️ JWT-Secured HR & Admin Command Center (`HRDashboard.jsx`)
* Role-based authentication (`HR` / `ADMIN`) backed by `PyJWT`.
* Real-time KPI summary cards (**Total Leads**, **Pending Review**, **Employees**, **Admins**) paired with a live **Chart.js** status distribution doughnut chart.

### 4. ✅ Human-in-the-Loop Approval & Multi-Channel Dispatch (`LeadApprovalButton.jsx`)
* **Approve & Auto-Reply:** Updates lead status to `APPROVED` in MySQL and automatically emails the Gemini-generated draft via **Gmail SMTP** (`auto_replies.py`), with optional WhatsApp preview delivery via the Node.js Express bridge.
* **Reject:** Marks low-fit inquiries as `REJECTED`, updates dashboard analytics immediately, and clears the card from the active review queue.

### 5. 📈 End-to-End Progress Tracking (`ProgressTracking.jsx`)
* Seamlessly transitions approved leads into active tracked projects (`NEW` → `IN_PROGRESS` → `COMPLETED`) with real-time completion percentage updates saved to MySQL.

---

## 📁 Project Structure

```text
agency-automation/
├── app.py                      # Main Flask application, CORS config & core API routes
├── pipeline.py                 # Hybrid Gemini AI + spaCy NLP + RandomForest scoring engine
├── email_fetcher.py            # Gmail IMAP SSL reader for unread client inquiries
├── auto_replies.py             # Gmail SMTP email sender & Node.js WhatsApp bridge client
├── db.py                       # MySQL connection helper & database persistence
├── lead_scorer_model.pkl       # Pre-trained RandomForest lead qualification model
├── routes/
│   ├── admin_routes.py         # JWT auth, dashboard analytics, lead approval/rejection & HR ops
│   ├── lead_routes.py          # Lead management endpoints
│   └── notification_routes.py  # Internal employee notification routes
├── backend/                    # Node.js / Express microservice for WhatsApp Web automation
└── frontend/                   # React + Vite single-page application
    └── src/
        ├── App.jsx             # Auth state, role routing & HR/Progress tab navigation
        └── components/
            ├── Login.jsx               # JWT login portal
            ├── HRDashboard.jsx         # KPI cards, Chart.js analytics & live email sync
            ├── LeadApprovalButton.jsx  # Approve/Reject actions with live UI refresh
            └── ProgressTracking.jsx    # Interactive project milestone & percentage tracker
```

---

## 🚀 Quick Start

### 1. Prerequisites
* **Python** 3.10+
* **Node.js** 18+
* **MySQL** 8.0+

### 2. Backend Setup (Flask + AI Engine)
```bash
# Clone the repository
git clone [https://github.com/voremabhinav/agency-automation.git](https://github.com/voremabhinav/agency-automation.git)
cd agency-automation

# Create and activate virtual environment
python -m venv .venv
source .venv/bin/activate        # Windows PowerShell: .venv\Scripts\Activate.ps1

# Install dependencies & NLP model
pip install -r requirements.txt
python -m spacy download en_core_web_sm
```

Create a `.env` file in the project root:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=agency_automation
DB_PORT=3306

GOOGLE_API_KEY=your_gemini_api_key
EMAIL_USERNAME=your_gmail@gmail.com
EMAIL_PASSWORD=your_16_char_gmail_app_password
JWT_SECRET=your_super_secret_jwt_key
```

Start the Flask server (`http://localhost:5000`):
```bash
python app.py
```

### 3. Frontend Setup (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser to launch the portal.

---

## 🔌 API Reference

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/admin/login` | Public | Authenticates HR/Admin credentials and issues a 24h JWT |
| `GET` | `/api/admin/dashboard` | `HR`, `ADMIN` | Fetches aggregated lead and employee KPIs for charts |
| `POST` | `/api/fetch-emails` | Public | Pulls unread Gmail messages, runs AI/ML pipeline & saves to MySQL |
| `GET` | `/api/leads` | Public | Returns all leads ordered by most recent |
| `POST` | `/api/leads/approve` | `HR`, `ADMIN` | Marks lead `APPROVED` and dispatches Gmail SMTP / WhatsApp reply |
| `POST` | `/api/leads/reject` | `HR`, `ADMIN` | Marks lead `REJECTED` and updates dashboard metrics |
| `GET` / `PUT` | `/api/progress` | Public | Lists active projects and persists completion slider updates |