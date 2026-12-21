
const express = require("express");
const multer = require("multer");
const yauzl = require("yauzl");
const path = require("path");
const parser = require("@babel/parser");
const traverse = require("@babel/traverse").default;

const router = express.Router();

// ==========================================
// CONFIGURATION
// ==========================================

const MAX_UPLOAD_SIZE = 10 * 1024 * 1024;
const MAX_ENTRIES = 2000;
const MAX_UNCOMPRESSED_SIZE = 50 * 1024 * 1024;
const MAX_SOURCE_FILE_SIZE = 1024 * 1024;

const EXTENSIONS = new Set([
  ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs",
]);

const IGNORED_FOLDERS = new Set([
  "node_modules", ".git", "dist", "build",
  "coverage", ".next",
]);

const SUFFIXES = [
  ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs",
];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_SIZE,
    files: 1,
    fields: 0,
  },
  fileFilter: (req, file, callback) => {
    if (path.extname(file.originalname).toLowerCase() !== ".zip") {
      return callback(new Error("Please upload a ZIP file."));
    }
    callback(null, true);
  },
});

// ==========================================
// ZIP ENTRY READER
// ==========================================

function readEntryBuffer(zipfile, entry) {
  return new Promise((resolve, reject) => {
    zipfile.openReadStream(entry, (error, stream) => {
      if (error) return reject(error);

      const chunks = [];
      let totalSize = 0;
      let settled = false;

      function fail(err) {
        if (settled) return;
        settled = true;
        reject(err);
      }

      stream.on("data", (chunk) => {
        totalSize += chunk.length;

        if (totalSize > MAX_SOURCE_FILE_SIZE) {
          stream.destroy(
            new Error("Source file exceeds the 1 MB limit.")
          );
          return;
        }

        chunks.push(chunk);
      });

      stream.on("error", fail);

      stream.on("end", () => {
        if (settled) return;
        settled = true;
        resolve(Buffer.concat(chunks));
      });
    });
  });
}

// ==========================================
// ZIP SCANNER
// ==========================================

function scanZip(buffer) {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(
      buffer,
      {
        lazyEntries: true,
        validateEntrySizes: true,
      },
      (error, zipfile) => {
        if (error) {
          return reject(new Error("Invalid ZIP archive."));
        }

        let entryCount = 0;
        let totalFiles = 0;
        let codeFiles = 0;
        let uncompressedSize = 0;
        let finished = false;
        let reading = false;

        const files = [];
        const knownPaths = new Set();

        function fail(err) {
          if (finished) return;
          finished = true;

          try {
            zipfile.close();
          } catch (_) {}

          reject(err);
        }

        function nextEntry() {
          if (!finished) {
            reading = false;
            zipfile.readEntry();
          }
        }

        zipfile.on("error", fail);

        zipfile.on("entry", (entry) => {
          if (finished || reading) return;
          reading = true;

          (async () => {
            entryCount++;

            if (entryCount > MAX_ENTRIES) {
              throw new Error("Too many ZIP entries.");
            }

            const fileName = entry.fileName.replace(/\\/g, "/");
            const parts = fileName.split("/");

            if (
              fileName.startsWith("/") ||
              /^[a-zA-Z]:/.test(fileName) ||
              parts.includes("..") ||
              fileName.includes("\0")
            ) {
              throw new Error("Unsafe file path detected.");
            }

            if (fileName.endsWith("/")) {
              nextEntry();
              return;
            }

            totalFiles++;

            const entrySize = Number(entry.uncompressedSize || 0);
            uncompressedSize += entrySize;

            if (uncompressedSize > MAX_UNCOMPRESSED_SIZE) {
              throw new Error(
                "ZIP exceeds the 50 MB uncompressed limit."
              );
            }

            const normalizedPath = path.posix.normalize(fileName);

            if (knownPaths.has(normalizedPath)) {
              throw new Error("Duplicate ZIP file path detected.");
            }

            knownPaths.add(normalizedPath);

            const baseName = parts[parts.length - 1];

            const ignored = parts.some((part) =>
              IGNORED_FOLDERS.has(part.toLowerCase())
            );

            const sensitive =
              /^\.env($|\.)/i.test(baseName) ||
              [".npmrc", ".pypirc"].includes(
                baseName.toLowerCase()
              );

            const extension =
              path.posix.extname(baseName).toLowerCase();

            if (
              ignored ||
              sensitive ||
              !EXTENSIONS.has(extension) ||
              entrySize > MAX_SOURCE_FILE_SIZE
            ) {
              nextEntry();
              return;
            }

            const content = await readEntryBuffer(zipfile, entry);

            files.push({
              path: normalizedPath,
              content: content.toString("utf8"),
            });

            codeFiles++;
            nextEntry();
          })().catch(fail);
        });

        zipfile.on("end", () => {
          if (finished) return;
          finished = true;

          resolve({
            files,
            summary: {
              totalFiles,
              codeFiles,
              skippedFiles: totalFiles - codeFiles,
            },
          });
        });

        zipfile.readEntry();
      }
    );
  });
}

// ==========================================
// IMPORT EXTRACTION
// ==========================================

function getAllImports(file) {
  const specifiers = [];

  try {
    const extension = path.posix.extname(file.path).toLowerCase();
    const plugins = ["jsx"];

    if (extension === ".ts" || extension === ".tsx") {
      plugins.push("typescript");
    }

    const ast = parser.parse(file.content, {
      sourceType: "unambiguous",
      plugins,
      errorRecovery: false,
    });

    function addSource(node) {
      if (node && typeof node.value === "string") {
        specifiers.push(node.value);
      }
    }

    traverse(ast, {
      ImportDeclaration(p) {
        addSource(p.node.source);
      },

      ExportNamedDeclaration(p) {
        addSource(p.node.source);
      },

      ExportAllDeclaration(p) {
        addSource(p.node.source);
      },

      CallExpression(p) {
        const node = p.node;

        const isRequire =
          node.callee.type === "Identifier" &&
          node.callee.name === "require";

        const isDynamicImport =
          node.callee.type === "Import";

        if (
          (isRequire || isDynamicImport) &&
          node.arguments.length === 1
        ) {
          addSource(node.arguments[0]);
        }
      },
    });

    return {
      specifiers: [...new Set(specifiers)],
      parseError: false,
    };

  } catch (error) {
    return {
      specifiers: [],
      parseError: true,
    };
  }
}

// ==========================================
// DEPENDENCY RESOLUTION
// ==========================================

function resolveDependency(importer, specifier, knownFiles) {
  const base = path.posix.normalize(
    path.posix.join(
      path.posix.dirname(importer),
      specifier
    )
  );

  if (
    base === ".." ||
    base.startsWith("../") ||
    base.startsWith("/")
  ) {
    return null;
  }

  const candidates = [base];

  if (!path.posix.extname(base)) {
    for (const extension of SUFFIXES) {
      candidates.push(base + extension);
    }

    for (const extension of SUFFIXES) {
      candidates.push(
        path.posix.join(base, "index" + extension)
      );
    }
  }

  return (
    candidates.find((candidate) => knownFiles.has(candidate)) ||
    null
  );
}

// ==========================================
// DEPENDENCY GRAPH GENERATOR
// ==========================================

function buildGraph(files) {
  const knownFiles = new Set(
    files.map((file) => file.path)
  );

  const nodes = files.map((file) => ({
    id: file.path,
    label: path.posix.basename(file.path),
  }));

  const edges = [];
  const seen = new Set();
  const externalImports = new Set();
  const unresolvedLocalImports = [];
  const parseErrors = [];

  for (const file of files) {
    const result = getAllImports(file);

    if (result.parseError) {
      parseErrors.push(file.path);
      continue;
    }

    for (const specifier of result.specifiers) {
      if (
        specifier.startsWith("./") ||
        specifier.startsWith("../")
      ) {
        const target = resolveDependency(
          file.path,
          specifier,
          knownFiles
        );

        if (!target) {
          unresolvedLocalImports.push({
            source: file.path,
            specifier,
          });
          continue;
        }

        const id = `${file.path}::${target}`;

        if (!seen.has(id)) {
          seen.add(id);
          edges.push({
            id,
            source: file.path,
            target,
          });
        }

      } else {
        externalImports.add(specifier);
      }
    }
  }

  return {
    nodes,
    edges,
    externalImports: [...externalImports],
    unresolvedLocalImports,
    parseErrors,
  };
}

// ==========================================
// UPLOAD MIDDLEWARE
// ==========================================

function handleUpload(req, res, next) {
  upload.single("archive")(req, res, (error) => {
    if (error) {
      const status =
        error.code === "LIMIT_FILE_SIZE" ? 413 : 400;

      return res.status(status).json({
        success: false,
        message: error.message,
      });
    }

    next();
  });
}

// ==========================================
// ROUTE 1: ZIP REPOSITORY ANALYSIS
// ==========================================

router.post("/", handleUpload, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a ZIP file.",
      });
    }

    const result = await scanZip(req.file.buffer);
    const graph = buildGraph(result.files);

    return res.status(200).json({
      success: true,
      message: "Codebase dependency analysis completed.",
      fileName: path.basename(req.file.originalname),
      summary: {
        ...result.summary,
        dependencyCount: graph.edges.length,
      },
      graph,
    });

  } catch (error) {
    console.error("Analysis error:", error);

    return res.status(400).json({
      success: false,
      message:
        "Repository analysis failed. Please check your ZIP file.",
    });
  }
});

// ==========================================
// FEATURE MAPPING CONFIGURATION
// ==========================================

const FEATURE_SYNONYMS = [
  {
    names: ["authentication", "auth", "login", "sign in", "signin"],
    terms: [
      "authentication", "auth", "login", "logout",
      "signin", "signup", "register", "password",
      "token", "session",
    ],
  },
  {
    names: ["payment", "payments", "checkout", "billing"],
    terms: [
      "payment", "payments", "checkout",
      "billing", "invoice", "stripe", "paypal",
    ],
  },
  {
    names: ["user management", "user", "users", "profile"],
    terms: [
      "user", "users", "profile", "account",
      "permission", "role",
    ],
  },
  {
    names: ["dashboard", "analytics"],
    terms: [
      "dashboard", "analytics", "statistics",
      "metrics", "chart",
    ],
  },
  {
    names: ["notification", "notifications"],
    terms: [
      "notification", "notifications",
      "alert", "email", "message",
    ],
  },
  {
    names: ["product", "products", "inventory"],
    terms: [
      "product", "products", "inventory",
      "catalog", "stock",
    ],
  },
  {
    names: ["order", "orders"],
    terms: [
      "order", "orders", "cart", "purchase",
      "shipping",
    ],
  },
];

// ==========================================
// FEATURE KEYWORD GENERATOR
// ==========================================

function getFeatureTerms(query) {
  const normalized = query.toLowerCase().trim();

  const terms = new Set(
    normalized
      .split(/[^a-z0-9]+/)
      .filter((term) => term.length >= 2)
  );

  for (const group of FEATURE_SYNONYMS) {
    if (
      group.names.some((name) => normalized.includes(name))
    ) {
      group.terms.forEach((term) => terms.add(term));
    }
  }

  return [...terms];
}

// ==========================================
// ROUTE 2: FEATURE MAPPING
// ==========================================

router.post("/feature-map", handleUpload, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a ZIP file.",
      });
    }

    const feature = String(req.query.feature || "").trim();

    if (feature.length < 2 || feature.length > 60) {
      return res.status(400).json({
        success: false,
        message: "Feature name must contain 2 to 60 characters.",
      });
    }

    const result = await scanZip(req.file.buffer);
    const terms = getFeatureTerms(feature);

    const matchedFiles = result.files
      .map((file) => {
        const filePath = file.path.toLowerCase();
        const content = file.content.toLowerCase();

        const pathMatches = terms.filter((term) =>
          filePath.includes(term)
        );

        const contentMatches = terms.filter((term) =>
          content.includes(term)
        );

        const matchedTerms = [
          ...new Set([...pathMatches, ...contentMatches]),
        ];

        const matchedIn = [];

        if (pathMatches.length > 0) {
          matchedIn.push("file path");
        }

        if (contentMatches.length > 0) {
          matchedIn.push("source code");
        }

        if (matchedTerms.length === 0) {
          return null;
        }

        return {
          file: file.path,
          matchedTerms,
          matchedIn,
        };
      })
      .filter(Boolean);

    return res.status(200).json({
      success: true,
      feature,
      matchingMethod: "keyword-based",
      totalSourceFiles: result.files.length,
      matchedFileCount: matchedFiles.length,
      matchedFiles,
      message: "Feature mapping completed successfully.",
    });

  } catch (error) {
    console.error("Feature mapping error:", error);

    return res.status(400).json({
      success: false,
      message:
        "Feature mapping failed. Please check your ZIP file.",
    });
  }
});

// ==========================================
// ROUTE 3: GITHUB REPOSITORY ANALYSIS
// ==========================================

router.post("/github", async (req, res) => {
  let reader;

  try {
    const repositoryUrl = req.body?.repositoryUrl;

    if (
      typeof repositoryUrl !== "string" ||
      repositoryUrl.length > 500
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid GitHub repository URL.",
      });
    }

    let parsedUrl;

    try {
      parsedUrl = new URL(repositoryUrl);
    } catch {
      return res.status(400).json({
        success: false,
        message: "Invalid repository URL.",
      });
    }

    if (
      parsedUrl.protocol !== "https:" ||
      parsedUrl.hostname !== "github.com" ||
      parsedUrl.username ||
      parsedUrl.password ||
      parsedUrl.port ||
      parsedUrl.search ||
      parsedUrl.hash
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Only HTTPS public GitHub repository URLs are supported.",
      });
    }

    const parts = parsedUrl.pathname
      .replace(/\/+$/, "")
      .split("/")
      .filter(Boolean);

    if (parts.length !== 2) {
      return res.status(400).json({
        success: false,
        message:
          "Use this format: https://github.com/owner/repository",
      });
    }

    const owner = parts[0];
    const repo = parts[1].replace(/\.git$/i, "");

    const validName = /^[a-zA-Z0-9_.-]+$/;

    if (
      !validName.test(owner) ||
      !validName.test(repo) ||
      owner === "." ||
      owner === ".." ||
      repo === "." ||
      repo === ".."
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid GitHub owner or repository name.",
      });
    }

    const githubApiUrl =
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/zipball`;

    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, 30000);

    let githubResponse;

    try {
      githubResponse = await fetch(githubApiUrl, {
        // FIX: GitHub zipball normally redirects to the archive host.
        redirect: "follow",

        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "RepoLens-Developer-Tool",
          "X-GitHub-Api-Version": "2022-11-28",
        },

        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!githubResponse.ok) {
      return res.status(
        githubResponse.status === 404 ? 404 : 400
      ).json({
        success: false,
        message:
          githubResponse.status === 404
            ? "Repository not found or it is private."
            : `GitHub returned status ${githubResponse.status}.`,
      });
    }

    if (!githubResponse.body) {
      throw new Error("Unable to read GitHub archive.");
    }

    reader = githubResponse.body.getReader();

    const chunks = [];
    let totalSize = 0;

    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalSize += value.byteLength;

      if (totalSize > MAX_UPLOAD_SIZE) {
        await reader.cancel();

        return res.status(413).json({
          success: false,
          message:
            "GitHub repository archive exceeds the 10 MB limit.",
        });
      }

      chunks.push(Buffer.from(value));
    }

    const archiveBuffer = Buffer.concat(chunks);
    const result = await scanZip(archiveBuffer);
    const graph = buildGraph(result.files);

    return res.status(200).json({
      success: true,
      message: "GitHub repository analyzed successfully.",
      repository: `${owner}/${repo}`,
      summary: {
        ...result.summary,
        dependencyCount: graph.edges.length,
      },
      graph,
    });

  } catch (error) {
    console.error("GitHub analysis error:", error);

    if (reader) {
      try {
        await reader.cancel();
      } catch (_) {}
    }

    const isTimeout =
      error.name === "AbortError" ||
      error.name === "TimeoutError";

    return res.status(isTimeout ? 504 : 500).json({
      success: false,
      message: isTimeout
        ? "GitHub request timed out. Please try again."
        : "GitHub repository analysis failed. Please try again.",
    });
  }
});

module.exports = router;
