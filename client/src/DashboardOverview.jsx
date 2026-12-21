
import { useEffect, useState } from "react";

function DashboardOverview() {
  const [stats, setStats] = useState({
    projects: 0,
    reports: 0,
    sourceFiles: 0,
    dependencies: 0,
    latestRepository: "No analysis yet",
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadOverview() {
    try {
      setLoading(true);
      setError("");

      const [projectResponse, reportResponse] =
        await Promise.all([
          fetch("http://localhost:5000/api/projects"),
          fetch("http://localhost:5000/api/reports"),
        ]);

      if (!projectResponse.ok || !reportResponse.ok) {
        throw new Error("Unable to load dashboard information.");
      }

      const projectData = await projectResponse.json();
      const reportData = await reportResponse.json();

      if (!projectData.success || !reportData.success) {
        throw new Error("Failed to retrieve dashboard information.");
      }

      const reports = reportData.reports || [];

      const sourceFiles = reports.reduce(
        (total, report) =>
          total + (report.summary?.codeFiles || 0),
        0
      );

      const dependencies = reports.reduce(
        (total, report) =>
          total + (report.summary?.dependencyCount || 0),
        0
      );

      setStats({
        projects: projectData.count || 0,
        reports: reports.length,
        sourceFiles,
        dependencies,
        latestRepository:
          reports.length > 0
            ? reports[0].repository
            : "No analysis yet",
      });

    } catch (err) {
      setError(err.message || "Dashboard loading failed.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  return (
    <section className="project-section overview-section">

      <div className="section-heading">
        <div>
          <h2>Project Overview</h2>
          <p>
            Monitor your repository analysis workspace.
          </p>
        </div>

        <button
          className="refresh-button"
          onClick={loadOverview}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh Overview"}
        </button>
      </div>

      {error && (
        <p className="error-message">{error}</p>
      )}

      {loading ? (
        <p>Loading dashboard information...</p>
      ) : (
        <>
          <div className="overview-grid">

            <div className="overview-card">
              <span className="overview-icon">📁</span>
              <strong>{stats.projects}</strong>
              <p>Projects Created</p>
            </div>

            <div className="overview-card">
              <span className="overview-icon">📊</span>
              <strong>{stats.reports}</strong>
              <p>Recent Analysis Reports</p>
            </div>

            <div className="overview-card">
              <span className="overview-icon">📄</span>
              <strong>{stats.sourceFiles}</strong>
              <p>Source Files Scanned</p>
            </div>

            <div className="overview-card">
              <span className="overview-icon">🔗</span>
              <strong>{stats.dependencies}</strong>
              <p>Dependencies Detected</p>
            </div>

          </div>

          <div className="latest-analysis">
            <span>Latest Analyzed Repository</span>
            <strong>{stats.latestRepository}</strong>
            <p>
              Metrics above are calculated across the recent reports
              returned by the API (up to 20 reports).
            </p>
          </div>
        </>
      )}

    </section>
  );
}

export default DashboardOverview;
