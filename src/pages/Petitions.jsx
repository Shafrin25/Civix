import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import axios from '../api/axios';
import { User, Calendar, Filter, X, Upload, ArrowLeft, MapPin, Clock } from "lucide-react";
import { State } from 'country-state-city';
import ShareModal from '../components/ShareModal';
import './petition.css';

const CATEGORIES = [
  'Transport', 'Education', 'Safety', 'Women Safety',
  'Healthcare', 'Environment', 'Infrastructure',
  'Employment', 'Housing', 'Other'
];

const Petitions = () => {
  const { user } = useContext(AuthContext);
  const [petitions, setPetitions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterLocation, setFilterLocation] = useState('All');
  const [activeTab, setActiveTab] = useState('all');
  const [status, setStatus] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [filterTime, setFilterTime] = useState('All Time');
  const [showShareMenu, setShowShareMenu] = useState(null);

  const [selectedPetition, setSelectedPetition] = useState(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Transport',
    location: '',
    endDate: '',
    startDate: '',
    targetSignatures: 100,
    image: null
  });

  const allStates = State.getStatesOfCountry('IN');

  useEffect(() => {
    fetchPetitions();
  }, [activeTab]);

  const fetchPetitions = async () => {
    try {
      const params = new URLSearchParams();
      if (activeTab === 'my') params.append('createdBy', user._id);

      const { data } = await axios.get(`/petitions?${params.toString()}`);
      setPetitions(data);
    } catch (error) {
      console.error('Error fetching petitions:', error);
    }
  };
  const openPetitionDetails = async (id) => {
    try {
      const { data } = await axios.get(`/petitions/${id}`);
      console.log("DETAIL IMAGE VALUE:", data.image); // IMPORTANT
      setSelectedPetition(data);
    } catch (err) {
      console.error(err);
    }
  };
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData({ ...formData, image: file });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = new FormData();
      data.append('title', formData.title);
      data.append('description', formData.description);
      data.append('category', formData.category);
      data.append('location', formData.location);
      data.append('endDate', formData.endDate);
      data.append('targetSignatures', formData.targetSignatures);
      if (formData.image) {
        data.append('image', formData.image);
      }

      await axios.post('/petitions', data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setFormData({
        title: '',
        description: '',
        category: 'Transport',
        location: '',
        endDate: '',
        startDate: '',
        targetSignatures: 100,
        image: null
      });
      setShowForm(false);
      fetchPetitions();
    } catch (error) {
      console.error('Error creating petition:', error);
    }
  };

  const handleSign = async (id) => {
    try {
      await axios.post(`/petitions/${id}/sign`, { location: user.location });
      fetchPetitions();
      if (selectedPetition && selectedPetition._id === id) {
        // Ideally fetch single petition by ID to refresh details
        const { data } = await axios.get(`/petitions?search=${selectedPetition.title}`);
        const updated = data.find(p => p._id === id);
        if (updated) {
          setSelectedPetition(updated);
        }
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Error signing petition');
    }
  };

  const handleShare = (petition) => {
    setShowShareMenu(showShareMenu === petition._id ? null : petition._id);
  };

  const allCount = petitions.length;
  const activeCount = petitions.filter(p => p.status?.toLowerCase() === "active").length;
  const underReviewCount = petitions.filter(p => p.status?.toLowerCase() === "under review").length;
  const closedCount = petitions.filter(p => p.status?.toLowerCase() === "closed").length;
  const filteredPetitions = petitions.filter(p => {
    const matchesSearch =
      searchTerm === '' ||
      p.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.description?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      status === "all" ||
      p.status?.toLowerCase().trim() === status;

    const matchesCategory =
      filterCategory === 'All' ||
      p.category === filterCategory;

    let matchesTime = true;
    if (filterTime !== 'All Time') {
      const created = new Date(p.createdAt).getTime();
      const now = Date.now();
      const diffHeaders = now - created;

      switch (filterTime) {
        case '24 Hours': matchesTime = diffHeaders < 24 * 60 * 60 * 1000; break;
        case '3 Days': matchesTime = diffHeaders < 3 * 24 * 60 * 60 * 1000; break;
        case '1 Week': matchesTime = diffHeaders < 7 * 24 * 60 * 60 * 1000; break;
        case '1 Month': matchesTime = diffHeaders < 30 * 24 * 60 * 60 * 1000; break;
        case '1 Year': matchesTime = diffHeaders < 365 * 24 * 60 * 60 * 1000; break;
        default: matchesTime = true;
      }
    }

    const matchesLocation =
      filterLocation === 'All' ||
      (p.location && p.location.toLowerCase().includes(filterLocation.toLowerCase()));

    return matchesSearch && matchesStatus && matchesCategory && matchesTime && matchesLocation;
  });

  // Calculate Days Active helper
  const getDaysActive = (dateString) => {
    if (!dateString) return 0;
    const diff = new Date() - new Date(dateString);
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
  };

  // DETAILS VIEW
  if (selectedPetition) {
    const daysActive = getDaysActive(selectedPetition.createdAt);
    const signatureCount = selectedPetition.signatures?.length || 0;
    const progressPercent = Math.min(Math.round((signatureCount / selectedPetition.targetSignatures) * 100), 100);

    return (
      <div className="petitions">
        <div className="header" style={{ marginBottom: '1rem' }}>
          <button
            onClick={() => setSelectedPetition(null)}
            style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'transparent', color: '#667eea', border: 'none', padding: 0, fontWeight: 600, cursor: 'pointer' }}
          >
            <ArrowLeft size={20} /> Back to Petitions
          </button>
        </div>

        {/* 1. TOP SUMMARY SECTION - NOW FULL WIDTH OUTSIDE GRID */}
        <div className="summary-section" style={{ maxWidth: '1200px', margin: '0 auto 32px auto' }}>
          <div className="badges" style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
            <span className={`status-badge ${selectedPetition.status}`}>{selectedPetition.status}</span>
            <span className="category-pill">{selectedPetition.category}</span>
          </div>

          <h1 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '8px', color: '#111827', lineHeight: '1.3' }}>
            {selectedPetition.title}
          </h1>

          <div className="meta-row" style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', color: '#6b7280', marginBottom: '20px', fontSize: '0.95rem', fontWeight: 500 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <User size={18} /> Created by {selectedPetition.createdBy?.name || "Anonymous"}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <MapPin size={18} /> {selectedPetition.location || "Online"}
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={18} /> Started {new Date(selectedPetition.createdAt).toLocaleDateString()}
            </span>
          </div>

          <div className="stats-row" style={{ display: 'flex', gap: '24px', padding: '16px', background: '#f9fafb', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
            <div className="stat-item">
              <strong style={{ display: 'block', fontSize: '1.1rem', color: '#111827' }}>{signatureCount}</strong>
              <span style={{ fontSize: '0.85rem', color: '#6b7280' }}>Total Signatures</span>
            </div>
            <div className="stat-item">
              <strong style={{ display: 'block', fontSize: '1.1rem', color: '#111827' }}>{daysActive}</strong>
              <span style={{ fontSize: '0.85rem', color: '#6b7280' }}>Days Active</span>
            </div>
            <div className="stat-item">
              <strong style={{ display: 'block', fontSize: '1.1rem', color: '#111827' }}>{new Date(selectedPetition.endDate).toLocaleDateString()}</strong>
              <span style={{ fontSize: '0.85rem', color: '#6b7280' }}>End Date</span>
            </div>
          </div>
        </div>

        {/* MAIN GRID LAYOUT - STARTS BELOW SUMMARY */}
        <div className="petition-details-grid" style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 2fr) minmax(300px, 1fr)',
          gap: '40px',
          alignItems: 'start',
          maxWidth: '1200px',
          margin: '0 auto'
        }}>

          {/* LEFT COLUMN: Main Content */}
          <div className="details-main" style={{ minWidth: 0 }}>

            {/* 2. DESCRIPTION SECTION - Header Updated */}
            <div className="description-section" style={{ marginBottom: '32px' }}>
              <h3 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '16px', color: '#111827' }}>Description</h3>
              <p style={{ lineHeight: '1.8', color: '#374151', whiteSpace: 'pre-wrap', fontSize: '1.05rem' }}>
                {selectedPetition.description}
              </p>

              {/* IMAGE SECTION */}
              <div className="image-section" style={{ marginTop: '24px', marginBottom: '16px' }}>
                <div style={{ width: '100%', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
                  <img
                    src={selectedPetition.image
                      ? (selectedPetition.image.startsWith('http') ? selectedPetition.image : `http://localhost:5000${selectedPetition.image}`)
                      : "https://placehold.co/800x400?text=No+Image+Available"}
                    alt={selectedPetition.title}
                    style={{ width: '100%', height: 'auto', display: 'block' }}
                    onError={(e) => { e.target.src = "https://placehold.co/800x400?text=Image+Load+Error"; }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: 4. SIGNATURE CARD */}
          <div className="details-sidebar" style={{ position: 'sticky', top: '24px' }}>
            <div className="signature-card" style={{ background: 'white', padding: '24px', borderRadius: '16px', border: '1px solid #e5e7eb', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}>

              <div style={{ marginBottom: '24px' }}>
                <h3 style={{ fontSize: '0.9rem', fontWeight: '600', color: '#6b7280', margin: '0 0 8px 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Signatures</h3>
                <div style={{ fontSize: '2.5rem', fontWeight: '800', color: '#111827', lineHeight: '1', marginBottom: '8px' }}>
                  {signatureCount.toLocaleString()}
                </div>
                <div style={{ fontSize: '0.95rem', color: '#6b7280', marginBottom: '16px' }}>
                  <span style={{ fontWeight: '600', color: '#111827' }}>{progressPercent}%</span> of {selectedPetition.targetSignatures.toLocaleString()} target
                </div>
                <div className="progress-bar" style={{ height: '10px', background: '#e5e7eb', borderRadius: '999px', overflow: 'hidden' }}>
                  <div className="progress-fill" style={{ height: '100%', width: `${progressPercent}%`, background: '#111827', borderRadius: '999px', transition: 'width 0.5s ease' }} />
                </div>
              </div>

              {selectedPetition.status === "active" ? (
                <button
                  onClick={() => handleSign(selectedPetition._id)}
                  className="primary-btn"
                  style={{ width: '100%', padding: '14px', fontSize: '1.1rem', marginBottom: '12px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
                >
                  Sign this Petition
                </button>
              ) : (
                <div style={{ padding: '12px', background: '#f3f4f6', color: '#374151', borderRadius: '8px', textAlign: 'center', marginBottom: '12px', fontWeight: 600 }}>
                  Petition Closed
                </div>
              )}

              <button
                className="secondary-btn"
                onClick={() => handleShare(selectedPetition)}
                style={{ width: '100%', padding: '12px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
              >
                Share with Friends
              </button>

              <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid #e5e7eb', fontSize: '0.85rem', color: '#6b7280', lineHeight: 1.5 }}>
                <p style={{ margin: 0 }}>
                  At <strong>{selectedPetition.targetSignatures} signatures</strong>, this petition is more likely to get a reaction from decision makers!
                </p>
              </div>
            </div>
          </div>

        </div>

        <ShareModal
          isOpen={!!showShareMenu}
          onClose={() => setShowShareMenu(null)}
          url={showShareMenu ? `${window.location.origin}/petitions/${showShareMenu}` : ''}
        />
      </div>
    );
  }

  // DEFAULT LIST VIEW
  return (
    <div className="petitions">
      <div className="header">
        <h1>Petitions</h1>
        <button onClick={() => setShowForm(true)}>
          Create New Petition
        </button>
      </div>

      <div className="tabs">
        <button
          className={`tab ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          All Petitions
        </button>
        <button
          className={`tab ${activeTab === 'my' ? 'active' : ''}`}
          onClick={() => setActiveTab('my')}
        >
          My Petitions
        </button>
      </div>

      <div className="main-search">
        <input
          type="text"
          placeholder="Search petitions..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="status-header">

        <div className="status-tabs">

          <button
            className={status === "all" ? "active" : ""}
            onClick={() => setStatus("all")}
          >
            All Petitions
            <span className="count">{allCount}</span>
          </button>

          <button
            className={status === "active" ? "active" : ""}
            onClick={() => setStatus("active")}
          >
            Active
            <span className="count">{activeCount}</span>
          </button>

          <button
            className={status === "under review" ? "active" : ""}
            onClick={() => setStatus("under review")}
          >
            Under Review
            <span className="count">{underReviewCount}</span>
          </button>

          <button
            className={status === "closed" ? "active" : ""}
            onClick={() => setStatus("closed")}
          >
            Closed
            <span className="count">{closedCount}</span>
          </button>

        </div>

        <button className="filter-btn" onClick={() => setShowFilters(!showFilters)}>
          <Filter size={18} />
          Filters
        </button>

      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>Create a New Petition</h2>
                <p className="modal-subtitle">Start a cause that matters to you</p>
              </div>
              <button className="close-btn" onClick={() => setShowForm(false)}>
                <X size={24} />
              </button>
            </div>

            <div className="modal-body">
              <form id="create-petition-form" onSubmit={handleSubmit} className="petition-form">

                <div className="form-field">
                  <label>Petition Title</label>
                  <input
                    type="text"
                    placeholder="Enter a descriptive title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Description</label>
                  <textarea
                    placeholder="Explain your cause in detail..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows="5"
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Start Date</label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    required
                  />
                </div>

                <div className="form-field">
                  <label>End Date</label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    min={new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Upload Image</label>
                  <div className="file-upload-wrapper" style={{
                    border: '1px dashed #e5e7eb',
                    padding: '16px',
                    borderRadius: '8px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    background: '#f9fafb'
                  }}>
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/jpg"
                      onChange={handleImageChange}
                      style={{ display: 'none' }}
                      id="image-upload"
                    />
                    <label htmlFor="image-upload" style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                      color: '#4b5563',
                      fontWeight: 500
                    }}>
                      <Upload size={24} color="#6b7280" />
                      {formData.image ? (
                        <span style={{ color: '#667eea' }}>{formData.image.name}</span>
                      ) : (
                        "Click to upload image (jpg, png)"
                      )}
                    </label>
                  </div>
                </div>

                <div className="form-field">
                  <label>Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    required
                  >
                    {CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label>Location</label>
                  <select
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    required
                    style={{ padding: '0.75rem', borderRadius: '5px', border: '1px solid var(--border-color)', background: 'var(--input-bg)', color: 'var(--text-primary)' }}
                  >
                    <option value="">Select a Location</option>
                    {allStates.map((state) => (
                      <option key={state.isoCode} value={state.name}>
                        {state.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label>Target Signatures</label>
                  <input
                    type="number"
                    placeholder="E.g. 100, 500, 1000"
                    value={formData.targetSignatures}
                    onChange={(e) => setFormData({ ...formData, targetSignatures: e.target.value })}
                    min="1"
                    required
                  />
                </div>
              </form>
            </div>

            <div className="modal-footer">
              <button className="secondary-btn" onClick={() => setShowForm(false)}>
                Cancel
              </button>
              <button
                type="submit"
                form="create-petition-form"
                className="primary-btn"
              >
                Publish Petition
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="petitions-content-wrapper">
        <div className="petitions-grid">
          {filteredPetitions.map((petition) => (
            <div key={petition._id} className="petition-card">

              <div className="petition-top">
                <span className="category-pill">
                  {petition.category}
                </span>
                <span className={`status-badge ${petition.status}`}>
                  {petition.status}
                </span>
              </div>

              <div className="petition-content">
                <h3 className="petition-title">
                  {petition.title}
                </h3>

                <p className="petition-description">
                  {petition.description}
                </p>

                <div className="progress-section">

                  <div className="progress-text">
                    <span>
                      {petition.signatures?.length || 0} / {petition.targetSignatures} signatures
                    </span>

                    <span>
                      {Math.round(((petition.signatures?.length || 0) / petition.targetSignatures) * 100)}%
                    </span>
                  </div>

                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{
                        '--progress': `${Math.min(
                          ((petition.signatures?.length || 0) / petition.targetSignatures) * 100,
                          100
                        )}%`
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="petition-footer">

                <div className="petition-info">
                  <span className="info-item">
                    <User size={16} />
                    by {petition.createdBy?.name || "Anonymous"}
                  </span>

                  <span className="info-item">
                    <Calendar size={16} />
                    Ends {new Date(petition.endDate).toLocaleDateString()}
                  </span>
                </div>

              </div>

              <div className="petition-actions">
                <button className="share-btn" onClick={() => handleShare(petition)}>
                  Share
                </button>

                <button
                  className="view-btn"
                  onClick={() => openPetitionDetails(petition._id)}
                >
                  View Details
                </button>

                {petition.status === "active" && (
                  <button
                    onClick={() => handleSign(petition._id)}
                    className="sign-btn"
                  >
                    Sign Petition
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {showFilters && (
          <div className="filter-panel" style={{
            position: 'absolute',
            top: 0,
            right: 0,
            width: '300px',
            zIndex: 50,
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
            border: '1px solid #e5e7eb',
            background: 'white'
          }}>
            <div className="filter-group">
              <h3>Location</h3>
              <select
                value={filterLocation}
                onChange={(e) => setFilterLocation(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid #e5e7eb',
                  fontSize: '14px',
                  color: '#374151',
                  outline: 'none',
                  marginBottom: '10px'
                }}
              >
                <option value="All">All Locations</option>
                {allStates.map((state) => (
                  <option key={state.isoCode} value={state.name}>
                    {state.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <h3>Time</h3>
              <div className="filter-options">
                {['All Time', '24 Hours', '3 Days', '1 Week', '1 Month', '1 Year'].map(time => (
                  <button
                    key={time}
                    className={`filter-pill ${filterTime === time ? 'active' : ''}`}
                    onClick={() => setFilterTime(time)}
                  >
                    {time}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-group">
              <h3>Category</h3>
              <div className="filter-options">
                <button
                  className={`filter-pill ${filterCategory === 'All' ? 'active' : ''}`}
                  onClick={() => setFilterCategory('All')}
                >
                  All
                </button>
                {CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    className={`filter-pill ${filterCategory === cat ? 'active' : ''}`}
                    onClick={() => setFilterCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <ShareModal
        isOpen={!!showShareMenu}
        onClose={() => setShowShareMenu(null)}
        url={showShareMenu ? `${window.location.origin}/petitions/${showShareMenu}` : ''}
      />
    </div >
  );
};

export default Petitions;
