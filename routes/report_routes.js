import express from "express";
import Report from "../models/reportmodel.js";
import User from "../models/usermodel.js";


const reportrouter = express.Router();

// Create a new report
reportrouter.post("/", async (req, res) => {
  try {
    const { title, image, address, issueDescription, selectedDepartment, userId, upvotes, location } = req.body;

    // validate location
    if (!location || !Array.isArray(location.coordinates)) {
      return res.status(400).json({ message: "Invalid location" });
    }

    // find user
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    const newReport = new Report({
      title,
      image,
      address,
      issueDescription,
      selectedDepartment,
      userId: user._id,
      userEmail: user.email,
      upvotes,
      location // store directly
    });

    await newReport.save();
    res.status(201).json(newReport);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST /issues/:id/upvote
reportrouter.post("/:reportId/upvote",  async (req, res) => {
  try {
    const { reportId } = req.params;

    const report = await Report.findById(reportId);
    if (!report) return res.status(404).json({ message: "Report not found" });

    report.upvotes += 1;
    await report.save();

    res.json({ message: "Upvoted successfully", upvotes: report.upvotes });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
// routes/reportRoutes.js
reportrouter.get("/nearby", async (req, res) => {
  try {
    const { latitude, longitude, maxDistance , selectedDepartment, issueDescription } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({ message: "Latitude and longitude required" });
    }

    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    const distance = maxDistance ? parseFloat(maxDistance) : 500; // increased default

    const reports = await Report.aggregate([
      {
        $geoNear: {
          near: { type: "Point", coordinates: [lng, lat] },
          distanceField: "distance",
          maxDistance: distance,
          spherical: true
        }
      }
    ]);

    res.json(reports);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
});



export default reportrouter;
