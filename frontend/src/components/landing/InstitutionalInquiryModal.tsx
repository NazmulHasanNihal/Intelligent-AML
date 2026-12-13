'use client';

import React, { useEffect, useState } from 'react';
import { z } from 'zod';
import { Check, CheckCircle2, Copy, Download, Shield, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Input } from '@/components/ui';

const inquirySchema = z.object({
  officerName: z.string().min(2, 'Officer name is required'),
  workEmail: z.string().email('Valid institutional email is required'),
  institutionName: z.string().min(2, 'Institution name is required'),
  roleTitle: z.string().min(2, 'Role / Title is required'),
  deploymentMode: z.enum([
    'Air-Gapped Sovereign On-Premises (Kubernetes)',
    'Virtual Private Cloud (VPC)',
    'Hosted Evaluation Sandbox',
  ]),
  dailyVolume: z.enum([
    '< 100,000 tx/day',
    '100,000 - 1,000,000 tx/day',
    '1M - 10M tx/day',
    '> 10M tx/day',
  ]),
  notes: z.string().optional(),
});

export type InquiryFormData = z.infer<typeof inquirySchema>;

interface InstitutionalInquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  inquiryType?: 'EVALUATION' | 'BANK_POC' | 'SOVEREIGN';
}

export const InstitutionalInquiryModal: React.FC<InstitutionalInquiryModalProps> = ({
  isOpen,
  onClose,
  inquiryType = 'BANK_POC',
}) => {
  const [formData, setFormData] = useState<InquiryFormData>({
    officerName: '',
    workEmail: '',
    institutionName: '',
    roleTitle:
      inquiryType === 'SOVEREIGN'
        ? 'FIU Director / Supervisory Inspector'
        : 'CAMLCO / Head of AML',
    deploymentMode:
      inquiryType === 'EVALUATION'
        ? 'Hosted Evaluation Sandbox'
        : 'Air-Gapped Sovereign On-Premises (Kubernetes)',
    dailyVolume: '100,000 - 1,000,000 tx/day',
    notes: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      roleTitle:
        inquiryType === 'SOVEREIGN'
          ? 'FIU Director / Supervisory Inspector'
          : inquiryType === 'BANK_POC'
            ? 'CAMLCO / Head of AML'
            : 'Model Risk Auditor',
      deploymentMode:
        inquiryType === 'EVALUATION'
          ? 'Hosted Evaluation Sandbox'
          : 'Air-Gapped Sovereign On-Premises (Kubernetes)',
    }));
    setErrors({});
    setIsSubmitted(false);
  }, [inquiryType, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = inquirySchema.safeParse(formData);
    if (!result.success) {
      const nextErrors: Record<string, string> = {};
      result.error.errors.forEach((err) => {
        if (err.path[0]) nextErrors[err.path[0].toString()] = err.message;
      });
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setIsSubmitted(true);
    toast.success('Architecture Brief Ready', {
      description: `Generated deployment summary for ${formData.institutionName}.`,
    });
  };

  const summary = [
    `INTELLIGENT-AML DEPLOYMENT BRIEF`,
    `Institution: ${formData.institutionName}`,
    `Officer: ${formData.officerName} (${formData.roleTitle})`,
    `Email: ${formData.workEmail}`,
    `Deployment: ${formData.deploymentMode}`,
    `Daily Volume: ${formData.dailyVolume}`,
    `Benchmark Target: 99.04% empirical conformal bound coverage with 0.62% calibrated FP rate (research datasets)`,
    `Compliance: BFIU MLPA 2012, FinCEN BSA & Dual Sign-Off Ready`,
  ].join('\n');

  const handleCopy = () => {
    void navigator.clipboard.writeText(summary);
    setCopied(true);
    toast.success('Copied deployment summary to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([summary], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Intelligent_AML_Brief_${formData.institutionName.replace(/\s+/g, '_') || 'Bank'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-dialog-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-panel border border-line p-6 text-fg shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-line">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-accent shrink-0" strokeWidth={1.5} />
            <div>
              <h3 id="inquiry-dialog-title" className="text-sm font-semibold text-fg">
                {inquiryType === 'SOVEREIGN'
                  ? 'National FIU / Sovereign Deployment Brief'
                  : inquiryType === 'BANK_POC'
                    ? 'Bank On-Premises PoC Brief'
                    : 'Evaluation Sandbox Inquiry'}
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Generates a structured air-gap architecture summary for security review.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inquiry modal"
            className="p-1.5 rounded-md text-muted hover:text-fg hover:bg-surface cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {isSubmitted ? (
          <div className="space-y-4 pt-4">
            <div className="rounded-xl border border-tier3-emerald-border bg-tier3-emerald-bg p-4 text-center">
              <CheckCircle2 className="w-8 h-8 text-tier-3 mx-auto mb-1.5" strokeWidth={1.5} />
              <p className="text-sm font-semibold text-fg">Institutional Summary Generated</p>
              <p className="text-xs text-muted mt-0.5">
                Copy or download the specification below for internal IT/Risk sign-off.
              </p>
            </div>

            <pre className="rounded-xl bg-surface border border-line p-3 text-xs font-mono text-fg whitespace-pre-wrap leading-relaxed">
              {summary}
            </pre>

            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                variant="secondary"
                size="md"
                icon={copied ? Check : Copy}
                onClick={handleCopy}
                className="flex-1"
              >
                {copied ? 'Copied' : 'Copy Summary'}
              </Button>
              <Button
                variant="primary"
                size="md"
                icon={Download}
                onClick={handleDownload}
                className="flex-1"
              >
                Download .txt
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 pt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Officer Name"
                placeholder="Kazi Rafiqul Islam"
                value={formData.officerName}
                onChange={(e) => setFormData({ ...formData, officerName: e.target.value })}
                error={errors.officerName}
              />
              <Input
                label="Institutional Email"
                type="email"
                placeholder="officer@bank.com.bd"
                value={formData.workEmail}
                onChange={(e) => setFormData({ ...formData, workEmail: e.target.value })}
                error={errors.workEmail}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Institution Name"
                placeholder="Bengal Delta Merchants Bank (Demo)"
                value={formData.institutionName}
                onChange={(e) => setFormData({ ...formData, institutionName: e.target.value })}
                error={errors.institutionName}
              />
              <Input
                label="Role / Title"
                value={formData.roleTitle}
                onChange={(e) => setFormData({ ...formData, roleTitle: e.target.value })}
                error={errors.roleTitle}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted block">Deployment Mode</label>
                <select
                  value={formData.deploymentMode}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      deploymentMode: e.target.value as InquiryFormData['deploymentMode'],
                    })
                  }
                  className="h-9 w-full rounded-lg bg-surface border border-line px-2.5 text-xs text-fg"
                >
                  <option>Air-Gapped Sovereign On-Premises (Kubernetes)</option>
                  <option>Virtual Private Cloud (VPC)</option>
                  <option>Hosted Evaluation Sandbox</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted block">Daily Volume</label>
                <select
                  value={formData.dailyVolume}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      dailyVolume: e.target.value as InquiryFormData['dailyVolume'],
                    })
                  }
                  className="h-9 w-full rounded-lg bg-surface border border-line px-2.5 text-xs text-fg"
                >
                  <option>&lt; 100,000 tx/day</option>
                  <option>100,000 - 1,000,000 tx/day</option>
                  <option>1M - 10M tx/day</option>
                  <option>&gt; 10M tx/day</option>
                </select>
              </div>
            </div>

            <Button type="submit" variant="primary" size="lg" className="w-full">
              Generate Deployment Summary
            </Button>
          </form>
        )}
      </div>
    </div>
  );
};
