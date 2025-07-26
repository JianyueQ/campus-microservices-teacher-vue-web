<!-- CitySelector.vue -->
<template>
  <div class="city-selector">
    <el-cascader
        v-model="selectedOptions"
        :options="areaData"
        :props="{ expandTrigger: 'hover', value: 'value', label: 'label', children: 'children' }"
        @change="handleChange"
        placeholder="请选择地区"
        style="width: 400px"
    ></el-cascader>
  </div>
</template>

<script setup>
import {ref, watch} from 'vue';
import { regionData } from 'element-china-area-data'

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => []
  }
});
// console.log(regionData);
const selectedOptions = ref([]);
const areaData = regionData;

const emit = defineEmits(['update:modelValue', 'change']);
const handleChange = (value) => {
  // console.log('选择的地区:', value);
  emit('change', value);
  emit('update:modelValue', value);
};


watch(() => props.modelValue, (newValue) => {
  selectedOptions.value = newValue;
}, { immediate: true }); // 确保立即执行
</script>

<style scoped>
.city-selector {
  width: 300px;
}
</style>
