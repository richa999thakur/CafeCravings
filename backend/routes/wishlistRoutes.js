const express = require("express");
const router = express.Router();

const Wishlist = require("../models/Wishlist");
const Product = require("../models/Product");
const authMiddleware = require("../middleware/authMiddleware");
const User = require("../models/User");

// GET MY WISHLIST
router.get("/", authMiddleware, async (req, res) => {
    try {
        let wishlist = await Wishlist.findOne({
            user: req.user.id || req.user._id
        }).populate("products");

        if (!wishlist) {
            wishlist = await Wishlist.create({
                user: req.user.id || req.user._id,
                products: []
            });
        }

        res.status(200).json({
            success: true,
            wishlist
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch wishlist",
            error: error.message
        });
    }
});

// ADD PRODUCT TO WISHLIST
router.post("/add", authMiddleware, async (req, res) => {
    try {
        const { productId } = req.body;

        if (!productId) {
            return res.status(400).json({
                success: false,
                message: "Product ID is required"
            });
        }

        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        let wishlist = await Wishlist.findOne({
            user: req.user.id || req.user._id
        });

        if (!wishlist) {
            wishlist = new Wishlist({
                user: req.user.id || req.user._id,
                products: []
            });
        }

        if (wishlist.products.some(id => id.toString() === productId)) {
            return res.status(400).json({
                success: false,
                message: "Product already in wishlist"
            });
        }

        wishlist.products.push(productId);
        await wishlist.save();

        res.status(200).json({
            success: true,
            message: "Product added to wishlist",
            wishlist
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to add product",
            error: error.message
        });
    }
});

// REMOVE PRODUCT FROM WISHLIST
router.delete("/remove/:productId", authMiddleware, async (req, res) => {
    try {
        const wishlist = await Wishlist.findOne({
            user: req.user.id || req.user._id
        });

        if (!wishlist) {
            return res.status(404).json({
                success: false,
                message: "Wishlist not found"
            });
        }

        wishlist.products = wishlist.products.filter(
            id => id.toString() !== req.params.productId
        );

        await wishlist.save();

        res.status(200).json({
            success: true,
            message: "Product removed from wishlist"
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to remove product",
            error: error.message
        });
    }
});

// ADMIN: GET ALL CUSTOMER WISHLISTS
router.get("/admin/all", authMiddleware, async (req, res) => {
    try {
        const admin = await User.findById(
            req.user.id || req.user._id
        );

        if (!admin || admin.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin access only"
            });
        }

        const wishlists = await Wishlist.find()
            .populate("user", "name email")
            .populate("products")
            .sort({ updatedAt: -1 });

        res.status(200).json({
            success: true,
            wishlists
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch customer wishlists",
            error: error.message
        });
    }
});

module.exports = router;