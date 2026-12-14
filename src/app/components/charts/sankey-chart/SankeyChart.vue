<template>
  <EChart ref="chart" :classes="classes" :options="options" @click="selectNode" />
</template>

<script lang="ts" setup>
import { transformSankeyChart } from './SankeyChart.utils.ts';
import EChart from '@components/charts/echart/EChart.vue';
import { SankeyChart } from 'echarts/charts';
import * as echarts from 'echarts/core';
import { SVGRenderer } from 'echarts/renderers';
import { computed, useTemplateRef } from 'vue';
import type { SankeyChartConfig } from './SankeyChart.types';
import type { ClassNames } from '@utils/types.ts';
import type { SankeySeriesOption } from 'echarts/charts';
import type { ECElementEvent } from 'echarts/core';

echarts.use([SankeyChart, SVGRenderer]);

type EChartsOption = echarts.ComposeOption<SankeySeriesOption>;

const props = defineProps<{
  class?: ClassNames;
  percentages?: boolean;
  interactive?: boolean;
  data: SankeyChartConfig;
}>();

const emit = defineEmits<{
  select: [id: string];
}>();

const chart = useTemplateRef('chart');

const classes = computed(() => props.class);

const selectNode = (event: ECElementEvent) => {
  if (event.dataType === 'node') {
    const node = event.data as { id: string };
    emit('select', node.id);
  }
};

/* eslint-disable @typescript-eslint/no-explicit-any */
const options = computed((): EChartsOption => {
  const transformedConfig = transformSankeyChart(props.data, props.percentages ? 'percentage' : 'absolute');

  return {
    backgroundColor: 'var(--app-background)',
    animation: false,
    series: {
      type: 'sankey',
      silent: !props.interactive,
      draggable: false,
      emphasis: { disabled: true },
      label: {
        formatter: '{b}',
        textBorderWidth: 0,
        fontWeight: 'var(--font-weight-l)' as any,
        fontFamily: 'var(--font-family)',
        color: 'var(--chart-label)'
      },
      lineStyle: {
        color: 'source',
        curveness: 0.5
      },
      nodeGap: 10,
      nodeWidth: 7,
      layoutIterations: 0,
      left: 0,
      right: 0,
      top: 5,
      bottom: 5,
      links: transformedConfig.links.map((v) => ({
        ...v,
        animation: true,
        lineStyle: { opacity: v.muted ? 0.05 : 0.25 }
      })),
      data: transformedConfig.labels.map((v) => ({
        name: v.name,
        id: v.id,
        itemStyle: {
          color: v.color,
          opacity: v.muted ? 0.25 : 1,
          borderRadius: v.radius
        },
        label:
          v.align === 'left'
            ? {
                align: 'right',
                opacity: v.muted ? 0.65 : 1,
                padding: [0, 20, 0, 0]
              }
            : { opacity: v.muted ? 0.65 : 1 }
      }))
    }
  };
});

defineExpose({
  download: (name: string, type: 'png' | 'svg') => chart.value?.download(name, type)
});
</script>
