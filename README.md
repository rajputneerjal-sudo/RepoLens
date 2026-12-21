# RepoLens – AI-Powered Repository Analysis Tool

## Project Overview

RepoLens is a web-based application built using the MERN stack. It helps developers understand and analyze software projects.

Users can analyze public GitHub repositories or upload ZIP files. The application shows source files, dependencies, feature mapping, and possible impacts of code changes.

It also saves analysis reports in MongoDB.

## Features

- **GitHub Repository Analysis:** Analyze public GitHub repositories using their URLs.
- **ZIP File Analysis:** Upload and analyze project ZIP files.
- **Dependency Graph:** View connections between source files.
- **Feature Mapping:** Find files related to a particular feature.
- **Impact Analysis:** Identify files that may be affected by code changes.
- **Analysis History:** View previously saved analysis reports.
- **Project Management:** Create, view, and delete projects.
- **MongoDB Integration:** Store project details and analysis reports.

## Technologies Used

### Frontend
- React.js
- Vite
- JavaScript
- CSS

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose

### Other Tools and Libraries
- GitHub API
- Multer
- ZIP Processing Libraries
- Babel Parser
- Babel Traverse

## Project Structure

```text
RepoLens/
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── App.jsx
│   │   ├── DashboardOverview.jsx
│   │   ├── GitHubAnalysis.jsx
│   │   ├── FeatureMapping.jsx
│   │   ├── DependencyGraph.jsx
│   │   ├── ImpactAnalysis.jsx
│   │   └── AnalysisHistory.jsx
│   └── package.json
│
├── server/
│   ├── models/
│   ├── routes/
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js
- npm
- MongoDB

### 1. Clone the Repository

```bash
git clone https://github.com/rajputneerjal-sudo/RepoLens.git
cd RepoLens
```

### 2. Setup Backend

Open the terminal and run:

```bash
cd server
npm install
```

Create a `.env` file inside the server folder and add:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/repolens
CLIENT_URL=http://localhost:5173
```

Start the backend:

```bash
npm run dev
```

Backend runs at:

`http://localhost:5000`

### 3. Setup Frontend

Open another terminal and run:

```bash
cd client
npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173`

### 4. Database Setup

Make sure MongoDB is installed and running.

The application uses MongoDB to store project details and analysis reports.

## Testing

The following application features were tested:

- Backend server startup and MongoDB connection.
- Frontend application loading.
- ZIP file upload and analysis.
- Public GitHub repository analysis.
- Dependency graph generation.
- Feature mapping.
- Impact analysis.
- Analysis report storage and history.
- Project creation and deletion.

## Code0 AI-Assisted Development Activities

Code0 was used as an AI assistant during project development and review.

### 1. Project Review
- **Code0 Help:** Checked the project structure and files.
- **Verification:** Checked the frontend and backend folders.
- **Result:** Understood the project structure.

### 2. Backend Checking
- **Code0 Help:** Checked backend routes and server imports.
- **Verification:** Checked that the backend files were present and the server was running.
- **Result:** Confirmed the backend setup.

### 3. Testing Support
- **Code0 Help:** Suggested a list of features to test.
- **Verification:** Tested ZIP analysis, GitHub analysis, feature mapping, dependency graph, and project management.
- **Result:** Checked that the main features were working.

### 4. Finding Possible Issues
- **Code0 Help:** Suggested possible issues in URL validation and project validation.
- **Verification:** Reviewed the suggestions with the existing code.
- **Result:** Identified areas that may need improvement.

### 5. Final Review
- **Code0 Help:** Helped prepare a final review checklist.
- **Verification:** Checked the application, backend connection, and MongoDB report storage.
- **Result:** Prepared the project for submission.

**Note:** Code0 suggestions were reviewed before use. Final testing and decisions were done by the developer.

## Limitations

- GitHub analysis supports public repositories.
- Feature mapping uses keyword matching and may show incorrect matches.
- Impact analysis shows possible affected files and should be checked by developers.
- User authentication is not currently included.

## Future Improvements

- Add user authentication and authorization.
- Improve feature mapping.
- Add advanced dependency analysis.
- Generate more detailed reports.
- Deploy the application online.

## Author

Developed as a MERN Stack project for software repository analysis.
