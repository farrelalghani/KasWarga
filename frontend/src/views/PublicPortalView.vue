<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { CloudSun, Printer, Share2, ShieldCheck } from "lucide-vue-next";
import { fetchPublicSummary, type PublicSummaryResponse } from "../lib/api";
import { formatIdr } from "../lib/format";

const route = useRoute();
const summary = ref<PublicSummaryResponse | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);

const slug = computed(() => String(route.params.slug || "rt05-margahayu"));

const load = async () => {
  loading.value = true;
  error.value = null;
  try {
    summary.value = await fetchPublicSummary(slug.value);
  } catch (err) {
    error.value = err instanceof Error ? err.message : "Gagal memuat data kas warga.";
  } finally {
    loading.value = false;
  }
};

onMounted(() => {
  void load();
});

const waHref = computed(() => {
  if (!summary.value) return "#";
  const text = `Rekap Kas ${summary.value.community.name}: Saldo ${formatIdr(summary.value.totals.balance)}, Pemasukan ${formatIdr(summary.value.totals.totalIncome)}, Pengeluaran ${formatIdr(summary.value.totals.totalExpense)}. Cek transparan di KasWarga Terbuka.`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
});

const handlePrint = () => {
  window.print();
};
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-10 sm:px-6">
    <div v-if="loading" class="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
      Memuat buku kas transparan &amp; prakiraan cuaca BMKG...
    </div>

    <div v-else-if="error" class="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
      {{ error }}
    </div>

    <div v-else-if="summary" class="space-y-8" data-testid="public-portal">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div class="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
            <ShieldCheck class="h-3.5 w-3.5" aria-hidden="true" />
            Read-Only Publik • Tanpa Login Warga
          </div>
          <h1 class="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            {{ summary.community.name }}
          </h1>
          <p class="mt-1 text-sm text-slate-600">
            Laporan kas transparan lengkap dengan bukti transaksi dan pemantauan cuaca lokal.
          </p>
        </div>

        <div class="flex flex-wrap gap-2 print:hidden">
          <a
            :href="waHref"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            <Share2 class="h-4 w-4" aria-hidden="true" />
            Bagikan ke WA Warga
          </a>
          <button
            type="button"
            @click="handlePrint"
            class="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Printer class="h-4 w-4" aria-hidden="true" />
            Cetak PDF
          </button>
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-3">
        <div class="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 shadow-sm">
          <div class="text-xs font-semibold uppercase tracking-wider text-emerald-800">Saldo Kas Saat Ini</div>
          <div class="mt-1.5 text-3xl font-extrabold text-emerald-950" data-testid="kas-balance">
            {{ formatIdr(summary.totals.balance) }}
          </div>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div class="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Pemasukan</div>
          <div class="mt-1.5 text-2xl font-extrabold text-teal-700">
            {{ formatIdr(summary.totals.totalIncome) }}
          </div>
        </div>
        <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div class="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Pengeluaran</div>
          <div class="mt-1.5 text-2xl font-extrabold text-rose-700">
            {{ formatIdr(summary.totals.totalExpense) }}
          </div>
        </div>
      </div>

      <div class="rounded-2xl border border-sky-200 bg-sky-50/70 p-5 shadow-sm" data-testid="bmkg-widget">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <CloudSun class="h-8 w-8 text-sky-700" aria-hidden="true" />
            <div>
              <div class="text-sm font-bold text-sky-950">
                Prakiraan Cuaca: {{ summary.bmkg.areaName }}
              </div>
              <div class="text-xs text-sky-900">
                {{ summary.bmkg.weatherDesc }}
                <span v-if="summary.bmkg.temperatureC !== null"> • {{ summary.bmkg.temperatureC }}°C</span>
                <span v-if="summary.bmkg.humidityPct !== null"> • Kelembapan {{ summary.bmkg.humidityPct }}%</span>
              </div>
            </div>
          </div>
          <span class="rounded-full bg-white px-3 py-1 text-xs font-semibold text-sky-800 border border-sky-200">
            {{ summary.bmkg.source }}
          </span>
        </div>
        <div v-if="summary.bmkg.latestEarthquake" class="mt-3 rounded-xl bg-white/80 p-3 text-xs text-slate-700">
          <strong>Info Gempa Terkini:</strong> M{{ summary.bmkg.latestEarthquake.magnitude }} —
          {{ summary.bmkg.latestEarthquake.region }} ({{ summary.bmkg.latestEarthquake.potential }})
        </div>
      </div>

      <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 class="mb-4 text-lg font-bold text-slate-900">
          Daftar Mutasi Kas ({{ summary.transactions.length }})
        </h2>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th class="px-4 py-3">Tanggal</th>
                <th class="px-4 py-3">Kategori</th>
                <th class="px-4 py-3">Deskripsi</th>
                <th class="px-4 py-3">Bukti</th>
                <th class="px-4 py-3 text-right">Nominal</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="tx in summary.transactions" :key="tx.id">
                <td class="px-4 py-3 whitespace-nowrap text-slate-600">{{ tx.transactionDate }}</td>
                <td class="px-4 py-3 font-medium text-slate-800">{{ tx.category }}</td>
                <td class="px-4 py-3 text-slate-700">{{ tx.description }}</td>
                <td class="px-4 py-3">
                  <a
                    v-if="tx.receiptUrl"
                    :href="tx.receiptUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="text-xs font-semibold text-emerald-700 underline"
                  >
                    Lihat Struk
                  </a>
                  <span v-else class="text-xs text-slate-400">-</span>
                </td>
                <td
                  class="px-4 py-3 text-right font-bold whitespace-nowrap"
                  :class="tx.type === 'INCOME' ? 'text-teal-700' : 'text-rose-700'"
                >
                  {{ tx.type === "INCOME" ? "+" : "-" }}{{ formatIdr(tx.amount) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
