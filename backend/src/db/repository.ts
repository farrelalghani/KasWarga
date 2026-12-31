import crypto from "node:crypto";
import bcrypt from "bcryptjs";

export interface Community {
  id: string;
  slug: string;
  name: string;
  bmkgAdm4Code: string;
}

export interface Treasurer {
  id: string;
  communityId: string;
  email: string;
  passwordHash: string;
}

export interface KasTransaction {
  id: string;
  communityId: string;
  type: "INCOME" | "EXPENSE";
  category: string;
  amount: number;
  description: string;
  receiptUrl: string | null;
  reversedOfId: string | null;
  transactionDate: string;
  createdAt: string;
}

const DEMO_COMMUNITY_ID = "c1000000-0000-4000-8000-000000000005";

class KasRepository {
  private communities = new Map<string, Community>();
  private treasurers = new Map<string, Treasurer>();
  private transactions: KasTransaction[] = [];

  constructor() {
    this.seedDemoData();
  }

  seedDemoData(): void {
    this.communities.clear();
    this.treasurers.clear();
    this.transactions = [];

    const demoCommunity: Community = {
      id: DEMO_COMMUNITY_ID,
      slug: "rt05-margahayu",
      name: "RT 05 / RW 02 Margahayu, Bandung",
      bmkgAdm4Code: "32.73.22.1001",
    };
    this.communities.set(demoCommunity.slug, demoCommunity);

    const demoTreasurer: Treasurer = {
      id: "t1000000-0000-4000-8000-000000000001",
      communityId: demoCommunity.id,
      email: "bendahara@rt05.id",
      passwordHash: bcrypt.hashSync("kaswarga123", 8),
    };
    this.treasurers.set(demoTreasurer.email, demoTreasurer);

    this.transactions.push(
      {
        id: "tx-seed-1",
        communityId: demoCommunity.id,
        type: "INCOME",
        category: "Iuran Bulanan",
        amount: 2_500_000,
        description: "Iuran keamanan & kebersihan 50 KK (Desember 2026)",
        receiptUrl: null,
        reversedOfId: null,
        transactionDate: "2026-12-05",
        createdAt: "2026-12-05T08:00:00.000Z",
      },
      {
        id: "tx-seed-2",
        communityId: demoCommunity.id,
        type: "EXPENSE",
        category: "Kebersihan",
        amount: 650_000,
        description: "Operasional pengangkutan sampah bulanan",
        receiptUrl: null,
        reversedOfId: null,
        transactionDate: "2026-12-10",
        createdAt: "2026-12-10T10:00:00.000Z",
      },
      {
        id: "tx-seed-3",
        communityId: demoCommunity.id,
        type: "EXPENSE",
        category: "Keamanan & Penerangan",
        amount: 420_000,
        description: "Token listrik pos ronda & lampu jalan gang",
        receiptUrl: null,
        reversedOfId: null,
        transactionDate: "2026-12-18",
        createdAt: "2026-12-18T14:00:00.000Z",
      },
    );
  }

  findCommunityBySlug(slug: string): Community | undefined {
    return this.communities.get(slug.toLowerCase().trim());
  }

  findCommunityById(id: string): Community | undefined {
    for (const c of this.communities.values()) {
      if (c.id === id) return c;
    }
    return undefined;
  }

  findTreasurerByEmail(email: string): Treasurer | undefined {
    return this.treasurers.get(email.toLowerCase().trim());
  }

  listTransactions(communityId: string): KasTransaction[] {
    return this.transactions
      .filter((tx) => tx.communityId === communityId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  computeTotals(communityId: string): { totalIncome: number; totalExpense: number; balance: number } {
    const items = this.listTransactions(communityId);
    let totalIncome = 0;
    let totalExpense = 0;
    for (const tx of items) {
      if (tx.type === "INCOME") totalIncome += tx.amount;
      else totalExpense += tx.amount;
    }
    return { totalIncome, totalExpense, balance: totalIncome - totalExpense };
  }

  addTransaction(input: Omit<KasTransaction, "id" | "createdAt">): KasTransaction {
    const created: KasTransaction = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    this.transactions.push(created);
    return created;
  }

  reverseTransaction(communityId: string, transactionId: string): KasTransaction {
    const original = this.transactions.find(
      (tx) => tx.id === transactionId && tx.communityId === communityId,
    );
    if (!original) {
      throw new Error("NOT_FOUND");
    }
    if (original.reversedOfId !== null) {
      throw new Error("ALREADY_REVERSAL");
    }
    if (this.transactions.some((tx) => tx.reversedOfId === transactionId)) {
      throw new Error("ALREADY_REVERSED");
    }
    return this.addTransaction({
      communityId,
      type: original.type === "INCOME" ? "EXPENSE" : "INCOME",
      category: `Koreksi: ${original.category}`,
      amount: original.amount,
      description: `[PEMBALIK] ${original.description}`,
      receiptUrl: null,
      reversedOfId: original.id,
      transactionDate: new Date().toISOString().slice(0, 10),
    });
  }
}

export const kasRepo = new KasRepository();
