const express = require("express");
const router = express.Router();

const AppSetting = require("../models/AppSetting");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

// GET GLOBAL COUNTDOWN SETTING
router.get("/countdown", authMiddleware, async (req, res) => {
    try {
        let setting = await AppSetting.findOne();

        if (!setting) {
            setting = await AppSetting.create({
                countdownEnabled: true
            });
        }

        res.status(200).json({
            success: true,
            countdownEnabled: setting.countdownEnabled
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to fetch countdown setting"
        });
    }
});

// UPDATE GLOBAL COUNTDOWN VISIBILITY (ADMIN ONLY)
router.patch(
    "/countdown",
    authMiddleware,
    adminMiddleware,
    async (req, res) => {
        try {
            const { enabled } = req.body;

            if (typeof enabled !== "boolean") {
                return res.status(400).json({
                    success: false,
                    message: "Enabled must be true or false"
                });
            }

            const setting = await AppSetting.findOneAndUpdate(
                {},
                { $set: { countdownEnabled: enabled } },
                {
                    new: true,
                    upsert: true,
                    setDefaultsOnInsert: true
                }
            );

            const io = req.app.get("io");

            if (io) {
                io.emit("countdown:visibility", {
                    enabled: setting.countdownEnabled
                });
            }

            res.status(200).json({
                success: true,
                countdownEnabled: setting.countdownEnabled,
                message: "Countdown visibility updated successfully"
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Failed to update countdown setting"
            });
        }
    }
);

module.exports = router;