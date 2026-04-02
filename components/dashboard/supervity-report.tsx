'use client';

import { useState, useEffect, useRef } from 'react';
import { 
  Briefcase, 
  Download, 
  Share2, 
  Printer, 
  ChevronLeft, 
  Calendar, 
  FileText, 
  User, 
  CheckCircle2, 
  ShieldCheck,
  ListRestart,
  LayoutDashboard,
  Mail,
  Loader2
} from 'lucide-react';
import { useDashboard } from '@/lib/dashboard-context';
import { toast } from 'sonner';

interface SupervityReportProps {
  htmlOutputs: string[];
}

function sanitizeHtml(html: string) {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, '');
}

function buildIframeDocument(html: string, index: number) {
  const safeHtml = sanitizeHtml(html);

  if (/<html[\s\S]*>/i.test(safeHtml)) {
    return safeHtml;
  }

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
      :root {
        --background: #ffffff;
        --foreground: #0f172a;
        --primary: #4f46e5;
        --border: #e2e8f0;
        --muted: #64748b;
        --card: #f8fafc;
      }
      
      * {
        box-sizing: border-box;
      }

      html, body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        color: var(--foreground);
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        line-height: 1.6;
        -webkit-font-smoothing: antialiased;
      }

      body {
        padding: 48px;
        max-width: 900px;
        margin: 0 auto;
        overflow: hidden;
      }

      /* Headlines */
      h1, h2, h3, h4, h5, h6 {
        color: #1e293b;
        font-weight: 700;
        line-height: 1.25;
        margin-top: 2.5rem;
        margin-bottom: 1.25rem;
        letter-spacing: -0.02em;
      }

      h1 { font-size: 2.5rem; border-bottom: 2px solid var(--primary); padding-bottom: 1.25rem; margin-top: 0; }
      h2 { font-size: 1.75rem; color: var(--primary); border-left: 4px solid var(--primary); padding-left: 1rem; }
      h3 { font-size: 1.25rem; color: #334155; }

      /* Paragraphs & Text */
      p {
        margin-bottom: 1.5rem;
        color: #334155;
        font-size: 1.05rem;
      }

      /* Lists */
      ul, ol {
        margin-bottom: 2rem;
        padding-left: 1.5rem;
      }

      li {
        margin-bottom: 0.75rem;
        color: #475569;
      }

      /* Tables */
      table {
        width: 100%;
        border-collapse: separate;
        border-spacing: 0;
        margin: 2.5rem 0;
        background: #ffffff;
        border-radius: 12px;
        overflow: hidden;
        border: 1px solid #e2e8f0;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
      }

      th, td {
        padding: 16px 20px;
        text-align: left;
        border-bottom: 1px solid #f1f5f9;
      }

      th {
        background: #f8fafc;
        color: #475569;
        font-weight: 600;
        text-transform: uppercase;
        font-size: 0.75rem;
        letter-spacing: 0.05em;
      }

      tr:hover td {
        background: #fbfcfd;
      }

      tr:last-child td {
        border-bottom: none;
      }

      /* Visual Elements & Icons */
      img, canvas {
        max-width: 100%;
        height: auto;
        border-radius: 12px;
        margin: 1.5rem 0;
        display: block;
      }

      svg {
        max-width: 100%;
        height: auto;
        display: inline-block;
        vertical-align: middle;
      }

      /* Smart Icon Handling: If an SVG is standalone or small, don't let it blow up */
      svg:not([width]), 
      svg[width^="1"], svg[width^="2"], svg[width^="3"], svg[width^="4"] {
        max-width: 48px;
        max-height: 48px;
        color: var(--primary);
        margin: 0.5rem 0;
      }

      /* Specific handling for large charts/visuals if they use SVG */
      .chart-container svg, 
      .visual-asset svg,
      svg.large-visual {
        max-width: 100%;
        max-height: 400px;
      }

      /* Centering utilities frequently used by AI */
      .center, .text-center { text-align: center; }
      .flex-center { display: flex; align-items: center; justify-content: center; flex-direction: column; }
      
      .icon-box {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 48px;
        height: 48px;
        background: #f5f3ff;
        border-radius: 12px;
        margin-bottom: 1rem;
        color: var(--primary);
      }

      blockquote {
        border-left: 6px solid var(--primary);
        padding: 1.5rem 2rem;
        font-style: italic;
        margin: 2.5rem 0;
        color: #475569;
        background: #f5f3ff;
        border-radius: 0 12px 12px 0;
        font-size: 1.15rem;
      }

      code {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        background: #f1f5f9;
        padding: 0.25rem 0.5rem;
        border-radius: 6px;
        font-size: 0.9em;
        color: #e11d48;
      }

      /* Print optimization */
      @media print {
        body { 
          padding: 0 !important; 
          margin: 0 !important;
          ${index > 0 ? 'page-break-before: always;' : ''}
        }
      }
    </style>
  </head>
  <body>${safeHtml}</body>
</html>`;
}

export function SupervityReport({ htmlOutputs }: SupervityReportProps) {
  const [heights, setHeights] = useState<Record<number, number>>({});
  const [activeSection, setActiveSection] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [isEmailing, setIsEmailing] = useState(false);
  const [showEmailDialog, setShowEmailDialog] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  const { setStep } = useDashboard();
  const sectionRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const handleScroll = () => {
      const scrollPosition = window.scrollY + 200;
      const currentSection = sectionRefs.current.findIndex((ref) => {
        if (!ref) return false;
        const rect = ref.getBoundingClientRect();
        const top = rect.top + window.scrollY;
        const bottom = rect.bottom + window.scrollY;
        return scrollPosition >= top && scrollPosition <= bottom;
      });

      if (currentSection !== -1) {
        setActiveSection(currentSection);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handlePrint = () => {
    const originalTitle = document.title;
    document.title = `BizIntel-Strategic-Audit-${new Date().getTime()}`;
    window.print();
    document.title = originalTitle;
  };

  const handleExport = () => {
    setIsExporting(true);
    const originalTitle = document.title;
    document.title = `BizIntel-Strategic-Audit-${new Date().getTime()}`;
    
    // Small delay to allow UI to show 'Preparing' state
    setTimeout(() => {
      window.print();
      document.title = originalTitle;
      setIsExporting(false);
    }, 500);
  };

  const handleSendEmail = async () => {
    if (!recipientEmail || !recipientEmail.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }

    setIsEmailing(true);
    const toastId = toast.loading('Preparing report and sending email...');

    try {
      // Create a unified HTML document for the email
      const combinedHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; color: #334155; line-height: 1.6;">
          <div style="text-align: center; padding: 40px 0; border-bottom: 2px solid #4f46e5; margin-bottom: 40px;">
            <h1 style="color: #0f172a; margin: 0; font-size: 28px;">BizIntel Executive Report</h1>
            <p style="color: #64748b; margin-top: 10px;">Generated on ${new Date().toLocaleDateString()}</p>
          </div>
          ${htmlOutputs.map((html, idx) => `
            <div style="margin-bottom: 50px; padding: 30px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 20px;">
              <p style="text-transform: uppercase; font-size: 10px; font-weight: bold; color: #4f46e5; letter-spacing: 2px; margin-bottom: 15px;">MODULE 0${idx + 1}</p>
              ${sanitizeHtml(html)}
            </div>
          `).join('')}
          <div style="text-align: center; padding: 40px 0; border-top: 1px solid #e2e8f0; margin-top: 40px; color: #94a3b8; font-size: 12px;">
            <p>© ${new Date().getFullYear()} BizIntel AI • This is a confidential document.</p>
          </div>
        </div>
      `;

      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: recipientEmail,
          subject: `Strategic Analysis: Executive Report (${new Date().toLocaleDateString()})`,
          html: combinedHtml
        })
      });

      const result = await response.json();

      if (response.ok) {
        toast.success('Report successfully sent to your inbox!', { id: toastId });
        setShowEmailDialog(false);
      } else {
        throw new Error(result.error || 'Failed to send email');
      }
    } catch (error: any) {
      toast.error(error.message || 'An unexpected error occurred', { id: toastId });
    } finally {
      setIsEmailing(false);
    }
  };

  const scrollToSection = (index: number) => {
    sectionRefs.current[index]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 selection:bg-indigo-100 selection:text-indigo-900">
      {/* Email Modal Overlay */}
      {showEmailDialog && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
          <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 shadow-sm">
                <Mail className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900">Email Report</h3>
                <p className="text-sm text-slate-500 font-medium">Deliver analysis to your inbox</p>
              </div>
            </div>

            <div className="space-y-4">
              <label className="block">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Destination Address</span>
                <input 
                  type="email" 
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="mt-1 w-full px-4 py-3.5 rounded-2xl border border-slate-200 focus:ring-4 focus:ring-indigo-100 focus:border-indigo-600 outline-none transition-all placeholder:text-slate-300 font-medium"
                  autoFocus
                />
              </label>

              <div className="flex items-center gap-3 pt-4">
                <button 
                  onClick={() => setShowEmailDialog(false)}
                  disabled={isEmailing}
                  className="flex-1 px-4 py-3.5 rounded-2xl font-bold text-sm text-slate-500 hover:bg-slate-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSendEmail}
                  disabled={isEmailing}
                  className="flex-[1.5] flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white px-4 py-3.5 rounded-2xl font-black text-sm shadow-xl shadow-indigo-100 transition-all hover:scale-[1.02] active:scale-95"
                >
                  {isEmailing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      Send Now
                    </>
                  )}
                </button>
              </div>
            </div>
            
            <p className="mt-6 text-[10px] text-center text-slate-400 font-bold uppercase tracking-tighter">
              Secure transmission via BizIntel Cloud Bridge
            </p>
          </div>
        </div>
      )}

      {/* Navigation Header */}
      <header className="sticky top-0 z-[60] border-b border-slate-200 bg-white/80 backdrop-blur-md px-6 py-4 shadow-sm print:hidden">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setStep('form')}
              className="flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-indigo-600 transition-all hover:-translate-x-1"
            >
              <ChevronLeft className="h-4 w-4" />
              New Analysis
            </button>
            <div className="h-6 w-px bg-slate-200 hidden md:block" />
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-200">
                <Briefcase className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-sm font-black text-slate-900 leading-tight uppercase tracking-tight">BizIntel Pro</h1>
                <p className="text-[10px] text-indigo-600 uppercase tracking-[0.2em] font-black">AI Report Engine</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowEmailDialog(true)}
              className="hidden lg:flex items-center gap-2 px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-bold transition-all active:scale-95"
            >
              <Mail className="h-4 w-4" />
              Send to Email
            </button>
            <button 
              onClick={handlePrint}
              className="flex items-center gap-2 px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-bold transition-all shadow-xl shadow-slate-200 active:scale-95"
            >
              <Printer className="h-4 w-4" />
              Quick Print
            </button>
            <button 
              onClick={handleExport}
              disabled={isExporting}
              className={`flex items-center gap-2 px-6 py-2.5 ${isExporting ? 'bg-indigo-400' : 'bg-indigo-600 hover:bg-indigo-700'} text-white rounded-xl text-sm font-bold transition-all shadow-xl shadow-indigo-100 active:scale-95 disabled:cursor-wait`}
            >
              {isExporting ? (
                <>
                  <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Preparing...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  Export PDF
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Structured Layout with Sidebar */}
      <div className="max-w-[1400px] mx-auto flex gap-12 px-6 py-12 relative">
        {/* Table of Contents Sidebar */}
        <aside className="w-64 shrink-0 hidden lg:block sticky top-32 h-fit space-y-8 print:hidden">
          <div className="space-y-2">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Report Contents</p>
            <nav className="space-y-1">
              <button 
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all ${activeSection === -1 ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
              >
                <LayoutDashboard className="h-4 w-4" />
                Executive Summary
              </button>
              {htmlOutputs.map((_, index) => (
                <button 
                  key={index}
                  onClick={() => scrollToSection(index)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all ${activeSection === index ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}
                >
                  <FileText className="h-4 w-4" />
                  Module {String(index + 1).padStart(2, '0')}
                </button>
              ))}
            </nav>
          </div>

          <div className="p-6 rounded-3xl bg-emerald-50 border border-emerald-100 space-y-4">
            <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs">
              <ShieldCheck className="h-4 w-4" />
              Verified Report
            </div>
            <p className="text-[10px] text-emerald-600 font-medium leading-relaxed">This data has been processed via BizIntel's secure neural pipeline and is ready for executive review.</p>
          </div>
        </aside>

        {/* Main Document Stream */}
        <div className="flex-1 max-w-4xl space-y-16">
          {/* Cover Page Header */}
          <div className="relative group p-12 bg-white rounded-[3rem] border border-slate-200 overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.02)]">
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full -mr-32 -mt-32 blur-3xl opacity-50" />
            
            <div className="relative z-10 space-y-8">
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-black border border-emerald-100">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  LIVE ANALYSIS READY
                </div>
                <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.3em]">Confidential</span>
              </div>

              <div className="space-y-4">
                <h2 className="text-5xl font-black text-slate-900 leading-[1.1] tracking-tight">
                  Business Intelligence <br />
                  <span className="text-indigo-600">Strategic Audit</span>
                </h2>
                <p className="text-lg text-slate-500 max-w-xl font-medium leading-relaxed">
                  A high-fidelity assessment of operational performance, market positioning, and growth scalability generated via real-time intelligence loops.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-8 border-t border-slate-100">
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Document ID</p>
                  <p className="text-sm font-bold text-slate-900">#BI-{Math.random().toString(36).substring(7).toUpperCase()}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Issue Date</p>
                  <p className="text-sm font-bold text-slate-900">{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Modules</p>
                  <p className="text-sm font-bold text-slate-900">{htmlOutputs.length} Dynamic Units</p>
                </div>
                <div className="space-y-1 text-right">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Security Level</p>
                  <p className="text-sm font-bold text-indigo-600 uppercase">Tier 1 Elite</p>
                </div>
              </div>
            </div>
          </div>

          {/* Module Loop */}
          <div className="space-y-20">
            {htmlOutputs.map((html, index) => (
              <div 
                key={index} 
                ref={(el) => { sectionRefs.current[index] = el; }}
                className="group relative animate-in fade-in slide-in-from-bottom-12 duration-1000 ease-out fill-mode-both"
                style={{ animationDelay: `${index * 150}ms` }}
              >
                {/* Visual Connector */}
                <div className="absolute -left-12 top-0 bottom-0 w-px bg-gradient-to-b from-indigo-200 via-transparent to-transparent hidden lg:block" />
                
                {/* Module Flag */}
                <div className="flex items-center gap-6 mb-8">
                  <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-600 text-white text-lg font-black shadow-xl shadow-indigo-100 transform -rotate-3 group-hover:rotate-0 transition-transform">
                    {String(index + 1).padStart(2, '0')}
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.2em] flex items-center gap-2">
                       <ShieldCheck className="h-3 w-3" />
                       Verified Intelligence Segment
                    </p>
                    <h3 className="text-2xl font-black text-slate-900 tracking-tight">Business Module {index + 1}: Deep Analysis</h3>
                  </div>
                  <div className="h-px flex-1 bg-slate-100" />
                </div>

                <div className="relative bg-white rounded-[3rem] border border-slate-200 overflow-hidden shadow-[0_8px_40px_rgba(0,0,0,0.03)] transition-all hover:shadow-[0_20px_60px_rgba(0,0,0,0.06)] hover:border-indigo-100 group">
                  {/* Subtle Background Pattern */}
                  <div className="absolute inset-0 opacity-[0.02] pointer-events-none bg-[radial-gradient(#4f46e5_1px,transparent_1px)] [background-size:20px_20px]" />
                  
                  <iframe
                    title={`Supervity report section ${index + 1}`}
                    srcDoc={buildIframeDocument(html, index)}
                    sandbox="allow-same-origin"
                    scrolling="no"
                    className="w-full relative z-10"
                    style={{ height: heights[index] ?? 600, border: 0 }}
                    onLoad={(event) => {
                      const iframe = event.currentTarget;
                      const doc = iframe.contentDocument;
                      if (!doc) return;

                      const calculateHeight = () => {
                        const nextHeight = Math.max(
                          doc.documentElement?.scrollHeight ?? 0,
                          doc.body?.scrollHeight ?? 0,
                          320
                        );
                        setHeights((current) =>
                          current[index] === nextHeight ? current : { ...current, [index]: nextHeight }
                        );
                      };

                      calculateHeight();
                      setTimeout(calculateHeight, 500);
                      setTimeout(calculateHeight, 2000); 
                    }}
                  />

                  {/* Document Footer Page Count Info */}
                  <div className="flex items-center justify-between px-12 py-6 bg-slate-50/50 border-t border-slate-100">
                    <span className="text-[10px] font-black text-slate-400">BIZINTEL CORE ENGINE • DATA SEGMENT {index + 1}</span>
                    <span className="text-[10px] font-black text-indigo-400">PROPRIETARY ANALYSIS</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Final Summary Sign-off */}
          <footer className="mt-32 p-16 bg-slate-900 rounded-[4rem] text-white overflow-hidden relative group">
            <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500 rounded-full blur-[150px] opacity-20 transition-opacity group-hover:opacity-30" />
            
            <div className="relative z-10 flex flex-col items-center text-center space-y-8">
              <div className="p-6 rounded-[2rem] bg-white/5 backdrop-blur-3xl border border-white/10 shadow-2xl">
                <CheckCircle2 className="h-10 w-10 text-indigo-400" />
              </div>
              
              <div className="space-y-2">
                <h3 className="text-3xl font-black tracking-tight">Analysis Validated</h3>
                <p className="text-slate-400 max-w-md mx-auto leading-relaxed">
                  Strategic roadmap completion confirmed. This document is now ready for presentation or immediate implementation within the operational pipeline.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
                <button 
                  onClick={() => setStep('form')}
                  className="flex items-center gap-3 px-8 py-4 bg-white text-slate-900 rounded-2xl font-black text-sm transition-all hover:scale-105 active:scale-95"
                >
                  <ListRestart className="h-4 w-4" />
                  Restart Audit
                </button>
                <button 
                  onClick={handleExport}
                  className="flex items-center gap-3 px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black text-sm transition-all hover:scale-105 active:scale-95"
                >
                  <Download className="h-4 w-4" />
                  Save Final Report
                </button>
              </div>

              <div className="flex flex-wrap justify-center gap-10 text-[10px] font-black uppercase tracking-[0.3em] text-slate-600 pt-8 border-t border-white/5 w-full">
                <span>Certified AI Engine</span>
                <span>Node: US-EAST-IX</span>
                <span>Encryption: AES-256</span>
              </div>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
