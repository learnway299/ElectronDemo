<script setup>
import { useCoords } from '../../features/coords/useCoords.js'
import './coords.css'

const { points } = useCoords()
</script>

<template>
  <p class="coord-label">
    <span v-for="point in points" :key="point.id">{{ point.x }}, {{ point.y }}</span>
  </p>
</template>
