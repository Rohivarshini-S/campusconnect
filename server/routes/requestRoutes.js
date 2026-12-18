import express from "express";
import { body } from "express-validator";
import {
  createRequest, getSentRequests, getReceivedRequests, updateRequestStatus,
} from "../controllers/requestController.js";
import { protect } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = express.Router();
router.use(protect); // all request routes need login

router.post(
  "/",
  [
    body("productId").isMongoId().withMessage("Valid productId is required"),
    body("message").optional().isLength({ max: 300 }).withMessage("Message max 300 characters"),
  ],
  validate,
  createRequest
);
router.get("/sent", getSentRequests);
router.get("/received", getReceivedRequests);
router.put(
  "/:id",
  [body("status").isIn(["accepted", "rejected"]).withMessage("Status must be accepted or rejected")],
  validate,
  updateRequestStatus
);

export default router;