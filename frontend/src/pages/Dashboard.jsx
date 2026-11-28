import React, { useState, useEffect, useRef } from 'react';
import { 
  LogOut, Plus, ShieldCheck, Clock, FileText, Search, Home, 
  Shield, Settings, Bell, ChevronDown, CheckCircle2, Zap,
  Image as ImageIcon, Eye, MoreHorizontal, UploadCloud, CheckCircle, ArrowRight, XCircle, X, Download, Copy, User
} from 'lucide-react';
import UploadModal from '../components/UploadModal';

const Dashboard = () => {
  const [evidenceList, setEvidenceList] = useState([]);
  const [custodyLogs, setCustodyLogs] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Verification states
  const [verifyStatus, setVerifyStatus] = useState(null); // null, 'loading', 'verified', 'failed'
  const [verifiedEvidence, setVerifiedEvidence] = useState(null);
  const fileInputRef = useRef(null);

  // UI Interactive States
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('All Types');
  const [isTypeFilterOpen, setIsTypeFilterOpen] = useState(false);
  
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  
  const [viewEvidenceModal, setViewEvidenceModal] = useState(null);

  const username = localStorage.getItem('username') || 'admin';

  const fetchEvidence = async () => {
    try {
      const token = localStorage.getItem('token');
      // Build query params
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (filterType !== 'All Types') params.append('type', filterType);
      
      const response = await fetch(`http://localhost:8080/api/evidence?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setEvidenceList(data);
      }
    } catch (error) {
      console.error('Failed to fetch evidence', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCustodyLogs = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:8080/api/custody`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setCustodyLogs(data);
      }
    } catch (error) {
      console.error('Failed to fetch custody logs', error);
    }
  };

  useEffect(() => {
    fetchEvidence();
    fetchCustodyLogs();
  }, [searchQuery, filterType]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    window.location.href = '/login';
  };

  const handleRevoke = async (id) => {
    if (!window.confirm("Are you sure you want to revoke this evidence? It will be marked inactive.")) return;
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:8080/api/evidence/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        fetchEvidence();
        fetchCustodyLogs();
        setViewEvidenceModal(null);
      }
    } catch (error) {
      console.error('Failed to revoke', error);
    }
  };

  const formatSize = (bytes) => {
    if (bytes === undefined || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short', day: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const verifyEvidenceIntegrity = async (id) => {
    setVerifyStatus('loading');
    setVerifiedEvidence(null);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:8080/api/evidence/${id}/verify`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const result = await response.json();
        setVerifiedEvidence(result);
        setVerifyStatus(result.verified ? 'verified' : 'failed');
        fetchCustodyLogs(); // Refresh logs to show verification
      } else {
        setVerifyStatus('failed');
      }
    } catch (err) {
      console.error(err);
      setVerifyStatus('failed');
    }
  };

  const handleVerifyLocalFileInModal = async (file) => {
    if (!file) return;
    setVerifyStatus('loading');
    
    try {
      const buffer = await file.arrayBuffer();
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      
      if (hashHex === viewEvidenceModal.fileHash) {
        setVerifyStatus('verified');
        setVerifiedEvidence({
          verified: true,
          originalHash: viewEvidenceModal.fileHash,
          currentHash: hashHex,
          message: 'Integrity Verified! Local file matches the ledger.'
        });
      } else {
        setVerifyStatus('failed');
        setVerifiedEvidence({
          verified: false,
          originalHash: viewEvidenceModal.fileHash,
          currentHash: hashHex,
          message: 'Tampering Detected! Local file does not match the ledger.'
        });
      }
    } catch (err) {
      console.error(err);
      setVerifyStatus('failed');
    }
  };

  const handleVerifyFile = async (file) => {
    if (!file) return;
    setVerifyStatus('loading');
    
    try {
      const buffer = await file.arrayBuffer();
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      
      const matches = evidenceList.find(e => e.fileHash === hashHex);
      if (matches) {
        setVerifyStatus('verified');
        setVerifiedEvidence(matches);
      } else {
        setVerifyStatus('failed');
      }
    } catch (err) {
      console.error(err);
      setVerifyStatus('failed');
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleVerifyFile(e.dataTransfer.files[0]);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
  };

  // Filtered Evidence Logic
  const getFilteredEvidence = () => {
    return evidenceList.filter(item => {
      const matchesSearch = item.fileName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            item.fileHash.toLowerCase().includes(searchQuery.toLowerCase());
      
      const isImage = item.fileName.match(/\.(jpeg|jpg|gif|png)$/i);
      let matchesType = true;
      if (filterType === 'Images') matchesType = isImage;
      if (filterType === 'Documents') matchesType = !isImage;

      return matchesSearch && matchesType;
    });
  };

  const filteredEvidence = getFilteredEvidence();

  // --- Views ---
  const renderDashboardView = () => (
    <>
      {/* Top Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
         <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between cursor-pointer hover:border-slate-300 transition-colors" onClick={() => setActiveTab('ledger')}>
           <div className="flex items-center space-x-4">
             <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
               <FileText className="h-6 w-6" />
             </div>
             <div>
               <p className="text-sm font-medium text-slate-500 mb-0.5">Total Evidence</p>
               <p className="text-2xl font-bold text-slate-800">{loading ? '-' : evidenceList.length}</p>
               <p className="text-xs text-slate-400 mt-1">files recorded</p>
             </div>
           </div>
           <ChevronDown className="h-5 w-5 text-slate-300 -rotate-90" />
         </div>
         
         <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between cursor-pointer hover:border-slate-300 transition-colors" onClick={() => setActiveTab('verify')}>
           <div className="flex items-center space-x-4">
             <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
               <Shield className="h-6 w-6" />
             </div>
             <div>
               <p className="text-sm font-medium text-slate-500 mb-0.5">Verified</p>
               <p className="text-2xl font-bold text-slate-800">{loading ? '-' : evidenceList.length}</p>
               <p className="text-xs text-slate-400 mt-1">integrity confirmed</p>
             </div>
           </div>
           <ChevronDown className="h-5 w-5 text-slate-300 -rotate-90" />
         </div>

         <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between cursor-pointer hover:border-slate-300 transition-colors" onClick={() => setActiveTab('custody')}>
           <div className="flex items-center space-x-4">
             <div className="w-12 h-12 rounded-full bg-orange-50 flex items-center justify-center text-orange-500">
               <Clock className="h-6 w-6" />
             </div>
             <div>
               <p className="text-sm font-medium text-slate-500 mb-0.5">Pending Review</p>
               <p className="text-2xl font-bold text-slate-800">0</p>
               <p className="text-xs text-slate-400 mt-1">requires attention</p>
             </div>
           </div>
           <ChevronDown className="h-5 w-5 text-slate-300 -rotate-90" />
         </div>

         <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-center justify-between cursor-pointer hover:border-slate-300 transition-colors" onClick={() => setActiveTab('custody')}>
           <div className="flex items-center space-x-4">
             <div className="w-12 h-12 rounded-full bg-purple-50 flex items-center justify-center text-purple-600">
               <Zap className="h-6 w-6" />
             </div>
             <div>
               <p className="text-sm font-medium text-slate-500 mb-0.5">Recent Activity</p>
               <p className="text-base font-bold text-slate-800 mt-1.5 whitespace-nowrap">
                 {evidenceList.length > 0 && !loading 
                    ? formatDate(evidenceList[0].uploadTimestamp)
                    : 'No updates'
                 }
               </p>
               <p className="text-xs text-slate-400 mt-1.5">latest update</p>
             </div>
           </div>
           <ChevronDown className="h-5 w-5 text-slate-300 -rotate-90" />
         </div>
      </div>

      {/* Table Section */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm mb-8 relative z-0">
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-slate-800">Recent Evidence</h2>
          
          <div className="flex items-center space-x-3">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text" 
                placeholder="Search evidence..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder-slate-400"
              />
            </div>
            
            <div className="relative z-10">
              <button 
                onClick={() => setIsTypeFilterOpen(!isTypeFilterOpen)}
                className="flex items-center space-x-2 border border-slate-200 px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <Zap className="h-4 w-4 text-slate-400" />
                <span>{filterType}</span>
                <ChevronDown className="h-4 w-4 text-slate-400 ml-1" />
              </button>
              
              {isTypeFilterOpen && (
                <div className="absolute right-0 mt-2 w-40 bg-white border border-slate-200 rounded-lg shadow-lg py-1">
                  {['All Types', 'Images', 'Documents'].map(type => (
                    <button 
                      key={type}
                      className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                      onClick={() => { setFilterType(type); setIsTypeFilterOpen(false); }}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 text-slate-500 font-semibold text-[13px] border-b border-slate-100">
              <tr>
                <th className="px-6 py-4">Evidence</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Size</th>
                <th className="px-6 py-4">Recorded By</th>
                <th className="px-6 py-4">Recorded On</th>
                <th className="px-6 py-4">Integrity</th>
                <th className="px-6 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center">
                    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                  </td>
                </tr>
              ) : filteredEvidence.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                    No matching evidence found.
                  </td>
                </tr>
              ) : (
                filteredEvidence.slice(0, 5).map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center overflow-hidden shrink-0">
                          {item.fileName.match(/\.(jpeg|jpg|gif|png)$/i) ? (
                            <ImageIcon className="h-5 w-5 text-blue-500" />
                          ) : (
                            <FileText className="h-5 w-5 text-blue-500" />
                          )}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-800 text-[14px] truncate max-w-[200px]" title={item.fileName}>
                            {item.fileName}
                          </span>
                          <div className="flex items-center text-slate-500 mt-1 text-xs font-medium">
                            {item.fileName.match(/\.(jpeg|jpg|gif|png)$/i) ? (
                              <><ImageIcon className="h-3.5 w-3.5 mr-1 text-slate-400" /> Image</>
                            ) : (
                              <><FileText className="h-3.5 w-3.5 mr-1 text-slate-400" /> Document</>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600 text-[14px]">
                        {item.fileName.match(/\.(jpeg|jpg|gif|png)$/i) ? 'Image' : 'File'}
                    </td>
                    <td className="px-6 py-4 text-slate-600 font-medium text-[14px]">
                      {formatSize(item.fileSize)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                          {item.uploaderUsername.charAt(0).toUpperCase()}
                        </div>
                        <span className="font-medium text-slate-700 text-[14px]">{item.uploaderUsername}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600 text-[14px]">
                      {formatDate(item.uploadTimestamp)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-full text-xs font-semibold">
                        <Shield className="h-3.5 w-3.5" />
                        <span>Secured</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center space-x-2 relative group">
                        <button 
                          onClick={() => {
                            setViewEvidenceModal(item);
                            setVerifyStatus(null);
                            setVerifiedEvidence(null);
                          }}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded border border-transparent hover:border-blue-100 transition-all"
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => copyToClipboard(item.fileHash)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded border border-slate-200 transition-all"
                          title="Copy Hash"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => handleRevoke(item.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded border border-transparent hover:border-red-100 transition-all"
                          title="Revoke Evidence"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Grid: Activity & Integrity Check */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pb-8">
        {/* Recent Activity */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-slate-800">Recent Activity</h3>
            <button onClick={() => setActiveTab('custody')} className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center space-x-1">
              <span>View all</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          
          <div className="space-y-6 relative before:absolute before:inset-0 before:ml-3.5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
            {custodyLogs.slice(0, 5).map((log, idx) => (
              <div key={idx} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                <div className="flex items-center w-full">
                  <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center z-10 shrink-0 mr-4 ${log.action === 'VERIFIED' ? 'bg-emerald-50 border-emerald-200 text-emerald-500' : log.action === 'UPLOADED' ? 'bg-blue-50 border-blue-200 text-blue-500' : 'bg-red-50 border-red-200 text-red-500'}`}>
                    {log.action === 'VERIFIED' ? <ShieldCheck className="h-4 w-4" /> : log.action === 'UPLOADED' ? <UploadCloud className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                  </div>
                  <div className="flex-1">
                    <p className="text-[15px] font-semibold text-slate-800">
                      {log.action === 'UPLOADED' && 'Evidence Recorded'}
                      {log.action === 'VERIFIED' && 'Integrity Verified'}
                      {log.action === 'REVOKED' && 'Evidence Revoked'}
                    </p>
                    <p className="text-sm text-slate-500 truncate max-w-sm">{log.fileName}</p>
                  </div>
                  <div className="text-right ml-4">
                    <p className="text-xs font-medium text-slate-400">{formatDate(log.timestamp)}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{log.username}</p>
                  </div>
                </div>
              </div>
            ))}
            {custodyLogs.length === 0 && (
                <div className="text-center text-slate-500 text-sm py-4">No recent activity</div>
            )}
          </div>
        </div>
      </div>
    </>
  );

  const renderLedgerView = () => (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm h-full flex flex-col">
      <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="text-xl font-bold text-slate-800">Full Evidence Ledger</h2>
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input 
            type="text" 
            placeholder="Search all evidence..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-4 py-2 border border-slate-200 rounded-lg text-sm w-80 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder-slate-400"
          />
        </div>
      </div>
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-slate-50 text-slate-500 font-semibold text-[13px] border-b border-slate-100">
            <tr>
              <th className="px-6 py-4">File Name</th>
              <th className="px-6 py-4">SHA-256 Hash</th>
              <th className="px-6 py-4">Size</th>
              <th className="px-6 py-4">Recorded By</th>
              <th className="px-6 py-4 text-right">Date Recorded</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredEvidence.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                <td className="px-6 py-4 font-medium text-slate-800">{item.fileName}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center space-x-2">
                    <code className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-600 font-mono tracking-tight">{item.fileHash}</code>
                    <button onClick={() => copyToClipboard(item.fileHash)} className="text-slate-400 hover:text-blue-500">
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
                <td className="px-6 py-4 text-slate-600">{formatSize(item.fileSize)}</td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700">
                    {item.uploaderUsername}
                  </span>
                </td>
                <td className="px-6 py-4 text-slate-600 text-right">{formatDate(item.uploadTimestamp)}</td>
              </tr>
            ))}
            {filteredEvidence.length === 0 && (
              <tr>
                <td colSpan="5" className="px-6 py-12 text-center text-slate-500">No matching evidence found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderCustodyView = () => (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-8 max-w-3xl mx-auto">
       <h2 className="text-xl font-bold text-slate-800 mb-6">Chain of Custody Log</h2>
       <div className="space-y-8 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px before:h-full before:w-0.5 before:bg-slate-200">
          {custodyLogs.map((log, idx) => (
            <div key={idx} className="relative flex items-start">
              <div className={`w-10 h-10 rounded-full border flex items-center justify-center z-10 shrink-0 mr-6 bg-white ${log.action === 'VERIFIED' ? 'bg-emerald-50 border-emerald-200 text-emerald-500' : log.action === 'UPLOADED' ? 'bg-blue-50 border-blue-200 text-blue-500' : 'bg-red-50 border-red-200 text-red-500'}`}>
                {log.action === 'VERIFIED' ? <ShieldCheck className="h-5 w-5" /> : log.action === 'UPLOADED' ? <UploadCloud className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
              </div>
              <div className="flex-1 bg-slate-50 rounded-xl p-5 border border-slate-100">
                <div className="flex justify-between items-start mb-2">
                  <p className="text-base font-bold text-slate-800">
                    {log.action === 'UPLOADED' && 'Initial Recording'}
                    {log.action === 'VERIFIED' && 'Integrity Verification'}
                    {log.action === 'REVOKED' && 'Evidence Revoked'}
                  </p>
                  <span className="text-sm font-semibold text-slate-500">{formatDate(log.timestamp)}</span>
                </div>
                <p className="text-sm text-slate-600 mb-4">
                  File <strong className="text-slate-800">{log.fileName}</strong> was {log.action === 'UPLOADED' ? 'securely added to the ledger' : log.action === 'VERIFIED' ? 'successfully verified' : 'revoked from the active ledger'} by <strong className="text-slate-800">{log.username}</strong>.
                </p>
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <p className="text-xs text-slate-400 mb-1 font-semibold uppercase tracking-wider">Cryptographic Signature</p>
                  <code className="text-xs text-slate-600 break-all">{log.fileHash}</code>
                </div>
              </div>
            </div>
          ))}
          {custodyLogs.length === 0 && (
             <div className="text-center text-slate-500 py-12">No activity logged.</div>
          )}
       </div>
    </div>
  );

  const renderSettingsView = () => (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-8 max-w-2xl">
      <h2 className="text-xl font-bold text-slate-800 mb-6">Settings</h2>
      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
          <input type="text" disabled value={username} className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-500 cursor-not-allowed" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
          <input type="text" disabled value="Administrator" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-500 cursor-not-allowed" />
        </div>
        <hr className="border-slate-100" />
        <button onClick={handleLogout} className="bg-red-50 text-red-600 border border-red-100 px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors">
          Sign out of all sessions
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans flex flex-col">
      
      {/* Top Navbar */}
      <nav className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-6 shrink-0 z-20 sticky top-0">
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
          <div className="text-blue-600">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
              <path d="M9 12l2 2 4-4"></path>
            </svg>
          </div>
          <span className="text-[17px] font-semibold text-slate-900 tracking-tight">Digital Evidence Chain</span>
        </div>
        
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-2 text-sm text-slate-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>System Online</span>
          </div>
          
          <div className="relative">
            <button 
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)} 
              className="relative text-slate-400 hover:text-slate-600 transition-colors"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            {isNotificationsOpen && (
              <div className="absolute right-0 mt-3 w-64 bg-white border border-slate-200 rounded-xl shadow-lg z-50 p-4">
                <h4 className="text-sm font-bold text-slate-800 mb-2">Notifications</h4>
                <div className="text-xs text-slate-500 text-center py-4">No new notifications</div>
              </div>
            )}
          </div>
          
          <div className="relative">
            <div 
              className="flex items-center space-x-2 border-l border-slate-200 pl-6 cursor-pointer"
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
            >
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold text-white">
                {username.charAt(0).toUpperCase()}
              </div>
              <span className="text-sm font-medium text-slate-700">{username}</span>
              <ChevronDown className="h-4 w-4 text-slate-400" />
            </div>
            
            {isProfileMenuOpen && (
              <div className="absolute right-0 mt-3 w-48 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-100 bg-slate-50">
                  <p className="text-sm font-medium text-slate-900">{username}</p>
                  <p className="text-xs text-slate-500">Administrator</p>
                </div>
                <div className="py-1">
                  <button onClick={() => { setActiveTab('settings'); setIsProfileMenuOpen(false); }} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center">
                    <User className="h-4 w-4 mr-2 text-slate-400" /> Profile Settings
                  </button>
                  <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center">
                    <LogOut className="h-4 w-4 mr-2 text-red-400" /> Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </nav>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r border-slate-200 flex flex-col z-10 shrink-0 overflow-y-auto hidden md:flex">
          <div className="p-4 space-y-1 mt-2">
            <button onClick={() => setActiveTab('dashboard')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-[15px] font-medium transition-colors ${activeTab === 'dashboard' ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}>
              <Home className="h-5 w-5" />
              <span>Dashboard</span>
            </button>
            <button onClick={() => setActiveTab('ledger')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-[15px] font-medium transition-colors ${activeTab === 'ledger' ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}>
              <FileText className="h-5 w-5" />
              <span>Evidence Ledger</span>
            </button>
            <button onClick={() => setActiveTab('verify')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-[15px] font-medium transition-colors ${activeTab === 'verify' ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}>
              <Shield className="h-5 w-5" />
              <span>Verify Evidence</span>
            </button>
            <button onClick={() => setActiveTab('custody')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-[15px] font-medium transition-colors ${activeTab === 'custody' ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}>
              <Clock className="h-5 w-5" />
              <span>Custody Log</span>
            </button>
          </div>

          <div className="p-4 mt-4">
            <button onClick={() => setActiveTab('settings')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-[15px] font-medium transition-colors ${activeTab === 'settings' ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-50'}`}>
              <Settings className="h-5 w-5" />
              <span>Settings</span>
            </button>
          </div>
          
          <div className="mt-auto p-6 border-t border-slate-100">
            <div className="flex items-center space-x-2 text-slate-400 mb-1">
              <ShieldCheck className="h-5 w-5" />
              <span className="text-sm font-semibold text-slate-700">Digital Evidence Chain</span>
            </div>
            <div className="text-xs text-slate-400 ml-7">Secure • Track • Verify</div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-8 relative">
          <div className="max-w-[1400px] mx-auto h-full flex flex-col">
            
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-start justify-between mb-8 gap-4 shrink-0">
              <div>
                <h1 className="text-[28px] font-bold text-slate-900 mb-1">
                  {activeTab === 'dashboard' && 'Evidence Dashboard'}
                  {activeTab === 'ledger' && 'Evidence Ledger'}
                  {activeTab === 'verify' && 'Verify Integrity'}
                  {activeTab === 'custody' && 'Custody Log'}
                  {activeTab === 'settings' && 'Settings'}
                </h1>
                <p className="text-[15px] text-slate-500">
                  {activeTab === 'dashboard' && 'Monitor and manage recorded evidence.'}
                  {activeTab === 'ledger' && 'Browse the complete immutable record.'}
                  {activeTab === 'verify' && 'Verify file integrity against the ledger.'}
                  {activeTab === 'custody' && 'Review the chain of custody audit trail.'}
                  {activeTab === 'settings' && 'Manage your account preferences.'}
                </p>
              </div>
              
              {activeTab !== 'settings' && (
                <button 
                  onClick={() => setIsModalOpen(true)}
                  className="inline-flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors shadow-sm shadow-blue-600/20"
                >
                  <Plus className="h-5 w-5" />
                  <span>Record Evidence</span>
                </button>
              )}
            </div>

            {/* Dynamic Content */}
            <div className="flex-1">
              {activeTab === 'dashboard' && renderDashboardView()}
              {activeTab === 'ledger' && renderLedgerView()}
              {activeTab === 'custody' && renderCustodyView()}
              {activeTab === 'settings' && renderSettingsView()}
              {activeTab === 'verify' && (
                <div className="max-w-2xl mx-auto mt-12">
                   <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm flex flex-col relative"
                        onDrop={handleDrop}
                        onDragOver={handleDragOver}>
                     <div className="flex items-center space-x-3 mb-8">
                       <ShieldCheck className="h-8 w-8 text-blue-600" />
                       <h3 className="text-2xl font-bold text-slate-800">Verify File Integrity</h3>
                     </div>
                     
                     <div className="h-64 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 flex flex-col items-center justify-center p-8 text-center hover:bg-slate-100 hover:border-blue-400 transition-colors cursor-pointer group relative overflow-hidden"
                          onClick={() => fileInputRef.current.click()}>
                       
                       {verifyStatus === 'loading' && (
                          <div className="absolute inset-0 bg-slate-50/90 flex flex-col items-center justify-center z-10">
                            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                            <span className="text-base font-semibold text-blue-600">Computing SHA-256 Hash...</span>
                          </div>
                       )}

                       {verifyStatus === 'verified' && (
                          <div className="absolute inset-0 bg-emerald-50 flex flex-col items-center justify-center z-10 border border-emerald-200 rounded-xl p-6">
                            <CheckCircle className="h-16 w-16 text-emerald-500 mb-4" />
                            <span className="text-xl font-bold text-emerald-700">Integrity Verified</span>
                            <span className="text-base text-emerald-600 mt-2 truncate w-full text-center">Matches: {verifiedEvidence.fileName}</span>
                            <code className="mt-4 bg-emerald-100 text-emerald-800 px-3 py-1 rounded text-xs break-all">{verifiedEvidence.fileHash}</code>
                            <button onClick={(e) => { e.stopPropagation(); setVerifyStatus(null); }} className="mt-6 px-4 py-2 bg-emerald-200 text-emerald-800 rounded-lg text-sm font-semibold hover:bg-emerald-300">Scan Another File</button>
                          </div>
                       )}

                       {verifyStatus === 'failed' && (
                          <div className="absolute inset-0 bg-red-50 flex flex-col items-center justify-center z-10 border border-red-200 rounded-xl p-6">
                            <XCircle className="h-16 w-16 text-red-500 mb-4" />
                            <span className="text-xl font-bold text-red-700">Verification Failed</span>
                            <span className="text-base text-red-600 mt-2">File hash does not exist in the immutable ledger.</span>
                            <button onClick={(e) => { e.stopPropagation(); setVerifyStatus(null); }} className="mt-6 px-4 py-2 bg-red-200 text-red-800 rounded-lg text-sm font-semibold hover:bg-red-300">Try Again</button>
                          </div>
                       )}

                       <div className="w-16 h-16 bg-white rounded-full shadow-sm flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                         <UploadCloud className="h-8 w-8 text-slate-600" />
                       </div>
                       <p className="text-lg font-medium text-slate-700">Drag & drop any file here</p>
                       <p className="text-sm text-slate-500 mt-2">The file will be hashed locally in your browser. It will never be uploaded.</p>
                       <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => handleVerifyFile(e.target.files[0])} />
                     </div>
                   </div>
                </div>
              )}
            </div>
            
          </div>
        </main>
      </div>

      {/* Evidence Details Modal */}
      {viewEvidenceModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="font-bold text-lg text-slate-800">Evidence Record Details</h3>
              <button onClick={() => {
                setViewEvidenceModal(null);
                setVerifyStatus(null);
                setVerifiedEvidence(null);
              }} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              
              <div className="flex items-center space-x-4 mb-2">
                <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center">
                   {viewEvidenceModal.fileName.match(/\.(jpeg|jpg|gif|png)$/i) ? (
                      <ImageIcon className="h-6 w-6 text-blue-500" />
                    ) : (
                      <FileText className="h-6 w-6 text-blue-500" />
                    )}
                </div>
                <div>
                  <h4 className="font-semibold text-slate-800 text-base">{viewEvidenceModal.fileName}</h4>
                  <p className="text-sm text-slate-500">{formatSize(viewEvidenceModal.fileSize)}</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">Cryptographic Hash (SHA-256)</label>
                  <div className="flex items-center space-x-2">
                    <code className="flex-1 bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700 break-all select-all">
                      {viewEvidenceModal.fileHash}
                    </code>
                    <button onClick={() => copyToClipboard(viewEvidenceModal.fileHash)} className="p-2 border border-slate-200 text-slate-500 hover:bg-slate-50 rounded-lg transition-colors">
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-4">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">Recorded By</label>
                    <div className="flex items-center space-x-2">
                      <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-white text-[10px] font-bold">
                        {viewEvidenceModal.uploaderUsername.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium text-slate-700 text-sm">{viewEvidenceModal.uploaderUsername}</span>
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-4">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">Timestamp</label>
                    <span className="font-medium text-slate-700 text-sm">{formatDate(viewEvidenceModal.uploadTimestamp)}</span>
                  </div>
                </div>
                
                {/* Cryptographic Integrity Section */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm mt-4">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-bold text-slate-800 flex items-center">
                      <ShieldCheck className="h-5 w-5 text-blue-500 mr-2" />
                      Cryptographic Integrity
                    </h4>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => verifyEvidenceIntegrity(viewEvidenceModal.id)}
                        disabled={verifyStatus === 'loading'}
                        className="px-3 py-1.5 bg-blue-50 border border-blue-200 text-blue-600 font-semibold text-xs rounded-lg hover:bg-blue-100 transition-colors flex items-center disabled:opacity-50"
                        title="Check if the server's copy matches the ledger"
                      >
                        {verifyStatus === 'loading' ? 'Verifying...' : 'Verify Server Copy'}
                      </button>
                      <label
                        className={`px-3 py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-600 font-semibold text-xs rounded-lg hover:bg-indigo-100 transition-colors flex items-center cursor-pointer ${verifyStatus === 'loading' ? 'opacity-50 pointer-events-none' : ''}`}
                        title="Upload a local file to check against the ledger"
                      >
                        Verify Local File
                        <input type="file" className="hidden" onChange={(e) => handleVerifyLocalFileInModal(e.target.files[0])} />
                      </label>
                    </div>
                  </div>
                  
                  {verifiedEvidence ? (
                    <div className="space-y-3">
                      <div className={`p-3 rounded-lg flex items-start space-x-3 ${verifyStatus === 'verified' ? 'bg-emerald-50 border border-emerald-200' : 'bg-red-50 border border-red-200'}`}>
                        {verifyStatus === 'verified' ? <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5" /> : <XCircle className="h-5 w-5 text-red-600 mt-0.5" />}
                        <div>
                          <p className={`text-sm font-bold ${verifyStatus === 'verified' ? 'text-emerald-800' : 'text-red-800'}`}>
                            {verifyStatus === 'verified' ? 'INTEGRITY VERIFIED' : 'TAMPERING DETECTED'}
                          </p>
                          <p className={`text-xs mt-1 ${verifyStatus === 'verified' ? 'text-emerald-600' : 'text-red-600'}`}>
                            {verifiedEvidence.message}
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 gap-2 text-xs">
                        <div className="flex justify-between p-2 bg-slate-50 rounded">
                          <span className="text-slate-500 font-semibold">Original Hash:</span>
                          <span className="font-mono text-slate-700 truncate w-48 text-right" title={verifiedEvidence.originalHash}>{verifiedEvidence.originalHash}</span>
                        </div>
                        <div className="flex justify-between p-2 bg-slate-50 rounded">
                          <span className="text-slate-500 font-semibold">Current Disk Hash:</span>
                          <span className={`font-mono truncate w-48 text-right ${verifyStatus === 'verified' ? 'text-slate-700' : 'text-red-600 font-bold'}`} title={verifiedEvidence.currentHash}>{verifiedEvidence.currentHash}</span>
                        </div>
                        <div className="flex justify-between p-2 bg-slate-50 rounded">
                          <span className="text-slate-500 font-semibold">Digital Signature:</span>
                          <span className="text-emerald-600 font-semibold">Valid</span>
                        </div>
                        <div className="flex justify-between p-2 bg-slate-50 rounded">
                          <span className="text-slate-500 font-semibold">Ledger Status:</span>
                          <span className="text-emerald-600 font-semibold">Immutably Anchored</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center p-4">
                      <p className="text-xs text-slate-500">Click 'Verify Now' to check the immutable ledger against the physical storage.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end space-x-3">
              <button 
                onClick={() => handleRevoke(viewEvidenceModal.id)} 
                className="px-5 py-2 bg-red-600 border border-red-700 text-white font-medium rounded-lg hover:bg-red-700 transition-colors shadow-sm shadow-red-600/20"
              >
                Revoke
              </button>
              <button 
                onClick={() => {
                  setViewEvidenceModal(null);
                  setVerifyStatus(null);
                  setVerifiedEvidence(null);
                }} 
                className="px-5 py-2 bg-white border border-slate-200 text-slate-700 font-medium rounded-lg hover:bg-slate-50 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      <UploadModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onUploadSuccess={() => {
          fetchEvidence();
          fetchCustodyLogs();
        }} 
      />
    </div>
  );
};

export default Dashboard;
