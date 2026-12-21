
import { useMemo, useState } from "react";

function ImpactAnalysis({ graph }) {
  const nodes = graph?.nodes || [];
  const edges = graph?.edges || [];

  const [selectedFile, setSelectedFile] = useState("");

  const activeFile = nodes.some(
    (node) => node.id === selectedFile
  )
    ? selectedFile
    : nodes[0]?.id || "";

  // Find all files that directly or indirectly import the selected file
  const affectedFiles = useMemo(() => {
    const importers = new Map();

    // An edge goes from importer -> imported dependency.
    // If a dependency changes, its importers may be affected.
    for (const edge of edges) {
      if (!importers.has(edge.target)) {
        importers.set(edge.target, []);
      }

      importers.get(edge.target).push(edge.source);
    }

    const queue = (importers.get(activeFile) || []).map(
      (file) => ({ file, depth: 1 })
    );

    const bestDepth = new Map();

    while (queue.length > 0) {
      const current = queue.shift();

      if (
        current.file === activeFile ||
        bestDepth.has(current.file)
      ) {
        continue;
      }

      bestDepth.set(current.file, current.depth);

      const nextImporters = importers.get(current.file) || [];

      for (const file of nextImporters) {
        queue.push({
          file,
          depth: current.depth + 1,
        });
      }
    }

    return Array.from(bestDepth.entries()).map(
      ([file, depth]) => ({
        file,
        depth,
      })
    );
  }, [edges, activeFile]);

  if (nodes.length === 0) {
    return <p>No files available for impact analysis.</p>;
  }

  return (
    <div className="impact-analysis">
      <div className="impact-control">
        <label htmlFor="impact-file-select">
          Select a file to change
        </label>

        <select
          id="impact-file-select"
          value={activeFile}
          onChange={(event) =>
            setSelectedFile(event.target.value)
          }
        >
          {nodes.map((node) => (
            <option key={node.id} value={node.id}>
              {node.id}
            </option>
          ))}
        </select>
      </div>

      <div className="impact-summary">
        <strong>{affectedFiles.length}</strong>
        <span>Potentially affected files</span>
      </div>

      <h4>Impact Report</h4>

      {affectedFiles.length > 0 ? (
        <div className="impact-list">
          {affectedFiles.map((item) => (
            <div className="impact-item" key={item.file}>
              <div>
                <strong>{item.file}</strong>
                <p>
                  {item.depth === 1
                    ? "Direct dependent"
                    : "Indirect dependent"}
                </p>
              </div>

              <span className="impact-badge">
                {item.depth === 1
                  ? "Direct impact"
                  : "Indirect impact"}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="no-impact">
          No dependent files were found for this selection.
        </p>
      )}

      <p className="impact-note">
        Results are based on detected static file dependencies.
        They are candidates for review, not guaranteed runtime failures.
      </p>
    </div>
  );
}

export default ImpactAnalysis;
