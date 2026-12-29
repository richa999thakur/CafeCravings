const express = require("express");
const router = express.Router();

const Review = require("../models/Review");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

// ADMIN CHECK
const adminMiddleware = async (req, res, next) => {
    try {
        const user = await User.findById(
            req.user.id || req.user._id
        );

        if (!user || user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Admin access only"
            });
        }

        next();
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Admin verification failed"
        });
    }
};

// ADMIN: GET ALL REVIEWS
router.get(
    "/admin/all",
    authMiddleware,
    adminMiddleware,
    async (req, res) => {
        try {
            const reviews = await Review.find()
                .populate("user", "name email")
                .sort({ createdAt: -1 });

            res.status(200).json({
                success: true,
                reviews
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Failed to fetch all reviews",
                error: error.message
            });
        }
    }
);

// ADMIN: DELETE REVIEW
router.delete(
    "/admin/:id",
    authMiddleware,
    adminMiddleware,
    async (req, res) => {
        try {
            const review = await Review.findByIdAndDelete(
                req.params.id
            );

            if (!review) {
                return res.status(404).json({
                    success: false,
                    message: "Review not found"
                });
            }

            res.status(200).json({
                success: true,
                message: "Review deleted successfully"
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Failed to delete review",
                error: error.message
            });
        }
    }
);

// GET REVIEWS BY PRODUCT
router.get("/:productId", async (req, res) => {
    try {
        const reviews = await Review.find({
            productId: req.params.productId
        }).sort({ createdAt: -1 });

        res.status(200).json(reviews);
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch reviews",
            error: error.message
        });
    }
});

// ADD REVIEW
router.post("/", authMiddleware, async (req, res) => {
    try {
        const { productId, productName, rating, comment } = req.body;

        if (!productId || !productName || !rating || !comment) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        if (Number(rating) < 1 || Number(rating) > 5) {
            return res.status(400).json({
                success: false,
                message: "Rating must be between 1 and 5"
            });
        }

        const user = await User.findById(
            req.user.id || req.user._id
        );

        const review = await Review.create({
            productId,
            productName,
            rating: Number(rating),
            comment,
            user: req.user.id || req.user._id,
            userName: user ? user.name : "Customer"
        });

        res.status(201).json({
            success: true,
            message: "Review added successfully",
            review
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to add review",
            error: error.message
        });
    }
});

module.exports = router;