<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'

const FLIP_MS = 560

const props = defineProps({
  value: { type: String, required: true },
})

const current = ref(props.value)
const settled = ref(props.value)
const flipping = ref(false)
const flipId = ref(0)
let timer = 0

watch(() => props.value, (next, prev) => {
  if (next === prev) return
  settled.value = prev ?? settled.value
  current.value = next
  flipId.value += 1
  flipping.value = true
  clearTimeout(timer)
  timer = setTimeout(() => {
    if (current.value !== next) return
    flipping.value = false
    settled.value = next
  }, FLIP_MS)
})

onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="digit">
    <div class="digit-half digit-top"><span>{{ current }}</span></div>
    <div class="digit-half digit-bottom"><span>{{ flipping ? settled : current }}</span></div>
    <div v-if="flipping" :key="`top-${flipId}`" class="digit-flap digit-flap-top" aria-hidden="true">
      <span>{{ settled }}</span>
    </div>
    <div v-if="flipping" :key="`bottom-${flipId}`" class="digit-flap digit-flap-bottom" aria-hidden="true">
      <span>{{ current }}</span>
    </div>
  </div>
</template>
