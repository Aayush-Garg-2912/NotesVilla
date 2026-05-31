import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  UploadCloud,
  FileText,
  DollarSign,
  TrendingUp,
  LogOut,
  Trash2,
  Eye,
  File,
  Image as ImageIcon,
  BookOpen,
  PlusCircle,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

const API_BASE_URL = 'http://localhost:5000/api';

function AdminDashboard() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  // Auth State
  const [adminEmail, setAdminEmail] = useState('');
  const [token, setToken] = useState('');

  // Dashboard Stats (placeholders)
  const [stats, setStats] = useState({
    totalUploads: 0,
    totalSales: 24,
    revenue: 1250,
  });

  // Note List State
  const [notes, setNotes] = useState([]);
  const [notesLoading, setNotesLoading] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [semester, setSemester] = useState('');
  const [price, setPrice] = useState('0');
  const [type, setType] = useState('pdf');
  const [content, setContent] = useState('');
  const [file, setFile] = useState(null);

  // UI States
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Change Password States
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changePasswordLoading, setChangePasswordLoading] = useState(false);
  const [changePasswordError, setChangePasswordError] = useState('');
  const [changePasswordSuccess, setChangePasswordSuccess] = useState('');

  // Fetch Auth Information
  useEffect(() => {
    const savedToken = localStorage.getItem('adminToken');
    const savedEmail = localStorage.getItem('adminEmail');

    if (!savedToken) {
      navigate('/admin/login');
    } else {
      setToken(savedToken);
      setAdminEmail(savedEmail || 'Admin');
    }
  }, [navigate]);

  // Fetch notes on mount/refresh
  useEffect(() => {
    if (token) {
      fetchNotes();
      fetchTransactionsCount();
    }
  }, [token]);

  const fetchNotes = async () => {
    setNotesLoading(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/notes`);
      if (response.data?.status === 'success') {
        const fetchedNotes = response.data.data;
        setNotes(fetchedNotes);
        setStats((prev) => ({ ...prev, totalUploads: fetchedNotes.length }));
      }
    } catch (err) {
      console.error('Error fetching notes:', err);
    } finally {
      setNotesLoading(false);
    }
  };

  const fetchTransactionsCount = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/payments/transactions`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.data?.status === 'success') {
        const list = response.data.data;
        const totalRev = list
          .filter((t) => t.status === 'success')
          .reduce((sum, t) => sum + t.amount, 0);
        setStats((prev) => ({
          ...prev,
          totalSales: list.length,
          revenue: totalRev,
        }));
      }
    } catch (err) {
      console.error('Error fetching transactions:', err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminEmail');
    navigate('/admin/login');
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleDeleteNote = async (noteId) => {
    if (!window.confirm('Are you sure you want to delete this note?')) return;

    try {
      const response = await axios.delete(`${API_BASE_URL}/notes/${noteId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data?.status === 'success') {
        setSuccess('Note deleted successfully!');
        fetchNotes();
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to delete note.');
      setTimeout(() => setError(''), 5000);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitLoading(true);

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('subject', subject);
      formData.append('semester', semester);
      formData.append('price', price);
      formData.append('type', type);

      if (type === 'typed') {
        formData.append('content', content);
      } else {
        if (!file) {
          throw new Error('Please select a file to upload.');
        }
        formData.append('file', file);
      }

      const response = await axios.post('http://localhost:5000/api/notes/upload', formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data?.success || response.data?.status === 'success') {
        console.log('[Upload Success] Server response:', response.data);
        alert('Note uploaded successfully!');
        setSuccess('Note uploaded successfully!');
        // Reset Form Fields
        setTitle('');
        setSubject('');
        setSemester('');
        setPrice('0');
        setType('pdf');
        setContent('');
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';

        // Reload lists
        fetchNotes();
      }
    } catch (err) {
      console.error('[Upload Error] Axios call failed:', err);
      alert(`Upload failed: ${err.response?.data?.message || err.message}`);
      setError(
        err.response?.data?.message || err.message || 'Failed to upload note.'
      );
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setChangePasswordError('');
    setChangePasswordSuccess('');

    if (newPassword !== confirmPassword) {
      setChangePasswordError('New passwords do not match.');
      return;
    }

    if (newPassword.length < 6) {
      setChangePasswordError('New password must be at least 6 characters long.');
      return;
    }

    setChangePasswordLoading(true);
    try {
      const response = await axios.put(
        `${API_BASE_URL}/admin/change-password`,
        { currentPassword, newPassword },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.data?.status === 'success') {
        setChangePasswordSuccess('Password updated successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => {
          setShowChangePasswordModal(false);
          setChangePasswordSuccess('');
        }, 2000);
      }
    } catch (err) {
      console.error(err);
      setChangePasswordError(
        err.response?.data?.message || 'Failed to change password. Please check your credentials.'
      );
    } finally {
      setChangePasswordLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-12">
      {/* Navigation Header */}
      <header className="glass-panel sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-brand-500 text-white p-2 rounded-xl">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
              Notes Villa
            </span>
            <span className="ml-2 text-xs text-brand-500 font-semibold px-2 py-0.5 bg-brand-500/10 rounded-full">
              Admin
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <span className="text-sm text-slate-400 hidden sm:inline">
            Logged in as: <strong className="text-slate-200">{adminEmail}</strong>
          </span>
          <button
            onClick={() => setShowChangePasswordModal(true)}
            className="text-sm text-slate-400 hover:text-slate-200 font-medium transition-colors cursor-pointer"
          >
            Change Password
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300 font-medium transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 mt-8 space-y-8">
        {/* Alerts */}
        {error && (
          <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/20 text-red-200 p-4 rounded-xl text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="flex items-start gap-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 p-4 rounded-xl text-sm animate-pulse">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
            <span>{success}</span>
          </div>
        )}

        {/* Dashboard Stats */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-400">Total Uploads</p>
              <h3 className="text-3xl font-extrabold mt-1 text-slate-100">
                {stats.totalUploads}
              </h3>
            </div>
            <div className="p-3.5 bg-blue-500/10 text-blue-400 rounded-xl">
              <FileText className="w-6 h-6" />
            </div>
          </div>

          <div className="glass-card p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-400">Total Sales</p>
              <h3 className="text-3xl font-extrabold mt-1 text-slate-100">
                {stats.totalSales}
              </h3>
            </div>
            <div className="p-3.5 bg-indigo-500/10 text-indigo-400 rounded-xl">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>

          <div className="glass-card p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-400">Total Revenue</p>
              <h3 className="text-3xl font-extrabold mt-1 text-slate-100">
                ₹{stats.revenue}
              </h3>
            </div>
            <div className="p-3.5 bg-emerald-500/10 text-emerald-400 rounded-xl">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>
        </section>

        {/* Main Work Area Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left panel: Upload Form */}
          <section className="lg:col-span-5">
            <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-6">
              <div className="flex items-center gap-2 border-b border-slate-700/50 pb-4">
                <PlusCircle className="w-5 h-5 text-brand-500" />
                <h2 className="text-lg font-bold text-slate-100">Upload New Note</h2>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">
                    Note Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Data Structures and Algorithms"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full glass-input"
                    disabled={submitLoading}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1.5">
                      Subject
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., CS-201"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full glass-input"
                      disabled={submitLoading}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1.5">
                      Semester / Year
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Sem 3"
                      value={semester}
                      onChange={(e) => setSemester(e.target.value)}
                      className="w-full glass-input"
                      disabled={submitLoading}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1.5">
                      Price (INR, 0 for free)
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="w-full glass-input"
                      disabled={submitLoading}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1.5">
                      Note Type
                    </label>
                    <select
                      value={type}
                      onChange={(e) => setType(e.target.value)}
                      className="w-full glass-input bg-slate-900"
                      disabled={submitLoading}
                    >
                      <option value="pdf">Document File (PDF/Word/etc.)</option>
                      <option value="image">Image</option>
                      <option value="typed">Typed Notes</option>
                    </select>
                  </div>
                </div>

                {/* Conditional Inputs */}
                {type === 'typed' ? (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1.5">
                      Note Content (Text Editor)
                    </label>
                    <textarea
                      required
                      rows="8"
                      placeholder="Start typing your note contents here... The server will automatically compile this into a beautifully styled PDF document!"
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      className="w-full glass-input resize-none font-mono text-sm"
                      disabled={submitLoading}
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Upload File ({type === 'pdf' ? 'DOCUMENT' : 'IMAGE'})
                    </label>
                    <div className="border-2 border-dashed border-slate-700 hover:border-slate-500 rounded-xl p-6 transition-colors flex flex-col items-center justify-center text-center cursor-pointer relative bg-slate-900/40">
                      <input
                        type="file"
                        ref={fileInputRef}
                        required={type !== 'typed'}
                        accept={type === 'pdf' ? '.pdf,.docx,.doc,.txt,.pptx,.xlsx' : 'image/*'}
                        onChange={handleFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        disabled={submitLoading}
                      />
                      <UploadCloud className="w-10 h-10 text-slate-400 mb-2" />
                      {file ? (
                        <p className="text-sm text-brand-500 font-semibold truncate max-w-xs">
                          {file.name}
                        </p>
                      ) : (
                        <>
                          <p className="text-sm font-medium text-slate-300">
                            Click or drag file to upload
                          </p>
                          <p className="text-xs text-slate-500 mt-1">
                            {type === 'pdf' ? 'PDF, DOCX, XLSX, PPTX, or TXT up to 10MB' : 'PNG, JPG, or WEBP up to 10MB'}
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitLoading}
                  className="w-full btn-primary mt-2 flex items-center justify-center gap-2"
                >
                  {submitLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Uploading & Processing...</span>
                    </>
                  ) : (
                    'Upload Note'
                  )}
                </button>
              </form>
            </div>
          </section>

          {/* Right panel: Notes Table list */}
          <section className="lg:col-span-7">
            <div className="glass-panel p-6 rounded-2xl shadow-xl space-y-6">
              <div className="flex items-center justify-between border-b border-slate-700/50 pb-4">
                <h2 className="text-lg font-bold text-slate-100">Manage Uploaded Notes</h2>
                <button
                  onClick={fetchNotes}
                  className="text-xs text-brand-500 hover:text-brand-400 font-medium"
                >
                  Refresh list
                </button>
              </div>

              {notesLoading ? (
                <div className="flex flex-col items-center justify-center py-12 text-slate-500">
                  <Loader2 className="w-8 h-8 animate-spin text-brand-500 mb-2" />
                  <p className="text-sm">Loading notes database...</p>
                </div>
              ) : notes.length === 0 ? (
                <div className="text-center py-12 text-slate-500">
                  <FileText className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p className="text-sm font-medium">No notes uploaded yet</p>
                  <p className="text-xs mt-1">Upload a note using the form to get started.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-xs font-semibold text-slate-400 uppercase">
                        <th className="pb-3">Title</th>
                        <th className="pb-3 hidden sm:table-cell">Subject</th>
                        <th className="pb-3 text-center">Type</th>
                        <th className="pb-3 text-right">Price</th>
                        <th className="pb-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50 text-sm">
                      {notes.map((note) => (
                        <tr key={note._id} className="hover:bg-slate-900/30 transition-colors">
                          <td className="py-3.5 pr-3 font-medium text-slate-200 truncate max-w-[180px]">
                            {note.title}
                          </td>
                          <td className="py-3.5 hidden sm:table-cell text-slate-400">
                            {note.subject} (Sem {note.semester})
                          </td>
                          <td className="py-3.5 text-center">
                            <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-medium bg-slate-800/80 text-slate-300">
                              {note.type === 'pdf' && <File className="w-3.5 h-3.5 text-red-400" />}
                              {note.type === 'image' && <ImageIcon className="w-3.5 h-3.5 text-blue-400" />}
                              {note.type === 'typed' && <FileText className="w-3.5 h-3.5 text-emerald-400" />}
                              {note.type}
                            </span>
                          </td>
                          <td className="py-3.5 text-right font-semibold text-slate-200">
                            {note.price === 0 ? (
                              <span className="text-emerald-400">Free</span>
                            ) : (
                              `₹${note.price}`
                            )}
                          </td>
                          <td className="py-3.5 text-center">
                            <div className="flex items-center justify-center gap-3">
                              <a
                                href={note.fileUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-slate-400 hover:text-brand-500 transition-colors"
                                title="View document"
                              >
                                <Eye className="w-4 h-4" />
                              </a>
                              <button
                                onClick={() => handleDeleteNote(note._id)}
                                className="text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
                                title="Delete note"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Change Password Modal Overlay */}
      {showChangePasswordModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass-panel w-full max-w-md rounded-2xl p-6 shadow-2xl space-y-4">
            <h2 className="text-lg font-bold text-slate-100">Change Admin Password</h2>
            
            {changePasswordError && (
              <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/20 text-red-200 p-3 rounded-xl text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                <span>{changePasswordError}</span>
              </div>
            )}

            {changePasswordSuccess && (
              <div className="flex items-start gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 p-3 rounded-xl text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{changePasswordSuccess}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Current Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full glass-input text-sm"
                  disabled={changePasswordLoading}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">New Password</label>
                <input
                  type="password"
                  required
                  placeholder="•••••••• (min 6 chars)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full glass-input text-sm"
                  disabled={changePasswordLoading}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full glass-input text-sm"
                  disabled={changePasswordLoading}
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowChangePasswordModal(false);
                    setCurrentPassword('');
                    setNewPassword('');
                    setConfirmPassword('');
                    setChangePasswordError('');
                    setChangePasswordSuccess('');
                  }}
                  className="btn-secondary py-1.5 px-4 text-xs cursor-pointer"
                  disabled={changePasswordLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary py-1.5 px-4 text-xs flex items-center gap-1.5 cursor-pointer"
                  disabled={changePasswordLoading}
                >
                  {changePasswordLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    'Save Password'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
