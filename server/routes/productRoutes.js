import express from "express";
import { body } from "express-validator";
import {
  getProducts, getMyProducts, getProduct,
  createProduct, updateProduct, deleteProduct,
} from "../controllers/productController.js";
import { protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { CATEGORIES, TYPES, CONDITIONS } from "../models/Product.js";

const router = express.Router();

const productRules = [
  body("title").trim().notEmpty().withMessage("Title is required")
    .isLength({ max: 100 }).withMessage("Title max 100 characters"),
  body("description").trim().notEmpty().withMessage("Description is required"),
  body("category").isIn(CATEGORIES).withMessage("Invalid category"),
  body("type").isIn(TYPES).withMessage("Type must be sell, exchange or free"),
  body("condition").optional().isIn(CONDITIONS).withMessage("Invalid condition"),
  body("price").optional({ values: "falsy" }).isFloat({ min: 0 }).withMessage("Price must be 0 or more"),
  body("imageUrl").optional({ values: "falsy" }).isURL().withMessage("Image must be a valid URL"),
];

router.get("/", getProducts);
router.get("/mine", protect, getMyProducts); // must be BEFORE "/:id"
router.get("/:id", getProduct);
router.post("/", protect, productRules, validate, createProduct);
router.put("/:id", protect, productRules, validate, updateProduct);
router.delete("/:id", protect, deleteProduct);

export default router;