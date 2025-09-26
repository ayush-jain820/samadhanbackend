import mongoose from "mongoose";

const reportSchema = new mongoose.Schema({
  title: { type: String, required: true },
  image: { type: String },  // store URL/path
  address: { type: String, required: true },
  issueDescription: { type: String, required: true },
  selectedDepartment: { type: String, required: true },
  status: { 
    type: String, 
    enum: ["Pending", "In Progress", "Resolved"], 
    default: "Pending" 
  },
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    required: true 
  }, // link to user
   location: {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point",
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
    },
  },
  userEmail: { type: String, required: true },
  upvotes: { type: Number, default: 1 }, // snapshot for notifications
}, { timestamps: true });



reportSchema.index({ location: '2dsphere' });

export default mongoose.model("Report", reportSchema, "reportsTree");
