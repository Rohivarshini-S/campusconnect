import Request from "../models/Request.js";
import Product from "../models/Product.js";
import asyncHandler from "../utils/asyncHandler.js";

// POST /api/requests   body: { productId, message }
export const createRequest = asyncHandler(async (req, res) => {
  const { productId, message } = req.body;

  const product = await Product.findById(productId);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  if (product.status !== "available") {
    res.status(400);
    throw new Error("This item is no longer available");
  }
  if (product.seller.equals(req.user._id)) {
    res.status(400);
    throw new Error("You cannot request your own item");
  }

  const existing = await Request.findOne({ product: productId, requester: req.user._id });
  if (existing) {
    res.status(409);
    throw new Error("You have already requested this item");
  }

  const request = await Request.create({
    product: productId,
    requester: req.user._id,
    seller: product.seller,
    message,
  });
  res.status(201).json(request);
});

// GET /api/requests/sent
export const getSentRequests = asyncHandler(async (req, res) => {
  const requests = await Request.find({ requester: req.user._id })
    .populate("product", "title type price status")
    .populate("seller", "name email")
    .sort({ createdAt: -1 });
  res.json(requests);
});

// GET /api/requests/received
export const getReceivedRequests = asyncHandler(async (req, res) => {
  const requests = await Request.find({ seller: req.user._id })
    .populate("product", "title type price status")
    .populate("requester", "name email college")
    .sort({ createdAt: -1 });
  res.json(requests);
});

// PUT /api/requests/:id   body: { status: "accepted" | "rejected" }
export const updateRequestStatus = asyncHandler(async (req, res) => {
  const request = await Request.findById(req.params.id);
  if (!request) {
    res.status(404);
    throw new Error("Request not found");
  }
  if (!request.seller.equals(req.user._id)) {
    res.status(403);
    throw new Error("Only the seller can respond to this request");
  }
  if (request.status !== "pending") {
    res.status(400);
    throw new Error("This request was already handled");
  }

  request.status = req.body.status;
  await request.save();

  if (request.status === "accepted") {
    await Product.findByIdAndUpdate(request.product, { status: "sold" });
    // auto-reject the other pending requests for the same product
    await Request.updateMany(
      { product: request.product, _id: { $ne: request._id }, status: "pending" },
      { status: "rejected" }
    );
  }

  res.json(request);
});