<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue'
import * as d3 from 'd3'
import type { Rocket } from '@/types/api'

interface Props {
  rockets: Rocket[]
}

const props = defineProps<Props>()
const chartContainer = ref<HTMLDivElement>()
const selectedMetric = ref<'height' | 'mass' | 'success_rate'>('height')

const createChart = async () => {
  if (!chartContainer.value || props.rockets.length === 0) return

  d3.select(chartContainer.value).selectAll('*').remove()

  const margin = { top: 20, right: 30, bottom: 60, left: 80 }
  const width = chartContainer.value.clientWidth - margin.left - margin.right
  const height = 400 - margin.top - margin.bottom

  const svg = d3.select(chartContainer.value)
    .append('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom)

  const g = svg.append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`)

  let data: { name: string; value: number; active: boolean }[] = []
  let yAxisLabel = ''
  let valueFormatter = (d: number) => d.toString()

  switch (selectedMetric.value) {
    case 'height':
      data = props.rockets
        .filter(r => r.height?.meters)
        .map(r => ({
          name: r.name,
          value: r.height!.meters!,
          active: r.active
        }))
      yAxisLabel = 'Height (meters)'
      valueFormatter = (d: number) => `${d}m`
      break
    case 'mass':
      data = props.rockets
        .filter(r => r.mass?.kg)
        .map(r => ({
          name: r.name,
          value: r.mass!.kg!,
          active: r.active
        }))
      yAxisLabel = 'Mass (kg)'
      valueFormatter = (d: number) => `${d.toLocaleString()}kg`
      break
    case 'success_rate':
      data = props.rockets.map(r => ({
        name: r.name,
        value: r.success_rate_pct || 0,
        active: r.active
      }))
      yAxisLabel = 'Success Rate (%)'
      valueFormatter = (d: number) => `${d}%`
      break
  }

  if (data.length === 0) {
    g.append('text')
      .attr('x', width / 2)
      .attr('y', height / 2)
      .attr('text-anchor', 'middle')
      .attr('class', 'text-gray-500')
      .text('No data available for selected metric')
    return
  }

  data.sort((a, b) => b.value - a.value)

  const xScale = d3.scaleBand()
    .domain(data.map(d => d.name))
    .range([0, width])
    .padding(0.1)

  const yScale = d3.scaleLinear()
    .domain([0, d3.max(data, d => d.value)!])
    .range([height, 0])

  const colorScale = (active: boolean) => active ? '#3B82F6' : '#9CA3AF'

  const bars = g.selectAll('.bar')
    .data(data)
    .enter()
    .append('rect')
    .attr('class', 'bar')
    .attr('x', d => xScale(d.name)!)
    .attr('width', xScale.bandwidth())
    .attr('y', height)
    .attr('height', 0)
    .attr('fill', d => colorScale(d.active))
    .attr('rx', 4)
    .style('cursor', 'pointer')

  bars.transition()
    .duration(800)
    .delay((d, i) => i * 100)
    .attr('y', d => yScale(d.value))
    .attr('height', d => height - yScale(d.value))

  g.selectAll('.bar-label')
    .data(data)
    .enter()
    .append('text')
    .attr('class', 'bar-label')
    .attr('x', d => xScale(d.name)! + xScale.bandwidth() / 2)
    .attr('y', d => yScale(d.value) - 5)
    .attr('text-anchor', 'middle')
    .attr('font-size', '12px')
    .attr('fill', '#374151')
    .attr('opacity', 0)
    .text(d => valueFormatter(d.value))
    .transition()
    .duration(800)
    .delay((d, i) => i * 100 + 400)
    .attr('opacity', 1)

  g.append('g')
    .attr('transform', `translate(0,${height})`)
    .call(d3.axisBottom(xScale))
    .selectAll('text')
    .attr('transform', 'rotate(-45)')
    .style('text-anchor', 'end')
    .attr('dx', '-0.8em')
    .attr('dy', '0.15em')
    .style('font-size', '12px')

  g.append('g')
    .call(d3.axisLeft(yScale).tickFormat(d => valueFormatter(d as number)))
    .style('font-size', '12px')

  g.append('text')
    .attr('transform', 'rotate(-90)')
    .attr('y', 0 - margin.left)
    .attr('x', 0 - (height / 2))
    .attr('dy', '1em')
    .style('text-anchor', 'middle')
    .style('font-size', '14px')
    .style('font-weight', '600')
    .style('fill', '#374151')
    .text(yAxisLabel)

  const tooltip = d3.select('body')
    .append('div')
    .attr('class', 'tooltip')
    .style('position', 'absolute')
    .style('background', 'rgba(0, 0, 0, 0.8)')
    .style('color', 'white')
    .style('padding', '8px 12px')
    .style('border-radius', '4px')
    .style('font-size', '12px')
    .style('pointer-events', 'none')
    .style('opacity', 0)
    .style('z-index', '1000')

  bars
    .on('mouseover', function(event, d) {
      d3.select(this)
        .transition()
        .duration(200)
        .attr('fill', d => d.active ? '#2563EB' : '#6B7280')
        .attr('transform', 'scale(1.05)')
        .attr('transform-origin', 'center bottom')

      tooltip.transition()
        .duration(200)
        .style('opacity', 1)
      
      tooltip.html(`
        <div>
          <strong>${d.name}</strong><br/>
          ${yAxisLabel}: ${valueFormatter(d.value)}<br/>
          Status: ${d.active ? 'Active' : 'Inactive'}
        </div>
      `)
        .style('left', (event.pageX + 10) + 'px')
        .style('top', (event.pageY - 10) + 'px')
    })
    .on('mouseout', function(event, d) {
      d3.select(this)
        .transition()
        .duration(200)
        .attr('fill', d => colorScale(d.active))
        .attr('transform', 'scale(1)')

      tooltip.transition()
        .duration(200)
        .style('opacity', 0)
    })

  return () => {
    tooltip.remove()
  }
}

let cleanupTooltip: (() => void) | null = null

const updateChart = async () => {
  if (cleanupTooltip) {
    cleanupTooltip()
    cleanupTooltip = null
  }
  await nextTick()
  cleanupTooltip = await createChart()
}

watch([() => props.rockets, selectedMetric], updateChart, { deep: true })

onMounted(() => {
  updateChart()
  
  const handleResize = () => {
    updateChart()
  }
  window.addEventListener('resize', handleResize)
  
  return () => {
    window.removeEventListener('resize', handleResize)
    if (cleanupTooltip) {
      cleanupTooltip()
    }
  }
})
</script>

<template>
  <div class="space-y-4">
    <div class="flex justify-center">
      <div class="bg-gray-100 p-1 rounded-lg">
        <button
          @click="selectedMetric = 'height'"
          :class="[
            'px-4 py-2 rounded-md text-sm font-medium transition-colors',
            selectedMetric === 'height'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          ]"
        >
          Height
        </button>
        <button
          @click="selectedMetric = 'mass'"
          :class="[
            'px-4 py-2 rounded-md text-sm font-medium transition-colors',
            selectedMetric === 'mass'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          ]"
        >
          Mass
        </button>
        <button
          @click="selectedMetric = 'success_rate'"
          :class="[
            'px-4 py-2 rounded-md text-sm font-medium transition-colors',
            selectedMetric === 'success_rate'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          ]"
        >
          Success Rate
        </button>
      </div>
    </div>

    <div ref="chartContainer" class="w-full h-96 bg-gray-50 rounded-lg p-4"></div>

    <div class="flex justify-center space-x-6 text-sm">
      <div class="flex items-center space-x-2">
        <div class="w-4 h-4 bg-blue-500 rounded"></div>
        <span class="text-gray-600">Active Rockets</span>
      </div>
      <div class="flex items-center space-x-2">
        <div class="w-4 h-4 bg-gray-400 rounded"></div>
        <span class="text-gray-600">Inactive Rockets</span>
      </div>
    </div>
  </div>
</template>