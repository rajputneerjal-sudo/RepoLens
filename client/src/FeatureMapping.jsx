
import { useState } from "react";

function FeatureMapping({ onResults }) {
  const [archive, setArchive] = useState(null);
  const [feature, setFeature] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  async function handleFeatureSearch(event) {
    event.preventDefault();

    if (!archive) {
      setError("Please select a ZIP repository.");
      return;
    }

    if (!archive.name.toLowerCase().endsWith(".zip")) {
      setError("Please select a ZIP file.");
      return;
    }

    if (archive.size > 10 * 1024 * 1024) {
      setError("ZIP file must be smaller than 10 MB.");
      return;
    }

    if (feature.trim().length < 2) {
      setError("Enter a feature name with at least 2 characters.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("archive", archive);

      const response = await fetch(
        `http://localhost:5000/api/analyze/feature-map?feature=${encodeURIComponent(feature.trim())}`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Feature mapping failed.");
      }

      setResult(data);
      onResults?.(data);

    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="project-section feature-mapping-section">

      <div className="section-heading">
        <div>
          <h2>Feature Mapping</h2>
          <p>
            Discover which source files are associated
            with a particular application feature.
          </p>
        </div>
      </div>

      <form onSubmit={handleFeatureSearch} className="feature-form">

        <div className="form-group">
          <label>Select Repository ZIP</label>

          <input
            type="file"
            accept=".zip,application/zip"
            onChange={(event) => {
              setArchive(event.target.files?.[0] || null);
              setResult(null);
              setError("");
              onResults?.(null);
            }}
          />

          <p className="helper-text">
            ZIP files only. Maximum size: 10 MB.
          </p>
        </div>

        <div className="form-group">
          <label>Feature Name</label>

          <input
            type="text"
            placeholder="Example: authentication, payments, users"
            value={feature}
            onChange={(event) => setFeature(event.target.value)}
            minLength={2}
            maxLength={60}
            required
          />
        </div>

        {error && (
          <p className="error-message">{error}</p>
        )}

        <button
          className="submit-button"
          type="submit"
          disabled={loading}
        >
          {loading ? "Searching Files..." : "Find Related Files"}
        </button>

      </form>

      {result && (
        <div className="feature-results">

          <h3>Feature Mapping Results</h3>

          <p>
            Feature: <strong>{result.feature}</strong>
          </p>

          <div className="analysis-stats">

            <div>
              <strong>{result.totalSourceFiles}</strong>
              <span>Source Files</span>
            </div>

            <div>
              <strong>{result.matchedFileCount}</strong>
              <span>Matching Files</span>
            </div>

          </div>

          <h3>Related Files</h3>

          {result.matchedFiles.length > 0 ? (

            <div className="feature-file-list">

              {result.matchedFiles.map((item) => (

                <div className="feature-file-card" key={item.file}>

                  <strong>📄 {item.file}</strong>

                  <p>
                    Matched terms: {item.matchedTerms.join(", ")}
                  </p>

                  <span>
                    Matched in: {item.matchedIn.join(", ")}
                  </span>

                </div>

              ))}

            </div>

          ) : (

            <div className="empty-state">
              <h3>No matching files found</h3>
              <p>
                Try another feature name or inspect a different repository.
              </p>
            </div>

          )}

          <p className="impact-note">
            Results are based on keyword matching in file paths
            and source code. They are suggestions, not confirmed
            functional relationships.
          </p>

        </div>
      )}

    </section>
  );
}

export default FeatureMapping;