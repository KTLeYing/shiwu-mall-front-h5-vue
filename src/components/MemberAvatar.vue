<script setup lang="ts">
import { computed } from 'vue'
import { Image as VanImage } from 'vant'
const props = withDefaults(defineProps<{ src?: string; nickname?: string; size?: number }>(), {
  src: '',
  nickname: '',
  size: 88,
})
const initial = computed(() => Array.from(props.nickname.trim())[0] ?? '拾')
</script>
<template>
  <div class="profile-avatar" :style="{ width: `${size}px`, height: `${size}px` }">
    <VanImage v-if="src" :src="src" alt="会员头像" fit="cover" width="100%" height="100%" round
      ><template #error
        ><span>{{ initial }}</span></template
      ><template #loading
        ><span>{{ initial }}</span></template
      ></VanImage
    ><span v-else role="img" aria-label="默认头像">{{ initial }}</span>
  </div>
</template>
<style scoped>
.profile-avatar {
  display: grid;
  place-items: center;
  border: 1px solid #c5d4c5;
  border-radius: 50%;
  background: linear-gradient(145deg, #ecf1e5, #d9e6d9);
  color: #42654d;
  font:
    32px SimSun,
    serif;
  overflow: hidden;
  flex-shrink: 0;
}
.profile-avatar .van-image {
  display: block;
}
</style>
