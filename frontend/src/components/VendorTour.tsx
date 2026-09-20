import React, { useEffect } from 'react';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';

export const VendorTour: React.FC = () => {
  useEffect(() => {
    const hasCompletedTour = localStorage.getItem('hasCompletedVendorTour');
    
    if (!hasCompletedTour) {
      const driverObj = driver({
        showProgress: true,
        steps: [
          { popover: { title: 'Welcome to Vendor Hub', description: 'This is your dashboard to manage orders, products, and earnings. Let us show you around!', side: "top", align: 'start' } },
          { element: '#nav-vendor-orders', popover: { title: 'Order Management', description: 'Track your production queue and approve printable customer designs here.', side: "right", align: 'start' } },
          { element: '#nav-vendor-products', popover: { title: 'Product Catalog', description: 'Manage your stock, update base costs, and hide/show products.', side: "right", align: 'start' } },
          { element: '#nav-vendor-storefront', popover: { title: 'Storefront Settings', description: 'Update your public brand identity and dispatch SLAs.', side: "right", align: 'start' } },
          { element: '#nav-vendor-financials', popover: { title: 'Earnings & Escrow', description: 'Request payouts and track your gross revenue.', side: "right", align: 'start' } },
        ],
        onDestroyStarted: () => {
          if (!driverObj.hasNextStep() || confirm('Are you sure you want to skip the tour?')) {
            localStorage.setItem('hasCompletedVendorTour', 'true');
            driverObj.destroy();
          }
        },
      });
      
      // small delay to ensure DOM is ready
      setTimeout(() => {
        driverObj.drive();
      }, 500);
    }
  }, []);

  return null; // This component doesn't render any UI itself
};
