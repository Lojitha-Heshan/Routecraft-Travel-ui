<div align="center">

# 🚐 Routecraft Travel
### Van Hire & Island-Wide Tour Management Platform

A full-stack fleet, booking, and tour operations platform built for a **Polonnaruwa-based family van hire business** serving local and international travelers across Sri Lanka.

[🌐 Live Application](https://routecraft-travel-ui.vercel.app/) • [📖 Overview](#overview--business-impact) • [✨ Features](#key-features) • [🏗️ Architecture](#system--cloud-architecture) • [🧠 Engineering](#engineering-highlights) • [🚀 Setup](#local-development-setup)

<p>
  <a href="https://routecraft-travel-ui.vercel.app/"><img src="https://img.shields.io/badge/Status-Live_in_Production-16A34A?style=for-the-badge" alt="Live in Production"></a>
  <img src="https://img.shields.io/badge/Frontend-Angular_21-DD0031?style=for-the-badge&logo=angular&logoColor=white" alt="Angular 21">
  <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Testing-Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest">
  <img src="https://img.shields.io/badge/Backend-Spring_Boot-6DB33F?style=for-the-badge&logo=springboot&logoColor=white" alt="Spring Boot">
  <img src="https://img.shields.io/badge/Cloud-Azure_Container_Apps-0078D4?style=for-the-badge&logo=microsoftazure&logoColor=white" alt="Azure">
  <img src="https://img.shields.io/badge/Database-TiDB_Cloud-E30C34?style=for-the-badge&logo=mysql&logoColor=white" alt="TiDB Cloud">
  <img src="https://img.shields.io/badge/Container-Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker">
</p>

<img src="public/og-image.png" alt="Routecraft Travel Platform Preview" width="100%" />

</div>

---

## 📖 Overview & Business Impact

Managing custom travel inquiries—ranging from Cultural Triangle excursions and wildlife safaris to multi-day pilgrimages and Bandaranaike International Airport (BIA) transfers—through scattered phone calls and spreadsheets often leads to double-bookings, delayed quotes, and unclear payment tracking.

**Routecraft Travel** digitizes the entire operational lifecycle of a Polonnaruwa family van hire business into a deterministic, state-driven workflow:

```text
[Quote Requested] ──▶ [Custom Quote Issued] ──▶ [Customer Accepted] ──▶ [Fleet Confirmed] ──▶ [Payment Verified] ──▶ [Revenue Reported]
```

---

## ✨ Key Features

| Module | Customer Portal Capabilities | Admin Control Center Capabilities |
| :--- | :--- | :--- |
| **Tour Packages** | Browse curated island-wide tour itineraries originating from Polonnaruwa with transparent route and vehicle specs. | Create, edit, and dynamically publish seasonal or fixed-route tour packages. |
| **Custom Bookings** | Submit tailored multi-day van hire requests with pickup/drop-off points, travel dates, and passenger counts. | Evaluate incoming requests, assign available vehicles, and prevent scheduling conflicts. |
| **Quotations** | Review itemized custom quotes and accept offers directly within the portal. | Calculate trip pricing and issue formal quotations tied to specific customer inquiries. |
| **Fleet & Trips** | View assigned vehicle details and track real-time booking status updates. | Manage vehicle records, seating capacities, odometer logs, and availability statuses. |
| **Payments & Finance** | Submit payment claims and bank transfer references against confirmed bookings. | Verify customer payment claims, log trip expenses (fuel, driver), and track net profit reports. |

---

## 🏗️ System & Cloud Architecture

This repository hosts the **Angular 21 Single Page Application (SPA)** frontend deployed on **Vercel**. It communicates over HTTPS with a containerized **Java 21 / Spring Boot REST API** running on **Microsoft Azure**.

```mermaid
flowchart LR
    User([Customer / Admin Browser]) -->|HTTPS| Vercel[Vercel Edge Network\nAngular 21 SPA]
    Vercel -->|REST API + JWT| Azure[Azure Container Apps\nSpring Boot + Docker]
    Azure -->|JDBC / TLS| TiDB[(TiDB Cloud\nServerless MySQL)]
    GitHub[GitHub Actions CI/CD] -.->|Auto Build & Deploy| Vercel
    GitHub -.->|Docker Build & Push| Azure
```

### Technology Stack

| Layer | Technologies | Architectural Role |
| :--- | :--- | :--- |
| **Frontend** | Angular 21, TypeScript, HTML5, CSS3 | Responsive SPA, reactive forms, route guards, HTTP interceptors, and role-based dashboards |
| **Testing** | Vitest | Fast unit testing for Angular components and core services |
| **Backend** | Java 21, Spring Boot, Spring Security | Stateless REST API with JWT authentication and Role-Based Access Control (`CUSTOMER` / `ADMIN`) |
| **Database** | TiDB Cloud (MySQL-compatible), Flyway | Distributed relational database with version-controlled SQL schema migrations |
| **Containerization** | Docker | Multi-stage production container image for lightweight, reproducible cloud deployments |
| **Cloud Hosting** | Vercel, Azure Container Apps | Global edge CDN for frontend assets; auto-scaling serverless containers for backend API |
| **CI/CD** | GitHub Actions | Automated builds, test verification, and continuous deployment pipelines |

> 🔒 **Note on Backend Repository:** The backend service (`Routecraft-Travel-api`) is maintained in a private repository to protect live business operations, pricing logic, and production configurations. Happy to walk through the backend codebase, Flyway migrations, and Azure CI/CD pipelines during technical interviews.

---

## 🧠 Engineering Highlights

- **Role-Based Access Control (RBAC) & JWT Lifecycle:** Built dedicated Angular route guards and HTTP interceptors to attach Bearer tokens automatically, handle unauthorized session expirations cleanly, and isolate public, customer, and admin views.
- **Serverless Cold-Start Resilience:** Implemented graceful connection-state banners in the UI to keep users informed during serverless container wake-up windows without breaking form submissions.
- **Distributed SQL Compatibility:** Resolved Hibernate 7 locking dialect behavior (`FOR UPDATE OF` alias syntax) to ensure reliable transaction execution against TiDB Cloud's distributed MySQL engine.
- **Zero-Secret CI/CD Pipelines:** Configured GitHub Actions workflows with OIDC/Managed Identity authentication to build and push container images to Azure without storing long-lived cloud secrets in source control.
- **SPA Social Preview Optimization:** Configured static Open Graph (`og:*`) and Twitter Card metadata in `index.html` alongside a `1200×630` preview banner so shared links render rich preview cards on LinkedIn and WhatsApp.

---

## 📂 Frontend Project Structure

```text
routecraft-travel-ui/
├── public/
│   ├── favicon.ico
│   └── og-image.png            # 1200x630 Open Graph social preview card
├── src/
│   ├── app/
│   │   ├── core/               # Auth guards, JWT interceptors, API services, site metadata
│   │   ├── features/           # Public landing, customer portal, admin dashboard, fleet & reports
│   │   └── shared/             # Reusable UI components, navigation layouts, status badges
│   ├── environments/           # Environment-specific API base URL configurations
│   ├── index.html              # Root HTML shell with Open Graph tags
│   └── styles.css              # Global theme and responsive layout styles
├── angular.json
├── package.json
└── README.md
```

---

## 🚀 Local Development Setup

### Prerequisites
- **Node.js** (v20 LTS or higher) & **npm**
- **Angular CLI** (`npm install -g @angular/cli`)
- **Git**

### Running & Testing Locally

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/Lojitha-Heshan/routecraft-travel-ui.git](https://github.com/Lojitha-Heshan/routecraft-travel-ui.git)
   cd routecraft-travel-ui
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure API endpoint (optional):**
   Update `src/environments/environment.ts` if pointing to a local Spring Boot backend (`http://localhost:8080`) instead of the hosted API.

4. **Start the development server:**
   ```bash
   ng serve
   ```
   Open **`http://localhost:4200/`** in your browser.

5. **Run unit tests (Vitest) & production build:**
   ```bash
   ng test
   ng build
   ```

---

## 🗺️ Product Roadmap

- [x] **v1.0 — Core Platform:** Customer quote requests, custom admin pricing, fleet scheduling, payment claim verification, and revenue reporting.
- [x] **v1.0 — Cloud & DevOps:** Dockerized Spring Boot API on Azure Container Apps, TiDB Cloud database, Angular 21 on Vercel, and GitHub Actions CI/CD.
- [ ] **v1.1 — Automated Notifications:** Instant Email and WhatsApp alerts when quotations are issued or bookings are confirmed.
- [ ] **v1.2 — Document Generation:** Automated downloadable PDF quotations and customer invoices.
- [ ] **v1.3 — Online Payments & Maps:** Sri Lankan payment gateway integration (PayHere) and interactive route distance estimation.

---

## 👨‍💻 Author

**Lojitha Heshan De Silva**  
B.Sc. (Hons) in Information Technology — Sri Lanka Institute of Information Technology (SLIIT)  
Full-Stack Software Engineering | Cloud Computing (Azure & AWS) | DevOps & CI/CD

[GitHub](https://github.com/Lojitha-Heshan) • [Live Platform](https://routecraft-travel-ui.vercel.app/)

<div align="center">

© 2026 Routecraft Travel — Built in Polonnaruwa, Sri Lanka. All Rights Reserved.

</div>
