<script setup>
import { ref } from 'vue';
import { storeToRefs } from 'pinia';
import { usePrecinctAuthStore } from '../../stores/precinctAuth.js';

const authStore = usePrecinctAuthStore();
const { isAuthenticated, authLoading, authError } = storeToRefs(authStore);

const username = ref('');
const password = ref('');
const showDemoPanel = ref(true);

const DEMO_ACCOUNTS = [
  {
    label: 'Comisaría Callao',
    code: 'STA-CALLAO-01',
    username: 'comisaria.callao',
    pass: 'Sentinel2026!',
    role: 'Comandante de Comisaría',
  },
  {
    label: 'Comisaría Alfonso Ugarte',
    code: 'STA-LIMA-01',
    username: 'comisaria.alfonso',
    pass: 'Sentinel2026!',
    role: 'Comandante de Comisaría',
  },
  {
    label: 'Comisaría Miraflores',
    code: 'STA-SUR-01',
    username: 'comisaria.miraflores',
    pass: 'Sentinel2026!',
    role: 'Comandante de Comisaría',
  },
  {
    label: 'Comisaría SMP',
    code: 'STA-NORTE-01',
    username: 'comisaria.smp',
    pass: 'Sentinel2026!',
    role: 'Comandante de Comisaría',
  },
  {
    label: 'Comando Regional DIVPOL',
    code: 'DIVPOL-REG',
    username: 'admin.divpol',
    pass: 'Admin2026!',
    role: 'Administrador Regional',
  },
];

async function handleSubmit() {
  try {
    await authStore.login(username.value, password.value);
  } catch {
    // Error message is handled by authStore.authError
  }
}

async function quickLogin(account) {
  username.value = account.username;
  password.value = account.pass;
  await handleSubmit();
}
</script>

<template>
  <div
    v-if="!isAuthenticated"
    class="precinct-login-backdrop"
    role="dialog"
    aria-modal="true"
    aria-labelledby="pnp-login-title"
  >
    <div class="precinct-login-card">
      <div class="login-header">
        <div class="pnp-crest" aria-hidden="true">
          <svg viewBox="0 0 44 52" width="40" height="48">
            <path
              d="M22 2 L40 9 C40 26 28 42 22 48 C16 42 4 26 4 9 Z"
              fill="#0F294A"
              stroke="#F59E0B"
              stroke-width="2.5"
            />
            <polygon
              points="22,13 24.7,19.5 31.5,20 26.2,24.5 28,31.2 22,27.5 16,31.2 17.8,24.5 12.5,20 19.3,19.5"
              fill="#F59E0B"
            />
          </svg>
        </div>
        <div>
          <div class="login-kicker">POLICÍA NACIONAL DEL PERÚ · C4 ANTIEXTORSIÓN</div>
          <h1 id="pnp-login-title">SENTINEL-POL C4</h1>
          <p class="login-subtitle">
            Control de Acceso Jurisdiccional por Dependencia Policial
          </p>
        </div>
      </div>

      <form class="login-form" @submit.prevent="handleSubmit">
        <div v-if="authError" class="login-error-banner" role="alert">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
            <path
              fill-rule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clip-rule="evenodd"
            />
          </svg>
          <span>{{ authError }}</span>
        </div>

        <label class="login-field">
          <span>Usuario / Dependencia</span>
          <input
            v-model="username"
            type="text"
            autocomplete="username"
            placeholder="ej. comisaria.callao"
            required
            :disabled="authLoading"
          />
        </label>

        <label class="login-field">
          <span>Contraseña</span>
          <input
            v-model="password"
            type="password"
            autocomplete="current-password"
            placeholder="••••••••••••"
            required
            :disabled="authLoading"
          />
        </label>

        <button type="submit" class="login-submit-btn" :disabled="authLoading">
          <span v-if="authLoading">AUTENTICANDO CREDENCIALES...</span>
          <span v-else>INGRESAR AL CENTRO DE MANDO C4</span>
        </button>
      </form>

      <div class="demo-section">
        <button
          type="button"
          class="demo-toggle-btn"
          @click="showDemoPanel = !showDemoPanel"
        >
          <span>Acceso Rápido Demo (Evaluación)</span>
          <span>{{ showDemoPanel ? '▲' : '▼' }}</span>
        </button>

        <div v-if="showDemoPanel" class="demo-grid">
          <button
            v-for="acc in DEMO_ACCOUNTS"
            :key="acc.username"
            type="button"
            class="demo-card"
            :class="{ 'demo-admin': acc.username === 'admin.divpol' }"
            :disabled="authLoading"
            @click="quickLogin(acc)"
          >
            <div class="demo-card-top">
              <span class="demo-code">{{ acc.code }}</span>
              <span class="demo-role">{{ acc.role }}</span>
            </div>
            <div class="demo-label">{{ acc.label }}</div>
            <div class="demo-creds">{{ acc.username }}</div>
          </button>
        </div>
      </div>

      <div class="login-footer">
        <span>Oracle 23ai Spatial • AES/DBMS_CRYPTO • Auditoría Forense Activa</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.precinct-login-backdrop {
  position: fixed;
  inset: 0;
  z-index: 3000;
  background: radial-gradient(circle at 50% 25%, rgba(15, 23, 42, 0.92), rgba(2, 6, 23, 0.97));
  backdrop-filter: blur(14px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  font-family: 'Inter', -apple-system, sans-serif;
}

.precinct-login-card {
  width: 100%;
  max-width: 520px;
  background: rgba(10, 15, 28, 0.96);
  border: 1px solid rgba(56, 189, 248, 0.35);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.85), 0 0 32px rgba(0, 212, 255, 0.12);
  border-radius: 12px;
  padding: 26px 28px;
  color: #e2e8f0;
}

.login-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding-bottom: 18px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  margin-bottom: 18px;
}

.login-kicker {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.4px;
  color: #f59e0b;
  margin-bottom: 4px;
}

.login-header h1 {
  font-family: 'JetBrains Mono', monospace;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 2px;
  margin: 0;
  color: #f8fafc;
}

.login-subtitle {
  margin: 4px 0 0;
  font-size: 12px;
  color: #94a3b8;
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.login-error-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(239, 68, 68, 0.16);
  border: 1px solid rgba(239, 68, 68, 0.5);
  color: #fca5a5;
  padding: 9px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.login-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.login-field span {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  color: #94a3b8;
}

.login-field input {
  background: #020617;
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 6px;
  padding: 10px 12px;
  color: #f8fafc;
  font-family: 'JetBrains Mono', monospace;
  font-size: 13px;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.login-field input:focus {
  outline: none;
  border-color: #38bdf8;
  box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.2);
}

.login-submit-btn {
  margin-top: 4px;
  background: linear-gradient(135deg, #0284c7, #0369a1);
  border: 1px solid rgba(56, 189, 248, 0.5);
  color: #ffffff;
  font-family: 'JetBrains Mono', monospace;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 1px;
  padding: 11px 16px;
  border-radius: 6px;
  cursor: pointer;
  transition: filter 0.2s, transform 0.1s;
}

.login-submit-btn:hover:not(:disabled) {
  filter: brightness(1.12);
}

.login-submit-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}

.demo-section {
  margin-top: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding-top: 14px;
}

.demo-toggle-btn {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(15, 23, 42, 0.7);
  border: 1px solid rgba(148, 163, 184, 0.2);
  color: #cbd5e1;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.6px;
  cursor: pointer;
}

.demo-grid {
  margin-top: 10px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.demo-card {
  text-align: left;
  background: rgba(15, 23, 42, 0.85);
  border: 1px solid rgba(56, 189, 248, 0.22);
  border-radius: 6px;
  padding: 8px 10px;
  color: #e2e8f0;
  cursor: pointer;
  transition: border-color 0.15s, background-color 0.15s;
}

.demo-card:hover:not(:disabled) {
  border-color: #38bdf8;
  background: rgba(30, 41, 59, 0.95);
}

.demo-card.demo-admin {
  grid-column: 1 / -1;
  border-color: rgba(245, 158, 11, 0.45);
  background: rgba(30, 27, 15, 0.65);
}

.demo-card.demo-admin:hover:not(:disabled) {
  border-color: #fbbf24;
  background: rgba(45, 36, 16, 0.85);
}

.demo-card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  margin-bottom: 3px;
}

.demo-code {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  font-weight: 700;
  color: #38bdf8;
}

.demo-admin .demo-code {
  color: #fbbf24;
}

.demo-role {
  font-size: 9px;
  color: #94a3b8;
}

.demo-label {
  font-size: 12px;
  font-weight: 600;
  color: #f1f5f9;
}

.demo-creds {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  color: #64748b;
  margin-top: 2px;
}

.login-footer {
  margin-top: 16px;
  text-align: center;
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  color: #64748b;
}
</style>
