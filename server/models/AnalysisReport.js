
const mongoose = require("mongoose");

const analysisReportSchema = new mongoose.Schema(
  {
    repository: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    source: {
      type: String,
      enum: ["zip", "github"],
      required: true,
    },

    sourceUrl: {
      type: String,
      default: "",
      maxlength: 500,
    },

    summary: {
      totalFiles: {
        type: Number,
        default: 0,
      },

      codeFiles: {
        type: Number,
        default: 0,
      },

      skippedFiles: {
        type: Number,
        default: 0,
      },

      dependencyCount: {
        type: Number,
        default: 0,
      },
    },

    graph: {
      nodes: {
        type: [mongoose.Schema.Types.Mixed],
        default: [],
      },

      edges: {
        type: [mongoose.Schema.Types.Mixed],
        default: [],
      },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "AnalysisReport",
  analysisReportSchema
);
