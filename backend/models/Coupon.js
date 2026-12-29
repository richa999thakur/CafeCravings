const mongoose = require("mongoose");

const couponSchema = new mongoose.Schema(
    {
        code: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            uppercase: true
        },

        discountType: {
            type: String,
            enum: ["Percentage", "Fixed"],
            required: true
        },

        discountValue: {
            type: Number,
            required: true,
            min: 1
        },

        minOrderAmount: {
            type: Number,
            default: 0,
            min: 0
        },

        maxDiscountAmount: {
            type: Number,
            default: null
        },

        expiryDate: {
            type: Date,
            required: true
        },

        usageLimit: {
            type: Number,
            default: 100,
            min: 1
        },

        usedCount: {
            type: Number,
            default: 0
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Coupon", couponSchema);