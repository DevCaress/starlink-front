<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue'
import * as d3 from 'd3'
import type { StarlinkSatellite } from '@/types/api'

interface Props {
  satellites: StarlinkSatellite[]
}

const props = defineProps<Props>()
const chartContainer = ref<HTMLDivElement>()

const createChart = async () => {
  if (!chartContainer.value || props.satellites.length === 0) return

  d3.select(chartContainer.value).selectAll('*').remove()

  const margin = { top: 20, right: 30, bottom: 60, left: 60 }
  const width = chartContainer.value.clientWidth - margin.left - margin.right
  const height = 400 - margin.top - margin.bottom

  const svg = d3.select(chartContainer.value)
    .append('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom)

  const g = svg.append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`)

  const satellitesWithHeight = props.satellites.filter(s => s.height_km !== null && s.height_km !== undefined)

  if (satellitesWithHeight.length === 0) {
    g.append('text')
      .attr('x', width / 2)
      .attr('y', height / 2)
      .attr('text-anchor', 'middle')
      .attr('class', 'text-gray-500')
      .text('No height data available for satellites')
    return
  }

  const heights = satellitesWithHeight.map(s => s.height_km!)
  const extent = d3.extent(heights) as [number, number]
  const binCount = Math.min(20, Math.ceil(Math.sqrt(heights.length)))
  
  const histogram = d3.histogram()
    .domain(extent)
    .thresholds(binCount)

  const bins = histogram(heights)

  const xScale = d3.scaleLinear()
    .domain(extent)
    .range([0, width])

  const yScale = d3.scaleLinear()
    .domain([0, d3.max(bins, d => d.length)!])
    .range([height, 0])

  const gradient = svg.append('defs')
    .append('linearGradient')
    .attr('id', 'bar-gradient')
    .attr('gradientUnits', 'userSpaceOnUse')
    .attr('x1', 0).attr('y1', height)
    .attr('x2', 0).attr('y2', 0)

  gradient.append('stop')
    .attr('offset', '0%')
    .attr('stop-color', '#3B82F6')
    .attr('stop-opacity', 0.8)

  gradient.append('stop')
    .attr('offset', '100%')
    .attr('stop-color', '#1D4ED8')
    .attr('stop-opacity', 0.9)

  const bars = g.selectAll('.bar')
    .data(bins)
    .enter()
    .append('rect')
    .attr('class', 'bar')
    .attr('x', d => xScale(d.x0!))
    .attr('width', d => Math.max(0, xScale(d.x1!) - xScale(d.x0!) - 1))
    .attr('y', height)
    .attr('height', 0)
    .attr('fill', 'url(#bar-gradient)')
    .attr('rx', 2)
    .style('cursor', 'pointer')

  bars.transition()
    .duration(800)
    .delay((d, i) => i * 50)
    .attr('y', d => yScale(d.length))
    .attr('height', d => height - yScale(d.length))

  g.selectAll('.bar-label')
    .data(bins.filter(d => d.length > 0))
    .enter()
    .append('text')
    .attr('class', 'bar-label')
    .attr('x', d => xScale(d.x0!) + (xScale(d.x1!) - xScale(d.x0!)) / 2)
    .attr('y', d => yScale(d.length) - 5)
    .attr('text-anchor', 'middle')
    .attr('font-size', '11px')
    .attr('fill', '#374151')
    .attr('opacity', 0)
    .text(d => d.length)
    .transition()
    .duration(800)
    .delay((d, i) => i * 50 + 400)
    .attr('opacity', 1)

  g.append('g')
    .attr('transform', `translate(0,${height})`)
    .call(d3.axisBottom(xScale).tickFormat(d => `${d} km`))
    .style('font-size', '12px')

  g.append('g')
    .call(d3.axisLeft(yScale))
    .style('font-size', '12px')

  g.append('text')
    .attr('transform', `translate(${width / 2}, ${height + margin.bottom - 10})`)
    .style('text-anchor', 'middle')
    .style('font-size', '14px')
    .style('font-weight', '600')
    .style('fill', '#374151')
    .text('Orbital Height (km)')

  g.append('text')
    .attr('transform', 'rotate(-90)')
    .attr('y', 0 - margin.left)
    .attr('x', 0 - (height / 2))
    .attr('dy', '1em')
    .style('text-anchor', 'middle')
    .style('font-size', '14px')
    .style('font-weight', '600')
    .style('fill', '#374151')
    .text('Number of Satellites')

  const avgHeight = d3.mean(heights)!
  const avgLine = g.append('line')
    .attr('x1', xScale(avgHeight))
    .attr('x2', xScale(avgHeight))
    .attr('y1', 0)
    .attr('y2', height)
    .attr('stroke', '#EF4444')
    .attr('stroke-width', 2)
    .attr('stroke-dasharray', '5,5')
    .attr('opacity', 0)

  avgLine.transition()
    .duration(1000)
    .delay(1000)
    .attr('opacity', 0.8)

  g.append('text')
    .attr('x', xScale(avgHeight) + 5)
    .attr('y', 15)
    .attr('font-size', '12px')
    .attr('fill', '#EF4444')
    .attr('font-weight', '600')
    .attr('opacity', 0)
    .text(`Avg: ${avgHeight.toFixed(1)} km`)
    .transition()
    .duration(1000)
    .delay(1000)
    .attr('opacity', 1)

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
        .attr('fill', '#2563EB')
        .attr('transform', 'scale(1.02)')
        .attr('transform-origin', 'center bottom')

      tooltip.transition()
        .duration(200)
        .style('opacity', 1)
      
      const rangeText = d.x1! - d.x0! < 1 
        ? `${d.x0!.toFixed(1)} km`
        : `${d.x0!.toFixed(1)} - ${d.x1!.toFixed(1)} km`
      
      tooltip.html(`
        <div>
          <strong>Height Range: ${rangeText}</strong><br/>
          Satellites: ${d.length}<br/>
          Percentage: ${((d.length / satellitesWithHeight.length) * 100).toFixed(1)}%
        </div>
      `)
        .style('left', (event.pageX + 10) + 'px')
        .style('top', (event.pageY - 10) + 'px')
    })
    .on('mouseout', function() {
      d3.select(this)
        .transition()
        .duration(200)
        .attr('fill', 'url(#bar-gradient)')
        .attr('transform', 'scale(1)')

      tooltip.transition()
        .duration(200)
        .style('opacity', 0)
    })

  const stats = [
    `Total satellites with height data: ${satellitesWithHeight.length}`,
    `Height range: ${extent[0].toFixed(1)} - ${extent[1].toFixed(1)} km`,
    `Average height: ${avgHeight.toFixed(1)} km`,
    `Standard deviation: ${d3.deviation(heights)!.toFixed(1)} km`
  ]

  g.append('text')
    .attr('x', width - 10)
    .attr('y', 20)
    .attr('text-anchor', 'end')
    .attr('font-size', '11px')
    .attr('fill', '#6B7280')
    .attr('opacity', 0)
    .text(stats[0])
    .transition()
    .duration(1000)
    .delay(1500)
    .attr('opacity', 1)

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

watch(() => props.satellites, updateChart, { deep: true })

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
    <div ref="chartContainer" class="w-full h-96 bg-gray-50 rounded-lg p-4"></div>

    <div class="flex justify-center space-x-6 text-sm">
      <div class="flex items-center space-x-2">
        <div class="w-4 h-4 bg-gradient-to-t from-blue-500 to-blue-700 rounded"></div>
        <span class="text-gray-600">Satellite Count</span>
      </div>
      <div class="flex items-center space-x-2">
        <div class="w-4 h-1 bg-red-500 rounded" style="border-top: 2px dashed #EF4444; background: none;"></div>
        <span class="text-gray-600">Average Height</span>
      </div>
    </div>
  </div>
</template>