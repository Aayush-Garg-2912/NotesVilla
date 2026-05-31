import React, { useState, useEffect } from 'react';
import { useParams as getParams, useNavigate as getNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowLeft,
  Loader2,
  FileText,
  Download,
  CreditCard,
  Lock,
  Eye,
  Info,
  ShieldAlert,
} from 'lucide-react';

const API_BASE_URL = 'http://localhost:5000/api';

function NoteViewer() {
  const { id } = getParams();
  const navigate = getNavigate();
  
  // Note details state
  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  // Load Note details
  useEffect(() => {
    fetchNoteDetails();
  }, [id]);

  // Anti-piracy security implementation
  useEffect(() => {
    const handleContextMenu = (e) => {
      e.preventDefault();
      alert('Right-click is disabled to protect document content.');
    };

    const handleKeyDown = (e) => {
      // Prevent Ctrl+C, Ctrl+S, Ctrl+P, Ctrl+U
      if (
        e.ctrlKey &&
        (e.key === 'c' ||
          e.key === 's' ||
          e.key === 'p' ||
          e.key === 'u' ||
          e.key === 'C' ||
          e.key === 'S' ||
          e.key === 'P' ||
          e.key === 'U')
      ) {
        e.preventDefault();
        alert('Saving, printing, copying, or viewing source code is disabled.');
      }
      // Disable Developer tools (F12)
      if (e.key === 'F12') {
        e.preventDefault();
        alert('Developer tools are disabled.');
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const fetchNoteDetails = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.get(`${API_BASE_URL}/notes/${id}`);
      if (response.data?.status === 'success') {
        setNote(response.data.data);
      } else {
        setError('Failed to retrieve note content details.');
      }
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.message || 'Error occurred while loading note viewer.'
      );
    } finally {
      setLoading(false);
    }
  };

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const triggerDownload = (url, filename) => {
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename || 'note_unlocked.pdf');
    link.setAttribute('target', '_blank');
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleDownload = async () => {
    if (!note) return;

    if (note.price === 0) {
      // Free notes download directly
      triggerDownload(note.fileUrl, `${note.title.replace(/\s+/g, '_')}.pdf`);
      return;
    }

    // For paid notes, trigger Razorpay Payment modal first
    const email = prompt('Please enter your email to proceed with payment and download:');
    if (!email) return;

    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(email)) {
      alert('Please enter a valid email address.');
      return;
    }

    setDownloading(true);
    try {
      // 1. Create Order
      const res = await axios.post('http://localhost:5000/api/payments/create-order', {
        email,
        noteId: note._id,
      });

      if (res.data?.status !== 'success') {
        throw new Error('Failed to create payment order.');
      }

      const { amount, razorpayOrderId, currency, key } = res.data.data;

      // 2. Load SDK Script
      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        alert('Razorpay SDK failed to load. Are you offline?');
        setDownloading(false);
        return;
      }

      // 3. Initiate Razorpay Modal
      const options = {
        key: key || 'rzp_test_12345',
        amount: amount * 100,
        currency: currency || 'INR',
        name: 'Notes Villa',
        description: `Download Note: ${note.title}`,
        order_id: razorpayOrderId,
        prefill: {
          email: email,
        },
        theme: {
          color: '#2563eb',
        },
        handler: async function (response) {
          try {
            // Verify payment on backend
            const verifyRes = await axios.post('http://localhost:5000/api/payments/verify-payment', {
              razorpayOrderId: razorpayOrderId,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });

            if (verifyRes.data?.status === 'success') {
              alert('Payment Successful! Your download will begin shortly.');
              // Trigger direct download of the PDF fileUrl
              triggerDownload(note.fileUrl, `${note.title.replace(/\s+/g, '_')}.pdf`);
            } else {
              alert('Payment verification failed.');
            }
          } catch (err) {
            console.error(err);
            alert('Verification process failed.');
          } finally {
            setDownloading(false);
          }
        },
        modal: {
          ondismiss: function () {
            setDownloading(false);
          },
        },
      };

      const paymentObject = new window.Razorpay(options);
      paymentObject.open();
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || err.message || 'Payment process failed.');
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-blue-500 mb-3" />
        <p className="text-sm text-slate-400">Loading secure note viewer...</p>
      </div>
    );
  }

  if (error || !note) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-red-500/10 border border-red-500/20 text-red-200 p-6 rounded-2xl max-w-md">
          <p className="font-semibold text-lg mb-2">Access Denied</p>
          <p className="text-sm text-slate-400 mb-4">{error || 'Could not load note data.'}</p>
          <button onClick={() => navigate('/')} className="btn-primary w-full py-2">
            Return to Marketplace
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col select-none" style={{ userSelect: 'none' }}>
      {/* Header controls */}
      <header className="glass-panel py-4 px-6 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/')}
            className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors text-slate-300 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-bold text-slate-200 line-clamp-1 max-w-[200px] sm:max-w-md">
              {note.title}
            </h1>
            <p className="text-xs text-slate-400">
              {note.subject} • Semester {note.semester}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="btn-primary py-2 px-4 text-xs sm:text-sm flex items-center gap-2"
          >
            {downloading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : note.price === 0 ? (
              <>
                <Download className="w-4 h-4" />
                <span>Download PDF</span>
              </>
            ) : (
              <>
                <CreditCard className="w-4 h-4" />
                <span>Download (₹{note.price})</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Info Warning Banner for Anti-Piracy */}
      <div className="bg-slate-900/60 border-b border-slate-800 px-6 py-2 flex items-center gap-2 text-xs text-slate-400">
        <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
        <span>Anti-piracy mode active. Copying, printing, and screenshot shortcuts are disabled to protect copyright holder content.</span>
      </div>

      {/* Main content display section */}
      <main className="flex-1 p-6 flex justify-center items-stretch bg-slate-900/20">
        {note.type === 'typed' ? (
          <div className="w-full max-w-4xl glass-panel rounded-2xl p-8 overflow-y-auto space-y-6">
            <div className="text-center border-b border-slate-800 pb-6">
              <h2 className="text-2xl font-extrabold text-slate-100 uppercase tracking-wide">
                {note.title}
              </h2>
              <p className="text-sm text-slate-400 mt-2">
                Subject: {note.subject}   |   Semester: {note.semester}
              </p>
            </div>
            
            {/* Safe rendering of formatted text content */}
            <div 
              className="text-slate-300 leading-relaxed text-base whitespace-pre-wrap font-sans text-justify pt-2"
              onCopy={(e) => e.preventDefault()}
            >
              {note.content}
            </div>
          </div>
        ) : note.type === 'image' ? (
          <div className="w-full max-w-4xl flex items-center justify-center p-4 glass-panel rounded-2xl overflow-auto">
            <img
              src={note.fileUrl}
              alt={note.title}
              className="max-h-[75vh] object-contain rounded-lg shadow-lg"
              onContextMenu={(e) => e.preventDefault()}
              draggable="false"
            />
          </div>
        ) : (
          <div className="w-full max-w-5xl glass-panel rounded-2xl overflow-hidden flex flex-col">
            {/* Embed secure PDF viewer iframe */}
            <iframe
              src={`${note.fileUrl}#toolbar=0&navpanes=0`}
              title={note.title}
              className="w-full flex-1 border-none"
              style={{ minHeight: '70vh' }}
              onContextMenu={(e) => e.preventDefault()}
            />
          </div>
        )}
      </main>
    </div>
  );
}

export default NoteViewer;
