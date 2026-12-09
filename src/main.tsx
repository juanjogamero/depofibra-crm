import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { CrmProvider } from './store';
import App from './App';
import RealGate from './RealGate';
import PublicCommercialSheet from './pages/PublicCommercialSheet';
import './styles.css';
import './corporate.css';
import './sidebar-reference.css';
import './sidebar-motion.css';
import './dashboard-reference.css';
import './typography.css';
import './dashboard-hr.css';
import './crm-typography.css';
import './dashboard-photo-banner.css';
import './calendar-interaction.css';
import './dashboard-requests-focus.css';
import './dashboard-vektora-v2.css';
import './opportunities-dashboard.css';
import './quotes-dashboard.css';
import './clients-dashboard.css';
import './orders-dashboard.css';
import './commissions-dashboard.css';
import './agenda-dashboard.css';
import './results-dashboard.css';
import './remaining-crm-screens.css';
import './laptop-layout.css';
import './corporate-atmosphere.css';
import './dashboard-focus.css';
import './dashboard-centered.css';
import './results-insights.css';
import './finance-analytics.css';
import './catalog-manager.css';
import './transport-route.css';
import './results-clean.css';
import './results-console.css';
import './ux-refinements.css';
import './ux-sales-workflow.css';
import './office-production-flow.css';
import './quote-items-layout.css';
import './qa-hardening.css';
import './topbar-removal.css';
import './agenda-results-minimal.css';
import './catalog-navigation.css';
import './crm-direction-ux-20261125.css';
import './soft-brand-background.css';
import './table-chrome-minimal.css';
import './agenda-readable-layout-20261125.css';
import './results-clarity-nine-reports.css';
import './crm-five-screen-layout-20261126.css';
import './vps-preview-banner.css';
import './crm-global-legibility-20261127.css';
import './crm-original-polish-v12.css';
import './crm-original-table-panels-v13.css';
import './crm-original-pro-surfaces-v14.css';
import './crm-original-typography-hover-v15.css';
import './crm-original-editorial-minimal-v16.css';
import './crm-original-calm-density-v17.css';
import './crm-original-global-finish-v18.css';
import './crm-original-dashboard-v19.css';
import './crm-compact-v20.css';
import './crm-topbar-actions-v22.css';
import './crm-dashboard-quix-v22.css';
import './crm-dashboard-smart-v22.css';
import './crm-dashboard-essentials-v22.css';
import './crm-dashboard-inventory-v22.css';
import './crm-sidebar-actions-v22.css';
import './crm-opportunities-products-reference-v22.css';
import './crm-estudio-ux-v22.css';
import './crm-record-detail-v22.css';
import './crm-visual-comfort-v22.css';
import './settings-redesign-v23.css';
import './crm-dashboard-sales-v25.css';
import './crm-quote-results-v26.css';
import './crm-agenda-fit-v27.css';
import './crm-phone-v28.css';
import './crm-atmosphere-v32.css';
import './crm-refinamiento-v37.css';

const publicSheetRoute=import.meta.env.VITE_APP_MODE==='real'&&window.location.hash.startsWith('#/ficha/');
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {publicSheetRoute?<PublicCommercialSheet/>:<HashRouter>
      {import.meta.env.VITE_APP_MODE === 'real'
        ? <RealGate />
        : <CrmProvider><App /></CrmProvider>}
    </HashRouter>}
  </React.StrictMode>
);