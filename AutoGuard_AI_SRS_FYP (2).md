# AutoGuard AI
## Software Requirements Specification (SRS)
### Version 1.0 | April 2026
### BS Software Engineering — Final Year Project

---

| **Document Control** | |
|---|---|
| **Project Title** | AutoGuard AI — Intelligent Vehicle Health Monitoring System |
| **Document Type** | Software Requirements Specification (SRS) |
| **Version** | 1.0 |
| **Date** | April 2026 |
| **Program** | BS Software Engineering |
| **Status** | Final — For University Submission |

---

## TABLE OF CONTENTS

1. Introduction
2. Overall System Description
3. User Roles and Permissions
4. Functional Requirements
5. Non-Functional Requirements
6. System Architecture
7. External Interface Requirements
8. Use Case Specifications
9. Data Requirements
10. Design Constraints
11. Appendices

---

# SECTION 1 — INTRODUCTION

## 1.1 Purpose

This Software Requirements Specification defines the complete functional and non-functional requirements for AutoGuard AI, a real-time vehicle health monitoring and intelligent fault diagnosis system. This document serves as the authoritative reference for system design, development, testing, and evaluation by the development team, university supervisor, and external examiners.

## 1.2 Project Overview

AutoGuard AI is a web-based digital twin platform that connects to a vehicle's On-Board Diagnostics (OBD-II) interface via a low-cost Bluetooth/WiFi adapter and provides real-time monitoring of engine health parameters. The system applies machine learning anomaly detection to identify developing faults, translates technical fault codes into plain English explanations, and — critically — calculates how far a driver can safely drive given the current fault condition, displaying available help within that radius on a live map.

The system addresses three core problems that no existing automotive application fully solves:

**Problem 1 — Ignorance:** When a dashboard warning light activates, the overwhelming majority of drivers do not understand what it means, how serious it is, or whether they can continue driving.

**Problem 2 — Panic and poor decisions:** Without quantified guidance, drivers either ignore serious warnings (risking engine damage or accident) or unnecessarily stop on motorways for minor issues.

**Problem 3 — Mechanic exploitation:** Without diagnostic knowledge, drivers cannot verify whether a mechanic's diagnosis is accurate or the repair quote is fair.

AutoGuard AI solves all three problems through real-time sensor monitoring, intelligent fault explanation, and the core innovation: the Safe Drive Radius Calculator.

## 1.3 Scope

AutoGuard AI covers the following capabilities:

- Real-time reading and display of 8 OBD-II sensor channels from any compatible vehicle
- Machine learning-based anomaly detection on live sensor streams
- Automatic Diagnostic Trouble Code (DTC) detection with plain language explanation
- Safe Drive Radius calculation and map visualization when faults are detected
- Nearest help location display (mechanics, petrol stations, safe stops) within the safe radius
- Historical sensor data logging, trend analysis, and report generation
- Role-based access for Driver, Mechanic, and Administrator users
- Pre-Diagnostic data snapshot for use when visiting a mechanic

**Out of Scope for This Version:**
- Mobile application (web-only)
- Pre-Trip Health Score system (Post-FYP Phase 2)
- Emergency SMS/WhatsApp broadcast (Post-FYP Phase 2)
- AI-powered conversational fault explanation (Post-FYP Phase 2 upgrade)
- Mechanic marketplace and rating system (Post-FYP Phase 3)
- Fleet management module (Post-FYP Phase 3)

## 1.4 Definitions and Acronyms

| Term | Definition |
|---|---|
| OBD-II | On-Board Diagnostics Version 2 — a standardized vehicle diagnostics interface mandated on all cars manufactured after 1996 |
| DTC | Diagnostic Trouble Code — a standardized alphanumeric fault code stored by the vehicle's ECU (e.g., P0128) |
| ECU | Engine Control Unit — the vehicle's onboard computer that monitors and controls engine functions |
| ELM327 | The most common OBD-II adapter chipset — available as Bluetooth or WiFi variants |
| PID | Parameter ID — a standardized OBD-II code requesting a specific sensor reading |
| Safe Drive Radius | The calculated maximum distance a vehicle can be driven safely given the current fault condition and sensor change rate |
| Digital Twin | A real-time software model mirroring the state of a physical system |
| Isolation Forest | A machine learning algorithm for anomaly detection based on random partitioning of data |
| JWT | JSON Web Token — a stateless authentication standard |
| KPI | Key Performance Indicator — a summary metric displayed on the dashboard |

## 1.5 Technology Stack

| Component | Technology | Cost |
|---|---|---|
| Backend | Python FastAPI | Free (open source) |
| Frontend | React.js + Tailwind CSS | Free (open source) |
| Database | PostgreSQL | Free (open source) |
| Charts | Chart.js | Free (open source) |
| Maps | Leaflet.js + OpenStreetMap | Free (no API key required) |
| OBD-II Interface | python-obd library | Free (open source) |
| ML Anomaly Detection | scikit-learn (Isolation Forest) | Free (open source) |
| DTC Database | Local JSON / PostgreSQL table | Free (open-source DTC databases) |
| Hardware Adapter | ELM327 Bluetooth/WiFi OBD-II | ~Rs. 2,000–4,000 (one-time) |
| Containerization | Docker | Free |
| **Total Software Cost** | | **Rs. 0** |

---

# SECTION 2 — OVERALL SYSTEM DESCRIPTION

## 2.1 System Context

AutoGuard AI operates as a localhost/LAN web application accessible from any browser on the same network. The physical data flow is:

```
Vehicle ECU
    ↓ (OBD-II Port)
ELM327 Bluetooth/WiFi Adapter
    ↓ (Bluetooth/WiFi)
Python OBD Reader (on host machine)
    ↓ (Internal function call)
FastAPI Backend
    ↓ (WebSocket + REST API)
React.js Frontend (Browser)
    ↓ (Leaflet.js)
OpenStreetMap (Maps, no API key)
```

## 2.2 The Five Core Subsystems

| Subsystem | Function | Key Technology |
|---|---|---|
| **OBD-II Data Engine** | Reads live sensor data from the vehicle every 1–2 seconds via the ELM327 adapter | python-obd library |
| **Anomaly Detection Engine** | Applies Isolation Forest ML model to detect abnormal sensor readings in <500ms | scikit-learn |
| **DTC Fault Explainer** | Translates raw fault codes and anomaly patterns into plain English using a local DTC database | JSON/PostgreSQL lookup |
| **Safe Drive Radius Calculator** | Computes safe driving distance from sensor rate-of-change and renders map with help locations | Math formula + Leaflet.js + OpenStreetMap |
| **Data Storage & Reporting** | Logs all readings, anomalies, and faults with timestamp; generates PDF/CSV reports | PostgreSQL + ReportLab |

## 2.3 The 8 Monitored Sensors

| # | Sensor Name | OBD-II PID | Unit | Normal Range | Critical Threshold |
|---|---|---|---|---|---|
| 1 | Engine Coolant Temperature | 0x05 | °C | 80–105 | >110°C |
| 2 | Engine Oil Pressure | 0x0C (derived) | PSI | 25–65 | <20 PSI |
| 3 | Engine RPM | 0x0C | RPM | 600–6,000 | >6,500 |
| 4 | Vehicle Speed | 0x0D | km/h | 0–180 | >200 |
| 5 | Engine Load | 0x04 | % | 0–85 | >95% |
| 6 | Intake Air Temperature | 0x0F | °C | 15–50 | >60°C |
| 7 | Mass Air Flow Rate | 0x10 | g/s | 2–25 | <1.5 or >30 |
| 8 | Battery Voltage | 0x42 | V | 12.5–14.8 | <11.8 or >15.5 |

## 2.4 Deployment Context

- Deployment: Localhost / LAN (http://localhost:3000 frontend, http://localhost:8000 backend API)
- Primary target resolution: 1920×1080, minimum 1366×768
- Browser: Chrome, Firefox, Edge (modern browsers)
- Mobile: Out of scope for this version
- OBD-II adapter: ELM327 Bluetooth (paired to host machine) or WiFi

---

# SECTION 3 — USER ROLES AND PERMISSIONS

## 3.1 Role Definitions

| Role | Who | Access Level |
|---|---|---|
| **Driver** | Vehicle owner — primary user | Dashboard, Fault Explainer, Safe Drive Radius, History, Reports |
| **Mechanic** | Workshop technician — reads pre-diagnostic data | Read-only diagnostic view, vehicle sensor history, DTC codes |
| **Administrator** | System admin — manages users and system config | All features + User Management, Sensor Threshold Config, Audit Log |

## 3.2 Navigation Access by Role

| Screen | Driver | Mechanic | Admin |
|---|---|---|---|
| Real-Time Dashboard | ✅ | ✅ Read-only | ✅ |
| Safe Drive Radius Map | ✅ | ✅ | ✅ |
| Fault Explainer | ✅ | ✅ | ✅ |
| Sensor History | ✅ | ✅ | ✅ |
| Reports | ✅ | ✅ | ✅ |
| Admin Panel | ❌ | ❌ | ✅ |
| User Management | ❌ | ❌ | ✅ |

---

# SECTION 4 — FUNCTIONAL REQUIREMENTS

Functional requirements are organized by module. Each requirement carries a unique ID, priority level (HIGH / MEDIUM / LOW), and source rationale.

---

## MODULE 1: AUTHENTICATION & USER MANAGEMENT

| ID | Requirement | Priority |
|---|---|---|
| FR-AUTH-01 | The system shall provide a login screen requiring username and password | HIGH |
| FR-AUTH-02 | The system shall issue a JWT token upon successful authentication, valid for 8 hours | HIGH |
| FR-AUTH-03 | The system shall enforce role-based access control at both API and UI levels | HIGH |
| FR-AUTH-04 | The system shall display an error message for invalid credentials without revealing which field is wrong | HIGH |
| FR-AUTH-05 | The system shall automatically redirect unauthenticated users to the login page | HIGH |
| FR-AUTH-06 | Administrators shall be able to create, edit, deactivate, and reset passwords for user accounts | HIGH |
| FR-AUTH-07 | The system shall log all login attempts (successful and failed) with timestamp and IP address | MEDIUM |

---

## MODULE 2: OBD-II DATA ENGINE

| ID | Requirement | Priority |
|---|---|---|
| FR-OBD-01 | The system shall connect to the vehicle ECU via an ELM327 OBD-II adapter over Bluetooth or WiFi using the python-obd library | HIGH |
| FR-OBD-02 | The system shall poll all 8 sensor PIDs at a minimum frequency of once per 2 seconds | HIGH |
| FR-OBD-03 | The system shall handle OBD-II connection loss gracefully — display "Adapter Disconnected" status and attempt automatic reconnection every 5 seconds | HIGH |
| FR-OBD-04 | The system shall stream live sensor readings to the frontend via WebSocket | HIGH |
| FR-OBD-05 | The system shall persist all sensor readings to the PostgreSQL database with a UTC timestamp | HIGH |
| FR-OBD-06 | If a sensor PID is not supported by the connected vehicle, the system shall mark that sensor as "Unsupported" rather than displaying an error | MEDIUM |
| FR-OBD-07 | The system shall display the OBD-II adapter connection status at all times in the header bar | HIGH |

---

## MODULE 3: REAL-TIME DASHBOARD

| ID | Requirement | Priority |
|---|---|---|
| FR-DASH-01 | The dashboard shall display 8 KPI summary cards, one per sensor, showing current value, unit, status badge (NORMAL/WARNING/CRITICAL), and trend arrow | HIGH |
| FR-DASH-02 | The dashboard shall display 8 real-time line charts, one per sensor, updating every 2 seconds | HIGH |
| FR-DASH-03 | Each chart shall display a green safe zone band between the sensor's normal min and max thresholds | HIGH |
| FR-DASH-04 | Each chart shall display red danger zone bands above and below critical thresholds | HIGH |
| FR-DASH-05 | Anomaly points on charts shall be marked with a red dot marker | HIGH |
| FR-DASH-06 | The dashboard shall display a Global Vehicle Status indicator in the header: NORMAL (green) / WARNING (yellow) / CRITICAL (red, pulsing) | HIGH |
| FR-DASH-07 | The dashboard shall include a scrollable Live Alert Feed showing the last 20 anomaly events with sensor name, value, severity, and timestamp | HIGH |
| FR-DASH-08 | The system shall provide a time range toggle for charts: Last 1 min / 5 min / 15 min / 1 hour | MEDIUM |
| FR-DASH-09 | CRITICAL severity KPI cards shall display a pulsing red border animation | HIGH |
| FR-DASH-10 | The dashboard shall display the current anomaly rate metric: "X anomalies/hour" | MEDIUM |

---

## MODULE 4: ANOMALY DETECTION ENGINE

| ID | Requirement | Priority |
|---|---|---|
| FR-ML-01 | The system shall apply an Isolation Forest model to evaluate every incoming sensor reading within 500ms | HIGH |
| FR-ML-02 | The system shall classify each anomaly into three severity levels: LOW / MEDIUM / CRITICAL based on deviation magnitude from the normal operating range | HIGH |
| FR-ML-03 | The system shall assign a confidence score (0–100%) to each detected anomaly | HIGH |
| FR-ML-04 | The system shall persist all detected anomalies to the database with: sensor name, anomalous value, expected range, severity, confidence score, and UTC timestamp | HIGH |
| FR-ML-05 | The Isolation Forest model shall be pre-trained on a baseline dataset of normal vehicle sensor readings before deployment | HIGH |
| FR-ML-06 | The system shall generate a recommendation for each detected anomaly based on a rule lookup table (e.g., "Coolant Temperature > 110°C → Reduce speed and check coolant level immediately") | HIGH |
| FR-ML-07 | The anomaly detection engine shall continue operating during OBD-II reconnection attempts, flagging a "Signal Lost" anomaly type | MEDIUM |

---

## MODULE 5 (INNOVATION 1) — SAFE DRIVE RADIUS CALCULATOR

**This is the primary innovation of AutoGuard AI.** This module activates whenever a WARNING or CRITICAL anomaly is detected and answers the question every driver faces: *"How far can I safely drive with this problem?"*

### 5.1 Core Calculation Logic

The Safe Drive Radius is computed using the following algorithm:

```
1. Rate of Change = (Current_Sensor_Value - Value_60s_ago) / 60
   → Unit: sensor_unit per second

2. If Rate_of_Change > 0 (worsening condition):
   Time_to_Critical = (Critical_Threshold - Current_Value) / Rate_of_Change
   → Unit: seconds

3. If Rate_of_Change ≤ 0 (stable or improving):
   Safe_Radius = 50 km (default safe distance for stable faults)

4. Safe_Distance = Time_to_Critical × Current_Speed (from OBD-II Speed PID)
   → Unit: meters → converted to kilometers

5. Safe_Radius = Safe_Distance × 0.75 (25% safety buffer applied)

6. Minimum Safe_Radius = 0.5 km (always show at least nearest help)
   Maximum Safe_Radius = 50 km (cap for non-critical faults)
```

### 5.2 Safe Drive Radius Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-SDR-01 | The system shall activate the Safe Drive Radius module automatically when any sensor reaches WARNING or CRITICAL severity | HIGH |
| FR-SDR-02 | The system shall calculate the Safe Drive Radius using the algorithm defined in Section 5.1, updating every 10 seconds as sensor values change | HIGH |
| FR-SDR-03 | The system shall display the Safe Drive Radius as a colored circle overlay on a Leaflet.js + OpenStreetMap map, centered on the vehicle's current GPS coordinates | HIGH |
| FR-SDR-04 | The map shall display the calculated radius in both kilometers and estimated minutes at current speed: e.g., "4.2 km / ~6 minutes at current speed" | HIGH |
| FR-SDR-05 | The system shall query OpenStreetMap's Overpass API to retrieve mechanics, petrol stations, and parking areas within the Safe Drive Radius | HIGH |
| FR-SDR-06 | Retrieved help locations shall be displayed as categorized map markers: 🔧 (mechanic), ⛽ (petrol station), 🅿️ (safe stop) | HIGH |
| FR-SDR-07 | Each help location marker shall display a popup on click: name, address, distance from current location, estimated drive time | HIGH |
| FR-SDR-08 | Help locations shall be filtered by fault type: coolant/oil faults → show mechanics; fuel-related faults → show petrol stations first | MEDIUM |
| FR-SDR-09 | The radius circle shall be color-coded by severity: GREEN (>20 km radius, stable fault), YELLOW (5–20 km, warning), RED (<5 km, critical) | HIGH |
| FR-SDR-10 | The Safe Drive Radius screen shall display the triggering fault prominently above the map: sensor name, current value, threshold, severity badge | HIGH |
| FR-SDR-11 | The system shall provide a "Recalculate" button to refresh the radius manually | MEDIUM |
| FR-SDR-12 | The system shall handle the case where vehicle speed = 0 km/h (stationary vehicle) by displaying time-to-critical in minutes rather than distance | HIGH |
| FR-SDR-13 | The system shall display a persistent disclaimer: "Safe Drive Radius is an estimate only. Stop the vehicle if you feel unsafe regardless of the displayed radius." | HIGH |
| FR-SDR-14 | If GPS coordinates are unavailable, the system shall display the nearest help based on a manually entered location search | MEDIUM |
| FR-SDR-15 | The system shall log each Safe Drive Radius calculation event with inputs and output to the database for audit purposes | MEDIUM |

---

## MODULE 6 (INNOVATION 2) — PLAIN LANGUAGE FAULT EXPLAINER

**This module eliminates the information gap between what the car's ECU reports and what the driver understands.** It translates every DTC fault code and anomaly pattern into a structured plain-English explanation with actionable guidance — without requiring any external AI service.

### 6.1 DTC Database Structure

The system maintains a local DTC database in PostgreSQL populated from open-source OBD-II DTC reference databases. Each record contains:

```
dtc_code        VARCHAR(10)    — e.g., "P0128"
category        VARCHAR(50)    — e.g., "Cooling System"
technical_desc  TEXT           — Official SAE description
plain_english   TEXT           — Simple explanation for non-engineers
severity_level  ENUM           — INFORMATIONAL / WARNING / CRITICAL
is_safe_to_drive BOOLEAN       — Can the driver continue?
urgency         ENUM           — DRIVE_NOW / THIS_WEEK / NEXT_SERVICE
common_causes   TEXT[]         — Array of likely causes
recommended_action TEXT        — What the driver should do
estimated_cost_pkr_min INT     — Estimated minimum repair cost in PKR
estimated_cost_pkr_max INT     — Estimated maximum repair cost in PKR
affected_component VARCHAR(100) — Which part is involved
```

### 6.2 Fault Explainer Functional Requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-FE-01 | The system shall maintain a local DTC database with a minimum of 500 common OBD-II fault codes with plain language explanations | HIGH |
| FR-FE-02 | When a DTC fault code is detected by the OBD-II adapter, the system shall automatically retrieve and display its plain language explanation within 200ms | HIGH |
| FR-FE-03 | Each fault explanation shall include: plain English description, severity level, is-safe-to-drive indicator, urgency classification, top 3 common causes, recommended driver action, and estimated repair cost range in PKR | HIGH |
| FR-FE-04 | The system shall display a traffic-light style "Drive Safety Indicator" prominently on each fault explanation: 🟢 Safe to drive | 🟡 Drive with caution | 🔴 Do not drive | HIGH |
| FR-FE-05 | The Fault Explainer shall be accessible as a standalone screen (searchable by DTC code) and automatically displayed when a live fault is detected | HIGH |
| FR-FE-06 | If a detected DTC code is not in the local database, the system shall display a generic explanation based on the code's category prefix (P=Powertrain, B=Body, C=Chassis, U=Network) | MEDIUM |
| FR-FE-07 | The system shall display all active faults simultaneously if multiple DTCs are present, sorted by severity (CRITICAL first) | HIGH |
| FR-FE-08 | Each fault explanation card shall include a "What to Tell Your Mechanic" section: a pre-written technical description the driver can show or read to a workshop | HIGH |
| FR-FE-09 | The system shall record every fault explanation viewed by a user in the audit log with timestamp | LOW |
| FR-FE-10 | The Driver role shall be able to search the DTC database manually by entering a fault code to look up historical or cleared codes | MEDIUM |
| FR-FE-11 | The system shall generate a "Pre-Diagnostic Snapshot" — a one-page summary of all active faults, current sensor readings, and the plain language explanation — exportable as PDF for use at a mechanic workshop | HIGH |

---

## MODULE 7: ANOMALY HISTORY

| ID | Requirement | Priority |
|---|---|---|
| FR-AH-01 | The system shall provide a filterable, searchable table of all detected anomalies | HIGH |
| FR-AH-02 | Filters shall include: sensor name, severity level, date range | HIGH |
| FR-AH-03 | The table shall display: timestamp, sensor, value, expected range, severity, confidence score, DTC code (if any), status | HIGH |
| FR-AH-04 | Clicking a row shall expand to show the full fault explanation and linked recommendation | MEDIUM |
| FR-AH-05 | The system shall provide CSV export of filtered anomaly history | MEDIUM |
| FR-AH-06 | The system shall display the current anomaly rate (anomalies/hour) on the page header | MEDIUM |

---

## MODULE 8: REPORTS

| ID | Requirement | Priority |
|---|---|---|
| FR-REP-01 | The system shall allow users to generate reports for a selected date range | HIGH |
| FR-REP-02 | Report types: Summary (KPI averages + anomaly count) / Anomaly Report (full fault list) / Full Report (all data) | HIGH |
| FR-REP-03 | Reports shall be exportable as PDF (primary) and CSV (raw data) | HIGH |
| FR-REP-04 | The PDF report shall include: vehicle session info, date range, KPI summary table, anomaly list, and any active DTC codes with plain language explanation | HIGH |
| FR-REP-05 | All roles can generate and download reports | HIGH |

---

## MODULE 9: ADMIN PANEL

| ID | Requirement | Priority |
|---|---|---|
| FR-ADM-01 | Admin Panel shall be accessible only to Administrator role | HIGH |
| FR-ADM-02 | Tab 1 — User Management: view, create, edit, deactivate users; assign roles | HIGH |
| FR-ADM-03 | Tab 2 — Sensor Thresholds: configure normal min/max and critical thresholds for each of the 8 sensors inline | HIGH |
| FR-ADM-04 | Tab 3 — System Health: display API response time, WebSocket connections, database size, uptime | MEDIUM |
| FR-ADM-05 | Tab 4 — Audit Log: paginated log of all admin actions with timestamp, user, action, entity | MEDIUM |
| FR-ADM-06 | Tab 5 — DTC Database: view, add, and edit plain language explanations for DTC codes | MEDIUM |

---

# SECTION 5 — NON-FUNCTIONAL REQUIREMENTS

## 5.1 Performance Requirements

| ID | Requirement |
|---|---|
| NFR-PERF-01 | OBD-II sensor data shall be read and displayed on the frontend within 500ms of the reading being taken |
| NFR-PERF-02 | Anomaly detection shall complete within 500ms of receiving a new sensor reading |
| NFR-PERF-03 | Safe Drive Radius calculation shall complete and update the map within 2 seconds |
| NFR-PERF-04 | DTC plain language lookup shall return results within 200ms |
| NFR-PERF-05 | The system shall sustain real-time data streaming for a minimum of 4 continuous hours without performance degradation |
| NFR-PERF-06 | Database queries for historical data shall return within 3 seconds for date ranges up to 30 days |

## 5.2 Usability Requirements

| ID | Requirement |
|---|---|
| NFR-USE-01 | A non-technical driver user shall be able to understand the severity of a fault within 5 seconds of viewing the Fault Explainer screen |
| NFR-USE-02 | The Safe Drive Radius map shall be interpretable without instructions — a driver seeing it for the first time shall understand its meaning within 10 seconds |
| NFR-USE-03 | All loading states exceeding 500ms shall display a visible loading indicator |
| NFR-USE-04 | The system shall reach any core feature within 3 user interactions from the dashboard |
| NFR-USE-05 | All status information (Normal/Warning/Critical) shall use both color AND iconography — never color alone |

## 5.3 Reliability Requirements

| ID | Requirement |
|---|---|
| NFR-REL-01 | OBD-II disconnection shall not crash the frontend — the system shall display last known values with a "Disconnected" overlay |
| NFR-REL-02 | The system shall auto-reconnect to the OBD-II adapter within 30 seconds of a connection drop |
| NFR-REL-03 | All sensor data shall be persisted to the database before being sent to the frontend |

## 5.4 Security Requirements

| ID | Requirement |
|---|---|
| NFR-SEC-01 | All API endpoints shall require a valid JWT token except the login endpoint |
| NFR-SEC-02 | Role-based access shall be enforced at the API level — UI-only hiding is insufficient |
| NFR-SEC-03 | Passwords shall be hashed using bcrypt with a minimum cost factor of 10 |
| NFR-SEC-04 | JWT tokens shall expire after 8 hours and require re-authentication |

## 5.5 Scalability & Maintainability

| ID | Requirement |
|---|---|
| NFR-SCL-01 | The system shall be containerized with Docker for consistent deployment |
| NFR-SCL-02 | The DTC database shall support bulk import from CSV to allow easy expansion |
| NFR-SCL-03 | The fault explanation module shall be designed so that the rule-based lookup can be replaced with an AI API call by changing a single configuration flag (future upgrade path) |

---

# SECTION 6 — SYSTEM ARCHITECTURE

## 6.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND LAYER                        │
│              React.js + Tailwind CSS + Chart.js              │
│                  Leaflet.js + OpenStreetMap                  │
│              Runs in Browser at localhost:3000                │
└──────────────────────┬──────────────────────────────────────┘
                       │ REST API + WebSocket
┌──────────────────────▼──────────────────────────────────────┐
│                        BACKEND LAYER                         │
│                      Python FastAPI                          │
│                    localhost:8000                            │
│  ┌──────────────┐ ┌──────────────┐ ┌─────────────────────┐  │
│  │  OBD-II      │ │  Anomaly     │ │  Safe Drive Radius  │  │
│  │  Data Engine │ │  Detection   │ │  Calculator         │  │
│  │  (python-obd)│ │  (sklearn    │ │  (Math + Overpass   │  │
│  │              │ │  Isolation   │ │   API)              │  │
│  │              │ │  Forest)     │ │                     │  │
│  └──────────────┘ └──────────────┘ └─────────────────────┘  │
│  ┌──────────────┐ ┌──────────────┐                          │
│  │  DTC Fault   │ │  Report      │                          │
│  │  Explainer   │ │  Generator   │                          │
│  │  (DB Lookup) │ │  (ReportLab) │                          │
│  └──────────────┘ └──────────────┘                          │
└──────────────────────┬──────────────────────────────────────┘
                       │ SQLAlchemy ORM
┌──────────────────────▼──────────────────────────────────────┐
│                      DATA LAYER                              │
│                     PostgreSQL                               │
│   Tables: users, sensor_readings, anomalies, dtc_codes,     │
│           safe_radius_events, audit_log, reports             │
└─────────────────────────────────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────────┐
│                    HARDWARE LAYER                            │
│            ELM327 OBD-II Adapter (Bluetooth/WiFi)           │
│                  Connected to Vehicle ECU                    │
└─────────────────────────────────────────────────────────────┘
```

## 6.2 Database Schema (Key Tables)

### sensor_readings
```sql
CREATE TABLE sensor_readings (
    id              BIGSERIAL PRIMARY KEY,
    session_id      UUID NOT NULL,
    timestamp       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    coolant_temp    DECIMAL(6,2),
    oil_pressure    DECIMAL(6,2),
    rpm             INTEGER,
    speed           INTEGER,
    engine_load     DECIMAL(5,2),
    intake_air_temp DECIMAL(6,2),
    maf_rate        DECIMAL(6,2),
    battery_voltage DECIMAL(5,2)
);
```

### anomalies
```sql
CREATE TABLE anomalies (
    id              BIGSERIAL PRIMARY KEY,
    timestamp       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    sensor_name     VARCHAR(50) NOT NULL,
    anomalous_value DECIMAL(10,2) NOT NULL,
    expected_min    DECIMAL(10,2),
    expected_max    DECIMAL(10,2),
    severity        VARCHAR(10) NOT NULL,   -- LOW/MEDIUM/CRITICAL
    confidence      DECIMAL(5,2),
    dtc_code        VARCHAR(10),
    status          VARCHAR(20) DEFAULT 'OPEN'
);
```

### dtc_codes
```sql
CREATE TABLE dtc_codes (
    code            VARCHAR(10) PRIMARY KEY,
    category        VARCHAR(50),
    technical_desc  TEXT,
    plain_english   TEXT NOT NULL,
    severity_level  VARCHAR(20),
    is_safe_to_drive BOOLEAN,
    urgency         VARCHAR(20),
    common_causes   TEXT[],
    recommended_action TEXT,
    cost_min_pkr    INTEGER,
    cost_max_pkr    INTEGER,
    affected_component VARCHAR(100)
);
```

### safe_radius_events
```sql
CREATE TABLE safe_radius_events (
    id              BIGSERIAL PRIMARY KEY,
    timestamp       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    triggering_sensor VARCHAR(50),
    current_value   DECIMAL(10,2),
    rate_of_change  DECIMAL(10,4),
    time_to_critical INTEGER,  -- seconds
    current_speed   INTEGER,   -- km/h
    calculated_radius DECIMAL(8,3),  -- km
    gps_lat         DECIMAL(9,6),
    gps_lng         DECIMAL(9,6),
    help_locations_found INTEGER
);
```

---

# SECTION 7 — SCREEN INVENTORY

| # | Screen | Roles | Purpose |
|---|---|---|---|
| 1 | Login Page | All | Authentication |
| 2 | Real-Time Dashboard | All | Live sensor monitoring, KPI cards, charts, alerts |
| 3 | Safe Drive Radius Map | Driver, Admin | Map with radius + help locations on fault detection |
| 4 | Fault Explainer | All | Plain language DTC and anomaly explanation |
| 5 | Anomaly History | All | Filterable log of all past anomalies |
| 6 | Reports | All | Generate and download PDF/CSV reports |
| 7 | Admin Panel | Admin only | User management, sensor config, audit log, DTC editor |

---

# SECTION 8 — USE CASE SPECIFICATIONS

## UC-01: Driver Views Live Dashboard

**Actor:** Driver
**Precondition:** User logged in; OBD-II adapter connected to vehicle
**Main Flow:**
1. System reads sensor data every 2 seconds via python-obd
2. Data is streamed to frontend via WebSocket
3. KPI cards update with current values and status badges
4. Line charts scroll left as new readings arrive
5. Anomaly detection runs on each new reading in background
**Postcondition:** Driver sees live vehicle health on all 8 sensors

## UC-02: System Detects Anomaly and Triggers Safe Drive Radius

**Actor:** System (automated)
**Precondition:** Live data streaming; anomaly detected with CRITICAL severity
**Main Flow:**
1. Isolation Forest flags a sensor reading as anomalous
2. System classifies severity as CRITICAL
3. System immediately triggers Safe Drive Radius module
4. Rate of change calculated from last 60 seconds of readings
5. Time-to-critical and safe distance calculated
6. Map rendered with radius circle and help location markers
7. Fault Explainer auto-displayed with plain language explanation
8. Alert added to Live Alert Feed on Dashboard
9. Global Vehicle Status indicator changes to CRITICAL (red, pulsing)
**Postcondition:** Driver sees exactly how far they can drive and where to go

## UC-03: Driver Views Fault Explanation

**Actor:** Driver
**Precondition:** A DTC fault code is active OR user navigates to Fault Explainer manually
**Main Flow:**
1. System detects DTC code P0128 from OBD-II adapter
2. DTC code looked up in local database
3. Plain language explanation retrieved in <200ms
4. Fault Explainer screen displays:
   - "Your engine isn't reaching normal operating temperature"
   - Drive Safety Indicator: 🟡 Drive with caution
   - Urgency: "Get checked within this week"
   - Common causes: Stuck-open thermostat, low coolant level
   - Recommended action: "Monitor temperature gauge; do not drive long distances"
   - Estimated cost: Rs. 2,000–5,000
   - What to tell mechanic: Pre-written technical description
5. Driver understands situation without any technical knowledge
**Postcondition:** Driver makes an informed decision about whether to continue driving

## UC-04: Admin Configures Sensor Thresholds

**Actor:** Administrator
**Precondition:** Admin logged in; Admin Panel accessible
**Main Flow:**
1. Admin navigates to Admin Panel → Sensor Thresholds tab
2. Edits Critical threshold for Coolant Temperature from 110°C to 108°C
3. Clicks Save
4. System validates new value is within acceptable range
5. Change recorded in audit log
6. Anomaly detection engine uses new threshold from next reading cycle
**Postcondition:** Updated threshold active for all future readings

---

# SECTION 9 — EXTERNAL INTERFACE REQUIREMENTS

## 9.1 Hardware Interface

- **OBD-II Adapter:** ELM327 Bluetooth (RFCOMM serial port) or WiFi (TCP socket on 192.168.0.10:35000)
- **Connection:** python-obd library handles low-level ELM327 AT command protocol
- **Supported PIDs:** System queries supported PIDs on connection and adapts display accordingly

## 9.2 Software Interfaces

| Interface | Purpose | Cost |
|---|---|---|
| python-obd (v0.7+) | OBD-II hardware communication | Free |
| scikit-learn Isolation Forest | Anomaly detection | Free |
| Leaflet.js (v1.9+) | Interactive map rendering | Free |
| OpenStreetMap Tile Server | Map tiles | Free |
| Overpass API (OpenStreetMap) | Query nearby mechanics/stations | Free |
| ReportLab (Python) | PDF report generation | Free |
| FastAPI WebSockets | Real-time data streaming | Free |

## 9.3 GPS Input

- **Primary:** Browser Geolocation API (navigator.geolocation) — requests GPS from device
- **Fallback:** Manual location search input if GPS unavailable
- **Note:** GPS is used only for Safe Drive Radius map centering — the application functions without GPS, displaying the radius calculation without map centering

---

# SECTION 10 — DESIGN CONSTRAINTS

## 10.1 Visual Design System

**Color Palette:**

| Name | Hex | Usage |
|---|---|---|
| Primary Navy | #0D1B2A | Sidebar, header bars, table headers |
| Accent Blue | #1565C0 | Primary buttons, active states, links |
| Teal Accent | #0097A7 | Secondary elements, slider fills |
| NORMAL (dark) | #2E7D32 | Normal status text, icons |
| NORMAL (light) | #E8F5E9 | Normal status badge backgrounds |
| WARNING (dark) | #F57F17 | Warning text, icons |
| WARNING (light) | #FFF8E1 | Warning badge backgrounds |
| CRITICAL (dark) | #C62828 | Critical text, borders |
| CRITICAL (light) | #FFEBEE | Critical badge backgrounds, card tints |
| White | #FFFFFF | Content area, cards, modals |
| Light Gray | #F5F5F5 | Alternating rows, hover states |

**Typography:** Arial throughout. Display: 28–32px Bold. H1: 24px Bold. H2: 20px Bold. Body: 14px Regular. KPI Value: 36–48px Bold. Badge: 11px Bold ALL CAPS.

**Layout:** Fixed 240px sidebar + fluid content area. 64px header. 24px content padding. 12-column grid.

## 10.2 Development Constraints

- All software components shall be free and open source
- No external paid API services required for core functionality
- System must run fully on localhost with no internet dependency except map tiles
- Map tiles shall use OpenStreetMap (free) — no Google Maps API key required
- The DTC explanation module architecture shall support a future AI API upgrade via a configuration flag without requiring code restructuring

---

# SECTION 11 — APPENDICES

## Appendix A — Requirement Traceability Matrix

| Requirement ID | Screen | Module | Priority |
|---|---|---|---|
| FR-AUTH-01 to 07 | Login | Authentication | HIGH |
| FR-OBD-01 to 07 | Dashboard | OBD-II Engine | HIGH |
| FR-DASH-01 to 10 | Dashboard | Dashboard | HIGH/MEDIUM |
| FR-ML-01 to 07 | Dashboard/History | Anomaly Detection | HIGH |
| FR-SDR-01 to 15 | Safe Drive Map | **Safe Drive Radius (Innovation 1)** | HIGH |
| FR-FE-01 to 11 | Fault Explainer | **Fault Explainer (Innovation 2)** | HIGH |
| FR-AH-01 to 06 | Anomaly History | History | HIGH/MEDIUM |
| FR-REP-01 to 05 | Reports | Reports | HIGH |
| FR-ADM-01 to 06 | Admin Panel | Administration | HIGH/MEDIUM |

## Appendix B — OBD-II PID Reference

| Sensor | PID (Hex) | Formula | Range |
|---|---|---|---|
| Coolant Temperature | 05 | A - 40 (°C) | -40 to 215°C |
| Engine RPM | 0C | ((A×256)+B)/4 | 0–16,383 RPM |
| Vehicle Speed | 0D | A (km/h) | 0–255 km/h |
| Engine Load | 04 | A×100/255 (%) | 0–100% |
| Intake Air Temp | 0F | A - 40 (°C) | -40 to 215°C |
| MAF Air Flow | 10 | ((A×256)+B)/100 (g/s) | 0–655 g/s |
| Battery Voltage | 42 | ((A×256)+B)/1000 (V) | 0–65.535V |
| Throttle Position | 11 | A×100/255 (%) | 0–100% |

## Appendix C — Safe Drive Radius Worked Example

**Scenario:** Engine Coolant Temperature anomaly

```
Current Reading:     108°C
Reading 60s ago:     102°C
Rate of Change:      (108 - 102) / 60 = 0.1°C per second
Critical Threshold:  110°C
Current Speed:       60 km/h = 16.67 m/s

Time to Critical:    (110 - 108) / 0.1 = 20 seconds
Raw Safe Distance:   20 × 16.67 = 333 meters
Safety Buffer (75%): 333 × 0.75 = 250 meters
Safe Drive Radius:   250 meters (0.25 km)

→ Map shows 250m radius circle in RED
→ Any mechanics/safe stops within 250m displayed
→ Display: "0.25 km / ~15 seconds at current speed"
→ Recommendation: "STOP IMMEDIATELY when safe to do so"
```

---

*AutoGuard AI SRS v1.0 | BS Software Engineering Final Year Project | April 2026*
*CONFIDENTIAL — For Academic Use Only*
