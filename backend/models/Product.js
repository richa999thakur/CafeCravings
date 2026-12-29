const mongoose = require("mongoose");

const customizationOptionSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        extraPrice: {
            type: Number,
            default: 0,
            min: 0
        },
        available: {
            type: Boolean,
            default: true
        }
    },
    { _id: true }
);

const customizationGroupSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        type: {
            type: String,
            enum: ["single", "multiple"],
            default: "multiple"
        },
        required: {
            type: Boolean,
            default: false
        },
        options: {
            type: [customizationOptionSchema],
            default: []
        }
    },
    { _id: true }
);

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },
        description: {
            type: String,
            default: ""
        },
        price: {
            type: Number,
            required: true,
            min: 0
        },
        category: {
            type: String,
            required: true
        },
        image: {
            type: String,
            default: ""
        },
        available: {
            type: Boolean,
            default: true
        },
        stock: {
            type: Number,
            default: 20,
            min: 0
        },

        // FOOD CUSTOMIZATION
        customizationGroups: {
            type: [customizationGroupSchema],
            default: []
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);