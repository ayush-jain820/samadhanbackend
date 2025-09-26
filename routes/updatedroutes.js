import express from "express";
import mongoose from "mongoose";
import User from "../models/usermodel.js"; // adjust path

const updaterouter = express.Router();

updaterouter.put("/update/:id", async (req, res) => {
  const { id } = req.params;

  // Check if id is valid ObjectId
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: "Invalid ID" });
  }

  try {
    const updatedUser = await User.findByIdAndUpdate(id, req.body, { new: true });
    if (!updatedUser) return res.status(404).json({ message: "User not found" });

    res.status(200).json(updatedUser);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default updaterouter;
