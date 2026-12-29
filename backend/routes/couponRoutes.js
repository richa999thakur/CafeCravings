const express = require("express");
const router = express.Router();

const Coupon = require("../models/Coupon");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

// GET ALL COUPONS (ADMIN)
router.get("/", authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const coupons = await Coupon.find().sort({ createdAt: -1 });

        res.status(200).json(coupons);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// CREATE COUPON (ADMIN)
router.post("/", authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const {
            code,
            discountType,
            discountValue,
            minOrderAmount,
            maxDiscountAmount,
            expiryDate,
            usageLimit
        } = req.body;

        if (
            !code ||
            !discountType ||
            !discountValue ||
            !expiryDate
        ) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        const existingCoupon = await Coupon.findOne({
            code: code.trim().toUpperCase()
        });

        if (existingCoupon) {
            return res.status(400).json({
                message: "Coupon code already exists"
            });
        }

        const coupon = await Coupon.create({
            code: code.trim().toUpperCase(),
            discountType,
            discountValue,
            minOrderAmount,
            maxDiscountAmount,
            expiryDate,
            usageLimit
        });

        res.status(201).json({
            message: "Coupon created successfully!",
            coupon
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// UPDATE COUPON (ADMIN)
router.put("/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const coupon = await Coupon.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!coupon) {
            return res.status(404).json({
                message: "Coupon not found"
            });
        }

        res.status(200).json({
            message: "Coupon updated successfully!",
            coupon
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});
// VALIDATE COUPON (CUSTOMER)
router.post("/validate", authMiddleware, async (req, res) => {
    try {
        const { code, orderAmount } = req.body;

        if (!code || orderAmount === undefined) {
            return res.status(400).json({
                message: "Coupon code and order amount are required"
            });
        }

        const amount = Number(orderAmount);

        if (!Number.isFinite(amount) || amount <= 0) {
            return res.status(400).json({
                message: "Invalid order amount"
            });
        }

        const coupon = await Coupon.findOne({
            code: code.trim().toUpperCase()
        });

        if (!coupon || !coupon.isActive) {
            return res.status(404).json({
                message: "Invalid or inactive coupon"
            });
        }

        if (new Date(coupon.expiryDate) < new Date()) {
            return res.status(400).json({
                message: "Coupon has expired"
            });
        }

        if (coupon.usedCount >= coupon.usageLimit) {
            return res.status(400).json({
                message: "Coupon usage limit reached"
            });
        }

        if (amount < coupon.minOrderAmount) {
            return res.status(400).json({
                message: `Minimum order amount is ₹${coupon.minOrderAmount}`
            });
        }

        let discount = 0;

        if (coupon.discountType === "Percentage") {
            discount = (amount * coupon.discountValue) / 100;

            if (coupon.maxDiscountAmount !== null) {
                discount = Math.min(
                    discount,
                    coupon.maxDiscountAmount
                );
            }
        } else {
            discount = coupon.discountValue;
        }

        discount = Math.min(discount, amount);
        discount = Math.round(discount * 100) / 100;

        res.status(200).json({
            message: "Coupon applied successfully!",
            couponCode: coupon.code,
            discount,
            finalAmount: Math.round((amount - discount) * 100) / 100
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// DELETE COUPON (ADMIN)
router.delete("/:id", authMiddleware, adminMiddleware, async (req, res) => {
    try {
        const coupon = await Coupon.findByIdAndDelete(req.params.id);

        if (!coupon) {
            return res.status(404).json({
                message: "Coupon not found"
            });
        }

        res.status(200).json({
            message: "Coupon deleted successfully!"
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;