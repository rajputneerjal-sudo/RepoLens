
const express = require("express");
const router = express.Router();

const AnalysisReport = require("../models/AnalysisReport");

// GET: Retrieve the latest 20 analysis reports
router.get("/", async (req, res) => {
  try {
    const reports = await AnalysisReport.find()
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.status(200).json({
      success: true,
      count: reports.length,
      reports,
    });

  } catch (error) {
    console.error("Fetch reports error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve analysis reports.",
    });
  }
});

// POST: Save an analysis report
router.post("/", async (req, res) => {
  try {
    const {
      repository,
      source,
      sourceUrl = "",
      summary = {},
      graph = {},
    } = req.body || {};

    if (
      typeof repository !== "string" ||
      !repository.trim() ||
      repository.length > 200
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid repository name is required.",
      });
    }

    if (!["zip", "github"].includes(source)) {
      return res.status(400).json({
        success: false,
        message: "Source must be zip or github.",
      });
    }

    if (
      typeof sourceUrl !== "string" ||
      sourceUrl.length > 500
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid source URL.",
      });
    }

    const nodes = Array.isArray(graph.nodes) ? graph.nodes : [];
    const edges = Array.isArray(graph.edges) ? graph.edges : [];

    if (nodes.length > 2000 || edges.length > 5000) {
      return res.status(400).json({
        success: false,
        message: "Analysis graph exceeds the allowed size.",
      });
    }

    function safeCount(value) {
      const number = Number(value);
      return Number.isSafeInteger(number) && number >= 0
        ? number
        : 0;
    }

    const report = await AnalysisReport.create({
      repository: repository.trim(),
      source,
      sourceUrl: sourceUrl.trim(),

      summary: {
        totalFiles: safeCount(summary.totalFiles),
        codeFiles: safeCount(summary.codeFiles),
        skippedFiles: safeCount(summary.skippedFiles),
        dependencyCount: safeCount(summary.dependencyCount),
      },

      graph: {
        nodes,
        edges,
      },
    });

    res.status(201).json({
      success: true,
      message: "Analysis report saved successfully.",
      report,
    });

  } catch (error) {
    console.error("Save report error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to save analysis report.",
    });
  }
});

module.exports = router;
