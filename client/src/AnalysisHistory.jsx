
import { useEffect, useState } from "react";

function AnalysisHistory({ onSelectReport }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadReports() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        "http://localhost:5000/api/reports"
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Failed to load analysis history."
        );
      }

      setReports(data.reports || []);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  return (
    <section className="project-section history-section">

      <div className="section-heading">
        <div>
          <h2>Analysis History</h2>
          <p>
            View your previously analyzed repositories
            and their dependency reports.
          </p>
        </div>

        <button
          className="refresh-button"
          onClick={loadReports}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && (
        <p className="error-message">{error}</p>
      )}

      {loading && reports.length === 0 ? (
        <p>Loading analysis history...</p>
      ) : reports.length === 0 ? (
        <div className="empty-state">
          <h3>No analysis history yet</h3>
          <p>Analyze a repository to save your first report.</p>
        </div>
      ) : (
        <>
          <p className="history-count">
            {reports.length} saved analysis report(s)
          </p>

          <div className="history-grid">

            {reports.map((report) => (

              <article
                className="history-card"
                key={report._id}
              >

                <div className="history-card-top">

                  <span className="history-source">
                    {report.source.toUpperCase()}
                  </span>

                  <span className="history-date">
                    {new Date(
                      report.createdAt
                    ).toLocaleDateString()}
                  </span>

                </div>

                <h3>{report.repository}</h3>

                <div className="history-stats">

                  <div>
                    <strong>
                      {report.summary.totalFiles}
                    </strong>
                    <span>Total files</span>
                  </div>

                  <div>
                    <strong>
                      {report.summary.codeFiles}
                    </strong>
                    <span>Source files</span>
                  </div>

                  <div>
                    <strong>
                      {report.summary.dependencyCount}
                    </strong>
                    <span>Dependencies</span>
                  </div>

                </div>

                <button
                  className="submit-button history-button"
                  onClick={() => onSelectReport?.(report)}
                >
                  View Saved Analysis
                </button>

              </article>

            ))}

          </div>
        </>
      )}

    </section>
  );
}

export default AnalysisHistory;
