import Product from "../models/Product.js";
import asyncHandler from "../utils/asyncHandler.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const pickFields = (body) => {
  const { title, description, category, type, condition, price, imageUrl } = body;
  const data = { title, description, category, type, condition, imageUrl };
  data.price = type === "free" ? 0 : Number(price) || 0;
  return data;
};

// GET /api/products?search=&category=&type=&minPrice=&maxPrice=&sort=
export const getProducts = asyncHandler(async (req, res) => {
  const { search, category, type, minPrice, maxPrice, sort } = req.query;
  const filter = { status: "available" };

  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ title: rx }, { description: rx }];
  }
  if (category) filter.category = category;
  if (type) filter.type = type;
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  const sortMap = {
    newest: { createdAt: -1 },
    priceAsc: { price: 1 },
    priceDesc: { price: -1 },
  };

  const products = await Product.find(filter)
    .populate("seller", "name college")
    .sort(sortMap[sort] || sortMap.newest);

  res.json(products);
});

// GET /api/products/mine
export const getMyProducts = asyncHandler(async (req, res) => {
  const products = await Product.find({ seller: req.user._id }).sort({ createdAt: -1 });
  res.json(products);
});

// GET /api/products/:id
export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).populate("seller", "name college");
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  res.json(product);
});

// POST /api/products
export const createProduct = asyncHandler(async (req, res) => {
  const product = await Product.create({ ...pickFields(req.body), seller: req.user._id });
  res.status(201).json(product);
});

// PUT /api/products/:id
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  if (!product.seller.equals(req.user._id)) {
    res.status(403);
    throw new Error("You can only edit your own listings");
  }

  Object.assign(product, pickFields(req.body));
  await product.save();
  res.json(product);
});

// DELETE /api/products/:id  (owner or admin)
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  const isOwner = product.seller.equals(req.user._id);
  if (!isOwner && req.user.role !== "admin") {
    res.status(403);
    throw new Error("Not allowed to delete this listing");
  }

  await product.deleteOne();
  res.json({ message: "Product deleted" });
});