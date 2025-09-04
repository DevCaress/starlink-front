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

  const margin = { top: 20, right: 120, bottom: 60, left: 60 }
  const width = chartContainer.value.clientWidth - margin.left - margin.right
  const height = 400 - margin.top - margin.bottom
  const radius = Math.min(width, height) / 2 - 20

  const svg = d3.select(chartContainer.value)
    .append('svg')
    .attr('width', width + margin.left + margin.right)
    .attr('height', height + margin.top + margin.bottom)

  const versionCounts = d3.rollup(
    props.satellites,
    v => v.length,
    d => d.version || 'Unknown'
  )

  const data = Array.from(versionCounts, ([version, count]) => ({
    version,
    count,
    percentage: (count / props.satellites.length) * 100
  })).sort((a, b) => b.count - a.count)

  if (data.length === 0) {
    svg.append('text')
      .attr('x', (width + margin.left + margin.right) / 2)
      .attr('y', (height + margin.top + margin.bottom) / 2)
      .attr('text-anchor', 'middle')
      .attr('class', 'text-gray-500')
      .text('No satellite data available')
    return
  }

  const g = svg.append('g')
    .attr('transform', `translate(${margin.left + width / 3},${margin.top + height / 2})`)

  const colorScale = d3.scaleOrdinal()
    .domain(data.map(d => d.version))
    .range([
      '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
      '#06B6D4', '#84CC16', '#F97316', '#EC4899', '#6366F1'
    ])

  const pie = d3.pie<any>()
    .value(d => d.count)
    .sort(null)

  const arc = d3.arc<any>()
    .innerRadius(radius * 0.4)
    .outerRadius(radius)

  const outerArc = d3.arc<any>()
    .innerRadius(radius * 1.1)
    .outerRadius(radius * 1.1)

  const arcs = g.selectAll('.arc')
    .data(pie(data))
    .enter()
    .append('g')
    .attr('class', 'arc')

  const paths = arcs.append('path')
    .attr('fill', d => colorScale(d.data.version) as string)
    .attr('stroke', 'white')
    .attr('stroke-width', 2)
    .style('cursor', 'pointer')
    .each(function(d) { (this as any)._current = { startAngle: 0, endAngle: 0 } })

  paths.transition()
    .duration(1000)
    .attrTween('d', function(d) {
      const interpolate = d3.interpolate((this as any)._current, d)
      ;(this as any)._current = interpolate(0)
      return function(t) {
        return arc(interpolate(t))
      }
    })

  const labels = arcs.append('text')
    .attr('transform', d => {
      const pos = outerArc.centroid(d)
      pos[0] = radius * 0.95 * (midAngle(d) < Math.PI ? 1 : -1)
      return `translate(${pos})`
    })
    .style('text-anchor', d => midAngle(d) < Math.PI ? 'start' : 'end')
    .style('font-size', '12px')
    .style('font-weight', '600')
    .style('fill', '#374151')
    .attr('opacity', 0)
    .text(d => `${d.data.version} (${d.data.count})`)

  labels.transition()
    .duration(1000)
    .delay(500)
    .attr('opacity', 1)

  const polylines = arcs.append('polyline')
    .attr('stroke', '#6B7280')
    .attr('stroke-width', 1)
    .attr('fill', 'none')
    .attr('opacity', 0)
    .attr('points', d => {
      const pos = outerArc.centroid(d)
      pos[0] = radius * 0.95 * (midAngle(d) < Math.PI ? 1 : -1)
      return [arc.centroid(d), outerArc.centroid(d), pos].map(p => p.join(',')).join(' ')
    })

  polylines.transition()
    .duration(1000)
    .delay(500)
    .attr('opacity', 0.6)

  function midAngle(d: any) {
    return d.startAngle + (d.endAngle - d.startAngle) / 2
  }

  const centerText = g.append('g')
    .attr('class', 'center-text')

  centerText.append('text')
    .attr('text-anchor', 'middle')
    .attr('dy', '-0.5em')
    .style('font-size', '24px')
    .style('font-weight', 'bold')
    .style('fill', '#1F2937')
    .attr('opacity', 0)
    .text(props.satellites.length.toLocaleString())
    .transition()
    .duration(1000)
    .delay(1200)
    .attr('opacity', 1)

  centerText.append('text')
    .attr('text-anchor', 'middle')
    .attr('dy', '1em')
    .style('font-size', '14px')
    .style('fill', '#6B7280')
    .attr('opacity', 0)
    .text('Total Satellites')
    .transition()
    .duration(1000)
    .delay(1200)
    .attr('opacity', 1)

  const statsPanel = svg.append('g')
    .attr('transform', `translate(${margin.left + width * 0.7}, ${margin.top + 20})`)

  const satellitesWithHeight = props.satellites.filter(s => s.height_km !== null && s.height_km !== undefined)
  const heights = satellitesWithHeight.map(s => s.height_km!)
  const avgHeight = heights.length > 0 ? d3.mean(heights)! : 0
  const minHeight = heights.length > 0 ? d3.min(heights)! : 0
  const maxHeight = heights.length > 0 ? d3.max(heights)! : 0

  const stats = [
    { label: 'Total Satellites', value: props.satellites.length.toLocaleString() },
    { label: 'Unique Versions', value: data.length.toString() },
    { label: 'With Height Data', value: satellitesWithHeight.length.toLocaleString() },
    { label: 'Avg Height', value: avgHeight > 0 ? `${avgHeight.toFixed(1)} km` : 'N/A' },
    { label: 'Height Range', value: heights.length > 0 ? `${minHeight.toFixed(1)} - ${maxHeight.toFixed(1)} km` : 'N/A' }
  ]

  statsPanel.append('rect')
    .attr('x', -10)
    .attr('y', -10)
    .attr('width', 200)
    .attr('height', stats.length * 25 + 20)
    .attr('fill', '#F9FAFB')
    .attr('stroke', '#E5E7EB')
    .attr('stroke-width', 1)
    .attr('rx', 6)
    .attr('opacity', 0)
    .transition()
    .duration(1000)
    .delay(1500)
    .attr('opacity', 1)

  statsPanel.append('text')
    .attr('x', 90)
    .attr('y', 10)
    .attr('text-anchor', 'middle')
    .style('font-size', '14px')
    .style('font-weight', 'bold')
    .style('fill', '#1F2937')
    .attr('opacity', 0)
    .text('Statistics')
    .transition()
    .duration(1000)
    .delay(1500)
    .attr('opacity', 1)

  const statsItems = statsPanel.selectAll('.stat-item')
    .data(stats)
    .enter()
    .append('g')
    .attr('class', 'stat-item')
    .attr('transform', (d, i) => `translate(0, ${25 + i * 25})`)

  statsItems.append('text')
    .attr('x', 5)
    .attr('y', 0)
    .style('font-size', '12px')
    .style('fill', '#6B7280')
    .attr('opacity', 0)
    .text(d => d.label + ':')
    .transition()
    .duration(1000)
    .delay((d, i) => 1500 + i * 100)
    .attr('opacity', 1)

  statsItems.append('text')
    .attr('x', 180)
    .attr('y', 0)
    .attr('text-anchor', 'end')
    .style('font-size', '12px')
    .style('font-weight', '600')
    .style('fill', '#1F2937')
    .attr('opacity', 0)
    .text(d => d.value)
    .transition()
    .duration(1000)
    .delay((d, i) => 1500 + i * 100)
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

  paths
    .on('mouseover', function(event, d) {
      d3.select(this)
        .transition()
        .duration(200)
        .attr('transform', 'scale(1.05)')
        .attr('transform-origin', 'center')

      tooltip.transition()
        .duration(200)
        .style('opacity', 1)
      
      tooltip.html(`
        <div>
          <strong>Version: ${d.data.version}</strong><br/>
          Satellites: ${d.data.count}<br/>
          Percentage: ${d.data.percentage.toFixed(1)}%
        </div>
      `)
        .style('left', (event.pageX + 10) + 'px')
        .style('top', (event.pageY - 10) + 'px')
    })
    .on('mouseout', function() {
      d3.select(this)
        .transition()
        .duration(200)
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

    <div class="flex justify-center">
      <div class="text-sm text-gray-600">
        <p class="text-center font-medium mb-2">Satellite Distribution by Version</p>
        <p class="text-xs text-gray-500">Hover over chart segments for detailed information</p>
      </div>
    </div>
  </div>
</template>