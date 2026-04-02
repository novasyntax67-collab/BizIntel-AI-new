'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  LayoutDashboard, Download, RefreshCw, Building2, 
  MapPin, Calendar, Users, Loader2, Mail
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useDashboard } from '@/lib/dashboard-context';
import { ThemeToggle } from '@/components/theme-toggle';
import type { BusinessInputs } from '@/lib/types';
import { generateReportPdf } from '@/lib/report-pdf';

interface DashboardHeaderProps {
  inputs: Partial<BusinessInputs>;
}

export function DashboardHeader({ inputs }: DashboardHeaderProps) {
  const { setStep, setDashboardData, dashboardData, currency } = useDashboard();
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  const handleNewAnalysis = () => {
    setDashboardData(null);
    setStep('form');
  };

  const handleDownloadPDF = async () => {
    if (!dashboardData) {
      alert('Report data is not ready yet.');
      return;
    }

    setIsDownloading(true);

    try {
      generateReportPdf(dashboardData, currency.symbol);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleEmailReport = async () => {
    if (!inputs.email) {
      alert('No email address was provided for this report.');
      return;
    }

    if (!dashboardData) {
      alert('Report data is not ready yet.');
      return;
    }

    try {
      setIsSendingEmail(true);

      const response = await fetch('/api/send-report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          dashboardData,
          currencySymbol: currency.symbol,
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result?.error || 'Failed to send email.');
      }

      alert(`Detailed report sent to ${inputs.email}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to send email.';
      alert(message);
    } finally {
      setIsSendingEmail(false);
    }
  };

  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl"
    >
      <div className="container mx-auto px-4 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Left: Title and business info */}
          <div className="flex items-center gap-4">
            <div className="p-2 rounded-lg bg-primary/10">
              <LayoutDashboard className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">BizIntel AI Report</h1>
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mt-1">
                <span className="flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  {inputs.business_type}
                </span>
                <span className="hidden sm:flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {inputs.location}
                </span>
                <span className="hidden md:flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {inputs.business_age} years
                </span>
                <span className="hidden md:flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {inputs.employees} employees
                </span>
              </div>
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              variant="outline"
              size="sm"
              onClick={handleNewAnalysis}
              className="gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              <span className="hidden sm:inline">New Analysis</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleEmailReport}
              disabled={isSendingEmail}
              className="gap-2"
            >
              {isSendingEmail ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Mail className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">
                {isSendingEmail ? 'Sending Report...' : 'Email Detailed Report'}
              </span>
              <span className="sm:hidden">{isSendingEmail ? 'Sending' : 'Email'}</span>
            </Button>
            <Button
              size="sm"
              onClick={handleDownloadPDF}
              disabled={isDownloading}
              className="gap-2 bg-gradient-to-r from-primary to-indigo-500 hover:opacity-90 text-primary-foreground"
            >
              {isDownloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Download PDF Report</span>
              <span className="sm:hidden">PDF</span>
            </Button>
          </div>
        </div>
      </div>
    </motion.header>
  );
}
