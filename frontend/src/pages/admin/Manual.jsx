import React, { useState } from 'react';
import { Book, ChevronRight, Download, Search, FileText } from 'lucide-react';
import jsPDF from 'jspdf';
import toast from 'react-hot-toast';

const CHAPTERS = [
  {
    id: 1,
    title: '1. Camp Organization',
    subsections: [
      {
        heading: '1.1 Camp staffing & hierarchy',
        body: 'The camp is managed by the Camp Director, supported by the Assistant Director, Medical Staff, and Head Counselors. All staff members must complete background checks and the Filoxenia Safety Training Course prior to any camp period.',
      },
      {
        heading: '1.2 Specifications for the protection of minors',
        body: 'Protection of minors is our highest priority. Counselors must adhere strictly to the rule of three: no staff member is to be alone with a single camper at any time. All interactions occur in open, observable spaces.',
      },
      {
        heading: '1.3 Health check protocols',
        body: 'Upon arrival, campers undergo a preliminary health check by nursing staff to verify medical forms, screen for illness, and securely log any medications administered during the period.',
      },
      {
        heading: '1.4 Arrival and departure procedures',
        body: 'Campers check in at the Aegean Gulf Gate from 08:30 using their unique registration code in the Check-In scanner module.',
      },
    ],
    note: 'Please ensure you have reviewed Chapter 1 before the start of Period 1.',
  },
  {
    id: 2,
    title: '2. Emergency Procedures',
    subsections: [
      {
        heading: '2.1 Fire evacuation routes',
        body: 'Each cabin sector has marked assembly points along the coastal pine walkway. Extinguishers and smoke alarms are inspected monthly in Fire Protection & Safety.',
      },
      {
        heading: '2.2 Medical emergency response',
        body: 'Immediately notify the Camp Nurse via radio and log the event in the Incidents Archive along with first aid actions taken and parent notification timestamps.',
      },
      {
        heading: '2.3 Severe weather protocols',
        body: 'During high Aegean winds or storms, waterfront sailing and gulf swimming pause immediately and all cabin groups move to the Main Dining Hall.',
      },
    ],
    note: 'Emergency drills are held within 24 hours of every new session arrival.',
  },
  {
    id: 3,
    title: '3. Daily Operations',
    subsections: [
      {
        heading: '3.1 Daily schedule & routines',
        body: 'Breakfast 08:00 · Gulf Swim & Sailing 09:30 · Lunch 13:00 · Rest Hour 14:30 · Mountainfoot Trails & Crafts 16:30 · Dinner 19:30 · Campfire 21:00.',
      },
      {
        heading: '3.2 Kitchen & dining rules (HACCP)',
        body: 'Refrigeration temperatures (below 4°C), food prep sanitization, and supplier receipts must be logged daily in the Food (HACCP) module.',
      },
      {
        heading: '3.3 Activity supervision guidelines',
        body: 'Counselors maintain live headcounts at every transition between cabins, waterfront, and hiking trails.',
      },
    ],
    note: 'Updated for the 2026 Aegean summer season.',
  },
];

export default function Manual() {
  const [activeChapterId, setActiveChapterId] = useState(1);
  const [search, setSearch] = useState('');

  const activeChapter = CHAPTERS.find((c) => c.id === activeChapterId) || CHAPTERS[0];

  const handleDownloadPdf = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('Filoxenia Camp Operations Manual', 14, 20);
    let y = 32;
    CHAPTERS.forEach((chap) => {
      doc.setFontSize(13);
      doc.text(chap.title, 14, y);
      y += 7;
      chap.subsections.forEach((sub) => {
        if (y > 265) {
          doc.addPage();
          y = 20;
        }
        doc.setFontSize(10);
        doc.text(`${sub.heading}: ${doc.splitTextToSize(sub.body, 175).join(' ')}`, 14, y, { maxWidth: 180 });
        y += 14;
      });
      y += 4;
    });
    doc.save('filoxenia-camping-manual.pdf');
    toast.success('Manual PDF downloaded!');
  };

  const query = search.trim().toLowerCase();
  const visibleSubsections = query
    ? CHAPTERS.flatMap((c) =>
        c.subsections.filter(
          (s) => s.heading.toLowerCase().includes(query) || s.body.toLowerCase().includes(query)
        )
      )
    : activeChapter.subsections;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-blue-100">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3 text-gray-900">
            <Book className="text-blue-500 w-8 h-8" />
            Filoxenia Camping Manual
          </h1>
          <p className="text-gray-500 mt-2">Organization instructions, procedures, and useful information for camp staff.</p>
        </div>
        <div className="flex gap-3">
          <div className="relative hidden md:block">
            <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search manual..."
              className="pl-10 pr-4 py-3 border rounded-xl focus:ring-2 focus:ring-[#1a2b4c] outline-none w-64 bg-gray-50"
            />
          </div>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="bg-blue-50 hover:bg-blue-100 text-blue-600 px-6 py-3 rounded-xl transition flex items-center gap-2 font-bold shadow-sm border border-blue-200"
          >
            <Download className="w-5 h-5" /> PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        <div className="col-span-1 bg-white p-6 rounded-2xl border shadow-sm">
          <h2 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
            <FileText className="w-5 h-5 text-gray-500" /> Table of Contents
          </h2>
          <div className="space-y-4">
            {CHAPTERS.map((chap) => (
              <div key={chap.id}>
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setActiveChapterId(chap.id);
                  }}
                  className={`font-bold mb-2 text-left transition ${
                    activeChapterId === chap.id && !query ? 'text-blue-600' : 'text-[#1a2b4c] hover:text-blue-600'
                  }`}
                >
                  {chap.title}
                </button>
                <ul className="space-y-2 ml-2 border-l-2 border-gray-100 pl-4">
                  {chap.subsections.map((sub, idx) => (
                    <li
                      key={idx}
                      onClick={() => {
                        setSearch('');
                        setActiveChapterId(chap.id);
                      }}
                      className="text-sm text-gray-600 hover:text-blue-600 cursor-pointer flex items-center gap-1 group transition"
                    >
                      <ChevronRight className="w-3 h-3 text-gray-300 group-hover:text-blue-500" /> {sub.heading}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="col-span-2 bg-white p-10 rounded-2xl border shadow-sm max-w-none">
          <h2 className="text-3xl font-bold border-b pb-4 mb-6">
            {query ? `Search Results (${visibleSubsections.length})` : activeChapter.title}
          </h2>

          {visibleSubsections.length === 0 ? (
            <p className="text-gray-500 py-8">No manual sections matched &ldquo;{search}&rdquo;.</p>
          ) : (
            visibleSubsections.map((sub) => (
              <div key={sub.heading}>
                <h3 className="text-xl font-bold mt-6 mb-3 text-gray-900">{sub.heading}</h3>
                <p className="text-gray-600 leading-relaxed mb-4">{sub.body}</p>
              </div>
            ))
          )}

          {!query && (
            <div className="mt-10 p-6 bg-blue-50 rounded-xl border border-blue-100 flex items-start gap-4">
              <Book className="w-6 h-6 text-blue-500 flex-shrink-0 mt-1" />
              <div>
                <h4 className="font-bold text-blue-900 mb-1">Note to Staff &amp; Executives</h4>
                <p className="text-blue-800 text-sm">{activeChapter.note}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
