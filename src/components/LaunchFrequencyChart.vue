<script setup lang="ts">
import { ref, onMounted, watch, nextTick } from 'vue'
import * as d3 from 'd3'
import type { Launch } from '@/types/api'

interface Props {
  launches: Launch[]
}

const props = defineProps<Props>()
const chartContainer = ref<HTMLDivElement>()
const viewType = ref<'monthly' | 'yearly'>('yearly')

const createChart = async () => {
  if (!chartContainer.value || props.launches.length === 0) return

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

  let data: { date: Date; total: number; successful: number; failed: number }[] = []
  
  if (viewType.value === 'yearly') {
    const yearlyData = d3.rollup(
      props.launches,
      launches => ({
        total: launches.length,
        successful: launches.filter(l => l.success === true).length,
        failed: launches.filter(l => l.success === false).length
      }),
      d => d3.timeYear(new Date(d.date_utc))
    )

    data = Array.from(yearlyData, ([date, stats]) => ({
      date,
      ...stats
    })).sort((a, b) => a.date.getTime() - b.date.getTime())
  } else {
    const monthlyData = d3.rollup(
      props.launches,
      launches => ({
        total: launches.length,
        successful: launches.filter(l => l.success === true).length,
        failed: launches.filter(l => l.success === false).length
      }),
      d => d3.timeMonth(new Date(d.date_utc))
    )

    data = Array.from(monthlyData, ([date, stats]) => ({
      date,
      ...stats
    })).sort((a, b) => a.date.getTime() - b.date.getTime())
  }

  if (data.length === 0) {
    g.append('text')
      .attr('x', width / 2)
      .attr('y', height / 2)
      .attr('text-anchor', 'middle')
      .attr('class', 'text-gray-500')
      .text('No launch data available')
    return
  }

  const xScale = d3.scaleTime()
    .domain(d3.extent(data, d => d.date) as [Date, Date])
    .range([0, width])

  const yScale = d3.scaleLinear()
    .domain([0, d3.max(data, d => d.total)!])
    .range([height, 0])

  const totalLine = d3.line<typeof data[0]>()
    .x(d => xScale(d.date))
    .y(d => yScale(d.total))
    .curve(d3.curveMonotoneX)

  const successfulLine = d3.line<typeof data[0]>()
    .x(d => xScale(d.date))
    .y(d => yScale(d.successful))
    .curve(d3.curveMonotoneX)

  const gradient = svg.append('defs')
    .append('linearGradient')
    .attr('id', 'area-gradient')
    .attr('gradientUnits', 'userSpaceOnUse')
    .attr('x1', 0).attr('y1', height)
    .attr('x2', 0).attr('y2', 0)

  gradient.append('stop')
    .attr('offset', '0%')
    .attr('stop-color', '#3B82F6')
    .attr('stop-opacity', 0.1)

  gradient.append('stop')
    .attr('offset', '100%')
    .attr('stop-color', '#3B82F6')
    .attr('stop-opacity', 0.3)

  const area = d3.area<typeof data[0]>()
    .x(d => xScale(d.date))
    .y0(height)
    .y1(d => yScale(d.total))
    .curve(d3.curveMonotoneX)

  const areaPath = g.append('path')
    .datum(data)
    .attr('fill', 'url(#area-gradient)')
    .attr('d', area)

  const totalPath = g.append('path')
    .datum(data)
    .attr('fill', 'none')
    .attr('stroke', '#3B82F6')
    .attr('stroke-width', 3)
    .attr('d', totalLine)

  const successfulPath = g.append('path')
    .datum(data)
    .attr('fill', 'none')
    .attr('stroke', '#10B981')
    .attr('stroke-width', 2)
    .attr('stroke-dasharray', '5,5')
    .attr('d', successfulLine)

  const totalLength = (totalPath.node() as SVGPathElement).getTotalLength()
  const successfulLength = (successfulPath.node() as SVGPathElement).getTotalLength()

  totalPath
    .attr('stroke-dasharray', totalLength + ' ' + totalLength)
    .attr('stroke-dashoffset', totalLength)
    .transition()
    .duration(2000)
    .ease(d3.easeLinear)
    .attr('stroke-dashoffset', 0)

  successfulPath
    .attr('stroke-dasharray', successfulLength + ' ' + successfulLength)
    .attr('stroke-dashoffset', successfulLength)
    .transition()
    .duration(2000)
    .delay(500)
    .ease(d3.easeLinear)
    .attr('stroke-dashoffset', 0)

  g.selectAll('.total-dot')
    .data(data)
    .enter()
    .append('circle')
    .attr('class', 'total-dot')
    .attr('cx', d => xScale(d.date))
    .attr('cy', d => yScale(d.total))
    .attr('r', 0)
    .attr('fill', '#3B82F6')
    .attr('stroke', 'white')
    .attr('stroke-width', 2)
    .style('cursor', 'pointer')
    .transition()
    .duration(500)
    .delay((d, i) => i * 100 + 1000)
    .attr('r', 4)

  g.selectAll('.successful-dot')
    .data(data)
    .enter()
    .append('circle')
    .attr('class', 'successful-dot')
    .attr('cx', d => xScale(d.date))
    .attr('cy', d => yScale(d.successful))
    .attr('r', 0)
    .attr('fill', '#10B981')
    .attr('stroke', 'white')
    .attr('stroke-width', 2)
    .style('cursor', 'pointer')
    .transition()
    .duration(500)
    .delay((d, i) => i * 100 + 1500)
    .attr('r', 3)

  const xAxis = viewType.value === 'yearly' 
    ? d3.axisBottom(xScale).tickFormat(d3.timeFormat('%Y'))
    : d3.axisBottom(xScale).tickFormat(d3.timeFormat('%b %Y'))

  g.append('g')
    .attr('transform', `translate(0,${height})`)
    .call(xAxis)
    .selectAll('text')
    .style('font-size', '12px')

  g.append('g')
    .call(d3.axisLeft(yScale))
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
    .text('Number of Launches')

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

  const overlay = g.append('rect')
    .attr('width', width)
    .attr('height', height)
    .attr('fill', 'none')
    .attr('pointer-events', 'all')

  const bisect = d3.bisector((d: typeof data[0]) => d.date).left

  overlay.on('mousemove', function(event) {
    const [mouseX] = d3.pointer(event)
    const x0 = xScale.invert(mouseX)
    const i = bisect(data, x0, 1)
    const d0 = data[i - 1]
    const d1 = data[i]
    const d = d1 && (x0.getTime() - d0.date.getTime() > d1.date.getTime() - x0.getTime()) ? d1 : d0

    if (d) {
      const formatDate = viewType.value === 'yearly' 
        ? d3.timeFormat('%Y')
        : d3.timeFormat('%b %Y')

      tooltip.transition()
        .duration(200)
        .style('opacity', 1)
      
      tooltip.html(`
        <div>
          <strong>${formatDate(d.date)}</strong><br/>
          Total Launches: ${d.total}<br/>
          Successful: ${d.successful}<br/>
          Failed: ${d.failed}<br/>
          Success Rate: ${d.total > 0 ? Math.round((d.successful / d.total) * 100) : 0}%
        </div>
      `)
        .style('left', (event.pageX + 10) + 'px')
        .style('top', (event.pageY - 10) + 'px')
    }
  })
  .on('mouseout', function() {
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

watch([() => props.launches, viewType], updateChart, { deep: true })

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
          @click="viewType = 'yearly'"
          :class="[
            'px-4 py-2 rounded-md text-sm font-medium transition-colors',
            viewType === 'yearly'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          ]"
        >
          Yearly
        </button>
        <button
          @click="viewType = 'monthly'"
          :class="[
            'px-4 py-2 rounded-md text-sm font-medium transition-colors',
            viewType === 'monthly'
              ? 'bg-white text-gray-900 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          ]"
        >
          Monthly
        </button>
      </div>
    </div>

    <div ref="chartContainer" class="w-full h-96 bg-gray-50 rounded-lg p-4"></div>

    <div class="flex justify-center space-x-6 text-sm">
      <div class="flex items-center space-x-2">
        <div class="w-4 h-1 bg-blue-500 rounded"></div>
        <span class="text-gray-600">Total Launches</span>
      </div>
      <div class="flex items-center space-x-2">
        <div class="w-4 h-1 bg-green-500 rounded" style="border-top: 2px dashed #10B981; background: none;"></div>
        <span class="text-gray-600">Successful Launches</span>
      </div>
    </div>
  </div>
</template>