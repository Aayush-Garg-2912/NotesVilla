import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Search,
  BookOpen,
  Filter,
  Eye,
  GraduationCap,
  Loader2,
} from 'lucide-react';

const API_BASE_URL = 'http://localhost:5000/api';

function Marketplace() {
  const navigate = useNavigate();

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('');
  const [semester, setSemester] = useState('');
  const [type, setType] = useState('');

  // Data State
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Dropdown lists
  const [subjectsList, setSubjectsList] = useState([]);
  const [semestersList, setSemestersList] = useState([]);

  useEffect(() => {
    fetchNotes();
  }, [search, subject, semester, type]);

  const fetchNotes = async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search) params.search = search;
      if (subject) params.subject = subject;
      if (semester) params.semester = semester;
      if (type) params.type = type;

      const response = await axios.get(`${API_BASE_URL}/notes`, { params });
      if (response.data?.status === 'success') {
        const fetchedNotes = response.data.data;
        setNotes(fetchedNotes);

        // Populate lists for filters dynamically on first fetch
        if (!subject && !semester && !search && !type) {
          const uniqueSubjects = [...new Set(fetchedNotes.map((n) => n.subject))];
          const uniqueSemesters = [...new Set(fetchedNotes.map((n) => n.semester))];
          setSubjectsList(uniqueSubjects);
          setSemestersList(uniqueSemesters);
        }
      }
    } catch (err) {
      console.error(err);
      setError('Failed to load marketplace notes. Please check if the server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="glass-panel sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 text-white p-2 rounded-xl">
            <GraduationCap className="w-6 h-6" />
          </div>
          <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
            Notes Villa
          </span>
        </div>
        <div>
          <a
            href="/admin/login"
            className="text-sm font-medium text-slate-400 hover:text-slate-200 transition-colors"
          >
            Admin Panel
          </a>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="relative overflow-hidden py-16 px-6 text-center border-b border-slate-800/40">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-3xl -z-10" />
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
          Unlock Academy notes,{' '}
          <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
            elevate your grades
          </span>
        </h1>
        <p className="mt-4 text-slate-400 max-w-xl mx-auto text-base sm:text-lg">
          Browse verified subject notes, summaries, and images compiled by top instructors.
        </p>
      </section>

      {/* Filter Options & Listings */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 space-y-8">
        {/* Filters Panel */}
        <div className="glass-panel p-5 rounded-2xl flex flex-col md:flex-row gap-4 items-center">
          {/* Text Search */}
          <div className="relative w-full md:flex-1">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search by note title or subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full glass-input pl-11"
            />
          </div>

          {/* Filtering dropdowns */}
          <div className="flex flex-wrap md:flex-nowrap gap-3 w-full md:w-auto">
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="glass-input bg-slate-900 flex-1 md:flex-initial"
            >
              <option value="">All Subjects</option>
              {subjectsList.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>

            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="glass-input bg-slate-900 flex-1 md:flex-initial"
            >
              <option value="">All Semesters</option>
              {semestersList.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>

            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="glass-input bg-slate-900 flex-1 md:flex-initial"
            >
              <option value="">All Types</option>
              <option value="pdf">PDF</option>
              <option value="image">Image</option>
              <option value="typed">Typed</option>
            </select>
          </div>
        </div>

        {/* Notes Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-500">
            <Loader2 className="w-10 h-10 animate-spin text-blue-500 mb-3" />
            <p className="text-sm">Fetching catalog...</p>
          </div>
        ) : error ? (
          <div className="text-center py-20 text-red-400">
            <p className="font-semibold text-lg">{error}</p>
          </div>
        ) : notes.length === 0 ? (
          <div className="text-center py-20 text-slate-500">
            <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-20" />
            <p className="font-medium text-lg">No notes found matching filters</p>
            <p className="text-sm mt-1">Try resetting search filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {notes.map((note) => (
              <div key={note._id} className="glass-card flex flex-col p-6 h-full justify-between">
                <div className="space-y-4">
                  {/* Note header tag */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-800/80 text-slate-300">
                      Sem {note.semester}
                    </span>
                    <span className="text-xs uppercase font-medium tracking-wider text-blue-400">
                      {note.type}
                    </span>
                  </div>

                  {/* Title & Subject */}
                  <div>
                    <h3 className="text-lg font-bold text-slate-100 line-clamp-2" title={note.title}>
                      {note.title}
                    </h3>
                    <p className="text-sm text-slate-400 mt-1">Subject: {note.subject}</p>
                  </div>
                </div>

                {/* Pricing & Acquisition button */}
                <div className="mt-6 pt-4 border-t border-slate-800/60 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500 font-medium">Price</p>
                    <p className="text-xl font-extrabold text-slate-200">
                      {note.price === 0 ? 'FREE' : `₹${note.price}`}
                    </p>
                  </div>

                  <button
                    onClick={() => navigate(`/note/${note._id}`)}
                    className="btn-primary py-2 px-4 text-sm flex items-center gap-2 group"
                  >
                    <span>View Note</span>
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default Marketplace;
