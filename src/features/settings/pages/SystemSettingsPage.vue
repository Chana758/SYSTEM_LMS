<template>
  <SettingsLayout>
    <SettingsCard><BrandingSettings class="w-full" /></SettingsCard>
    <SettingsCard v-if="authStore.role === 'admin'"><AuthSettings class="w-full" /></SettingsCard>
    <SettingsCard v-if="authStore.role === 'admin'"><CurrencySettings class="w-full" /></SettingsCard>
    <SettingsCard v-if="authStore.role === 'admin'"><FineRulesSettings class="w-full" /></SettingsCard>
    <SettingsCard v-if="authStore.role === 'admin'"><EbookPassSettings class="w-full" /></SettingsCard>
    <SettingsCard v-if="authStore.role === 'admin'"><PaymentAccountSettings class="w-full" /></SettingsCard>
    <SettingsCard v-if="authStore.role === 'admin'"><VisitSettings class="w-full" /></SettingsCard>
    <SettingsCard v-if="authStore.role === 'admin'"><KioskDevices class="w-full" /></SettingsCard>
  </SettingsLayout>
</template>

<script setup>
import SettingsLayout from '@/features/settings/components/Settingslayout.vue'
import SettingsCard from '@/features/settings/components/SettingsCard.vue'
import BrandingSettings from '@/features/settings/components/BrandingSettings.vue'
import AuthSettings from '@/features/settings/components/AuthSettings.vue'
import CurrencySettings from '@/features/settings/components/CurrencySettings.vue'
import PaymentAccountSettings from '@/features/settings/components/PaymentAccountSettings.vue'
import FineRulesSettings from '@/features/settings/components/FineRulesSettings.vue'
import EbookPassSettings from '@/features/settings/components/EbookPassSettings.vue'
import VisitSettings from '@/features/visits/components/VisitSettings.vue'
import KioskDevices from '@/features/visits/components/KioskDevices.vue'
import { useAuthStore } from '@/features/auth/store/authStore'

const authStore = useAuthStore()
</script>