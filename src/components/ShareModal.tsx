import React, { useState } from 'react';
import { 
  X, 
  Share2, 
  Copy, 
  Check, 
  Globe, 
  ExternalLink, 
  ShieldCheck, 
  Sparkles,
  Link2,
  Mail,
  QrCode
} from 'lucide-react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose }) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [customDomainInput, setCustomDomainInput] = useState('');
  const [showDnsGuide, setShowDnsGuide] = useState(false);

  if (!isOpen) return null;

  const currentUrl = typeof window !== 'undefined' ? window.location.origin : 'https://ais-pre-jnkucvh7uyezukbkur5rpj-565021901326.europe-west1.run.app';

  const formalInvitationText = `Dear Colleague,

You are invited to access the PubMed Pertinence Ranker & Explorer — an evidence-graded biomedical literature intelligence platform featuring real-time NCBI E-utilities scoring, Gemini 3.8 Flash synthesis, and institutional citation exports.

Access the platform here:
${currentUrl}

Best regards,
PubMed Pertinence Research Team`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(currentUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyInvite = () => {
    navigator.clipboard.writeText(formalInvitationText);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
              <Globe className="w-4 h-4 text-blue-300" />
            </div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-blue-200">
              Formal App Access & Domain
            </span>
          </div>

          <h2 className="text-xl font-bold tracking-tight">
            Share Formal Application Access
          </h2>
          <p className="text-xs text-blue-100/80 mt-1">
            Provide clients, clinicians, and researchers with a clean, branded link to access your live application.
          </p>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[75vh]">
          {/* Current Live URL Box */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-blue-600" />
                Live Application Access URL
              </span>
              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                HTTPS Protected
              </span>
            </label>

            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={currentUrl}
                className="flex-1 text-xs font-mono px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-slate-800 select-all focus:outline-hidden"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className={`px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  copiedLink
                    ? 'bg-emerald-600 text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                }`}
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Formal Custom Domain Setup Guide */}
          <div className="p-4 rounded-xl border border-indigo-200 bg-gradient-to-b from-indigo-50/60 to-white text-xs space-y-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Want a Formal Short Domain?</h3>
                  <p className="text-slate-500 text-[11px]">
                    e.g. <strong className="text-indigo-950 font-mono">app.yourcompany.com</strong> or <strong className="text-indigo-950 font-mono">pubmedranker.com</strong>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDnsGuide(!showDnsGuide)}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer underline"
              >
                {showDnsGuide ? 'Hide Instructions' : 'View 3-Step Setup'}
              </button>
            </div>

            {showDnsGuide && (
              <div className="mt-3 pt-3 border-t border-indigo-100 space-y-2.5 text-slate-700 text-xs animate-in fade-in">
                <div className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">1</span>
                  <div>
                    <span className="font-bold text-slate-900">Open Google Cloud Console:</span>
                    <p className="text-slate-600 text-[11px]">
                      Navigate to <strong>Cloud Run</strong> &gt; <strong>Manage Custom Domains</strong> in your GCP project.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">2</span>
                  <div>
                    <span className="font-bold text-slate-900">Add Your Custom Domain:</span>
                    <p className="text-slate-600 text-[11px]">
                      Click <strong>Add Mapping</strong> and select this service, then type your domain (e.g. <code className="bg-slate-100 px-1 py-0.5 rounded font-mono">app.yourdomain.com</code>).
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">3</span>
                  <div>
                    <span className="font-bold text-slate-900">Point DNS CNAME Record:</span>
                    <p className="text-slate-600 text-[11px]">
                      At your domain registrar (GoDaddy, Namecheap, Cloudflare), add a <strong>CNAME</strong> record pointing to <code className="bg-slate-100 px-1 py-0.5 rounded font-mono">ghs.googlehosted.com.</code> Google automatically provides free, managed SSL encryption!
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick Free Short Link Creator */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Quick Short Link Services
            </span>
            <p className="text-slate-600">
              Need a short, easy-to-remember link right now without buying a domain? You can shorten this URL in 5 seconds:
            </p>
            <div className="flex items-center gap-2 pt-1 flex-wrap">
              <a
                href={`https://tinyurl.com/create.php?url=${encodeURIComponent(currentUrl)}`}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg text-slate-700 font-semibold text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <span>Create with TinyURL</span>
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
              <a
                href={`https://bitly.com`}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg text-slate-700 font-semibold text-xs flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <span>Create with Bitly</span>
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
            </div>
          </div>

          {/* Formal Colleague Invitation Text */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-500" />
                Formal Invitation Template (For Researchers & Clients)
              </span>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
              >
                {copiedInvite ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span className="text-emerald-700">Copied Template!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy Formal Email</span>
                  </>
                )}
              </button>
            </label>
            <textarea
              readOnly
              rows={5}
              value={formalInvitationText}
              className="w-full text-xs font-mono p-3 bg-slate-50 border border-slate-300 rounded-lg text-slate-700 select-all focus:outline-hidden"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Public cloud endpoint accessible worldwide</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-black text-white font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
