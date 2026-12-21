# RepoLens – AI-Powered Repository Analysis Tool

## Project Overview

RepoLens is a web-based repository analysis application built using the MERN stack. It helps developers understand the structure of software projects by analyzing GitHub repositories and uploaded ZIP files.

It provides source file analysis, dependency mapping, feature mapping, impact analysis, and saved analysis reports through an interactive dashboard.

## Features

- **GitHub Repository Analysis:** Analyze public GitHub repositories using their URLs.
- **ZIP File Analysis:** Upload and analyze project ZIP files.
- **Dependency Graph:** Visualize relationships between source files.
- **Feature Mapping:** Identify files related to specific features using keyword-based matching.
- **Impact Analysis:** Explore potentially affected files when a source file changes.
- **Analysis History:** View previously saved analysis reports.
- **Project Management:** Create, view, and delete projects.
- **MongoDB Integration:** Store project information and analysis reports.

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
- ZIP processing libraries
- Babel Parser
- Babel Traverse

## Project Architecture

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
│   └── package.json
│
└── README.md
```

## Installation and Setup

### Prerequisites
- Node.js and npm
- MongoDB
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd RepoLens
```

### 2. Setup Backend

```bash
cd server
npm install
```

Configure the backend `.env` file using the provided environment variable example.

Start the backend:

```bash
npm run dev
```

Backend runs at:

`http://localhost:5000`

### 3. Setup Frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173`

### 4. Database Setup

Make sure MongoDB is running and configure the MongoDB connection string in the backend environment variables.

## Testing

The following workflows were manually tested:

- Backend server and MongoDB connection.
- Frontend application loading.
- ZIP file upload and repository analysis.
- Public GitHub repository analysis.
- Dependency graph generation.
- Feature mapping.
- Impact analysis.
- Analysis report storage and history.
- Project creation and deletion.

## Limitations

- GitHub analysis supports public repositories.
- Feature mapping uses keyword-based matching and may produce false-positive matches.
- Impact analysis provides potential file relationships and should be verified by developers.
- The application does not currently include user authentication.

## Future Improvements

- User authentication and authorization.
- Improved semantic feature mapping.
- Advanced dependency analysis.
- More detailed analysis reports.
- Production deployment and scalability improvements.

## Author

Developed as a MERN Stack project for software repository analysis.
