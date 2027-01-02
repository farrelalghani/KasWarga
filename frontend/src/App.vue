<script setup lang="ts">
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <header class="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <RouterLink to="/" class="flex items-center gap-2 font-bold text-slate-900">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl shadow-sm">
            <svg viewBox="0 0 32 32" fill="none" class="h-9 w-9" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="#047857" />
              <circle cx="22.8" cy="8.2" r="2.1" fill="#FDE68A" />
              <path
                d="M6.5 16.2L16 8.2L25.5 16.2"
                stroke="#FFFFFF"
                stroke-width="2.4"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <circle cx="16" cy="20.2" r="5.3" stroke="#FFFFFF" stroke-width="2.2" />
              <circle cx="16" cy="20.2" r="2.1" fill="#A7F3D0" />
            </svg>
          </span>
          <div class="leading-tight">
            <span class="block text-base tracking-tight">KasWarga Terbuka</span>
            <span class="block text-[11px] font-medium text-emerald-700">Transparansi Kas RT/RW • API BMKG</span>
          </div>
        </RouterLink>

        <nav class="flex items-center gap-2 text-sm font-medium">
          <RouterLink
            to="/"
            class="rounded-lg px-3 py-1.5 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
          >
            Portal Warga
          </RouterLink>
          <RouterLink
            to="/bendahara"
            class="rounded-lg bg-emerald-700 px-3 py-1.5 text-white hover:bg-emerald-800"
          >
            Login Bendahara
          </RouterLink>
        </nav>
      </div>
    </header>

    <main class="flex-1">
      <RouterView />
    </main>

    <footer class="mt-14 border-t border-slate-200 bg-white">
      <div class="mx-auto flex max-w-6xl flex-col justify-between gap-2 px-4 py-6 text-xs text-slate-600 sm:flex-row sm:px-6">
        <span>KasWarga Terbuka — Zero PII Warga • Bebas Iklan • Sumber Cuaca: BMKG</span>
        <a
          href="https://github.com/farrelalghani/KasWarga"
          target="_blank"
          rel="noopener noreferrer"
          class="hover:text-emerald-700 hover:underline"
        >
          Open Source (GitHub)
        </a>
      </div>
    </footer>
  </div>
</template>
