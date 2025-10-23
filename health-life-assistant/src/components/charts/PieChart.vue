<template>
  <div>
    <canvas :id="chartId" :width="width" :height="height"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue'
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  type ChartData,
  type ChartOptions
} from 'chart.js'

ChartJS.register(ArcElement, Tooltip, Legend)

interface Props {
  data: ChartData<'pie'>
  options?: ChartOptions<'pie'>
  width?: number
  height?: number
}

const props = withDefaults(defineProps<Props>(), {
  width: 300,
  height: 300,
  options: () => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom'
      }
    }
  })
})

const chartId = `pie-chart-${Math.random().toString(36).substr(2, 9)}`
const chart = ref<ChartJS<'pie'> | null>(null)

const createChart = async () => {
  await nextTick()
  const canvas = document.getElementById(chartId) as HTMLCanvasElement
  if (!canvas) return

  if (chart.value) {
    chart.value.destroy()
  }

  chart.value = new ChartJS(canvas, {
    type: 'pie',
    data: props.data,
    options: props.options
  })
}

const updateChart = () => {
  if (chart.value) {
    chart.value.data = props.data
    chart.value.update()
  }
}

watch(() => props.data, updateChart, { deep: true })

onMounted(() => {
  createChart()
})
</script>

