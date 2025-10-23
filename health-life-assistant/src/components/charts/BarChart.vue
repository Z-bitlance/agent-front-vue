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
  BarElement,
  Title,
  Tooltip,
  Legend,
  type ChartData,
  type ChartOptions
} from 'chart.js'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
)

interface Props {
  data: ChartData<'bar'>
  options?: ChartOptions<'bar'>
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

const chartId = `bar-chart-${Math.random().toString(36).substr(2, 9)}`
const chart = ref<ChartJS<'bar'> | null>(null)

const createChart = async () => {
  await nextTick()
  const canvas = document.getElementById(chartId) as HTMLCanvasElement
  if (!canvas) return

  if (chart.value) {
    chart.value.destroy()
  }

  chart.value = new ChartJS(canvas, {
    type: 'bar',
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

