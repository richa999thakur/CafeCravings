const express = require("express");
const router = express.Router();

const Product = require("../models/Product");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

// GET ALL PRODUCTS
router.get("/", async (req, res) => {
    try {
        const products = await Product.find().sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            products
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// INITIALIZE STOCK FOR OLD PRODUCTS
router.post(
    "/initialize-stock",
    authMiddleware,
    adminMiddleware,
    async (req, res) => {
        try {
            const result = await Product.updateMany(
                { stock: { $exists: false } },
                { $set: { stock: 20 } }
            );

            res.status(200).json({
                success: true,
                message: "Default stock initialized successfully",
                updatedProducts: result.modifiedCount
            });

        } catch (error) {
            res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }
);
// ADD PRODUCT - ADMIN ONLY
router.post("/", authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const {
            name,
            description,
            price,
            category,
            image,
            stock,
            customizationGroups
        } = req.body;

        if (!name || price === undefined || !category) {
            return res.status(400).json({
                message: "Name, price and category are required"
            });
        }

        const product = await Product.create({
            name,
            description,
            price,
            category,
            image,
            stock: stock === undefined ? 20 : stock,
            customizationGroups: Array.isArray(customizationGroups)
                ? customizationGroups
                : []
        });

        res.status(201).json({
            success: true,
            message: "Product added successfully",
            product
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});
// UPDATE PRODUCT - ADMIN ONLY
router.put("/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const product = await Product.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Product updated successfully",
            product
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// DELETE PRODUCT - ADMIN ONLY
router.delete("/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Product deleted successfully"
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

module.exports = router;