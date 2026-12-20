import express from "express";
import * as pollController from "./poll.controller.js";
import { authenticate, optionalProtect } from "../auth/auth.middleware.js";
import validate from "../../common/middleware/validate.middleware.js";
import CreatePollDto from "./dto/create-poll.dto.js";
import UpdatePollDto from "./dto/update-poll.dto.js";

const router = express.Router();

// Public routes
// un authenticated user can seen and vote
router.get("/", pollController.listPolls);
router.get("/mine", authenticate, pollController.listMyPolls);
router.get("/:id", optionalProtect, pollController.getPollById);

// Protected routes (create / update / delete — not /mine, already registered above)
router.use(authenticate); // After this line middleware authenticate execute for all routes
/**
 * In express, router.use() registers middleware into router's middleware stack
 * and when request comes, express executes middleware and route in order
 */

// User should be authenticated
// Protected routes
router.post("/", validate(CreatePollDto), pollController.createPoll);
router.patch("/:id", validate(UpdatePollDto), pollController.updatePoll);
router.delete("/:id", pollController.deletePoll);

export default router;
