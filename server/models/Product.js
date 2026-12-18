import mongoose from "mongoose";

export const CATEGORIES = ["Books", "Electronics", "Stationery", "Lab Coats", "Hostel Essentials", "Other"];
export const TYPES = ["sell", "exchange", "free"];
export const CONDITIONS = ["new", "good", "fair"];

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true },
    category: { type: String, enum: CATEGORIES, required: true },
    type: { type: String, enum: TYPES, required: true },
    condition: { type: String, enum: CONDITIONS, default: "good" },
    price: { type: Number, min: 0, default: 0 },
    imageUrl: { type: String, trim: true, default: "" },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["available", "sold"], default: "available" },
  },
  { timestamps: true }
);

export default mongoose.model("Product", productSchema);