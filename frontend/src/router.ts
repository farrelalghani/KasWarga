import { createRouter, createWebHistory } from "vue-router";
import PublicPortalView from "./views/PublicPortalView.vue";
import TreasurerView from "./views/TreasurerView.vue";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", name: "home", component: PublicPortalView },
    { path: "/warga/:slug", name: "warga", component: PublicPortalView },
    { path: "/bendahara", name: "bendahara", component: TreasurerView },
  ],
});
