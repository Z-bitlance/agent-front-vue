<template>
  <div>
    <canvas :id="chartId" :width="width" :height="height"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  type ChartData,
  type ChartOptions
} from 'chart.js'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

interface Props {
  data: ChartData<'line'>
  options?: ChartOptions<'line'>
  width?: number
  height?: number
}

const props = withDefaults(defineProps<Props>(), {
  width: 400,
  height: 200,
  options: () => ({
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        beginAtZero: true
      }
    },
    plugins: {
      legend: {
        position: 'top'
      }
    }
  })
})

const chartId = `line-chart-${Math.random().toString(36).substr(2, 9)}`
const chart = ref<ChartJS<'line'> | null>(null)

const createChart = async () => {
  await nextTick()
  const canvas = document.getElementById(chartId) as HTMLCanvasElement
  if (!canvas) return

  if (chart.value) {
    chart.value.destroy()
  }

  chart.value = new ChartJS(canvas, {
    type: 'line',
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

