import cors from "cors";
import express from "express";
import helmet from "helmet";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import multer from "multer";
import { z } from "zod";
import { config } from "./config.js";
import { kasRepo } from "./db/repository.js";
import { type AuthenticatedRequest, requireTreasurer } from "./middleware/auth.js";
import { getBmkgSummary } from "./services/bmkg.js";
import { validateReceiptFile } from "./services/receipt.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.maxReceiptBytes + 1 },
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

const transactionSchema = z.object({
  type: z.enum(["INCOME", "EXPENSE"]),
  category: z.string().min(2).max(50),
  amount: z.coerce.number().int().positive(),
  description: z.string().min(2).max(250),
  transaction_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export function createApp() {
  const app = express();
  app.use(helmet());
  app.use(
    cors({
      origin: config.corsOrigins,
      credentials: false,
      methods: ["GET", "POST", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    }),
  );
  app.use(express.json());

  app.get("/api/v1/health", (_req, res) => {
    res.json({ status: "ok", version: "1.0.0" });
  });

  app.get("/api/v1/public/:slug/summary", async (req, res) => {
    const community = kasRepo.findCommunityBySlug(req.params.slug);
    if (!community) {
      res.status(404).json({ detail: "Komunitas RT/RW tidak ditemukan." });
      return;
    }
    const totals = kasRepo.computeTotals(community.id);
    const transactions = kasRepo.listTransactions(community.id);
    const bmkg = await getBmkgSummary(community.bmkgAdm4Code);
    res.json({
      community,
      totals,
      transactions,
      bmkg,
    });
  });

  app.post("/api/v1/auth/login", (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ detail: "Email atau kata sandi tidak valid." });
      return;
    }
    const treasurer = kasRepo.findTreasurerByEmail(parsed.data.email);
    if (!treasurer || !bcrypt.compareSync(parsed.data.password, treasurer.passwordHash)) {
      res.status(401).json({ detail: "Email atau kata sandi salah." });
      return;
    }
    const community = kasRepo.findCommunityById(treasurer.communityId);
    const token = jwt.sign(
      { sub: treasurer.id, communityId: treasurer.communityId, email: treasurer.email },
      config.jwtSecret,
      { expiresIn: "12h" },
    );
    res.json({ token, community, email: treasurer.email });
  });

  app.post(
    "/api/v1/transactions",
    requireTreasurer,
    upload.single("receipt"),
    (req: AuthenticatedRequest, res) => {
      const checkFile = validateReceiptFile(req.file);
      if (!checkFile.valid) {
        res.status(400).json({ detail: checkFile.error });
        return;
      }
      const parsed = transactionSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ detail: "Data transaksi belum lengkap atau tidak valid." });
        return;
      }

      const receiptUrl = req.file
        ? `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`
        : null;

      const created = kasRepo.addTransaction({
        communityId: req.treasurer!.communityId,
        type: parsed.data.type,
        category: parsed.data.category,
        amount: parsed.data.amount,
        description: parsed.data.description,
        receiptUrl,
        reversedOfId: null,
        transactionDate: parsed.data.transaction_date,
      });
      res.status(201).json(created);
    },
  );

  app.post(
    "/api/v1/transactions/:id/reverse",
    requireTreasurer,
    (req: AuthenticatedRequest, res) => {
      try {
        const reversed = kasRepo.reverseTransaction(req.treasurer!.communityId, String(req.params.id));
        res.status(201).json(reversed);
      } catch (err) {
        const code = err instanceof Error ? err.message : "ERROR";
        if (code === "NOT_FOUND") {
          res.status(404).json({ detail: "Transaksi tidak ditemukan." });
          return;
        }
        res.status(400).json({ detail: "Transaksi ini tidak dapat dibalik ulang." });
      }
    },
  );

  return app;
}
