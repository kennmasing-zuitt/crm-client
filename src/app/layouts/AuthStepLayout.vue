<script setup lang="ts">
import AuthLayout from '@/components/layout/AuthLayout.vue';
import { PRODUCT_NAME } from '../brand';

// One sign-in step on screen at a time: the product panel on the left, the step on the right.
defineProps<{ title: string }>();
</script>

<template>
  <AuthLayout :product-name="PRODUCT_NAME" :title="title">
    <slot />
  </AuthLayout>
</template>
