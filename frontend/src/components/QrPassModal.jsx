import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import jsPDF from 'jspdf';
import { X, Copy, Printer, ShieldCheck } from 'lucide-react';

export default function QrPassModal({ camper, registration, onClose, onCopyCode }) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const regCode = registration?.registration_code || `FX-CAMPER-${camper?.id || '0'}`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(regCode, {
      width: 320,
      margin: 2,
      color: { dark: '#161616', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((err) => {
        console.error('QR generation failed:', err);
      });
    return () => {
      active = false;
    };
  }, [regCode]);

  const handleDownloadBadgePdf = () => {
    const doc = new jsPDF({ unit: 'mm', format: [105, 148] });
    doc.setFillColor(22, 22, 22);
    doc.rect(0, 0, 105, 34, 'F');

    doc.setTextColor(134, 239, 172);
    doc.setFontSize(8);
    doc.text('FILOXENIA AEGEAN GULF · ARRIVAL ID PASS', 52.5, 12, { align: 'center' });

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(17);
    doc.text(`${camper.first_name} ${camper.last_name}`, 52.5, 23, { align: 'center' });

    if (qrDataUrl) {
      doc.addImage(qrDataUrl, 'PNG', 25, 42, 55, 55);
    }

    doc.setTextColor(22, 22, 22);
    doc.setFontSize(11);
    doc.text(regCode, 52.5, 105, { align: 'center' });

    doc.setFontSize(9);
    doc.setTextColor(90, 90, 90);
    doc.text(`Session: ${registration?.period?.name || 'Filoxenia 2026'}`, 52.5, 114, { align: 'center' });
    doc.text('Drop-off Gate Open: 08:30 – 11:00', 52.5, 121, { align: 'center' });
    doc.text('Present QR code to counselors on arrival', 52.5, 134, { align: 'center' });

    doc.save(`filoxenia-pass-${camper.first_name.toLowerCase()}-${camper.id}.pdf`);
  };

  if (!camper) return null;

  return (
    <div
      className="fixed inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden text-[#161616]">
        <div className="p-6 bg-[#161616] text-white flex justify-between items-start">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#86efac] font-semibold">
              Aegean Gulf Gate Pass
            </p>
            <h2
              className="text-2xl italic mt-1"
              style={{ fontFamily: "'Instrument Serif', serif" }}
            >
              {camper.first_name} {camper.last_name}
            </h2>
            <p className="text-xs text-white/65 mt-0.5">
              {registration?.period?.name || '2026 Session'} · {(registration?.status || 'enrolled').toUpperCase()}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pass modal"
            className="p-1.5 hover:bg-white/10 rounded-full transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 text-center space-y-4">
          <div className="mx-auto w-44 h-44 rounded-2xl bg-white border border-black/10 p-2 shadow-inner flex items-center justify-center">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Check-in QR code for ${camper.first_name} ${camper.last_name}`}
                className="w-full h-full object-contain rounded-lg"
              />
            ) : (
              <span className="text-xs text-gray-400">Generating QR...</span>
            )}
          </div>

          <div>
            <p className="text-[11px] text-[#161616]/55 uppercase tracking-wider font-semibold">
              Scannable Registration Code
            </p>
            <p className="text-base font-mono font-bold text-[#161616] mt-1 select-all">
              {regCode}
            </p>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-xs text-[#3f7d4e] font-medium">
            <ShieldCheck className="w-4 h-4" />
            <span>Scannable at Main Gate &amp; Camp Check-In Desk (08:30–11:00)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onCopyCode(regCode)}
              className="py-2.5 px-4 rounded-full bg-[#efefee] hover:bg-[#e5e5e3] text-[#161616] text-xs font-semibold transition flex items-center justify-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" /> Copy Code
            </button>
            <button
              type="button"
              onClick={handleDownloadBadgePdf}
              className="py-2.5 px-4 rounded-full bg-[#3f7d4e] text-white text-xs font-semibold hover:bg-[#336640] transition flex items-center justify-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" /> Printable Badge (PDF)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
