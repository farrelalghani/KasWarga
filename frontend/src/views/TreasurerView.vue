<script setup lang="ts">
import { ref } from "vue";
import { RotateCcw } from "lucide-vue-next";
import {
  fetchPublicSummary,
  loginTreasurer,
  postTransaction,
  reverseTransaction,
  type KasTransaction,
} from "../lib/api";
import { formatIdr } from "../lib/format";

const email = ref("bendahara@rt05.id");
const password = ref("kaswarga123");
const token = ref<string | null>(null);
const transactions = ref<KasTransaction[]>([]);
const error = ref<string | null>(null);
const statusMsg = ref<string | null>(null);

const txType = ref<"INCOME" | "EXPENSE">("INCOME");
const category = ref("Iuran Bulanan");
const amount = ref(150000);
const description = ref("");
const txDate = ref(new Date().toISOString().slice(0, 10));
const receiptFile = ref<File | null>(null);

const loadTransactions = async () => {
  const summary = await fetchPublicSummary("rt05-margahayu");
  transactions.value = summary.transactions;
};

const handleLogin = async () => {
  error.value = null;
  try {
    const res = await loginTreasurer(email.value, password.value);
    token.value = res.token;
    await loadTransactions();
  } catch (err) {
    error.value = err instanceof Error ? err.message : "Login gagal.";
  }
};

const handleFile = (e: Event) => {
  const target = e.target as HTMLInputElement;
  receiptFile.value = target.files?.[0] || null;
};

const handleAddTransaction = async () => {
  if (!token.value) return;
  error.value = null;
  statusMsg.value = null;
  const fd = new FormData();
  fd.append("type", txType.value);
  fd.append("category", category.value);
  fd.append("amount", String(amount.value));
  fd.append("description", description.value);
  fd.append("transaction_date", txDate.value);
  if (receiptFile.value) {
    fd.append("receipt", receiptFile.value);
  }
  try {
    await postTransaction(token.value, fd);
    description.value = "";
    receiptFile.value = null;
    statusMsg.value = "Transaksi berhasil dicatat dan langsung tampil di Portal Warga.";
    await loadTransactions();
  } catch (err) {
    error.value = err instanceof Error ? err.message : "Gagal menyimpan transaksi.";
  }
};

const handleReverse = async (id: string) => {
  if (!token.value) return;
  error.value = null;
  try {
    await reverseTransaction(token.value, id);
    await loadTransactions();
  } catch (err) {
    error.value = err instanceof Error ? err.message : "Gagal membalik transaksi.";
  }
};
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 py-10 sm:px-6">
    <div v-if="!token" class="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 class="text-2xl font-extrabold text-slate-900">Dashboard Bendahara</h1>
      <p class="mt-1 text-xs text-slate-600">
        Demo: <code>bendahara@rt05.id</code> / <code>kaswarga123</code>
      </p>

      <form class="mt-5 space-y-4" @submit.prevent="handleLogin">
        <div>
          <label for="b-email" class="block text-sm font-semibold text-slate-700">Email</label>
          <input
            id="b-email"
            v-model="email"
            type="email"
            required
            class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label for="b-pass" class="block text-sm font-semibold text-slate-700">Kata Sandi</label>
          <input
            id="b-pass"
            v-model="password"
            type="password"
            required
            class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div v-if="error" class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          {{ error }}
        </div>
        <button
          type="submit"
          class="w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Masuk dengan JWT
        </button>
      </form>
    </div>

    <div v-else class="space-y-6" data-testid="treasurer-dashboard">
      <h1 class="text-2xl font-extrabold text-slate-900">Catat Transaksi Kas (Bendahara)</h1>

      <form
        class="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2"
        @submit.prevent="handleAddTransaction"
      >
        <div>
          <label class="block text-xs font-semibold text-slate-700">Jenis</label>
          <select v-model="txType" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="INCOME">Pemasukan</option>
            <option value="EXPENSE">Pengeluaran</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">Kategori</label>
          <input v-model="category" required class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">Nominal (Rp)</label>
          <input v-model.number="amount" type="number" min="1" required class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700">Tanggal</label>
          <input v-model="txDate" type="date" required class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div class="sm:col-span-2">
          <label class="block text-xs font-semibold text-slate-700">Deskripsi</label>
          <input v-model="description" required placeholder="Contoh: Iuran Blok A Desember" class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div class="sm:col-span-2">
          <label class="block text-xs font-semibold text-slate-700">Bukti Struk (JPEG/PNG/WebP, maks 1 MB)</label>
          <input type="file" accept="image/jpeg,image/png,image/webp" class="mt-1 text-xs" @change="handleFile" />
        </div>
        <div v-if="error" class="sm:col-span-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-800">{{ error }}</div>
        <div v-if="statusMsg" class="sm:col-span-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">{{ statusMsg }}</div>
        <button
          type="submit"
          class="sm:col-span-2 rounded-xl bg-emerald-700 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Simpan Transaksi
        </button>
      </form>

      <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 class="mb-3 text-base font-bold text-slate-900">Riwayat &amp; Koreksi Jurnal Pembalik</h2>
        <div class="space-y-2">
          <div
            v-for="tx in transactions"
            :key="tx.id"
            class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
          >
            <div>
              <div class="font-semibold text-slate-900">{{ tx.description }}</div>
              <div class="text-xs text-slate-500">{{ tx.transactionDate }} • {{ tx.category }}</div>
            </div>
            <div class="flex items-center gap-3">
              <span :class="tx.type === 'INCOME' ? 'text-teal-700 font-bold' : 'text-rose-700 font-bold'">
                {{ formatIdr(tx.amount) }}
              </span>
              <button
                v-if="!tx.reversedOfId"
                type="button"
                @click="handleReverse(tx.id)"
                class="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                <RotateCcw class="h-3.5 w-3.5" />
                Balik
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
