
import { useState } from "react";

function GitHubAnalysis({ onResults }) {
  const [repositoryUrl, setRepositoryUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [reportSaveMessage, setReportSaveMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    if (!repositoryUrl.trim()) {
      setError("Please enter a GitHub repository URL.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);
    setReportSaveMessage("");
    onResults?.(null);

    try {
      // 1. Analyze GitHub repository
      const response = await fetch(
        "http://localhost:5000/api/analyze/github",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            repositoryUrl: repositoryUrl.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "GitHub analysis failed."
        );
      }

      const normalizedResult = {
        ...data,
        fileName: data.repository,
      };

      // 2. Save analysis report in MongoDB
      try {
        const saveResponse = await fetch(
          "http://localhost:5000/api/reports",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              repository: data.repository,
              source: "github",
              sourceUrl: repositoryUrl.trim(),
              summary: data.summary,
              graph: data.graph,
            }),
          }
        );

        const savedData = await saveResponse.json();

        if (!saveResponse.ok || !savedData.success) {
          throw new Error(
            savedData.message || "Report saving failed."
          );
        }

        setReportSaveMessage(
          "GitHub analysis report saved successfully in MongoDB!"
        );

      } catch (saveError) {
        console.error("GitHub report saving failed:", saveError);

        setReportSaveMessage(
          "Analysis completed, but report saving failed: " +
          saveError.message
        );
      }

      // 3. Display analysis results
      setResult(normalizedResult);
      onResults?.(normalizedResult);

    } catch (err) {
      setError(
        err.message || "Unable to analyze repository."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="project-section github-section">

      <div className="section-heading">
        <div>
          <h2>Analyze GitHub Repository</h2>
          <p>
            Connect a public GitHub repository and
            automatically inspect its source code.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="github-form">

        <div className="form-group">
          <label>GitHub Repository URL</label>

          <input
            type="url"
            placeholder="https://github.com/owner/repository"
            value={repositoryUrl}
            onChange={(event) => {
              setRepositoryUrl(event.target.value);
              setError("");
            }}
            required
          />

          <p className="helper-text">
            Public GitHub repositories only.
            Maximum archive size: 10 MB.
          </p>
        </div>

        {error && (
          <p className="error-message">{error}</p>
        )}

        <button
          type="submit"
          className="submit-button"
          disabled={loading}
        >
          {loading
            ? "Analyzing GitHub Repository..."
            : "Analyze GitHub Repository"}
        </button>

      </form>

      {result && (
        <div className="github-result">

          <h3>GitHub Analysis Successful!</h3>

          <p>
            Repository: <strong>{result.repository}</strong>
          </p>

          <div className="analysis-stats">

            <div>
              <strong>{result.summary.totalFiles}</strong>
              <span>Total Files</span>
            </div>

            <div>
              <strong>{result.summary.codeFiles}</strong>
              <span>Source Files</span>
            </div>

            <div>
              <strong>{result.summary.dependencyCount}</strong>
              <span>Dependencies</span>
            </div>

          </div>

          <p className="success-message">
            Repository analyzed successfully!
          </p>

          {reportSaveMessage && (
            <p className="success-message">
              {reportSaveMessage}
            </p>
          )}

        </div>
      )}

    </section>
  );
}

export default GitHubAnalysis;