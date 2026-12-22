<script setup lang="ts">
// The community, sister-site and tip links at the top of the rail, plain rows as the simulator site has them (its
// SupportLinks.vue; owner 2026-12-22). The collapsed rail shows the icons alone.
defineProps<{ collapsed?: boolean }>()

// The Discord icon is the logo (Simple Icons, 24x24 viewBox).
const LINKS = [
  { id: 'discord', href: 'https://discord.gg/mmuMbaDuGT', label: '加入社群', hint: '加入社群（Discord）', icon: 'M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z' },
  { id: 'reports', href: 'https://neko-vision.github.io/nobunaga-battle-brief-deploy/', label: '真實戰報站', hint: '真實戰報站：戰報與統計', icon: 'M4 20h16 M7 16v-5 M12 16V5 M17 16V9' },
  { id: 'sim', href: 'https://shinsen-stats.app/sim', label: '模擬對戰站', hint: '模擬對戰站：用你的隊伍模擬對戰', icon: 'M4 4l12 12 M20 4L8 16 M13 19l6-6 M5 13l6 6 M16 16l4 4 M8 16l-4 4' },
  { id: 'boba', href: 'https://buymeacoffee.com/jdway', label: '贊助站長', hint: '贊助站長（請喝一杯珍奶）', icon: 'M13 6.5 15.5 1.5 M5.5 8h13 M7 8c0-1.8 2.2-3 5-3s5 1.2 5 3 M6.8 8l1.1 11.2a1.6 1.6 0 0 0 1.6 1.4h5a1.6 1.6 0 0 0 1.6-1.4L17.2 8 M10 17.5v.1 M12.4 17.8v.1 M14.3 16.8v.1 M11.2 15.3v.1' },
] as const
</script>

<template>
  <div class="mb-4" :class="collapsed ? 'icons' : 'rows'" data-testid="site-links">
    <a v-for="l in LINKS" :key="l.id" :href="l.href" target="_blank" rel="noopener" :class="['item', l.id === 'discord' ? 'discord' : 'site']" :title="l.hint" :aria-label="l.hint" :data-testid="`${l.id}-link`">
      <svg v-if="l.id === 'discord'" class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path :d="l.icon" /></svg>
      <svg v-else class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="l.icon" /></svg>
      <span v-if="!collapsed" class="truncate">{{ l.label }}</span>
      <svg v-if="!collapsed" class="out" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
    </a>
  </div>
</template>

<style scoped>
.item { @apply flex min-w-0 items-center rounded-lg transition-colors hover:bg-highlight; }
.ico { @apply h-4 w-4 shrink-0 text-ink-mute; }
.out { @apply ml-auto shrink-0 text-ink-mute opacity-60; }
.discord:hover .ico { color: #5865f2; }
.site:hover .ico { @apply text-brand; }
.rows { @apply border-y border-divider py-1; }
.rows .item { @apply gap-2 px-3 py-1.5 text-[13px] text-ink-soft hover:text-ink; }
.icons { @apply flex flex-col items-center gap-1; }
.icons .item { @apply h-8 w-full justify-center; }
</style>
