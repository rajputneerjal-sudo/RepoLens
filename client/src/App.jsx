
import { useEffect, useState } from "react";
import "./App.css";
import DependencyGraph from "./DependencyGraph";
import ImpactAnalysis from "./ImpactAnalysis";
import FeatureMapping from "./FeatureMapping";
import GitHubAnalysis from "./GitHubAnalysis";
import AnalysisHistory from "./AnalysisHistory";
import DashboardOverview from "./DashboardOverview";

const API_URL = "http://localhost:5000/api/projects";

const initialForm = {
  name: "",
  description: "",
  repositoryUrl: "",
  primaryLanguage: "JavaScript",
};

function App() {
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
   
const [selectedFile, setSelectedFile] = useState(null);
const [analyzing, setAnalyzing] = useState(false);
const [analysisResult, setAnalysisResult] = useState(null);
const [featureResults, setFeatureResults] = useState(null);
const [analysisError, setAnalysisError] = useState("");
const [reportSaveMessage, setReportSaveMessage] = useState("");



  async function loadProjects() {
    try {
      setLoading(true);

      const response = await fetch(API_URL);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load projects");
      }

      setProjects(data.projects);
      setError("");
    } catch (err) {
      setError(err.message || "Cannot connect to backend.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to create project");
      }

      setMessage("Project created successfully!");
      setForm(initialForm);

      await loadProjects();
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

async function handleDelete(projectId, projectName) {
  const confirmed = window.confirm(
    `Are you sure you want to delete "${projectName}"?`
  );

  if (!confirmed) return;

  try {
    setError("");
    setMessage("");

    const response = await fetch(`${API_URL}/${projectId}`, {
      method: "DELETE",
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Failed to delete project");
    }

    setMessage("Project deleted successfully!");

    await loadProjects();
  } catch (err) {
    setError(err.message || "Something went wrong.");
  }
}

async function handleAnalyze(event) {
  event.preventDefault();

  if (!selectedFile) {
    setAnalysisError("Please select a ZIP file.");
    return;
  }

  if (!selectedFile.name.toLowerCase().endsWith(".zip")) {
    setAnalysisError("Only ZIP files are supported.");
    return;
  }

  if (selectedFile.size > 10 * 1024 * 1024) {
    setAnalysisError("ZIP file must be smaller than 10 MB.");
    return;
  }

  setAnalyzing(true);
  setAnalysisError("");
  setAnalysisResult(null);
  setReportSaveMessage("");

  try {
    const formData = new FormData();
    formData.append("archive", selectedFile);

    const response = await fetch(
      "http://localhost:5000/api/analyze",
      {
        method: "POST",
        body: formData,
      }
    );

    const data = await response.json();

   
if (!response.ok || !data.success) {
  throw new Error(data.message || "Upload failed");
}

// Save analysis report to MongoDB
try {
  const saveResponse = await fetch(
    "http://localhost:5000/api/reports",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        repository: data.fileName,
        source: "zip",
        sourceUrl: "",
        summary: data.summary,
        graph: data.graph,
      }),
    }
  );

  const savedData = await saveResponse.json();

  if (!saveResponse.ok || !savedData.success) {
    throw new Error(savedData.message || "Report saving failed.");
  }

  setReportSaveMessage("Analysis report saved successfully in MongoDB.");

} catch (saveError) {
  setReportSaveMessage(
    "Analysis completed, but report saving failed: " + saveError.message
  );
}

setAnalysisResult(data);

    setAnalysisResult(data);
    setSelectedFile(null);

    const input = document.getElementById("repository-zip");
    if (input) input.value = "";

  } catch (err) {
    setAnalysisError(err.message || "Something went wrong.");
  } finally {
    setAnalyzing(false);
  }
}

const featureGraph = featureResults
  ? {
      nodes: (analysisResult?.graph?.nodes || []).filter(
        (node) =>
          featureResults.matchedFiles.some(
            (item) => item.file === node.id
          )
      ),

      edges: (analysisResult?.graph?.edges || []).filter(
        (edge) =>
          featureResults.matchedFiles.some(
            (item) => item.file === edge.source
          ) &&
          featureResults.matchedFiles.some(
            (item) => item.file === edge.target
          )
      ),
    }
  : { nodes: [], edges: [] };

function handleSelectReport(report) {
  // Restore the saved analysis into the dashboard
  setAnalysisResult({
    ...report,
    fileName: report.repository,
  });

  // Clear old feature-specific results
  setFeatureResults(null);
}


  return (
    <div className="app">
      <header className="navbar">
        <div className="logo">REPOLENS</div>
        <span className="nav-label">Developer Workspace</span>
      </header>

      <main className="main-content">
        <section className="hero">

          <p className="eyebrow">INTELLIGENT CODEBASE ANALYSIS</p>
          <h1>Welcome to RepoLens</h1>
          <p>
            Understand your codebase. Visualize dependencies.
            Analyze the impact of code changes.
          </p>
        </section>
        <GitHubAnalysis onResults={setAnalysisResult} />
        <DashboardOverview />

<section className="project-section upload-section">
  <div className="section-heading">
    <div>
      <h2>Analyze Your Codebase</h2>
      <p>
        Upload your repository and inspect its source files.
      </p>
    </div>
  </div>

  <form className="upload-form" onSubmit={handleAnalyze}>
    <div className="form-group">
      <label htmlFor="repository-zip">
        Select Repository ZIP
      </label>

      <input
        id="repository-zip"
        type="file"
        accept=".zip,application/zip"
        onChange={(event) => {
          setSelectedFile(event.target.files?.[0] || null);
          setAnalysisResult(null);
          setAnalysisError("");
        }}
      />

      <p className="helper-text">
        ZIP files only. Maximum upload size: 10 MB.
      </p>
    </div>

    <button
      className="submit-button"
      type="submit"
      disabled={!selectedFile || analyzing}
    >
      {analyzing ? "Analyzing..." : "Upload & Analyze"}
    </button>
  </form>

  {analysisError && (
    <p className="error-message">{analysisError}</p>
  )}

 
{analysisResult && (
  <div className="analysis-result">
    <h3>Codebase Dependency Analysis Completed!</h3>

    <p>File: {analysisResult.fileName}</p>

    <div className="analysis-stats">
      <div>
        <strong>{analysisResult.summary.totalFiles}</strong>
        <span>Total Files</span>
      </div>

      <div>
        <strong>{analysisResult.summary.codeFiles}</strong>
        <span>Source Files</span>
      </div>

      <div>
        <strong>{analysisResult.summary.skippedFiles}</strong>
        <span>Skipped Files</span>
      </div>

      <div>
        <strong>{analysisResult.summary.dependencyCount ?? 0}</strong>
        <span>Dependencies</span>
      </div>
    </div>

    <div className="dependency-section">
      <h3>Detected File Dependencies</h3>

      {analysisResult.graph?.edges?.length > 0 ? (
        analysisResult.graph.edges.map((edge) => (
          <div className="dependency-item" key={edge.id}>
            <span>{edge.source}</span>
            <span className="dependency-arrow">→</span>
            <span>{edge.target}</span>
          </div>
        ))
      ) : (
        <p>No local file dependencies detected.</p>
      )}
    </div>

    <div className="dependency-section">
      <h3>Files in Repository</h3>

      {analysisResult.graph?.nodes?.map((node) => (
        <div className="file-item" key={node.id}>
          <span>📄</span>
          {node.id}
        </div>
      ))}
    </div>


{analysisResult?.graph?.nodes?.length > 0 && (
  <div className="dependency-section">
    <h3>Interactive Dependency Graph</h3>

    <p>
      Explore how your source files are connected.
      Drag nodes and zoom to inspect dependencies.
    </p>

    <DependencyGraph graph={analysisResult.graph} />
  </div>
)}

{analysisResult?.graph?.nodes?.length > 0 && (
  <div className="dependency-section">
    <h3>Change Impact Analysis</h3>

    <p>
      Select a file to discover which other files may be affected
      by changing it.
    </p>

    <ImpactAnalysis graph={analysisResult.graph} />
  </div>
)}



    <p className="success-message">
      Repository analysis completed successfully!
    </p>
    {reportSaveMessage && (
  <p className="success-message">
    {reportSaveMessage}
  </p>
)}
  </div>
)}

</section>

        <FeatureMapping onResults={setFeatureResults} />
        <AnalysisHistory onSelectReport={handleSelectReport} />

{featureResults && (
  <section className="project-section">
    <h2>Feature Dependency Map</h2>

    <p>
      Dependencies associated with:
      {" "}
      <strong>{featureResults.feature}</strong>
    </p>

    {featureGraph.nodes.length > 0 ? (
      <>
        <div className="analysis-stats">
          <div>
            <strong>{featureGraph.nodes.length}</strong>
            <span>Related Files</span>
          </div>

          <div>
            <strong>{featureGraph.edges.length}</strong>
            <span>Connections</span>
          </div>
        </div>

        <DependencyGraph graph={featureGraph} />
      </>
    ) : (
      <p className="no-impact">
        No matching files were found in the current dependency graph.
        Upload the same repository in both analysis sections.
      </p>
    )}
  </section>
)}

        <section className="project-section">
          <div className="section-heading">
            <div>
              <h2>Create New Project</h2>
              <p>Add a software repository to your workspace.</p>
            </div>
          </div>

          <form className="project-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Project Name *</label>
              <input
                type="text"
                name="name"
                placeholder="Example: E-Commerce Platform"
                value={form.name}
                onChange={handleChange}
                maxLength={100}
                required
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                name="description"
                placeholder="Describe your software project..."
                value={form.description}
                onChange={handleChange}
                maxLength={1000}
                rows={4}
              />
            </div>

            <div className="form-group">
              <label>GitHub Repository URL</label>
              <input
                type="url"
                name="repositoryUrl"
                placeholder="https://github.com/username/project"
                value={form.repositoryUrl}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Primary Programming Language</label>
              <select
                name="primaryLanguage"
                value={form.primaryLanguage}
                onChange={handleChange}
              >
                <option>JavaScript</option>
                <option>TypeScript</option>
                <option>Python</option>
                <option>Java</option>
                <option>C++</option>
                <option>Other</option>
              </select>
            </div>

            {message && (
              <p className="success-message">{message}</p>
            )}

            {error && (
              <p className="error-message">{error}</p>
            )}

            <button className="submit-button" disabled={saving}>
              {saving ? "Creating Project..." : "Create Project"}
            </button>
          </form>
        </section>

        <section className="project-section">
          <div className="section-heading">
            <div>
              <h2>Your Projects</h2>
              <p>
                {projects.length} project(s) in your workspace.
              </p>
            </div>
            <button
              className="refresh-button"
              onClick={loadProjects}
              disabled={loading}
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>

          {loading && projects.length === 0 ? (
            <p>Loading projects...</p>
          ) : projects.length === 0 ? (
            <div className="empty-state">
              <h3>No projects yet</h3>
              <p>Create your first project using the form above.</p>
            </div>
          ) : (
            <div className="projects-grid">
              {projects.map((project) => (
                <article className="project-card" key={project._id}>
                  <div className="project-card-top">
                    <span className="language-badge">
                      {project.primaryLanguage}
                    </span>
                    <span className="active-badge">
                      {project.status}
                    </span>
                  </div>

                  <h3>{project.name}</h3>
                  <p>
                    {project.description || "No description provided."}
                  </p>

                  {project.repositoryUrl && (
                    <a
                      href={project.repositoryUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View Repository
                    </a>
                  )}

                  <small>
                    Created:{" "}
                    {new Date(project.createdAt).toLocaleDateString()}
                  </small>
                  <button
                    className="delete-button"
                    onClick={() => handleDelete(project._id, project.name)}
                  >
                    Delete
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
