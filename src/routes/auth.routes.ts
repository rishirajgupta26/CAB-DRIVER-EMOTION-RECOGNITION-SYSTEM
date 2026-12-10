
import { Router } from "express";
import {
  registerDriver,
  loginUser,
} from "../controllers/auth.controller.js";

const router = Router();

// Driver Registration
router.post("/register", registerDriver);

// Driver and Admin Login
router.post("/login", loginUser);

export default router;
